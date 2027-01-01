import assert from 'node:assert/strict'
import test from 'node:test'
import { openDraft } from '../src/draft-client.ts'
import { applySharedReceipt } from '../src/shared-changes.ts'

test('retries an isolated draft with the same revision and keeps a conflicting update pending', async () => {
  const calls = []
  const retries = []
  let revision = 0
  const client = {
    readLegacy(key) {
      assert.equal(key, 'legacy')
      return JSON.stringify({ revision: 'legacy' })
    },
    nextId: () => String(++revision),
    waitForRetry: async delay => { retries.push(delay) },
  }
  const draft = await openDraft(async (method, args) => {
    if (method === 'loadDraft') return null
    calls.push(args)
    if (calls.length === 1) throw new Error('lost reply')
    return calls.length === 2
  }, 's', 'main', 'legacy', client)
  assert.equal(draft.saved.revision, 'legacy')
  assert.equal(draft.migrate, true)
  const statuses = []
  draft.attach(status => statuses.push(status))
  draft.update({ revision: 'first' })
  draft.update({ revision: 'second' })
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(retries, [2000])
  assert.deepEqual(calls.map(({ id, expectedId }) => [id, expectedId]), [['1', null], ['1', null], ['2', '1']])
  assert.deepEqual(statuses, ['draftReady', 'draftSaving', 'draftRetry', 'draftSaving', 'draftConflict'])
  assert.equal(draft.pending, true)
  assert.equal(draft.migrate, false)
})

test('late shared receipts retain pending edits and do not roll back the clear marker', () => {
  const shared = { through: 0, clearedAt: 0, entries: [
    { number: 1, at: 1 }, { number: 2, at: 3 }, { number: 3, at: 2 },
  ] }
  applySharedReceipt(shared, 2, 2)
  applySharedReceipt(shared, 1, 1)
  assert.deepEqual(shared.entries.map(entry => entry.number), [2, 3])
  assert.equal(shared.through, 2)
  assert.equal(shared.clearedAt, 2)
})
