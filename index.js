import { randomBytes, timingSafeEqual } from 'node:crypto'
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  OFFICIAL_API_HOSTS,
  WishError,
  buildDemoRecords,
  computeStats,
  createEmptyArchive,
  fetchAllWishes,
  mergeOfficialFetch,
  parseWishLink,
  publicError,
  sanitizeArchive,
  validateCredential,
} from './src/core.js'
import { safeDiscover } from './src/discovery.js'

export const name = 'genshin-wish-stats'
export const inject = ['webServer', 'credentials']

const API_PREFIX = '/genshin-wish-stats/api'
const CREDENTIAL_KEY = 'genshin-wish-stats/link'
const IDENTITY_KEY = 'genshin-wish-stats/identity'
const ACCOUNT_ID_PATTERN = /^acct_[0-9a-f]{24}$/
const SECRET_PATTERN = /^[0-9a-f]{64}$/
const DEFAULT_REQUEST_DELAY_MS = 900
const DEFAULT_RATE_LIMIT_DELAY_MS = 60000
const MAX_BODY_BYTES = 20000
const PLUGIN_ROOT = fileURLToPath(new URL('.', import.meta.url))

function boundedInteger(value, fallback, minimum, maximum) {
  return Number.isInteger(value) && value >= minimum && value <= maximum ? value : fallback
}

function resolveDataDir(config) {
  if (typeof config?.dataDir === 'string' && config.dataDir.trim()) {
    const candidate = config.dataDir.trim()
    return isAbsolute(candidate) ? candidate : resolve(process.cwd(), candidate)
  }
  const dshHome = typeof process.env.DSH_HOME === 'string' && process.env.DSH_HOME.trim()
    ? process.env.DSH_HOME.trim()
    : join(homedir(), '.dsh')
  return join(dshHome, 'genshin-wish-stats')
}

function cleanCredential(value) {
  if (!value || typeof value !== 'object') return null
  if (!OFFICIAL_API_HOSTS.has(value.apiHost)) return null
  if (typeof value.authkey !== 'string' || value.authkey.length === 0 || value.authkey.length > 8192) return null
  if (/[\u0000-\u001f\u007f]/.test(value.authkey)) return null
  const fields = ['authkeyVer', 'signType', 'authAppId', 'region', 'gameBiz', 'lang']
  const clean = { v: 1, apiHost: value.apiHost, authkey: value.authkey }
  for (const field of fields) {
    const raw = value[field]
    if (raw === undefined || raw === null) {
      clean[field] = ''
      continue
    }
    if (typeof raw !== 'string' || raw.length > 128 || /[\u0000-\u001f\u007f]/.test(raw)) return null
    clean[field] = raw
  }
  clean.isCn = clean.apiHost === 'public-operation-hk4e.mihoyo.com'
  return clean
}

function cleanMaskedUid(value) {
  return typeof value === 'string' && value.length <= 12 && value.startsWith('••••') ? value : ''
}

function statusForError(error) {
  switch (error.code) {
    case 'csrf':
      return 403
    case 'busy':
      return 409
    case 'not-found':
      return 404
    case 'storage-unavailable':
      return 500
    case 'network-error':
    case 'timeout':
    case 'http-error':
    case 'official-error':
    case 'rate-limited':
      return 502
    case 'unknown':
      return 500
    default:
      return 400
  }
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
  })
  res.end(payload)
}

async function readJsonBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.length
    if (size > MAX_BODY_BYTES) throw new WishError('payload-too-large')
    chunks.push(buffer)
  }
  if (size === 0) return {}
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('not an object')
    return value
  } catch {
    throw new WishError('invalid-request')
  }
}

function sameSecret(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function apply(ctx, config = {}) {
  const dataDir = resolveDataDir(config)
  const dataFile = join(dataDir, 'archive.json')
  const requestDelayMs = boundedInteger(config?.requestDelayMs, DEFAULT_REQUEST_DELAY_MS, 0, 10000)
  const rateLimitDelayMs = boundedInteger(config?.rateLimitDelayMs, DEFAULT_RATE_LIMIT_DELAY_MS, 1000, 300000)
  const csrfToken = randomBytes(24).toString('hex')

  let archive = createEmptyArchive()
  let storageReady = true
  let disposed = false
  let job = { status: 'idle' }
  let jobAbort = null
  let connecting = false
  let demoStats = null
  const statsCache = new Map()
  const iconCache = new Map()
  let iconManifest = {}
  let iconFiles = new Set()

  try {
    mkdirSync(dataDir, { recursive: true, mode: 0o700 })
    if (existsSync(dataFile)) {
      const parsed = JSON.parse(readFileSync(dataFile, 'utf8'))
      archive = sanitizeArchive(parsed)
    }
  } catch {
    storageReady = false
    archive = createEmptyArchive()
  }

  try {
    const manifest = JSON.parse(readFileSync(join(PLUGIN_ROOT, 'assets', 'icons.json'), 'utf8'))
    if (manifest && manifest.icons && typeof manifest.icons === 'object') {
      iconManifest = manifest.icons
      iconFiles = new Set(Object.values(iconManifest))
    }
  } catch {
    iconManifest = {}
    iconFiles = new Set()
  }

  function serveIconFile(res, rawName) {
    let name
    try { name = decodeURIComponent(rawName) } catch { name = '' }
    if (!/^[a-z0-9_]+\.webp$/.test(name) || !iconFiles.has(name)) {
      res.writeHead(404, { 'cache-control': 'no-store' })
      res.end()
      return
    }
    let bytes = iconCache.get(name)
    if (!bytes) {
      try { bytes = readFileSync(join(PLUGIN_ROOT, 'assets', name)) } catch { bytes = null }
      if (!bytes) {
        res.writeHead(404, { 'cache-control': 'no-store' })
        res.end()
        return
      }
      iconCache.set(name, bytes)
    }
    res.writeHead(200, {
      'content-type': 'image/webp',
      'content-length': bytes.length,
      'cache-control': 'private, max-age=86400',
      'x-content-type-options': 'nosniff',
    })
    res.end(bytes)
  }

  function requireStorage() {
    if (!storageReady) throw new WishError('storage-unavailable')
  }

  function saveArchive(next) {
    requireStorage()
    try {
      mkdirSync(dataDir, { recursive: true, mode: 0o700 })
      const temporary = `${dataFile}.${process.pid}.tmp`
      writeFileSync(temporary, JSON.stringify(next), { encoding: 'utf8', mode: 0o600 })
      renameSync(temporary, dataFile)
      try { chmodSync(dataFile, 0o600) } catch {}
      archive = next
      statsCache.clear()
    } catch {
      throw new WishError('storage-unavailable')
    }
  }

  async function readCredentialRecord() {
    const record = await ctx.credentials.readRecord(CREDENTIAL_KEY)
    if (!record || record.kind !== 'grant') return null
    const payload = record.payload
    if (!payload || typeof payload !== 'object' || payload.v !== 1) return null
    const credential = cleanCredential(payload.credential)
    if (!credential) return null
    return {
      credential,
      accountId: typeof payload.accountId === 'string' && ACCOUNT_ID_PATTERN.test(payload.accountId) ? payload.accountId : null,
      accountUidMasked: cleanMaskedUid(payload.accountUidMasked),
    }
  }

  async function storeCredential(credential, source) {
    const clean = cleanCredential(credential)
    if (!clean) throw new WishError('invalid-link')
    await ctx.credentials.modifyRecord(CREDENTIAL_KEY, async () => ({
      kind: 'grant',
      payload: {
        v: 1,
        savedAt: new Date().toISOString(),
        source: source === 'auto' ? 'auto' : 'link',
        accountId: null,
        accountUidMasked: '',
        credential: clean,
      },
    }))
  }

  async function clearCredential() {
    await ctx.credentials.deleteRecord(CREDENTIAL_KEY)
  }

  async function bindCredentialAccount(accountId, uidMasked) {
    if (!ACCOUNT_ID_PATTERN.test(accountId)) return
    await ctx.credentials.modifyRecord(CREDENTIAL_KEY, async current => {
      if (!current || current.kind !== 'grant' || !current.payload || typeof current.payload !== 'object') {
        return undefined
      }
      return {
        kind: 'grant',
        payload: { ...current.payload, accountId, accountUidMasked: cleanMaskedUid(uidMasked) },
      }
    })
  }

  function hasFingerprintSecret(record) {
    return record?.kind === 'grant' && record.payload?.v === 1
      && typeof record.payload.secret === 'string' && SECRET_PATTERN.test(record.payload.secret)
  }

  async function fingerprintSecret() {
    await ctx.credentials.modifyRecord(IDENTITY_KEY, async current => {
      if (hasFingerprintSecret(current)) return undefined
      return { kind: 'grant', payload: { v: 1, secret: randomBytes(32).toString('hex') } }
    })
    const record = await ctx.credentials.readRecord(IDENTITY_KEY)
    if (!hasFingerprintSecret(record)) throw new WishError('unknown')
    return record.payload.secret
  }

  function buildActive(account) {
    if (!account) return null
    let stats = statsCache.get(account.id)
    if (!stats) {
      stats = computeStats(account.records)
      statsCache.set(account.id, stats)
    }
    return {
      account: {
        id: account.id,
        uidMasked: account.uidMasked,
        region: account.region,
        gameBiz: account.gameBiz,
        firstSyncedAt: account.firstSyncedAt,
        lastSyncedAt: account.lastSyncedAt,
        lastRun: account.lastRun,
        recordCount: account.records.length,
      },
      stats,
    }
  }

  function publicJob() {
    if (job.status === 'running') {
      return {
        status: 'running',
        progress: { ...job.progress },
        startedAt: job.startedAt,
      }
    }
    if (job.status === 'success') {
      return { status: 'success', summary: { ...job.summary }, finishedAt: job.finishedAt }
    }
    if (job.status === 'error') {
      return { status: 'error', error: { ...job.error }, finishedAt: job.finishedAt }
    }
    return { status: 'idle' }
  }

  async function viewState() {
    const credentialRecord = await readCredentialRecord()
    const accounts = Object.values(archive.accounts)
      .map(account => ({
        id: account.id,
        uidMasked: account.uidMasked,
        region: account.region,
        gameBiz: account.gameBiz,
        total: account.records.length,
        lastSyncedAt: account.lastSyncedAt,
      }))
      .sort((left, right) => String(right.lastSyncedAt || '').localeCompare(String(left.lastSyncedAt || '')))
    let activeId = archive.activeAccountId
    if (!activeId || !archive.accounts[activeId]) activeId = accounts[0]?.id || null
    return {
      ok: true,
      csrfToken,
      autoDiscoverSupported: process.platform === 'win32',
      credentialConfigured: Boolean(credentialRecord),
      credentialAccountId: credentialRecord?.accountId || null,
      credentialUidMasked: credentialRecord?.accountUidMasked || null,
      storageReady,
      accounts,
      activeAccountId: activeId,
      active: activeId && archive.accounts[activeId] ? buildActive(archive.accounts[activeId]) : null,
      job: publicJob(),
    }
  }

  function demoView() {
    if (!demoStats) {
      demoStats = computeStats(buildDemoRecords())
    }
    return {
      ok: true,
      csrfToken,
      demo: true,
      autoDiscoverSupported: process.platform === 'win32',
      accounts: [],
      activeAccountId: 'demo',
      active: {
        account: {
          id: 'demo',
          uidMasked: 'DEMO',
          region: '',
          gameBiz: '',
          firstSyncedAt: null,
          lastSyncedAt: null,
          lastRun: null,
          recordCount: demoStats.totalRecords,
        },
        stats: demoStats,
      },
      job: { status: 'idle' },
    }
  }

  function setProgress(progress) {
    if (disposed) return
    job = { ...job, progress }
  }

  function beginRefresh(credential, source) {
    if (job.status === 'running') throw new WishError('busy')
    const controller = new AbortController()
    jobAbort = controller
    job = {
      status: 'running',
      startedAt: new Date().toISOString(),
      progress: { phase: 'starting', doneTypes: 0, totalTypes: 6, fetched: 0 },
    }
    const run = async () => {
      try {
        const fetched = await fetchAllWishes({
          credential,
          signal: controller.signal,
          delayMs: requestDelayMs,
          rateLimitDelayMs,
          onProgress: setProgress,
        })
        if (controller.signal.aborted || disposed) return
        const nowIso = new Date().toISOString()
        let merged = null
        if (fetched.records.length > 0) {
          const secret = await fingerprintSecret()
          merged = mergeOfficialFetch(archive, fetched, { secret, nowIso })
          saveArchive(merged.archive)
          try {
            await bindCredentialAccount(merged.accountId, archive.accounts[merged.accountId]?.uidMasked)
          } catch {
            // The archive is already safely saved; the next successful sync can
            // restore the account binding without losing any official records.
          }
        }
        const summary = {
          added: merged?.added ?? 0,
          fetched: fetched.records.length,
          total: merged?.total ?? 0,
          accountId: merged?.accountId ?? null,
          warnings: fetched.warnings.slice(0, 20),
          source: source === 'auto' ? 'auto' : 'link',
        }
        job = { status: 'success', summary, finishedAt: nowIso }
      } catch (error) {
        if (controller.signal.aborted || disposed) return
        const safe = publicError(error)
        if (safe.code === 'auth-invalid') {
          try { await clearCredential() } catch {}
        }
        job = { status: 'error', error: safe, finishedAt: new Date().toISOString() }
      } finally {
        if (jobAbort === controller) jobAbort = null
      }
    }
    run()
  }

  async function connectWithLink(rawLink) {
    if (connecting || job.status === 'running') throw new WishError('busy')
    connecting = true
    try {
      const credential = parseWishLink(rawLink)
      await validateCredential(credential, { rateLimitDelayMs })
      await storeCredential(credential, 'link')
      job = { status: 'idle' }
      beginRefresh(credential, 'link')
      return await viewState()
    } finally {
      connecting = false
    }
  }

  async function discoverAndConnect() {
    if (process.platform !== 'win32') throw new WishError('discover-unsupported')
    if (connecting || job.status === 'running') throw new WishError('busy')
    connecting = true
    try {
      const candidates = safeDiscover()
      if (!candidates.length) throw new WishError('discover-not-found')
      let lastError = null
      for (const candidate of candidates.slice(0, 5)) {
        let credential
        try {
          credential = parseWishLink(candidate.link)
        } catch {
          continue
        }
        try {
          await validateCredential(credential, { rateLimitDelayMs })
        } catch (error) {
          lastError = error
          if (error instanceof WishError && ['auth-invalid', 'official-error', 'invalid-credential'].includes(error.code)) {
            continue
          }
          throw error
        }
        await storeCredential(credential, 'auto')
        job = { status: 'idle' }
        beginRefresh(credential, 'auto')
        return await viewState()
      }
      if (lastError instanceof WishError && lastError.code === 'auth-invalid') {
        throw new WishError('discover-expired')
      }
      throw lastError || new WishError('discover-not-found')
    } finally {
      connecting = false
    }
  }

  async function refreshNow() {
    if (job.status === 'running' || connecting) throw new WishError('busy')
    const record = await readCredentialRecord()
    if (!record) throw new WishError('no-credential')
    beginRefresh(record.credential, 'link')
    return await viewState()
  }

  async function disconnect() {
    if (job.status === 'running' || connecting) throw new WishError('busy')
    await clearCredential()
    return await viewState()
  }

  async function selectAccount(accountId) {
    if (job.status === 'running' || connecting) throw new WishError('busy')
    requireStorage()
    if (typeof accountId !== 'string' || !archive.accounts[accountId]) throw new WishError('account-not-found')
    const next = { ...archive, activeAccountId: accountId }
    saveArchive(next)
    return await viewState()
  }

  async function deleteAccount(accountId) {
    if (job.status === 'running' || connecting) throw new WishError('busy')
    requireStorage()
    if (typeof accountId !== 'string' || !archive.accounts[accountId]) throw new WishError('account-not-found')
    const next = structuredClone(archive)
    delete next.accounts[accountId]
    if (next.activeAccountId === accountId) {
      const remaining = Object.values(next.accounts)
        .sort((left, right) => String(right.lastSyncedAt || '').localeCompare(String(left.lastSyncedAt || '')))
      next.activeAccountId = remaining[0]?.id || null
    }
    saveArchive(next)
    return await viewState()
  }

  async function handleApi(req, res) {
    const method = req.method || 'GET'
    const url = new URL(req.url || API_PREFIX, 'http://localhost')
    const action = url.pathname.startsWith(`${API_PREFIX}/`) ? url.pathname.slice(API_PREFIX.length + 1) : ''
    try {
      if (method === 'GET') {
        if (action === 'icons') return sendJson(res, 200, { ok: true, icons: iconManifest })
        if (action.startsWith('icon/')) return serveIconFile(res, action.slice('icon/'.length))
        if (action === 'state') return sendJson(res, 200, await viewState())
        if (action === 'demo') return sendJson(res, 200, demoView())
        throw new WishError('not-found')
      }
      if (method !== 'POST') {
        res.writeHead(405, { allow: 'GET, POST', 'cache-control': 'no-store' })
        res.end()
        return
      }
      const supplied = req.headers['x-genshin-wish-csrf']
      if (!sameSecret(Array.isArray(supplied) ? supplied[0] : supplied, csrfToken)) {
        throw new WishError('csrf')
      }
      if (action === 'connect') {
        const body = await readJsonBody(req)
        if (typeof body.link !== 'string') throw new WishError('invalid-request')
        return sendJson(res, 200, await connectWithLink(body.link))
      }
      if (action === 'discover') {
        return sendJson(res, 200, await discoverAndConnect())
      }
      if (action === 'refresh') {
        return sendJson(res, 200, await refreshNow())
      }
      if (action === 'disconnect') {
        return sendJson(res, 200, await disconnect())
      }
      if (action === 'select-account') {
        const body = await readJsonBody(req)
        return sendJson(res, 200, await selectAccount(body.accountId))
      }
      if (action === 'delete-account') {
        const body = await readJsonBody(req)
        return sendJson(res, 200, await deleteAccount(body.accountId))
      }
      throw new WishError('not-found')
    } catch (error) {
      const safe = publicError(error)
      sendJson(res, statusForError(safe), { ok: false, error: safe })
    }
  }

  ctx.effect(() => {
    const disposeRoute = ctx.webServer.register({
      kind: 'prefix',
      path: API_PREFIX,
      auth: 'required',
      handler: handleApi,
    })
    return () => {
      disposed = true
      try { jobAbort?.abort() } catch {}
      jobAbort = null
      try { disposeRoute() } catch {}
    }
  })
}
