import {
  closeSync,
  existsSync,
  fstatSync,
  openSync,
  readSync,
  readdirSync,
  statSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { parseWishLink } from './core.js'

const MAX_LOG_TAIL = 4 * 1024 * 1024
const MAX_CACHE_TAIL = 16 * 1024 * 1024
const URL_PATTERN = /https:\/\/[^\s"'<>\u0000-\u001f]+/gi
const GAME_DATA_PATTERN = /[A-Za-z]:[\\/][^\r\n"'<>|]*?(?:GenshinImpact_Data|YuanShen_Data)/gi

/** Known Windows locations of the official game's own log, for both the CN and global clients. */
export function gameLogCandidates(home = homedir()) {
  const localLow = join(home, 'AppData', 'LocalLow')
  const variants = [
    ['miHoYo', '原神', 'output_log.txt'],
    ['miHoYo', 'Genshin Impact', 'output_log.txt'],
    ['miHoYo', 'GenshinImpact', 'output_log.txt'],
    ['Cognosphere', 'Genshin Impact', 'output_log.txt'],
    ['Cognosphere', 'GenshinImpact', 'output_log.txt'],
    ['HoYoverse', 'Genshin Impact', 'output_log.txt'],
  ]
  return variants.map(parts => join(localLow, ...parts))
}

function readTail(filePath, maxBytes) {
  let fd
  try {
    const info = statSync(filePath)
    if (!info.isFile() || info.size <= 0) return ''
    const length = Math.min(info.size, maxBytes)
    const buffer = Buffer.alloc(length)
    fd = openSync(filePath, 'r')
    readSync(fd, buffer, 0, length, info.size - length)
    return buffer.toString('utf8')
  } catch {
    return ''
  } finally {
    if (fd !== undefined) try { closeSync(fd) } catch {}
  }
}

function trimUrlTail(url) {
  return url.replace(/[),.;]+$/, '')
}

/** Extract structurally valid wish links from arbitrary official log/cache text, without logging them. */
export function extractWishLinks(text) {
  if (typeof text !== 'string' || !text.includes('authkey=')) return []
  const links = []
  const seen = new Set()
  URL_PATTERN.lastIndex = 0
  let match
  while ((match = URL_PATTERN.exec(text)) !== null) {
    const link = trimUrlTail(match[0])
    if (!link.includes('authkey=') || seen.has(link)) continue
    try {
      parseWishLink(link)
    } catch {
      continue
    }
    seen.add(link)
    links.push(link)
  }
  return links
}

/** Game data directory paths mentioned by the official client log. */
export function extractGameDataPaths(text) {
  if (typeof text !== 'string') return []
  const paths = []
  const seen = new Set()
  GAME_DATA_PATTERN.lastIndex = 0
  let match
  while ((match = GAME_DATA_PATTERN.exec(text)) !== null) {
    const candidate = match[0]
    if (!seen.has(candidate)) {
      seen.add(candidate)
      paths.push(candidate)
    }
  }
  return paths
}

function addLink(candidates, seen, link, source, mtimeMs) {
  if (seen.has(link)) return
  try {
    parseWishLink(link)
  } catch {
    return
  }
  seen.add(link)
  candidates.push({ link, source, mtimeMs: Number(mtimeMs) || 0 })
}

function cacheFilesForDataPath(dataPath) {
  const root = dirname(dataPath)
  const cacheRoot = join(root, 'webCaches')
  if (!existsSync(cacheRoot)) return []
  let entries
  try {
    entries = readdirSync(cacheRoot, { withFileTypes: true })
  } catch {
    return []
  }
  const versions = entries
    .filter(entry => entry.isDirectory())
    .map(entry => {
      const fullPath = join(cacheRoot, entry.name)
      try {
        return { fullPath, mtimeMs: statSync(fullPath).mtimeMs }
      } catch {
        return { fullPath, mtimeMs: 0 }
      }
    })
    .sort((left, right) => right.mtimeMs - left.mtimeMs)
    .slice(0, 4)
  return versions
    .map(version => join(version.fullPath, 'Cache', 'Cache_Data', 'data_2'))
    .filter(filePath => existsSync(filePath))
}

/**
 * Find recent official wish links in the local game's own log and web cache.
 * The read is read-only and never leaves the machine. Returned links contain
 * authkeys, so callers must keep them on the Host and never send them to a Client.
 */
export function collectDiscoveryCandidates(options = {}) {
  const {
    home = homedir(),
    platform = process.platform,
    logPaths = gameLogCandidates(home),
  } = options
  if (platform !== 'win32') return []

  const candidates = []
  const seen = new Set()
  const checkedDataPaths = new Set()
  for (const logPath of logPaths) {
    if (!existsSync(logPath)) continue
    let logMtime = 0
    try { logMtime = statSync(logPath).mtimeMs } catch {}
    const tail = readTail(logPath, MAX_LOG_TAIL)
    const links = extractWishLinks(tail)
    for (let index = links.length - 1; index >= 0; index--) {
      addLink(candidates, seen, links[index], 'game-log', logMtime)
    }
    const dataPaths = extractGameDataPaths(tail)
    for (const dataPath of dataPaths) {
      if (checkedDataPaths.has(dataPath)) continue
      checkedDataPaths.add(dataPath)
      let isDataDirectory = false
      try { isDataDirectory = statSync(dataPath).isDirectory() } catch {}
      if (!isDataDirectory) continue
      for (const cachePath of cacheFilesForDataPath(dataPath)) {
        let cacheMtime = 0
        try { cacheMtime = statSync(cachePath).mtimeMs } catch {}
        const cacheTail = readTail(cachePath, MAX_CACHE_TAIL)
        const cacheLinks = extractWishLinks(cacheTail)
        for (let index = cacheLinks.length - 1; index >= 0; index--) {
          addLink(candidates, seen, cacheLinks[index], 'web-cache', cacheMtime)
        }
      }
    }
  }
  return candidates.sort((left, right) => right.mtimeMs - left.mtimeMs).slice(0, 8)
}

/** A never-throwing wrapper for the route; failures simply mean "nothing found". */
export function safeDiscover(options) {
  try {
    return collectDiscoveryCandidates(options)
  } catch {
    return []
  }
}
