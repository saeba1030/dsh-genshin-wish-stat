import { createHash, createHmac, randomBytes } from 'node:crypto'
import { STANDARD_WEAPON_ALIASES, STANDARD_WEAPON_FEATURED_WINDOWS } from './weapon-data.js'

export const OFFICIAL_CN_HOST = 'public-operation-hk4e.mihoyo.com'
export const OFFICIAL_OS_HOST = 'public-operation-hk4e-sg.hoyoverse.com'
export const OFFICIAL_API_PATH = '/gacha_info/api/getGachaLog'
export const OFFICIAL_API_HOSTS = new Set([OFFICIAL_CN_HOST, OFFICIAL_OS_HOST])

const OFFICIAL_PAGE_ROOTS = ['mihoyo.com', 'hoyoverse.com']
const WISH_TYPES = ['301', '302', '200', '100', '400', '500']
const REQUIRED_WISH_TYPES = new Set(['301', '302', '200'])

export const POOL_DEFS = [
  { key: 'character', gachaTypes: ['301', '400'], hardPity: 90 },
  { key: 'weapon', gachaTypes: ['302'], hardPity: 80 },
  { key: 'standard', gachaTypes: ['200'], hardPity: 90 },
  // Beginner Wish has a 20-wish limit and no attainable 90-pull 5-star hard pity.
  { key: 'novice', gachaTypes: ['100'], hardPity: null },
  { key: 'chronicled', gachaTypes: ['500'], hardPity: 90 },
]

const STANDARD_CHARACTER_ALIASES = new Map()
function registerStandardCharacter(key, aliases) {
  for (const alias of aliases) {
    STANDARD_CHARACTER_ALIASES.set(normalizeCharacterName(alias), key)
  }
}

function normalizeCharacterName(value) {
  return String(value || '').normalize('NFKC').toLowerCase().replace(/[\s·•・.'’\-_]/g, '')
}

registerStandardCharacter('jean', ['琴', 'Jean', 'ジン', '진', 'Джинн', 'Джин', 'จีน', 'ยีน'])
registerStandardCharacter('diluc', ['迪卢克', '迪盧克', 'Diluc', 'ディルック', '다이루크', 'Дилюк', 'ดีลุก'])
registerStandardCharacter('mona', ['莫娜', 'Mona', 'モナ', '모나', 'Мона', 'โมนา'])
registerStandardCharacter('keqing', ['刻晴', 'Keqing', 'Keching', '각청', 'Кэ Цин', 'เค่อฉิง'])
registerStandardCharacter('qiqi', ['七七', 'Qiqi', '치치', 'Ци Ци', 'ชีชี', 'ฉีฉี'])
registerStandardCharacter('tighnari', ['提纳里', '提納里', 'Tighnari', 'Tignari', 'ティナリ', '타이나리', 'Тигнари', 'ไทก์นารี', 'ทิกนารี'])
registerStandardCharacter('dehya', ['迪希雅', 'Dehya', 'ディシア', '데히야', 'Дэхья', 'เดห์ยา'])
registerStandardCharacter('mizuki', ['梦见月瑞希', '夢見月瑞希', 'Yumemizuki Mizuki', 'Yumemizuki', 'Mizuki', '유메미즈키 미즈키', 'Мидзуки', 'Юмэмидзуки Мидзуки', 'ยูเมะมิซึกิ มิซึกิ', 'ยูเมมิซึกิ มิซึกิ', 'ยูเมมิซึกิ'])

const STANDARD_WEAPON_ALIAS_MAP = new Map()
for (const [key, aliases] of Object.entries(STANDARD_WEAPON_ALIASES)) {
  for (const alias of aliases) STANDARD_WEAPON_ALIAS_MAP.set(normalizeCharacterName(alias), key)
}

// All official announcement and in-game wish-history times use the player's
// own server clock, so these server-local strings compare directly.
// Keqing's "Dancing Lanterns" Event Wish ran 2021-02-17 18:00:00 through
// 2021-03-02 15:59:59 server time.
const KEQING_FEATURED_LOCAL = {
  from: '2021-02-17 18:00:00',
  to: '2021-03-02 15:59:59',
}
// Tighnari, Dehya and Mizuki joined the standard pool in versions 3.1, 3.6
// and 5.5 after their own debut Event Wish. Before those updates a Character
// Event Wish copy of them could only have been their featured UP.
const STANDARD_POOL_SINCE_LOCAL = {
  tighnari: '2022-09-28 00:00:00',
  dehya: '2023-04-12 00:00:00',
  mizuki: '2025-03-26 00:00:00',
}

const DEFAULT_LANG_CN = 'zh-cn'
const DEFAULT_LANG_OS = 'en-us'
const MAX_AUTHKEY_LENGTH = 8192
const MAX_PAGES_PER_TYPE = 1000

/** A failure that is safe to present to the UI. Never put secrets or raw upstream text in a WishError. */
export class WishError extends Error {
  constructor(code, fields = {}) {
    super(code)
    this.name = 'WishError'
    this.code = code
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) this[key] = value
    }
  }
}

export function publicError(error) {
  if (error instanceof WishError) {
    const out = { code: error.code }
    if (Number.isInteger(error.retcode)) out.retcode = error.retcode
    if (Number.isInteger(error.status)) out.status = error.status
    return out
  }
  return { code: 'unknown' }
}

function safeCode(error) {
  if (error instanceof WishError) return error.code
  return error?.code ?? 'unknown'
}

function isOfficialApiHost(hostname) {
  return OFFICIAL_API_HOSTS.has(hostname)
}

function isOfficialPageHost(hostname) {
  return OFFICIAL_PAGE_ROOTS.some(root => hostname === root || hostname.endsWith(`.${root}`))
}

function firstValue(params, names) {
  for (const name of names) {
    const value = params.get(name)
    if (value) return value
  }
  return ''
}

/** Read query parameters from either the URL search or a fragment query. */
function readQuery(url) {
  const params = new URL(url.href).searchParams
  if (!params.has('authkey') && url.hash.includes('?')) {
    const extra = new URLSearchParams(url.hash.slice(url.hash.indexOf('?') + 1))
    for (const [key, value] of extra) {
      if (!params.has(key)) params.set(key, value)
    }
  }
  return params
}

function pickApiHost(hostname, params) {
  if (isOfficialApiHost(hostname)) return hostname
  const gameBiz = (params.get('game_biz') || '').toLowerCase()
  const region = (params.get('region') || '').toLowerCase()
  if (gameBiz === 'hk4e_global' || /^os_/.test(region)) return OFFICIAL_OS_HOST
  if (gameBiz === 'hk4e_cn' || gameBiz === 'hk4e_bilibili' || /^cn_/.test(region)) return OFFICIAL_CN_HOST
  if (gameBiz.startsWith('hk4e_')) return OFFICIAL_CN_HOST
  return ''
}

/**
 * Parse a wish-history page link or an official getGachaLog request link.
 * Only the official API host is ever used for network requests; a page link's
 * hostname is never contacted.
 */
export function parseWishLink(raw) {
  if (typeof raw !== 'string' || raw.trim() === '') {
    throw new WishError('empty-link')
  }
  let text = raw.trim()
  if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'"))) {
    text = text.slice(1, -1).trim()
  }
  if (!/^https:\/\//i.test(text)) {
    const match = /https:\/\/[^\s"'<>]+/i.exec(text)
    if (!match) throw new WishError('invalid-link')
    text = match[0]
  }
  if (text.length > 20000) throw new WishError('invalid-link')

  let url
  try {
    url = new URL(text)
  } catch {
    throw new WishError('invalid-link')
  }
  if (url.protocol !== 'https:') throw new WishError('invalid-link')
  const hostname = url.hostname.toLowerCase()
  const isApi = isOfficialApiHost(hostname)
  if (!isApi && !isOfficialPageHost(hostname)) throw new WishError('non-official-link')

  const params = readQuery(url)
  const authkey = params.get('authkey') || ''
  if (!authkey || authkey.length > MAX_AUTHKEY_LENGTH || /[\u0000-\u001f\u007f]/.test(authkey)) {
    throw new WishError('missing-authkey')
  }
  const apiHost = pickApiHost(hostname, params)
  if (!apiHost) throw new WishError('unknown-region')

  const authkeyVer = firstValue(params, ['authkey_ver']) || '1'
  const signType = firstValue(params, ['sign_type']) || '2'
  const authAppId = firstValue(params, ['auth_appid']) || 'webview_gacha'
  const region = firstValue(params, ['region'])
  const explicitBiz = (firstValue(params, ['game_biz']) || '').toLowerCase()
  const gameBiz = explicitBiz || (apiHost === OFFICIAL_OS_HOST ? 'hk4e_global' : 'hk4e_cn')
  const lang = firstValue(params, ['lang']) || (apiHost === OFFICIAL_OS_HOST ? DEFAULT_LANG_OS : DEFAULT_LANG_CN)

  for (const value of [authkeyVer, signType, authAppId, region, lang]) {
    if (value.length > 128 || /[\u0000-\u001f\u007f]/.test(value)) throw new WishError('invalid-link')
  }
  if (gameBiz.length > 128 || /[\u0000-\u001f\u007f]/.test(gameBiz)) throw new WishError('invalid-link')

  return {
    v: 1,
    apiHost,
    authkey,
    authkeyVer,
    signType,
    authAppId,
    region,
    gameBiz,
    lang,
    isCn: apiHost === OFFICIAL_CN_HOST,
  }
}

/** Build the only outbound URL shape this plugin uses. */
export function buildOfficialApiUrl(credential, gachaType, page = 1, size = 20, endId = '0') {
  if (!credential || !OFFICIAL_API_HOSTS.has(credential.apiHost)) throw new WishError('invalid-credential')
  const url = new URL(`https://${credential.apiHost}${OFFICIAL_API_PATH}`)
  const params = url.searchParams
  params.set('authkey_ver', String(credential.authkeyVer || '1'))
  params.set('sign_type', String(credential.signType || '2'))
  params.set('auth_appid', String(credential.authAppId || 'webview_gacha'))
  params.set('authkey', String(credential.authkey))
  params.set('lang', String(credential.lang || (credential.apiHost === OFFICIAL_OS_HOST ? DEFAULT_LANG_OS : DEFAULT_LANG_CN)))
  if (credential.region) params.set('region', String(credential.region))
  if (credential.gameBiz) params.set('game_biz', String(credential.gameBiz))
  params.set('gacha_type', String(gachaType))
  params.set('page', String(page))
  params.set('size', String(size))
  params.set('end_id', String(endId))
  return url
}

function mapRetcode(retcode) {
  if (retcode === -100 || retcode === -101) return new WishError('auth-invalid', { retcode })
  if (retcode === -110) return new WishError('rate-limited', { retcode })
  return new WishError('official-error', { retcode })
}

export async function fetchWishPage(credential, gachaType, options = {}) {
  const {
    page = 1,
    size = 20,
    endId = '0',
    fetchImpl = globalThis.fetch,
    signal,
    timeoutMs = 20000,
  } = options
  const url = buildOfficialApiUrl(credential, gachaType, page, size, endId)
  const timeoutSignal = AbortSignal.timeout(timeoutMs)
  const requestSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal
  let response
  try {
    response = await fetchImpl(url.href, {
      method: 'GET',
      redirect: 'error',
      signal: requestSignal,
      headers: {
        accept: 'application/json',
        'user-agent': 'Mozilla/5.0 dsh-genshin-wish-stats/0.1.0',
      },
    })
  } catch (error) {
    if (signal?.aborted) throw new WishError('aborted')
    if (error?.name === 'TimeoutError' || timeoutSignal.aborted) throw new WishError('timeout')
    throw new WishError('network-error')
  }
  if (!response.ok) throw new WishError('http-error', { status: response.status })

  let payload
  try {
    payload = JSON.parse(await response.text())
  } catch {
    throw new WishError('invalid-response')
  }
  if (!payload || typeof payload !== 'object' || typeof payload.retcode !== 'number') {
    throw new WishError('invalid-response')
  }
  if (payload.retcode !== 0) throw mapRetcode(payload.retcode)
  const list = payload.data && Array.isArray(payload.data.list) ? payload.data.list : null
  if (!list) throw new WishError('invalid-response')
  return list
}

function normalizeRow(row, fallbackType) {
  if (!row || typeof row !== 'object') return null
  const id = row.id === undefined || row.id === null ? '' : String(row.id).trim()
  const name = typeof row.name === 'string' ? row.name.trim() : ''
  const time = typeof row.time === 'string' ? row.time.trim() : ''
  const gachaTypeValue = row.gacha_type ?? row.gachaType
  const gachaType = gachaTypeValue === undefined || gachaTypeValue === null ? String(fallbackType) : String(gachaTypeValue)
  const rank = Number(row.rank_type ?? row.rank)
  const itemTypeValue = row.item_type ?? row.itemType
  if (!id || id.length > 64 || !name || name.length > 200 || !time || time.length > 32) return null
  if (!Number.isInteger(rank) || rank < 1 || rank > 5) return null
  return {
    id,
    gachaType: gachaType.slice(0, 8),
    name,
    itemType: typeof itemTypeValue === 'string' ? itemTypeValue.slice(0, 32) : '',
    rank,
    time,
  }
}

function compareId(a, b) {
  if (a.length !== b.length) return a.length < b.length ? -1 : 1
  if (a === b) return 0
  return a < b ? -1 : 1
}

export function compareRecordsAsc(a, b) {
  if (a.time !== b.time) return a.time < b.time ? -1 : 1
  return compareId(String(a.id), String(b.id))
}

export function compareRecordsDesc(a, b) {
  return -compareRecordsAsc(a, b)
}

function abortableSleep(ms, signal) {
  if (!(ms > 0)) return Promise.resolve()
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new WishError('aborted'))
      return
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      clearTimeout(timer)
      reject(new WishError('aborted'))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

/**
 * Fetch every currently supported wish type from the official endpoint.
 * Pagination is cursor-based (end_id); rows are deduplicated by official id.
 */
export async function fetchAllWishes(options = {}) {
  const {
    credential,
    fetchImpl = globalThis.fetch,
    signal,
    delayMs = 900,
    maxPages = MAX_PAGES_PER_TYPE,
    timeoutMs = 20000,
    retryRateLimit = 2,
    rateLimitDelayMs = 60000,
    sleep = abortableSleep,
    onProgress = () => {},
  } = options
  if (!credential || !OFFICIAL_API_HOSTS.has(credential.apiHost) || !credential.authkey) {
    throw new WishError('invalid-credential')
  }
  const warnings = []
  let requestCount = 0
  let fetched = 0
  let region = credential.region || ''
  const uidCounts = new Map()
  const seen = new Set()
  const records = []

  const requestWithRetry = async (gachaType, page, endId, size, progressBase) => {
    for (let attempt = 0; ; attempt++) {
      if (requestCount > 0 && delayMs > 0) await sleep(delayMs, signal)
      requestCount++
      try {
        return await fetchWishPage(credential, gachaType, { page, size, endId, fetchImpl, signal, timeoutMs })
      } catch (error) {
        if (error instanceof WishError && error.code === 'rate-limited' && attempt < retryRateLimit) {
          onProgress({
            ...progressBase,
            phase: 'rate-limited',
            retryInSeconds: Math.ceil(rateLimitDelayMs / 1000),
            retryAttempt: attempt + 1,
          })
          await sleep(rateLimitDelayMs, signal)
          onProgress({ ...progressBase, phase: 'fetching' })
          continue
        }
        throw error
      }
    }
  }

  onProgress({ phase: 'starting', doneTypes: 0, totalTypes: WISH_TYPES.length, fetched: 0 })
  for (let typeIndex = 0; typeIndex < WISH_TYPES.length; typeIndex++) {
    const gachaType = WISH_TYPES[typeIndex]
    const required = REQUIRED_WISH_TYPES.has(gachaType)
    let endId = '0'
    let page = 1
    let failedOptional = false
    for (; page <= maxPages; page++) {
      onProgress({
        phase: 'fetching',
        gachaType,
        doneTypes: typeIndex,
        totalTypes: WISH_TYPES.length,
        page,
        fetched,
      })
      let list
      try {
        list = await requestWithRetry(gachaType, page, endId, 20, {
          gachaType,
          doneTypes: typeIndex,
          totalTypes: WISH_TYPES.length,
          page,
          fetched,
        })
      } catch (error) {
        if (error instanceof WishError && error.code === 'aborted') throw error
        if (!required && error instanceof WishError && !['auth-invalid', 'rate-limited', 'timeout'].includes(error.code)) {
          warnings.push({ code: 'type-unavailable', gachaType, detail: publicError(error) })
          failedOptional = true
          break
        }
        throw error
      }
      if (!list.length) break
      for (const raw of list) {
        if (raw && raw.uid !== undefined && raw.uid !== null) {
          const uid = String(raw.uid)
          uidCounts.set(uid, (uidCounts.get(uid) || 0) + 1)
        }
        if (raw && typeof raw.region === 'string' && !region) region = raw.region
        const row = normalizeRow(raw, gachaType)
        if (!row) {
          warnings.push({ code: 'invalid-row', gachaType })
          continue
        }
        if (seen.has(row.id)) continue
        seen.add(row.id)
        records.push(row)
        fetched++
      }
      const lastRaw = list[list.length - 1]
      const nextEndId = lastRaw && lastRaw.id !== undefined && lastRaw.id !== null ? String(lastRaw.id) : ''
      // A duplicate page can still be followed by new records for a different
      // wish type, so only an empty page or a repeated cursor ends pagination.
      if (!nextEndId || nextEndId === endId) break
      endId = nextEndId
      if (page === maxPages) {
        warnings.push({ code: 'page-limit', gachaType, maxPages })
      }
    }
    if (failedOptional) {
      onProgress({
        phase: 'type-done',
        gachaType,
        doneTypes: typeIndex + 1,
        totalTypes: WISH_TYPES.length,
        fetched,
      })
      continue
    }
    onProgress({
      phase: 'type-done',
      gachaType,
      doneTypes: typeIndex + 1,
      totalTypes: WISH_TYPES.length,
      fetched,
    })
  }

  let uid = ''
  let uidBest = -1
  for (const [candidate, count] of uidCounts) {
    if (count > uidBest) {
      uid = candidate
      uidBest = count
    }
  }
  records.sort(compareRecordsAsc)
  onProgress({ phase: 'finishing', doneTypes: WISH_TYPES.length, totalTypes: WISH_TYPES.length, fetched })
  return { records, uid, region, gameBiz: credential.gameBiz || '', warnings }
}

/** A small official call that only checks whether the captured link is still usable. */
export async function validateCredential(credential, options = {}) {
  const {
    fetchImpl = globalThis.fetch,
    signal,
    timeoutMs = 20000,
    retryRateLimit = 1,
    rateLimitDelayMs = 60000,
    sleep = abortableSleep,
  } = options
  for (let attempt = 0; ; attempt++) {
    try {
      await fetchWishPage(credential, '301', { page: 1, size: 1, endId: '0', fetchImpl, signal, timeoutMs })
      return true
    } catch (error) {
      if (error instanceof WishError && error.code === 'rate-limited' && attempt < retryRateLimit) {
        await sleep(rateLimitDelayMs, signal)
        continue
      }
      throw error
    }
  }
}

export function maskUid(uid) {
  const value = uid === undefined || uid === null ? '' : String(uid).replace(/\s+/g, '')
  if (!value) return '••••'
  const tail = value.slice(-4)
  return `••••${tail}`
}

function normalizeWishTime(time) {
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(String(time || ''))
  if (!match) return ''
  return `${match[1]}-${match[2]}-${match[3]} ${match[4]}:${match[5]}:${match[6] || '00'}`
}

/**
 * Classify a 5-star pulled on Character Event Wish (301/400).
 * A non-standard character can only be the featured UP of that wish; standard
 * characters are grouped separately except during their own debut Event Wish.
 * Character Event Wish only awards characters as 5-star items, so item_type
 * localization is not used for this decision.
 */
export function classifyCharacterFiveStar(record) {
  const key = STANDARD_CHARACTER_ALIASES.get(normalizeCharacterName(record?.name))
  if (!key) return 'featured'
  const time = normalizeWishTime(record?.time)
  if (!time) return 'standard'
  if (key === 'keqing') {
    return time >= KEQING_FEATURED_LOCAL.from && time <= KEQING_FEATURED_LOCAL.to ? 'featured' : 'standard'
  }
  const standardSince = STANDARD_POOL_SINCE_LOCAL[key]
  if (standardSince !== undefined) return time < standardSince ? 'featured' : 'standard'
  return 'standard'
}

/**
 * Classify a 5-star pulled on Weapon Event Wish (302).
 * Non-standard weapons can only be the featured UP weapons. A standard-pool
 * weapon is classified as featured only during the banner periods in which it
 * was actually one of the rate-up weapons; otherwise it is a standard result.
 */
export function classifyWeaponFiveStar(record) {
  const key = STANDARD_WEAPON_ALIAS_MAP.get(normalizeCharacterName(record?.name))
  if (!key) return 'featured'
  const time = normalizeWishTime(record?.time)
  if (!time) return 'standard'
  const windows = STANDARD_WEAPON_FEATURED_WINDOWS[key] || []
  return windows.some(window => time >= window[0] && time <= window[1]) ? 'featured' : 'standard'
}

/**
 * A keyed fingerprint for matching an account across syncs. It is never sent
 * to the Client or embedded in the public status view. The key lives in DSH's
 * local credential store, so the archive alone cannot be used to enumerate
 * the low-entropy numeric UID.
 */
export function accountFingerprint({ uid, region, gameBiz }, secret) {
  if (typeof secret !== 'string' || secret.length < 16) {
    throw new TypeError('account fingerprint secret is missing')
  }
  // Length-prefix each component so separators inside a region value cannot
  // make two different identities share the same input bytes.
  const material = [gameBiz || '', region || '', uid || 'unknown']
    .map(part => `${part.length}:${part}`)
    .join('|')
  return createHmac('sha256', secret).update(material).digest('hex').slice(0, 32)
}

export function createAccountId() {
  return `acct_${randomBytes(12).toString('hex')}`
}

/** The deterministic id written by the pre-release v1 archive format; used only to migrate its records. */
export function legacyAccountId({ uid, region, gameBiz }) {
  const material = [gameBiz || '', region || '', uid || 'unknown'].join('|')
  return `acct_${createHash('sha256').update(material).digest('hex').slice(0, 24)}`
}

export function createEmptyArchive() {
  return { version: 2, accounts: {}, activeAccountId: null }
}

function sanitizedAccount(value, id, fingerprint, legacyMatch) {
  const byId = new Map()
  for (const rawRecord of value.records) {
    const row = normalizeRow(rawRecord, rawRecord?.gachaType)
    if (row) byId.set(row.id, { ...byId.get(row.id), ...row })
  }
  const account = {
    id,
    fingerprint,
    uidMasked: typeof value.uidMasked === 'string' ? value.uidMasked : '••••',
    region: typeof value.region === 'string' ? value.region : '',
    gameBiz: typeof value.gameBiz === 'string' ? value.gameBiz : '',
    records: [...byId.values()].sort(compareRecordsAsc),
    firstSyncedAt: typeof value.firstSyncedAt === 'string' ? value.firstSyncedAt : null,
    lastSyncedAt: typeof value.lastSyncedAt === 'string' ? value.lastSyncedAt : null,
    lastRun: value.lastRun && typeof value.lastRun === 'object' ? value.lastRun : null,
  }
  if (legacyMatch) account.legacyMatch = legacyMatch
  return account
}

export function sanitizeArchive(raw) {
  const archive = createEmptyArchive()
  if (!raw || typeof raw !== 'object' || !raw.accounts || typeof raw.accounts !== 'object') {
    return archive
  }
  if (raw.version === 1) {
    // Preserve the pre-release format: give every legacy account an opaque
    // public id and keep its old deterministic id only as a temporary match
    // token. The token is removed as soon as the next successful sync proves
    // which new-style account it corresponds to.
    const idMap = new Map()
    for (const [oldId, value] of Object.entries(raw.accounts)) {
      if (!/^acct_[0-9a-f]{24}$/.test(oldId) || !value || typeof value !== 'object' || !Array.isArray(value.records)) continue
      let id = createAccountId()
      while (archive.accounts[id]) id = createAccountId()
      archive.accounts[id] = sanitizedAccount(value, id, null, oldId)
      idMap.set(oldId, id)
    }
    const mappedActive = typeof raw.activeAccountId === 'string' ? idMap.get(raw.activeAccountId) : undefined
    archive.activeAccountId = mappedActive || Object.keys(archive.accounts).sort()[0] || null
    return archive
  }
  if (raw.version !== 2) return archive
  for (const [key, value] of Object.entries(raw.accounts)) {
    if (!/^acct_[0-9a-f]{24}$/.test(key) || !value || typeof value !== 'object' || !Array.isArray(value.records)) continue
    const hasFingerprint = typeof value.fingerprint === 'string' && /^[0-9a-f]{32}$/.test(value.fingerprint)
    const legacyMatch = value.fingerprint === null && typeof value.legacyMatch === 'string'
      && /^acct_[0-9a-f]{24}$/.test(value.legacyMatch) ? value.legacyMatch : null
    if (!hasFingerprint && !legacyMatch) continue
    archive.accounts[key] = sanitizedAccount(value, key, hasFingerprint ? value.fingerprint : null, legacyMatch)
  }
  if (typeof raw.activeAccountId === 'string' && archive.accounts[raw.activeAccountId]) {
    archive.activeAccountId = raw.activeAccountId
  } else {
    const first = Object.keys(archive.accounts).sort()[0]
    archive.activeAccountId = first || null
  }
  return archive
}

export function mergeOfficialFetch(archive, fetched, options = {}) {
  const {
    secret,
    nowIso = new Date().toISOString(),
    createId = createAccountId,
  } = options
  if (typeof secret !== 'string' || secret.length < 16) {
    throw new TypeError('account fingerprint secret is missing')
  }
  const next = structuredClone(archive)
  const identity = {
    uidMasked: maskUid(fetched.uid),
    region: fetched.region || '',
    gameBiz: fetched.gameBiz || '',
  }
  const fingerprint = accountFingerprint({
    uid: fetched.uid,
    region: fetched.region,
    gameBiz: fetched.gameBiz,
  }, secret)
  let existing = Object.values(next.accounts).find(account => account.fingerprint === fingerprint)
  if (!existing && fetched.uid) {
    const oldId = legacyAccountId({ uid: fetched.uid, region: fetched.region, gameBiz: fetched.gameBiz })
    existing = Object.values(next.accounts).find(account => account.legacyMatch === oldId)
  }
  const accountId = existing?.id || createId()
  const base = existing || {
    id: accountId,
    fingerprint,
    uidMasked: identity.uidMasked,
    region: identity.region,
    gameBiz: identity.gameBiz,
    records: [],
    firstSyncedAt: nowIso,
    lastSyncedAt: null,
    lastRun: null,
  }
  const byId = new Map(base.records.map(record => [String(record.id), record]))
  let added = 0
  for (const record of fetched.records || []) {
    const row = normalizeRow(record, record?.gachaType)
    if (!row) continue
    if (!byId.has(row.id)) {
      byId.set(row.id, row)
      added++
    }
  }
  const merged = {
    ...base,
    fingerprint,
    uidMasked: identity.uidMasked !== '••••' ? identity.uidMasked : base.uidMasked,
    region: identity.region || base.region,
    gameBiz: identity.gameBiz || base.gameBiz,
    records: [...byId.values()].sort(compareRecordsAsc),
    lastSyncedAt: nowIso,
    lastRun: {
      added,
      fetched: fetched.records?.length || 0,
      total: byId.size,
      warnings: Array.isArray(fetched.warnings) ? fetched.warnings.slice(0, 20) : [],
      syncedAt: nowIso,
    },
  }
  delete merged.legacyMatch
  next.accounts[accountId] = merged
  next.activeAccountId = accountId
  return { archive: next, accountId, added, total: merged.records.length }
}

function findPoolDef(gachaType) {
  return POOL_DEFS.find(def => def.gachaTypes.includes(String(gachaType)))
}

function poolKeyFor(gachaType) {
  const def = findPoolDef(gachaType)
  return def ? def.key : 'other'
}

function computeMonths(sortedRecords) {
  const counts = new Map()
  for (const record of sortedRecords) {
    const month = /^(\d{4}-\d{2})/.exec(record.time)?.[1]
    if (!month) continue
    const entry = counts.get(month) || { month, total: 0, five: 0 }
    entry.total++
    if (record.rank === 5) entry.five++
    counts.set(month, entry)
  }
  const months = [...counts.keys()].sort()
  if (!months.length) return []
  const shiftMonth = (ym, delta) => {
    const [year, month] = ym.split('-').map(Number)
    const date = new Date(Date.UTC(year, month - 1 + delta, 1))
    return `${String(date.getUTCFullYear()).padStart(4, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
  }
  const latest = months[months.length - 1]
  return Array.from({ length: 12 }, (_, index) => shiftMonth(latest, index - 11))
    .map(month => counts.get(month) || { month, total: 0, five: 0 })
}

function computePool(records, def) {
  let five = 0
  let four = 0
  let three = 0
  let other = 0
  let sinceFive = 0
  let sinceFourPlus = 0
  let seenFive = false
  let seenFourPlus = false
  let lastFourPlus = null
  const fives = []
  let pullCounter = 0
  for (const record of records) {
    pullCounter++
    const rank = Number(record.rank)
    if (rank === 5) {
      five++
      let group = null
      if (def.key === 'character') group = classifyCharacterFiveStar(record)
      else if (def.key === 'weapon') group = classifyWeaponFiveStar(record)
      fives.push({
        id: record.id,
        name: record.name,
        itemType: record.itemType || '',
        time: record.time,
        pools: [def.key],
        pulls: sinceFive + 1,
        lowerBound: !seenFive,
        group,
        position: pullCounter,
      })
      seenFive = true
      sinceFive = 0
      sinceFourPlus = 0
      seenFourPlus = true
      lastFourPlus = record
    } else if (rank === 4) {
      four++
      sinceFive++
      sinceFourPlus = 0
      seenFourPlus = true
      lastFourPlus = record
    } else {
      if (rank === 3) three++
      else other++
      sinceFive++
      sinceFourPlus++
    }
  }
  const exactFives = fives.filter(item => !item.lowerBound)
  const avgPity5 = exactFives.length
    ? Number((exactFives.reduce((sum, item) => sum + item.pulls, 0) / exactFives.length).toFixed(2))
    : null
  const exactUpPulls = []
  let previousUp = null
  for (const item of fives) {
    if (item.group !== 'featured') {
      item.upPulls = null
      item.upPullsLowerBound = false
      continue
    }
    if (previousUp) {
      item.upPulls = item.position - previousUp.position
      item.upPullsLowerBound = false
      exactUpPulls.push(item.upPulls)
    } else {
      // No previous UP is available in the archive: the pulls since the start
      // of available history are only a lower bound and are excluded from the
      // average, just like the first 5-star interval.
      item.upPulls = item.position
      item.upPullsLowerBound = true
    }
    previousUp = item
  }
  for (const item of fives) delete item.position
  const avgUpPulls = exactUpPulls.length
    ? Number((exactUpPulls.reduce((sum, pulls) => sum + pulls, 0) / exactUpPulls.length).toFixed(2))
    : null
  const splitGroups = def.key === 'character' || def.key === 'weapon' ? {
    featuredFive: fives.filter(item => item.group === 'featured').length,
    standardFive: fives.filter(item => item.group === 'standard').length,
    avgUpPulls,
    exactUpCycles: exactUpPulls.length,
  } : {}
  return {
    key: def.key,
    gachaTypes: [...def.gachaTypes],
    hardPity: def.hardPity,
    total: records.length,
    five,
    four,
    three,
    other,
    fiveRate: records.length ? five / records.length : 0,
    fourRate: records.length ? four / records.length : 0,
    pity5: sinceFive,
    pity4: sinceFourPlus,
    pity5LowerBound: !seenFive,
    pity4LowerBound: !seenFourPlus,
    lastFive: fives.length ? fives[fives.length - 1] : null,
    lastFourPlus: lastFourPlus ? {
      name: lastFourPlus.name,
      rank: lastFourPlus.rank,
      time: lastFourPlus.time,
    } : null,
    fives,
    exactFiveCount: exactFives.length,
    avgPity5,
    ...splitGroups,
    firstTime: records.length ? records[0].time : null,
    lastTime: records.length ? records[records.length - 1].time : null,
  }
}

export function computeStats(rawRecords) {
  const byId = new Map()
  for (const raw of rawRecords || []) {
    const row = normalizeRow(raw, raw?.gachaType)
    if (row) byId.set(row.id, row)
  }
  const records = [...byId.values()].sort(compareRecordsAsc)
  const bucketsByPool = new Map([
    ...POOL_DEFS.map(def => [def.key, []]),
    ['other', []],
  ])
  for (const record of records) {
    const key = poolKeyFor(record.gachaType)
    bucketsByPool.get(key).push(record)
  }
  const pools = []
  for (const def of POOL_DEFS) {
    const poolRecords = bucketsByPool.get(def.key)
    if (!poolRecords.length) continue
    pools.push(computePool(poolRecords, def))
  }
  if (bucketsByPool.get('other').length) {
    const otherTypes = [...new Set(bucketsByPool.get('other').map(record => record.gachaType))]
    pools.push(computePool(bucketsByPool.get('other'), {
      key: 'other',
      gachaTypes: otherTypes,
      hardPity: null,
    }))
  }
  const five = records.filter(record => record.rank === 5).length
  const four = records.filter(record => record.rank === 4).length
  const three = records.filter(record => record.rank === 3).length

  const allFives = []
  const fiveHistory = []
  for (const pool of pools) {
    for (const item of pool.fives) {
      if (!item.lowerBound) allFives.push(item.pulls)
      fiveHistory.push({ ...item, pool: pool.key })
    }
  }
  fiveHistory.sort(compareRecordsDesc)
  const ranges = []
  for (let from = 1; from <= 90; from += 10) {
    const to = from + 9
    ranges.push({
      from,
      to,
      count: allFives.filter(pulls => pulls >= from && pulls <= to).length,
    })
  }
  const total = records.length
  const avgPity5 = allFives.length
    ? Number((allFives.reduce((sum, pulls) => sum + pulls, 0) / allFives.length).toFixed(2))
    : null
  const poolSummaries = pools.map(({ fives, ...summary }) => summary)

  return {
    overall: {
      total,
      five,
      four,
      three,
      fiveRate: total ? five / total : 0,
      fourRate: total ? four / total : 0,
      avgPity5,
      exactFiveIntervals: allFives.length,
    },
    pools: poolSummaries,
    fiveHistory,
    recent: records.slice(-50).reverse().map(record => ({
      ...record,
      pool: poolKeyFor(record.gachaType),
    })),
    pityBuckets: ranges,
    monthly: computeMonths(records),
    firstTime: records.length ? records[0].time : null,
    lastTime: records.length ? records[records.length - 1].time : null,
    totalRecords: total,
  }
}

/** A fully local preview dataset. It is never presented as official account data. */
export function buildDemoRecords() {
  const records = []
  const fiveWeapons = new Set(['天空之翼', '雾切之回光', '松籁响起之时', '若水', '静水流涌之辉', '万世流涌大典'])
  const namesByRank = {
    5: ['芙宁娜', '那维莱特', '静水流涌之辉', '莫娜', '魈'],
    4: ['夏洛蒂', '罗莎莉亚', '行秋', '班尼特', '香菱', '菲谢尔', '砂糖', '诺艾尔', '西风猎弓', '祭礼剑'],
    3: ['黎明神剑', '飞天御剑', '沐浴龙血的剑', '以理服人', '翡玉法球', '弹弓', '神射手之誓', '魔导绪论', '学徒笔记', '鸦羽弓'],
  }
  const fiveNamesByPool = {
    character: ['芙宁娜', '迪卢克', '那维莱特', '琴', '雷电将军', '提纳里'],
    weapon: ['天空之翼', '静水流涌之辉', '雾切之回光'],
    standard: ['莫娜', '迪卢克', '琴'],
    chronicled: ['魈', '甘雨', '胡桃'],
    other: ['芙宁娜'],
  }
  let seed = 20261123
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 0x100000000
  }
  const start = Date.UTC(2026, 0, 12, 12, 0, 0)
  let cursor = start
  let serial = 1
  const fiveCursors = new Map()
  const add = (gachaType, rank, nameList) => {
    // Roughly two pulls every day keeps the sample spread across the monthly chart.
    cursor += 10.8 * 60 * 60 * 1000 + Math.floor(random() * 4) * 60 * 60 * 1000
    const list = nameList || namesByRank[rank]
    const name = list[Math.floor(random() * list.length)]
    const date = new Date(cursor)
    const pad = value => String(value).padStart(2, '0')
    records.push({
      id: String(9000000000000000000n + BigInt(serial++)),
      gachaType: String(gachaType),
      name,
      itemType: fiveWeapons.has(name) || rank === 3 || name.includes('弓') || name.includes('剑') ? 'Weapon' : 'Character',
      rank,
      time: `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`,
    })
  }
  const addPool = (gachaType, plan, poolKey) => {
    for (let pull = 0; pull < plan.length; pull++) {
      const rank = plan[pull]
      if (rank !== 5) {
        add(gachaType, rank)
        continue
      }
      const names = fiveNamesByPool[poolKey] || namesByRank[5]
      const index = fiveCursors.get(poolKey) || 0
      fiveCursors.set(poolKey, index + 1)
      add(gachaType, rank, [names[index % names.length]])
    }
  }
  const makePlan = (length, fivePositions) => {
    const plan = Array(length).fill(3)
    for (const position of fivePositions) {
      if (position > 0 && position <= length) plan[position - 1] = 5
    }
    let sinceFour = 0
    for (let index = 0; index < plan.length; index++) {
      if (plan[index] === 5) {
        sinceFour = 0
      } else if (plan[index] === 4) {
        sinceFour = 0
      } else {
        sinceFour++
        if (sinceFour >= 9) {
          plan[index] = 4
          sinceFour = 0
        }
      }
    }
    return plan
  }
  addPool('301', makePlan(146, [76, 142]), 'character')
  addPool('400', makePlan(38, [31]), 'character')
  addPool('301', makePlan(74, [68]), 'character')
  addPool('302', makePlan(72, [61]), 'weapon')
  addPool('302', makePlan(80, [18, 73]), 'weapon')
  addPool('200', makePlan(56, [49]), 'standard')
  addPool('200', makePlan(77, [16, 70]), 'standard')
  addPool('100', makePlan(20, []), 'novice')
  addPool('500', makePlan(33, [27]), 'chronicled')
  addPool('500', makePlan(70, [8, 69]), 'chronicled')
  return records
}
