import test from 'node:test'
import assert from 'node:assert/strict'
import { STANDARD_WEAPON_ALIASES, STANDARD_WEAPON_FEATURED_WINDOWS } from '../src/weapon-data.js'
import {
  OFFICIAL_CN_HOST,
  OFFICIAL_OS_HOST,
  accountFingerprint,
  buildDemoRecords,
  buildOfficialApiUrl,
  classifyCharacterFiveStar,
  classifyWeaponFiveStar,
  computeStats,
  createEmptyArchive,
  fetchAllWishes,
  legacyAccountId,
  maskUid,
  mergeOfficialFetch,
  parseWishLink,
  sanitizeArchive,
  validateCredential,
} from '../src/core.js'

const CN_PAGE = 'https://webstatic.mihoyo.com/hk4e/event/e20190909gacha-v2/index.html?authkey_ver=1&sign_type=2&auth_appid=webview_gacha&authkey=abc%2Bdef&game_biz=hk4e_cn&region=cn_gf01&lang=zh-cn#/record'
const OS_API = 'https://public-operation-hk4e-sg.hoyoverse.com/gacha_info/api/getGachaLog?authkey_ver=1&sign_type=2&auth_appid=webview_gacha&authkey=os-key&game_biz=hk4e_global&region=os_usa&lang=en-us&gacha_type=301&page=1&size=20&end_id=0'

function page(list, retcode = 0) {
  return new Response(JSON.stringify({
    retcode,
    message: retcode === 0 ? 'OK' : 'error',
    data: retcode === 0 ? { list } : null,
  }), { status: 200, headers: { 'content-type': 'application/json' } })
}

function row(id, gachaType, rank, time, name = `Item ${id}`) {
  return {
    id: String(id),
    uid: '800000001',
    gacha_type: String(gachaType),
    name,
    item_type: rank === 5 ? 'Character' : 'Weapon',
    rank_type: String(rank),
    time,
  }
}

function record(id, gachaType, rank, time, name = `Item ${id}`) {
  return {
    id: String(id),
    gachaType: String(gachaType),
    name,
    itemType: 'Character',
    rank,
    time,
  }
}

test('parseWishLink accepts a CN official history page and keeps it official-only', () => {
  const credential = parseWishLink(CN_PAGE)
  assert.equal(credential.apiHost, OFFICIAL_CN_HOST)
  assert.equal(credential.authkey, 'abc+def')
  assert.equal(credential.gameBiz, 'hk4e_cn')
  assert.equal(credential.region, 'cn_gf01')
  assert.equal(credential.isCn, true)
})

test('parseWishLink accepts a global getGachaLog request URL', () => {
  const credential = parseWishLink(`wish URL: ${OS_API}`)
  assert.equal(credential.apiHost, OFFICIAL_OS_HOST)
  assert.equal(credential.authkey, 'os-key')
  assert.equal(credential.gameBiz, 'hk4e_global')
  assert.equal(credential.lang, 'en-us')
  assert.equal(credential.isCn, false)
})

test('parseWishLink reads a query placed in the fragment and derives region host', () => {
  const credential = parseWishLink('https://webstatic.hoyoverse.com/hk4e/event/index.html#/log?authkey=frag-key&region=os_asia&game_biz=hk4e_global')
  assert.equal(credential.apiHost, OFFICIAL_OS_HOST)
  assert.equal(credential.authkey, 'frag-key')
})

test('parseWishLink rejects non-official links before any network call', () => {
  assert.throws(() => parseWishLink('https://example.com/wish?authkey=leak&region=cn_gf01'), error => error.code === 'non-official-link')
  assert.throws(() => parseWishLink('https://mihoyo.com.evil.example/?authkey=leak'), error => error.code === 'non-official-link')
})

test('parseWishLink rejects missing credentials and unknown regions', () => {
  assert.throws(() => parseWishLink('https://webstatic.mihoyo.com/hk4e/event/index.html?game_biz=hk4e_cn'), error => error.code === 'missing-authkey')
  assert.throws(() => parseWishLink('https://webstatic.mihoyo.com/hk4e/event/index.html?authkey=x'), error => error.code === 'unknown-region')
  assert.throws(() => parseWishLink(''), error => error.code === 'empty-link')
})

test('buildOfficialApiUrl uses only the fixed official endpoint and encodes the key', () => {
  const credential = parseWishLink(CN_PAGE)
  const url = buildOfficialApiUrl(credential, '301', 3, 20, '9001')
  assert.equal(url.origin, `https://${OFFICIAL_CN_HOST}`)
  assert.equal(url.pathname, '/gacha_info/api/getGachaLog')
  assert.equal(url.searchParams.get('authkey'), 'abc+def')
  assert.equal(url.searchParams.get('gacha_type'), '301')
  assert.equal(url.searchParams.get('page'), '3')
  assert.equal(url.searchParams.get('size'), '20')
  assert.equal(url.searchParams.get('end_id'), '9001')
  assert.equal(url.searchParams.get('game_biz'), 'hk4e_cn')
  assert.equal(url.searchParams.get('region'), 'cn_gf01')
  assert.throws(() => buildOfficialApiUrl({ ...credential, apiHost: 'evil.example' }, '301'), error => error.code === 'invalid-credential')
})

test('fetchAllWishes deduplicates ids, follows end_id cursors, and fetches every known type', async () => {
  const calls = []
  const fetchImpl = async input => {
    const url = new URL(input)
    calls.push({ type: url.searchParams.get('gacha_type'), endId: url.searchParams.get('end_id'), page: url.searchParams.get('page') })
    assert.equal(url.hostname, OFFICIAL_CN_HOST)
    if (url.searchParams.get('gacha_type') === '301') {
      if (url.searchParams.get('end_id') === '0') {
        return page([
          row(10005, 301, 3, '2026-02-03 10:00:00'),
          row(10004, 400, 4, '2026-02-02 10:00:00'),
        ])
      }
      if (url.searchParams.get('end_id') === '10004') {
        return page([row(10003, 301, 5, '2026-02-01 10:00:00')])
      }
      return page([])
    }
    if (url.searchParams.get('gacha_type') === '400') {
      return page([row(10004, 400, 4, '2026-02-02 10:00:00')])
    }
    return page([])
  }
  const progress = []
  const result = await fetchAllWishes({
    credential: parseWishLink(CN_PAGE),
    fetchImpl,
    delayMs: 0,
    sleep: async () => {},
    onProgress: item => progress.push(item.phase),
  })
  assert.deepEqual(result.records.map(item => item.id), ['10003', '10004', '10005'])
  assert.equal(result.records[1].gachaType, '400')
  assert.ok(result.records.every(item => !('uid' in item)))
  assert.equal(result.uid, '800000001')
  assert.equal(result.region, 'cn_gf01')
  assert.deepEqual([...new Set(calls.map(call => call.type))], ['301', '302', '200', '100', '400', '500'])
  assert.ok(progress.includes('starting'))
  assert.ok(progress.includes('finishing'))
})

test('fetchAllWishes retries rate limits and surfaces auth failures', async () => {
  let attempts = 0
  const phases = []
  const retrying = async () => {
    attempts++
    return attempts === 1 ? page([], -110) : page([])
  }
  const result = await fetchAllWishes({
    credential: parseWishLink(CN_PAGE),
    fetchImpl: retrying,
    delayMs: 0,
    rateLimitDelayMs: 0,
    retryRateLimit: 1,
    sleep: async () => {},
    onProgress: item => phases.push(item.phase),
  })
  assert.equal(attempts, 7)
  assert.deepEqual(result.records, [])
  assert.ok(phases.includes('rate-limited'))

  let rejected = false
  try {
    await validateCredential(parseWishLink(CN_PAGE), {
      fetchImpl: async () => page([], -100),
      rateLimitDelayMs: 0,
      sleep: async () => {},
    })
  } catch (error) {
    rejected = true
    assert.equal(error.code, 'auth-invalid')
    assert.equal(error.retcode, -100)
  }
  assert.equal(rejected, true)
})

test('optional wish-type errors become warnings while required type errors abort', async () => {
  const optionalFailure = async input => {
    const url = new URL(input)
    return url.searchParams.get('gacha_type') === '500' ? page([], -1) : page([])
  }
  const result = await fetchAllWishes({
    credential: parseWishLink(CN_PAGE),
    fetchImpl: optionalFailure,
    delayMs: 0,
    sleep: async () => {},
  })
  assert.equal(result.warnings.length, 1)
  assert.equal(result.warnings[0].code, 'type-unavailable')
  assert.equal(result.warnings[0].gachaType, '500')

  const requiredFailure = async input => {
    const url = new URL(input)
    return url.searchParams.get('gacha_type') === '301' ? page([], -1) : page([])
  }
  await assert.rejects(
    fetchAllWishes({
      credential: parseWishLink(CN_PAGE),
      fetchImpl: requiredFailure,
      delayMs: 0,
      sleep: async () => {},
    }),
    error => error.code === 'official-error' && error.retcode === -1,
  )
})

test('mergeOfficialFetch adds only new ids, keeps accounts separate, and never stores raw uid', () => {
  const base = createEmptyArchive()
  const secret = 'a-test-only-fingerprint-secret-0123456789abcdef'
  const fetched = {
    uid: '800000001',
    region: 'cn_gf01',
    gameBiz: 'hk4e_cn',
    records: [
      record(1, 301, 3, '2026-01-01 10:00:00'),
      record(2, 301, 4, '2026-01-02 10:00:00'),
    ],
    warnings: [],
  }
  let generatedId = 0
  const createId = () => `acct_${String(++generatedId).padStart(24, 'a')}`
  const first = mergeOfficialFetch(base, fetched, { secret, nowIso: '2026-01-03T00:00:00.000Z', createId })
  assert.equal(first.added, 2)
  assert.equal(first.total, 2)
  assert.equal(first.archive.activeAccountId, first.accountId)
  assert.equal(first.archive.accounts[first.accountId].uidMasked, '••••0001')
  assert.match(first.accountId, /^acct_[0-9a-f]{24}$/)
  assert.match(first.archive.accounts[first.accountId].fingerprint, /^[0-9a-f]{32}$/)
  assert.equal(first.archive.accounts[first.accountId].fingerprint === accountFingerprint({ ...fetched }, secret), true)
  assert.equal(JSON.stringify(first.archive).includes('800000001'), false)

  const second = mergeOfficialFetch(first.archive, {
    ...fetched,
    records: [fetched.records[1], record(3, 302, 5, '2026-01-04 10:00:00')],
  }, { secret, nowIso: '2026-01-05T00:00:00.000Z', createId })
  assert.equal(second.added, 1)
  assert.equal(second.total, 3)
  assert.equal(second.accountId, first.accountId)
  assert.equal(second.archive.accounts[first.accountId].records.length, 3)

  const other = mergeOfficialFetch(second.archive, {
    ...fetched,
    uid: '800000002',
    records: [record(9, 301, 5, '2026-01-06 10:00:00')],
  }, { secret, nowIso: '2026-01-07T00:00:00.000Z', createId })
  assert.notEqual(other.accountId, first.accountId)
  assert.equal(Object.keys(other.archive.accounts).length, 2)
  assert.equal(other.archive.activeAccountId, other.accountId)
  assert.equal(accountFingerprint({ uid: '800000002', region: 'cn_gf01', gameBiz: 'hk4e_cn' }, secret), other.archive.accounts[other.accountId].fingerprint)
  assert.notEqual(
    accountFingerprint({ uid: '800000002', region: 'cn_gf01', gameBiz: 'hk4e_cn' }, secret),
    accountFingerprint({ uid: '800000002', region: 'cn_gf01', gameBiz: 'hk4e_cn' }, `${secret}-different`),
  )
})

test('maskUid and sanitizeArchive handle missing and malformed data', () => {
  assert.equal(maskUid('123456789'), '••••6789')
  assert.equal(maskUid(''), '••••')
  assert.deepEqual(sanitizeArchive(null), createEmptyArchive())
  const cleaned = sanitizeArchive({
    version: 2,
    activeAccountId: 'missing',
    accounts: {
      acct_aaaaaaaaaaaaaaaaaaaaaaaa: {
        fingerprint: 'a'.repeat(32),
        uidMasked: '••••0001',
        records: [
          record(1, 301, 5, '2026-01-01 10:00:00'),
          { id: '', name: 'bad' },
        ],
      },
      bad: { records: [] },
    },
  })
  assert.deepEqual(Object.keys(cleaned.accounts), ['acct_aaaaaaaaaaaaaaaaaaaaaaaa'])
  assert.equal(cleaned.accounts.acct_aaaaaaaaaaaaaaaaaaaaaaaa.records.length, 1)
  assert.equal(cleaned.activeAccountId, 'acct_aaaaaaaaaaaaaaaaaaaaaaaa')
})

test('pre-release v1 archives are preserved and matched on the next sync', () => {
  const oldId = legacyAccountId({ uid: '800000001', region: 'cn_gf01', gameBiz: 'hk4e_cn' })
  const v1 = {
    version: 1,
    activeAccountId: oldId,
    accounts: {
      [oldId]: {
        uidMasked: '••••0001',
        region: 'cn_gf01',
        gameBiz: 'hk4e_cn',
        records: [
          record(1, 301, 3, '2026-01-01 10:00:00'),
          record(2, 301, 5, '2026-01-02 10:00:00'),
        ],
        firstSyncedAt: '2026-01-03T00:00:00.000Z',
        lastSyncedAt: '2026-01-03T00:00:00.000Z',
        lastRun: { added: 2, fetched: 2, total: 2 },
      },
    },
  }
  const migrated = sanitizeArchive(v1)
  assert.equal(migrated.version, 2)
  assert.equal(Object.keys(migrated.accounts).length, 1)
  const [newId] = Object.keys(migrated.accounts)
  assert.match(newId, /^acct_[0-9a-f]{24}$/)
  assert.notEqual(newId, oldId)
  assert.equal(migrated.activeAccountId, newId)
  assert.equal(migrated.accounts[newId].records.length, 2)
  assert.equal(migrated.accounts[newId].fingerprint, null)
  assert.equal(migrated.accounts[newId].legacyMatch, oldId)
  assert.equal(sanitizeArchive(migrated).accounts[newId].legacyMatch, oldId)

  const secret = 'a-test-only-migration-secret-0123456789abcdef'
  const merged = mergeOfficialFetch(migrated, {
    uid: '800000001', region: 'cn_gf01', gameBiz: 'hk4e_cn',
    records: [record(2, 301, 5, '2026-01-02 10:00:00'), record(3, 301, 4, '2026-01-04 10:00:00')],
    warnings: [],
  }, { secret, createId: () => `acct_${'f'.repeat(24)}` })
  assert.equal(merged.accountId, newId)
  assert.equal(merged.added, 1)
  assert.equal(merged.total, 3)
  assert.equal(merged.archive.accounts[newId].fingerprint, accountFingerprint({ uid: '800000001', region: 'cn_gf01', gameBiz: 'hk4e_cn' }, secret))
  assert.equal('legacyMatch' in merged.archive.accounts[newId], false)
  assert.equal(merged.archive.accounts[newId].records.length, 3)
  assert.equal(sanitizeArchive(merged.archive).accounts[newId].records.length, 3)
})

test('computeStats combines 301 and 400, marks first-five intervals as lower bounds, and computes pity', () => {
  const records = [
    record(103, 301, 5, '2026-01-03 10:00:00', 'A'),
    record(101, 301, 3, '2026-01-01 10:00:00'),
    record(102, 301, 4, '2026-01-02 10:00:00'),
    record(104, 301, 3, '2026-01-04 10:00:00'),
    record(105, 301, 4, '2026-01-05 10:00:00'),
    record(106, 301, 3, '2026-01-06 10:00:00'),
    record(107, 400, 5, '2026-01-07 10:00:00', 'B'),
    record(108, 301, 3, '2026-01-08 10:00:00'),
    record(109, 400, 4, '2026-01-09 10:00:00'),
    record(201, 302, 5, '2026-02-01 10:00:00', 'W1'),
    record(202, 302, 3, '2026-02-02 10:00:00'),
    record(203, 302, 3, '2026-02-03 10:00:00'),
    record(204, 302, 4, '2026-02-04 10:00:00'),
    record(205, 302, 3, '2026-02-05 10:00:00'),
    record(206, 302, 5, '2026-02-06 10:00:00', 'W2'),
    record(301, 200, 3, '2026-03-01 10:00:00'),
    record(302, 200, 4, '2026-03-02 10:00:00'),
    record(303, 200, 3, '2026-03-03 10:00:00'),
    record(401, 100, 3, '2026-03-04 10:00:00'),
  ]
  const stats = computeStats(records)
  assert.equal(stats.overall.total, 19)
  assert.equal(stats.overall.five, 4)
  assert.equal(stats.overall.four, 5)
  assert.equal(stats.overall.three, 10)
  assert.equal(stats.overall.fiveRate, 4 / 19)
  assert.equal(stats.overall.avgPity5, 4.5)
  assert.equal(stats.overall.exactFiveIntervals, 2)

  const character = stats.pools.find(pool => pool.key === 'character')
  assert.equal(character.total, 9)
  assert.equal(character.gachaTypes.join(','), '301,400')
  assert.equal(character.pity5, 2)
  assert.equal(character.pity4, 0)
  assert.equal(character.pity5LowerBound, false)
  assert.equal(character.avgPity5, 4)
  assert.equal(character.fives, undefined)

  const weapon = stats.pools.find(pool => pool.key === 'weapon')
  assert.equal(weapon.hardPity, 80)
  assert.equal(weapon.pity5, 0)
  assert.equal(weapon.avgPity5, 5)

  const standard = stats.pools.find(pool => pool.key === 'standard')
  assert.equal(standard.pity5, 3)
  assert.equal(standard.pity5LowerBound, true)
  assert.equal(standard.pity4, 1)
  assert.equal(standard.pity4LowerBound, false)

  const novice = stats.pools.find(pool => pool.key === 'novice')
  assert.equal(novice.total, 1)
  assert.equal(novice.hardPity, null)
  assert.equal(novice.pity5LowerBound, true)
  assert.equal(novice.pity4LowerBound, true)

  assert.deepEqual(stats.fiveHistory.map(item => item.name), ['W2', 'W1', 'B', 'A'])
  assert.equal(stats.fiveHistory.find(item => item.name === 'A').lowerBound, true)
  assert.equal(stats.fiveHistory.find(item => item.name === 'B').pulls, 4)
  assert.equal(stats.fiveHistory.find(item => item.name === 'W2').pulls, 5)
  assert.equal(stats.pityBuckets.find(bucket => bucket.from === 1).count, 2)
  assert.equal(stats.pityBuckets.reduce((sum, bucket) => sum + bucket.count, 0), 2)
  assert.equal(stats.monthly.length, 12)
  assert.equal(stats.monthly.reduce((sum, month) => sum + month.total, 0), 19)
  assert.equal(stats.monthly[stats.monthly.length - 1].month, '2026-03')
  assert.equal(stats.recent[0].id, '401')
  assert.ok(stats.recent.every(item => !('uid' in item)))
})

test('the local demo dataset is deterministic, complete for every pool, and clearly separate', () => {
  const records = buildDemoRecords()
  assert.equal(records.length, 666)
  assert.equal(new Set(records.map(item => item.id)).size, 666)
  const stats = computeStats(records)
  assert.equal(stats.totalRecords, 666)
  assert.equal(stats.overall.five, 13)
  assert.equal(stats.overall.exactFiveIntervals, 9)
  assert.deepEqual(stats.pools.map(pool => pool.key), ['character', 'weapon', 'standard', 'novice', 'chronicled'])
  assert.ok(stats.pools.every(pool => pool.total > 0))
  const characterPool = stats.pools.find(pool => pool.key === 'character')
  assert.equal(characterPool.featuredFive, 2)
  assert.equal(characterPool.standardFive, 2)
  assert.equal(characterPool.avgUpPulls, 101)
  assert.equal(characterPool.exactUpCycles, 1)
  assert.equal(stats.fiveHistory.find(item => item.pool === 'character' && item.name === '迪卢克').group, 'standard')
  assert.equal(stats.fiveHistory.find(item => item.pool === 'character' && item.name === '芙宁娜').group, 'featured')
  const weaponPool = stats.pools.find(pool => pool.key === 'weapon')
  assert.equal(weaponPool.featuredFive, 2)
  assert.equal(weaponPool.standardFive, 1)
  assert.equal(weaponPool.avgPity5, 42)
  assert.equal(weaponPool.exactFiveCount, 2)
  assert.equal(weaponPool.avgUpPulls, 55)
  assert.equal(weaponPool.exactUpCycles, 1)
  assert.equal(stats.fiveHistory.find(item => item.pool === 'weapon' && item.name === '天空之翼').group, 'standard')
  assert.equal(stats.fiveHistory.find(item => item.pool === 'weapon' && item.name === '雾切之回光').group, 'featured')
  assert.ok(stats.monthly.filter(month => month.total > 0).length >= 8)
  assert.equal(stats.pityBuckets.reduce((sum, bucket) => sum + bucket.count, 0), 9)
  assert.deepEqual(buildDemoRecords(), records)
})

test('character-event 5-stars are separated into featured UP and standard characters', () => {
  const localizedStandardNames = {
    jean: ['琴', 'Jean', 'ジン', '진', 'Джинн', 'จีน', 'ยีน'],
    diluc: ['迪卢克', '迪盧克', 'Diluc', 'ディルック', '다이루크', 'Дилюк'],
    mona: ['莫娜', 'Mona', 'モナ', '모나', 'Мона'],
    keqing: ['刻晴', 'Keqing', 'Keching', '각청', 'Кэ Цин'],
    qiqi: ['七七', 'Qiqi', '치치', 'Ци Ци', 'ชีชี'],
    tighnari: ['提纳里', '提納里', 'Tighnari', 'Tignari', 'ティナリ', '타이나리', 'Тигнари', 'ไทก์นารี'],
    dehya: ['迪希雅', 'Dehya', 'ディシア', '데히야', 'Дэхья'],
    mizuki: ['梦见月瑞希', '夢見月瑞希', 'Yumemizuki Mizuki', '유메미즈키 미즈키', 'Мидзуки', 'ยูเมะมิซึกิ มิซึกิ'],
  }
  for (const [key, names] of Object.entries(localizedStandardNames)) {
    for (const name of names) {
      assert.equal(classifyCharacterFiveStar({ name, itemType: 'Character', time: '2026-06-01 12:00:00' }), 'standard', `${key}: ${name}`)
    }
  }
  assert.equal(classifyCharacterFiveStar({ name: '芙宁娜', itemType: 'Character', time: '2026-06-01 12:00:00' }), 'featured')
  assert.equal(classifyCharacterFiveStar({ name: '迪卢克', itemType: '角色', time: '2026-06-01 12:00:00' }), 'standard')

  // These four standard-pool characters had their own debut Event Wish.
  assert.equal(classifyCharacterFiveStar({ name: '刻晴', itemType: 'Character', time: '2021-02-20 12:00:00' }), 'featured')
  assert.equal(classifyCharacterFiveStar({ name: '刻晴', itemType: 'Character', time: '2021-03-05 12:00:00' }), 'standard')
  assert.equal(classifyCharacterFiveStar({ name: '提纳里', itemType: 'Character', time: '2022-08-25 12:00:00' }), 'featured')
  assert.equal(classifyCharacterFiveStar({ name: '提纳里', itemType: 'Character', time: '2022-10-01 12:00:00' }), 'standard')
  assert.equal(classifyCharacterFiveStar({ name: '迪希雅', itemType: 'Character', time: '2023-03-05 12:00:00' }), 'featured')
  assert.equal(classifyCharacterFiveStar({ name: '迪希雅', itemType: 'Character', time: '2023-05-01 12:00:00' }), 'standard')
  assert.equal(classifyCharacterFiveStar({ name: '梦见月瑞希', itemType: 'Character', time: '2025-02-20 12:00:00' }), 'featured')
  assert.equal(classifyCharacterFiveStar({ name: '梦见月瑞希', itemType: 'Character', time: '2025-04-01 12:00:00' }), 'standard')

  // Announcement times and wish-history times both use the server clock.
  assert.equal(classifyCharacterFiveStar({ name: '刻晴', itemType: 'Character', time: '2021-02-17 17:59:59' }), 'standard')
  assert.equal(classifyCharacterFiveStar({ name: '刻晴', itemType: 'Character', time: '2021-02-17 18:00:00' }), 'featured')
  assert.equal(classifyCharacterFiveStar({ name: '刻晴', itemType: 'Character', time: '2021-03-02 15:59:59' }), 'featured')
  assert.equal(classifyCharacterFiveStar({ name: '刻晴', itemType: 'Character', time: '2021-03-02 16:00:00' }), 'standard')
  assert.equal(classifyCharacterFiveStar({ name: '提纳里', itemType: 'Character', time: '2022-09-27 23:59:59' }), 'featured')
  assert.equal(classifyCharacterFiveStar({ name: '提纳里', itemType: 'Character', time: '2022-09-28 00:00:00' }), 'standard')
})

test('character-event five-star lists keep newest first and expose the UP/standard split', () => {
  const records = [
    record(1, 301, 3, '2026-04-01 10:00:00'),
    record(2, 301, 5, '2026-04-02 10:00:00', '迪卢克'),
    record(3, 301, 3, '2026-04-03 10:00:00'),
    record(4, 301, 5, '2026-04-04 10:00:00', '芙宁娜'),
    record(5, 400, 3, '2026-04-05 10:00:00'),
    record(6, 400, 5, '2026-04-06 10:00:00', '琴'),
    record(7, 301, 3, '2026-04-07 10:00:00'),
    record(8, 301, 5, '2026-04-08 10:00:00', '那维莱特'),
  ]
  const stats = computeStats(records)
  const characterPool = stats.pools.find(pool => pool.key === 'character')
  assert.equal(characterPool.featuredFive, 2)
  assert.equal(characterPool.standardFive, 2)
  assert.equal(characterPool.avgUpPulls, 4)
  assert.equal(characterPool.exactUpCycles, 1)
  const characterFives = stats.fiveHistory.filter(item => item.pool === 'character')
  assert.deepEqual(characterFives.map(item => item.name), ['那维莱特', '琴', '芙宁娜', '迪卢克'])
  assert.deepEqual(characterFives.map(item => item.group), ['featured', 'standard', 'featured', 'standard'])
  assert.deepEqual(characterFives.map(item => item.pulls), [2, 2, 2, 2])
  assert.deepEqual(characterFives.map(item => item.upPulls), [4, null, 4, null])
  assert.deepEqual(characterFives.map(item => item.upPullsLowerBound), [false, false, true, false])
  assert.equal(characterFives.find(item => item.name === '迪卢克').lowerBound, true)
  assert.equal(characterFives.find(item => item.name === '琴').lowerBound, false)
})

test('average UP pulls use the distance from the previous UP, including intervening standard 5-stars', () => {
  const records = []
  let id = 0
  const push = (rank, name) => {
    id++
    records.push(record(id, 301, rank, `2026-05-01 10:${String(id).padStart(2, '0')}:00`, name))
  }
  for (let index = 1; index <= 7; index++) push(3)
  push(5, '迪卢克')       // pull 8: standard, first 5-star
  for (let index = 9; index <= 15; index++) push(3)
  push(5, '雷电将军')     // pull 16: first UP (lower bound)
  for (let index = 17; index <= 24; index++) push(3)
  push(5, '琴')           // pull 25: standard
  for (let index = 26; index <= 34; index++) push(3)
  push(5, '芙宁娜')       // pull 35: UP, 35 - 16 = 19 pulls
  for (let index = 36; index <= 41; index++) push(3)
  push(5, '那维莱特')     // pull 42: UP, 42 - 35 = 7 pulls

  const stats = computeStats(records)
  const characterPool = stats.pools.find(pool => pool.key === 'character')
  assert.equal(characterPool.featuredFive, 3)
  assert.equal(characterPool.standardFive, 2)
  assert.equal(characterPool.avgUpPulls, 13)
  assert.equal(characterPool.exactUpCycles, 2)
  assert.equal(characterPool.avgPity5, 8.5)
  assert.equal(characterPool.exactFiveCount, 4)

  const characterFives = stats.fiveHistory.filter(item => item.pool === 'character')
  assert.deepEqual(characterFives.map(item => item.name), ['那维莱特', '芙宁娜', '琴', '雷电将军', '迪卢克'])
  assert.deepEqual(characterFives.map(item => item.pulls), [7, 10, 9, 8, 8])
  assert.deepEqual(characterFives.map(item => item.upPulls), [7, 19, null, 16, null])
  assert.equal(characterFives.find(item => item.name === '雷电将军').upPullsLowerBound, true)
  assert.equal(characterFives.find(item => item.name === '芙宁娜').upPullsLowerBound, false)
  assert.equal(characterFives.find(item => item.name === '那维莱特').upPullsLowerBound, false)
})

test('weapon-event 5-stars are separated into featured UP and standard weapons across localized names', () => {
  for (const [key, aliases] of Object.entries(STANDARD_WEAPON_ALIASES)) {
    for (const name of aliases) {
      assert.equal(classifyWeaponFiveStar({ name, itemType: 'Weapon', time: '2026-09-01 12:00:00' }), 'standard', `${key}: ${name}`)
    }
  }
  assert.equal(classifyWeaponFiveStar({ name: '雾切之回光', itemType: 'Weapon', time: '2026-09-01 12:00:00' }), 'featured')

  // Standard weapons that were rate-up on historical Weapon Event Wishes.
  assert.equal(classifyWeaponFiveStar({ name: '风鹰剑', itemType: 'Weapon', time: '2020-09-28 06:00:00' }), 'featured')
  assert.equal(classifyWeaponFiveStar({ name: '风鹰剑', itemType: 'Weapon', time: '2020-10-18 17:59:59' }), 'featured')
  assert.equal(classifyWeaponFiveStar({ name: '风鹰剑', itemType: 'Weapon', time: '2020-10-18 18:00:00' }), 'standard')
  assert.equal(classifyWeaponFiveStar({ name: "Amos' Bow", itemType: 'Weapon', time: '2021-01-20 12:00:00' }), 'featured')
  assert.equal(classifyWeaponFiveStar({ name: 'Skyward Harp', itemType: 'Weapon', time: '2020-11-20 12:00:00' }), 'featured')
  assert.equal(classifyWeaponFiveStar({ name: '天空之翼', itemType: 'Weapon', time: '2026-09-01 12:00:00' }), 'standard')
  for (const [key, windows] of Object.entries(STANDARD_WEAPON_FEATURED_WINDOWS)) {
    const name = STANDARD_WEAPON_ALIASES[key][0]
    for (const [from, to] of windows) {
      assert.equal(classifyWeaponFiveStar({ name, itemType: 'Weapon', time: from }), 'featured', `${key} from ${from}`)
      assert.equal(classifyWeaponFiveStar({ name, itemType: 'Weapon', time: to }), 'featured', `${key} to ${to}`)
    }
  }
})

test('weapon-event average UP pulls use the distance from the previous UP weapon', () => {
  const records = []
  let id = 0
  const push = (rank, name) => {
    id++
    records.push(record(id, 302, rank, `2026-06-01 10:${String(id).padStart(2, '0')}:00`, name))
  }
  for (let index = 1; index <= 4; index++) push(3)
  push(5, '天空之翼')       // pull 5: standard, first 5-star
  for (let index = 6; index <= 10; index++) push(3)
  push(5, '雾切之回光')     // pull 11: first UP (lower bound)
  for (let index = 12; index <= 16; index++) push(3)
  push(5, '静水流涌之辉')   // pull 17: UP, 17 - 11 = 6 pulls

  const stats = computeStats(records)
  const weaponPool = stats.pools.find(pool => pool.key === 'weapon')
  assert.equal(weaponPool.featuredFive, 2)
  assert.equal(weaponPool.standardFive, 1)
  assert.equal(weaponPool.avgPity5, 6)
  assert.equal(weaponPool.exactFiveCount, 2)
  assert.equal(weaponPool.avgUpPulls, 6)
  assert.equal(weaponPool.exactUpCycles, 1)
  assert.deepEqual(weaponPool.gachaTypes, ['302'])

  const weaponFives = stats.fiveHistory.filter(item => item.pool === 'weapon')
  assert.deepEqual(weaponFives.map(item => item.name), ['静水流涌之辉', '雾切之回光', '天空之翼'])
  assert.deepEqual(weaponFives.map(item => item.group), ['featured', 'featured', 'standard'])
  assert.deepEqual(weaponFives.map(item => item.pulls), [6, 6, 5])
  assert.deepEqual(weaponFives.map(item => item.upPulls), [6, 11, null])
  assert.equal(weaponFives.find(item => item.name === '雾切之回光').upPullsLowerBound, true)
  assert.equal(weaponFives.find(item => item.name === '天空之翼').lowerBound, true)
})
