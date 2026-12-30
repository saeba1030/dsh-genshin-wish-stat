import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const root = new URL('../', import.meta.url)
const read = name => readFileSync(new URL(name, root), 'utf8')

function loadClientDefinition() {
  const source = read('client.js')
  let definition
  const sandbox = {
    window: { __ModuleLoader__: { load(value) { definition = value } } },
  }
  vm.runInNewContext(source, sandbox, { filename: 'client.js' })
  assert.ok(definition)
  return { source, definition }
}

test('client module id, exports, and dictionary parity are consistent', () => {
  const pkg = JSON.parse(read('package.json'))
  const { source, definition } = loadClientDefinition()
  assert.equal(definition.id, pkg.name)
  const moduleExports = definition.factory(id => {
    assert.equal(id, 'react')
    return new Proxy({}, { get: () => () => null })
  })
  assert.ok(moduleExports.inject.includes('slots'))
  assert.ok(moduleExports.inject.includes('locale'))
  assert.equal(typeof moduleExports.apply, 'function')

  let dicts
  let registeredNames = []
  moduleExports.apply({
    effect(callback) { callback() },
    locale: {
      register(namespace, values) {
        assert.equal(namespace, 'genshin-wish-stats')
        dicts = values
        return () => {}
      },
      bind() { return key => key },
    },
    slots: {
      inject(name) { registeredNames.push(name) },
      register() { return () => {} },
    },
  })
  assert.deepEqual(registeredNames.sort(), ['main', 'sidebar.panellist'])
  assert.ok(dicts.zh && dicts.en)
  assert.deepEqual(Object.keys(dicts.zh).sort(), Object.keys(dicts.en).sort())

  const used = new Set()
  for (const match of source.matchAll(/\bt\('([^']+)'/g)) used.add(match[1])
  for (const match of source.matchAll(/labelKey: '([^']+)'/g)) used.add(match[1])
  for (const key of [
    'onboarding.step1Title', 'onboarding.step1Body',
    'onboarding.step2Title', 'onboarding.step2Body',
    'onboarding.step2BodyNoAuto',
    'onboarding.step3Title', 'onboarding.step3Body',
    'onboarding.security1', 'onboarding.security2', 'onboarding.security3',
    'pool.character', 'pool.weapon', 'pool.standard', 'pool.novice',
    'pool.chronicled', 'pool.other',
  ]) used.add(key)
  assert.deepEqual([...used].filter(key => !(key in dicts.zh)), [])
  for (const key of Object.keys(dicts.zh)) {
    if (key.startsWith('error.')) continue
    if (key.startsWith('pool.') && key !== 'pool.other') continue
    assert.ok(used.has(key), `unreferenced translation key ${key}`)
  }
})

test('client uses only React from the host and makes no third-party network requests', () => {
  const { source } = loadClientDefinition()
  const required = [...source.matchAll(/require\('([^']+)'\)/g)].map(match => match[1])
  assert.deepEqual(required, ['react'])
  assert.equal(source.includes('dsh-client-ui-primitives'), false)
  assert.equal(/https?:\/\//i.test(source), false)
  assert.equal(/XMLHttpRequest|WebSocket|sendBeacon/.test(source), false)
})

test('bundle manifest, icon, and localized metadata pass static checks', () => {
  const pkg = JSON.parse(read('package.json'))
  assert.equal(pkg.name, '@local/genshin-wish-stats')
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.private, true)
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.equal(pkg.version, '0.1.2')
  assert.equal(pkg.engines.dsh, '^0.4.0-rc.2')
  assert.equal(pkg.exports['./client'], './client.js')
  assert.equal(pkg.exports['./icon'], './icon.svg')
  for (const locale of ['zh', 'en']) {
    const meta = JSON.parse(read(`locale/${locale}.json`)).meta
    assert.ok(meta.title.length > 1)
    assert.ok(meta.description.length > 60)
  }
  const icon = read('icon.svg')
  assert.equal(/<svg[^>]*width="36"[^>]*height="36"[^>]*viewBox="0 0 36 36"/.test(icon), true)
  assert.equal(/<script|<style|<image|<text|<foreignObject|on\w+=/.test(icon), false)
})
