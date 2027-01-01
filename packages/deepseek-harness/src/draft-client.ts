import type { DraftClientAdapter } from './DraftClientAdapter'
import type { MessageKey } from './locale'
import type { Draft, DraftRpc, DraftWrite } from './protocol'

// The queue lives in the top-level window so closing a tab leaves its writer running.
export async function openDraft(rpc: DraftRpc, sessionId: string, source: string, legacyKey: string,
  client: DraftClientAdapter): Promise<Draft> {
  const args = { sessionId, source }
  const disk = await rpc('loadDraft', args)
  const legacy = disk ? null : client.readLegacy(legacyKey)
  // The host compares this ID with the current file before accepting a new snapshot.
  let expectedId = disk?.id ?? null
  // While one save is in flight, keep the newest complete snapshot for the next write.
  let queued: DraftWrite | null = null
  let writing = false
  let conflict = false
  let listener: ((status: MessageKey) => void) | undefined
  const draft: Draft = {
    saved: disk?.saved ?? (legacy ? JSON.parse(legacy) : null),
    migrate: Boolean(legacy),
    status: disk ? 'draftRestored' : 'draftReady',
    get pending() { return Boolean(queued || writing) },
    attach(notify) {
      listener = notify
      notify(draft.status)
      return () => { if (listener === notify) listener = undefined }
    },
    update(saved) {
      draft.saved = saved
      draft.migrate = false
      queued = { id: client.nextId(), saved }
      if (!conflict) void flush()
    }
  }
  function show(text: MessageKey) {
    draft.status = text
    listener?.(text)
  }
  async function flush() {
    if (writing || conflict) return
    while (queued) {
      const current = queued
      writing = true
      queued = null
      show('draftSaving')
      for (;;) {
        try {
          const ok = await rpc('saveDraft', { ...args, expectedId, ...current })
          if (!ok) {
            conflict = true
            queued ??= current
            writing = false
            show('draftConflict')
            return
          }
          expectedId = current.id
          break
        } catch {
          // Retry the same id even if the host committed before the response was lost.
          show('draftRetry')
          await client.waitForRetry(2000)
        }
      }
      writing = false
    }
    show('draftSaved')
  }
  return draft
}
