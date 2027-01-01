// Run against the built entry so the SDK decorators and teardown are exercised.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Context } from '@deepseek-ai/cordis'
import SheetBridge from '../dist/host.mjs'

test('a replacement broker receives requests, preserves draft access checks and closes once', async () => {
  const ctx = new Context()
  const calls = []
  class MemoryBridge extends SheetBridge {
    static createAdapters() {
      return {
        requests: {
          request: async (session, name) => { calls.push([session, name]); return 'local' },
          close: () => calls.push('closed'),
        },
        drafts: { loadDraft: () => { calls.push('draft'); return null } },
      }
    }
  }
  try {
    ctx.provide('sessionProjections', { register: () => ({ stateOf: () => ({ streams: {} }) }) })
    ctx.provide('systemPrompt', { section: () => {} })
    ctx.provide('tools', { register: () => {} })
    const bridge = new MemoryBridge(ctx)
    assert.equal(await bridge.request('test', 'searsuite_observe', {}), 'local')
    assert.throws(() => bridge.loadDraft('test', 'main'), /local owner/)
    assert.deepEqual(calls, [['test', 'searsuite_observe']])
  } finally {
    await ctx.fiber.dispose()
  }
  assert.deepEqual(calls, [['test', 'searsuite_observe'], 'closed'])
})
