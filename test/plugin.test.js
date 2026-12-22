import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../index.js'

const PAGE_LINK = 'https://webstatic.mihoyo.com/hk4e/event/e20190909gacha-v2/index.html?authkey_ver=1&sign_type=2&auth_appid=webview_gacha&authkey=very-secret-authkey&game_biz=hk4e_cn&region=cn_gf01&lang=zh-cn#/record'
const API_PREFIX = '/genshin-wish-stats/api'

function makeRows(uid = '800001234') {
  return [
    { id: '9004', uid, gacha_type: '301', name: '芙宁娜', item_type: 'Character', rank_type: '5', time: '2026-03-04 12:00:00' },
    { id: '9003', uid, gacha_type: '301', name: '行秋', item_type: 'Character', rank_type: '4', time: '2026-03-03 12:00:00' },
    { id: '9002', uid, gacha_type: '301', name: '黎明神剑', item_type: 'Weapon', rank_type: '3', time: '2026-03-02 12:00:00' },
    { id: '9001', uid, gacha_type: '301', name: '班尼特', item_type: 'Character', rank_type: '4', time: '2026-03-01 12:00:00' },
  ]
}

function fakeResponse() {
  let status = 200
  let headers = {}
  let payload = ''
  let finished = false
  return {
    get finished() { return finished },
    get status() { return status },
    get headers() { return headers },
    get data() { return payload ? JSON.parse(payload) : null },
    get raw() { return payload },
    writeHead(nextStatus, nextHeaders) {
      status = nextStatus
      headers = nextHeaders || {}
      return this
    },
    end(chunk) {
      if (chunk !== undefined) payload += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk)
      finished = true
      return this
    },
  }
}

function fakeRequest(method, action, { headers = {}, body } = {}) {
  const chunks = body === undefined ? [] : [Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))]
  return {
    method,
    url: `${API_PREFIX}/${action}`,
    headers,
    async *[Symbol.asyncIterator]() {
      for (const chunk of chunks) yield chunk
    },
  }
}

function createHarness({ dataDir, credentials }) {
  const disposers = []
  const state = { route: null }
  const ctx = {
    effect(effect) {
      const cleanup = effect()
      if (typeof cleanup === 'function') disposers.push(cleanup)
    },
    webServer: {
      register(route) {
        state.route = route
        return () => { if (state.route === route) state.route = null }
      },
    },
    credentials,
  }
  apply(ctx, { dataDir, requestDelayMs: 0, rateLimitDelayMs: 1000 })
  assert.ok(state.route)
  assert.equal(state.route.kind, 'prefix')
  assert.equal(state.route.path, API_PREFIX)
  assert.equal(state.route.auth, 'required')
  return {
    async call(method, action, options) {
      const response = fakeResponse()
      await state.route.handler(fakeRequest(method, action, options), response)
      return response
    },
    dispose() {
      for (const cleanup of disposers.splice(0).reverse()) cleanup()
    },
  }
}

function createCredentialStore() {
  const records = new Map()
  return {
    get record() { return records.get('genshin-wish-stats/link') },
    get identityRecord() { return records.get('genshin-wish-stats/identity') },
    async readRecord(key) {
      return records.has(key) ? structuredClone(records.get(key)) : undefined
    },
    async modifyRecord(key, mutate) {
      const current = records.get(key)
      const next = await mutate(current ? structuredClone(current) : undefined)
      if (next !== undefined) records.set(key, structuredClone(next))
      return records.has(key) ? structuredClone(records.get(key)) : undefined
    },
    async deleteRecord(key) {
      records.delete(key)
    },
  }
}

async function waitForState(harness, predicate, timeoutMs = 3000) {
  const started = Date.now()
  let last
  while (Date.now() - started < timeoutMs) {
    const response = await harness.call('GET', 'state')
    assert.equal(response.status, 200)
    last = response.data
    if (predicate(last)) return last
    await new Promise(resolve => setTimeout(resolve, 10))
  }
  throw new Error(`state condition timed out: ${JSON.stringify(last)}`)
}

test('host routes: CSRF, official-link validation, sync, persistence, and secret redaction', async () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'gws-plugin-test-'))
  const credentials = createCredentialStore()
  const harness = createHarness({ dataDir, credentials })
  const originalFetch = globalThis.fetch
  let fetchMode = 'invalid'
  let fetchCalls = []
  let holdFetch = null
  globalThis.fetch = async input => {
    const url = new URL(input)
    fetchCalls.push(url)
    assert.ok(['public-operation-hk4e.mihoyo.com', 'public-operation-hk4e-sg.hoyoverse.com'].includes(url.hostname))
    assert.equal(url.pathname, '/gacha_info/api/getGachaLog')
    if (holdFetch) await holdFetch
    if (fetchMode === 'invalid') {
      return new Response(JSON.stringify({ retcode: -100, message: 'authkey error', data: null }), { status: 200 })
    }
    const rows = makeRows(fetchMode === 'other' ? '800009999' : '800001234')
    const size = url.searchParams.get('size')
    const type = url.searchParams.get('gacha_type')
    const endId = url.searchParams.get('end_id')
    if (type !== '301') return new Response(JSON.stringify({ retcode: 0, message: 'OK', data: { list: [] } }), { status: 200 })
    if (size === '1') return new Response(JSON.stringify({ retcode: 0, message: 'OK', data: { list: rows.slice(0, 1) } }), { status: 200 })
    let list
    if (endId === '0') list = [rows[0], rows[1]]
    else if (endId === rows[1].id) list = [rows[2]]
    else if (endId === rows[2].id) list = [rows[3]]
    else list = []
    return new Response(JSON.stringify({ retcode: 0, message: 'OK', data: { list } }), { status: 200 })
  }
  try {
    const empty = await harness.call('GET', 'state')
    assert.equal(empty.status, 200)
    assert.equal(empty.data.ok, true)
    assert.equal(empty.data.credentialConfigured, false)
    assert.equal(empty.data.active, null)
    assert.match(empty.data.csrfToken, /^[0-9a-f]{48}$/)
    assert.equal(empty.headers['cache-control'], 'no-store')
    const token = empty.data.csrfToken

    const demo = await harness.call('GET', 'demo')
    assert.equal(demo.status, 200)
    assert.equal(demo.data.demo, true)
    assert.equal(demo.data.active.stats.totalRecords, 666)

    const iconManifest = await harness.call('GET', 'icons')
    assert.equal(iconManifest.status, 200)
    assert.ok(Object.keys(iconManifest.data.icons).length >= 1400)
    assert.equal(iconManifest.data.icons.furina, 'c_furina.webp')
    const furinaIcon = await harness.call('GET', 'icon/c_furina.webp')
    assert.equal(furinaIcon.status, 200)
    assert.equal(furinaIcon.headers['content-type'], 'image/webp')
    assert.ok(furinaIcon.raw.length > 1000)
    const traversalAttempt = await harness.call('GET', 'icon/..%2F..%2Findex.js')
    assert.equal(traversalAttempt.status, 404)
    const unknownIcon = await harness.call('GET', 'icon/not_in_manifest.webp')
    assert.equal(unknownIcon.status, 404)

    const csrfBlocked = await harness.call('POST', 'refresh', { headers: { 'content-type': 'application/json' }, body: {} })
    assert.equal(csrfBlocked.status, 403)
    assert.equal(csrfBlocked.data.error.code, 'csrf')

    const nonOfficial = await harness.call('POST', 'connect', {
      headers: { 'content-type': 'application/json', 'x-genshin-wish-csrf': token },
      body: { link: 'https://example.com/wish?authkey=must-not-leak&region=cn_gf01' },
    })
    assert.equal(nonOfficial.status, 400)
    assert.equal(nonOfficial.data.error.code, 'non-official-link')
    assert.equal(fetchCalls.length, 0)

    const invalid = await harness.call('POST', 'connect', {
      headers: { 'content-type': 'application/json', 'x-genshin-wish-csrf': token },
      body: { link: PAGE_LINK },
    })
    assert.equal(invalid.status, 400)
    assert.equal(invalid.data.error.code, 'auth-invalid')
    assert.equal(credentials.record, undefined)
    assert.equal(invalid.data.error.retcode, -100)
    assert.equal(JSON.stringify(invalid.data).includes('very-secret-authkey'), false)

    fetchMode = 'valid'
    const connected = await harness.call('POST', 'connect', {
      headers: { 'content-type': 'application/json', 'x-genshin-wish-csrf': token },
      body: { link: PAGE_LINK },
    })
    assert.equal(connected.status, 200)
    assert.equal(connected.data.ok, true)
    assert.equal(connected.data.job.status, 'running')
    assert.equal(credentials.record.kind, 'grant')
    assert.equal(credentials.record.payload.credential.authkey, 'very-secret-authkey')
    assert.equal(credentials.record.payload.accountId, null)

    const synced = await waitForState(harness, state => state.job.status === 'success')
    assert.equal(synced.credentialConfigured, true)
    assert.equal(synced.credentialAccountId, synced.active.account.id)
    assert.equal(synced.credentialUidMasked, '••••1234')
    assert.equal(credentials.record.payload.accountId, synced.active.account.id)
    assert.match(credentials.identityRecord.payload.secret, /^[0-9a-f]{64}$/)
    assert.equal(synced.active.account.uidMasked, '••••1234')
    assert.equal(synced.active.stats.overall.total, 4)
    assert.equal(synced.active.stats.overall.five, 1)
    assert.equal(synced.job.summary.fetched, 4)
    assert.equal(synced.job.summary.added, 4)
    assert.equal(synced.job.summary.total, 4)
    const syncedJson = JSON.stringify(synced)
    assert.equal(syncedJson.includes('very-secret-authkey'), false)
    assert.equal(syncedJson.includes('800001234'), false)
    assert.equal(syncedJson.includes('fingerprint'), false)
    assert.ok(fetchCalls.every(url => url.searchParams.get('authkey') === 'very-secret-authkey'))

    const archivePath = join(dataDir, 'archive.json')
    const archiveText = readFileSync(archivePath, 'utf8')
    assert.equal(archiveText.includes('very-secret-authkey'), false)
    assert.equal(archiveText.includes('800001234'), false)
    assert.equal(archiveText.includes('••••1234'), true)
    assert.equal(archiveText.includes('"fingerprint"'), true)

    let releaseHold
    holdFetch = new Promise(resolve => { releaseHold = resolve })
    const refreshed = await harness.call('POST', 'refresh', {
      headers: { 'content-type': 'application/json', 'x-genshin-wish-csrf': token }, body: {},
    })
    assert.equal(refreshed.status, 200)
    assert.equal(refreshed.data.job.status, 'running')
    const blockedSelect = await harness.call('POST', 'select-account', {
      headers: { 'content-type': 'application/json', 'x-genshin-wish-csrf': token },
      body: { accountId: synced.active.account.id },
    })
    assert.equal(blockedSelect.status, 409)
    assert.equal(blockedSelect.data.error.code, 'busy')
    releaseHold()
    holdFetch = null
    const refreshedState = await waitForState(harness, state => state.job.status === 'success')
    assert.equal(refreshedState.job.summary.added, 0)
    assert.equal(refreshedState.job.summary.total, 4)

    fetchMode = 'other'
    const second = await harness.call('POST', 'connect', {
      headers: { 'content-type': 'application/json', 'x-genshin-wish-csrf': token },
      body: { link: PAGE_LINK },
    })
    assert.equal(second.status, 200)
    const twoAccounts = await waitForState(harness, state => state.job.status === 'success' && state.accounts.length === 2)
    assert.equal(twoAccounts.accounts.length, 2)
    assert.equal(twoAccounts.active.account.uidMasked, '••••9999')
    assert.equal(twoAccounts.credentialAccountId, twoAccounts.active.account.id)
    assert.equal(twoAccounts.credentialUidMasked, '••••9999')
    assert.equal(JSON.stringify(twoAccounts).includes('800009999'), false)

    const selected = await harness.call('POST', 'select-account', {
      headers: { 'content-type': 'application/json', 'x-genshin-wish-csrf': token },
      body: { accountId: twoAccounts.accounts.find(account => account.uidMasked === '••••1234').id },
    })
    assert.equal(selected.status, 200)
    assert.equal(selected.data.active.account.uidMasked, '••••1234')
    assert.equal(selected.data.credentialAccountId, twoAccounts.active.account.id)
    assert.equal(selected.data.credentialUidMasked, '••••9999')

    const deletedSecond = await harness.call('POST', 'delete-account', {
      headers: { 'content-type': 'application/json', 'x-genshin-wish-csrf': token },
      body: { accountId: twoAccounts.active.account.id },
    })
    assert.equal(deletedSecond.status, 200)
    assert.equal(deletedSecond.data.accounts.length, 1)
    assert.equal(deletedSecond.data.active.account.uidMasked, '••••1234')
    assert.equal(deletedSecond.data.credentialAccountId, twoAccounts.active.account.id)
    assert.equal(deletedSecond.data.credentialUidMasked, '••••9999')

    const disconnected = await harness.call('POST', 'disconnect', {
      headers: { 'content-type': 'application/json', 'x-genshin-wish-csrf': token }, body: {},
    })
    assert.equal(disconnected.status, 200)
    assert.equal(disconnected.data.credentialConfigured, false)
    assert.equal(disconnected.data.credentialAccountId, null)
    assert.equal(disconnected.data.credentialUidMasked, null)
    assert.equal(disconnected.data.active.account.uidMasked, '••••1234')
    assert.equal(credentials.record, undefined)

    const deleted = await harness.call('POST', 'delete-account', {
      headers: { 'content-type': 'application/json', 'x-genshin-wish-csrf': token },
      body: { accountId: disconnected.data.active.account.id },
    })
    assert.equal(deleted.status, 200)
    assert.equal(deleted.data.active, null)
    assert.equal(deleted.data.accounts.length, 0)

    harness.dispose()
    const restarted = createHarness({ dataDir, credentials })
    const afterRestart = await restarted.call('GET', 'state')
    assert.equal(afterRestart.status, 200)
    assert.equal(afterRestart.data.active, null)
    assert.equal(afterRestart.data.accounts.length, 0)
    restarted.dispose()
  } finally {
    globalThis.fetch = originalFetch
    harness.dispose()
    rmSync(dataDir, { recursive: true, force: true })
  }
})
