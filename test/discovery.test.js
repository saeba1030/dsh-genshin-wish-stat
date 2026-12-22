import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  collectDiscoveryCandidates,
  extractGameDataPaths,
  extractWishLinks,
  gameLogCandidates,
} from '../src/discovery.js'

const LINK_A = 'https://webstatic.mihoyo.com/hk4e/event/e20190909gacha-v2/index.html?authkey_ver=1&sign_type=2&auth_appid=webview_gacha&authkey=key-a&game_biz=hk4e_cn&region=cn_gf01&lang=zh-cn#/record'
const LINK_B = 'https://webstatic.hoyoverse.com/hk4e/event/e20190909gacha-v2/index.html?authkey_ver=1&sign_type=2&auth_appid=webview_gacha&authkey=key-b&game_biz=hk4e_global&region=os_usa&lang=en-us#/record'

test('gameLogCandidates covers the known CN and global log locations', () => {
  const paths = gameLogCandidates('C:\\Users\\tester')
  assert.ok(paths.some(path => path.endsWith(join('miHoYo', '原神', 'output_log.txt'))))
  assert.ok(paths.some(path => path.endsWith(join('miHoYo', 'Genshin Impact', 'output_log.txt'))))
  assert.ok(paths.some(path => path.endsWith(join('Cognosphere', 'Genshin Impact', 'output_log.txt'))))
  assert.ok(paths.every(path => path.startsWith('C:\\Users\\tester')))
})

test('extractWishLinks finds only structurally valid official links and trims log punctuation', () => {
  const text = [
    'ignored https://example.com/?authkey=leak',
    `Loading Webview: ${LINK_A},`,
    'ignored https://webstatic.mihoyo.com/event/no-key?game_biz=hk4e_cn',
    `Second: (${LINK_B}).`,
    LINK_A,
  ].join('\n')
  const links = extractWishLinks(text)
  assert.deepEqual(links, [LINK_A, LINK_B])
  assert.deepEqual(extractWishLinks('nothing to see'), [])
})

test('extractGameDataPaths reads the official game-data folders', () => {
  const text = [
    'loading D:\\Games\\Genshin Impact\\GenshinImpact_Data\\...',
    'also C:/Program Files/YuanShen/YuanShen_Data/StreamingAssets',
  ].join('\n')
  assert.deepEqual(extractGameDataPaths(text), [
    'D:\\Games\\Genshin Impact\\GenshinImpact_Data',
    'C:/Program Files/YuanShen/YuanShen_Data',
  ])
})

test('collectDiscoveryCandidates reads the game log and its own web cache read-only', () => {
  const root = mkdtempSync(join(tmpdir(), 'gws-discovery-'))
  try {
    const logPath = join(root, 'output_log.txt')
    const install = join(root, 'Genshin Impact')
    const dataDir = join(install, 'GenshinImpact_Data')
    const cacheDir = join(install, 'webCaches', '6.2.0.0', 'Cache', 'Cache_Data')
    mkdirSync(dataDir, { recursive: true })
    mkdirSync(cacheDir, { recursive: true })
    const cachePath = join(cacheDir, 'data_2')
    writeFileSync(cachePath, `binary header\u0000\u0001\u0000/1/0/${LINK_B}\u0000trailing`, 'utf8')
    writeFileSync(logPath, `[Info] Webview URL: ${LINK_A}\n[Info] Game root: ${dataDir}\n`, 'utf8')
    utimesSync(logPath, new Date('2026-12-01T00:00:00Z'), new Date('2026-12-01T00:00:00Z'))
    utimesSync(cachePath, new Date('2026-12-02T00:00:00Z'), new Date('2026-12-02T00:00:00Z'))

    const candidates = collectDiscoveryCandidates({ platform: 'win32', logPaths: [logPath] })
    assert.deepEqual(candidates.map(item => item.link), [LINK_B, LINK_A])
    assert.deepEqual(candidates.map(item => item.source), ['web-cache', 'game-log'])
    assert.equal(collectDiscoveryCandidates({ platform: 'linux', logPaths: [logPath] }).length, 0)
    assert.equal(collectDiscoveryCandidates({ platform: 'win32', logPaths: [join(root, 'missing.txt')] }).length, 0)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
