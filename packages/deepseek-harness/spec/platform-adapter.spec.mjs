import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'esbuild'
import { Injectable } from '../vendor/workbook/index.js'
import { fileURLToPath, pathToFileURL } from 'node:url'

// Exercise the same assembly entry as the panel, with a constructor that cannot run.
async function loadAdapters() {
  const bundle = await build({
    entryPoints: [fileURLToPath(new URL('../src/adapters.ts', import.meta.url))],
    bundle: true, write: false, format: 'esm', external: ['file:*'], loader: { '.png': 'dataurl', '.svg': 'dataurl' },
    plugins: [{
      name: 'unavailable-platform',
      setup(api) {
        api.onLoad({ filter: /vendor\/workbook\/index\.js$/ }, ({ path }) => ({ contents: `
          export * from ${JSON.stringify(pathToFileURL(path).href)}
          export class WebPlatform {
            static get symbol() { throw Error('Web unavailable') }
            constructor() { throw Error('Web unavailable') }
          }
          export class WebCanvasRenderContext {
            constructor(canvas, readback, platform) { this.platform = platform }
            cloneNode() { return this }
            createHitNode() { return this }
          }
        ` }))
      },
    }],
  })
  return import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
}

test('a borrowed platform registers independently of an unavailable Web platform', async () => {
  const { createBrowserAdapters } = await loadAdapters()
  assert.throws(() => createBrowserAdapters({}), /Web unavailable/)
  const host = { tick: 0, now() { return ++this.tick }, destroy() { assert.fail('Host owns the platform') } }
  const stub = target => new Proxy(target, { get: (value, key) => value[key] ?? (() => assert.fail(String(key))) })
  const platform = stub(host)
  const adapters = createBrowserAdapters({}, platform)
  assert.equal(adapters.platformInstance, platform)
  assert.equal(Object.getPrototypeOf(adapters.platform), Function.prototype)
  assert.equal(Object.getPrototypeOf(adapters.platform.prototype), Object.prototype)
  // The real workbook container uses a bundle-local metadata key.
  class Reference {}
  Injectable()(Reference)
  const keys = Reflect.getOwnMetadataKeys(Reference)
  assert.ok(keys.length)
  assert.deepEqual(Reflect.getOwnMetadataKeys(adapters.platform), keys)
  for (const key of keys) {
    assert.equal(Reflect.getOwnMetadata(key, adapters.platform), Reflect.getOwnMetadata(key, Reference))
  }
  const borrowed = new adapters.platform()
  assert.equal(borrowed.now(), 1)
  assert.equal(adapters.createRenderContexts().renderContext.platform, platform)
  assert.equal(adapters.createRenderContexts(borrowed).renderContext.platform, borrowed)
  const second = createBrowserAdapters({}, stub({ ...host, tick: 10 }))
  assert.notEqual(adapters.platform, second.platform)
  assert.equal(new second.platform().now(), 11)
  assert.equal(host.tick, 1)
  assert.equal(borrowed.destroy, undefined)
  assert.equal(borrowed.dispose, undefined)
})

test('workbook host keeps factory receivers and skips unused frame lookups', async () => {
  const { createWorkbookHost } = await loadAdapters()
  class Host {
    #id = 0
    adapters = {}
    downloads = {}
    viewport = { width: 100, height: 50 }
    get platform() { assert.fail('the host already supplies adapters') }
    nextId() { return ++this.#id }
    createBar() { return ++this.#id }
    createSharedChanges() { return ++this.#id }
    mountFormulaBar() { return ++this.#id }
  }
  const supplied = new Host()
  const host = createWorkbookHost({ ownerDocument: { querySelector: () => null } }, {}, supplied)
  assert.equal(host.nextId(), 1)
  assert.equal(host.createBar(), 2)
  assert.equal(host.createSharedChanges(), 3)
  assert.equal(host.mountFormulaBar(), 4)
  assert.equal(supplied.nextId(), 5)
  const noFrame = createWorkbookHost({}, {}, supplied)
  assert.equal(noFrame.createBar(), 6)
})

test('a prebound environment never reads the frame document or replaces navigation', async () => {
  const { createBrowserAdapters } = await loadAdapters()
  const { WebNameBoxNavigationSymbol } = await import('../vendor/workbook/index.js')
  const target = { get ownerDocument() { assert.fail('The host supplied all input sources') } }
  const platform = new Proxy({}, { get: () => () => assert.fail('unused platform') })
  const adapters = createBrowserAdapters(target, platform)
  const writes = []
  const environment = {
    hasBinding: () => true,
    registerInstance: (...args) => writes.push(args),
    registerBorrowedInstance: (...args) => writes.push(args),
  }
  adapters.registerEnvironment(environment)
  assert.deepEqual(writes, [])
  environment.hasBinding = token => token !== WebNameBoxNavigationSymbol
  adapters.registerEnvironment(environment)
  assert.deepEqual(writes, [[WebNameBoxNavigationSymbol, undefined]])
})
