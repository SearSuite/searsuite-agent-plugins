import { DraftStoreAdapter } from '../DraftStoreAdapter'
import type { StoredDraft, DraftSnapshot } from '../protocol'
import { createHash } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { withFileLock, writeFileAtomic } from '@deepseek-ai/dsh-atomic-write'
import { resolveDshHome } from '@deepseek-ai/dsh-home-paths'

function draftPath(sessionId: string, source: string) {
  if (typeof sessionId !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(sessionId)) throw Error('invalidSession')
  const id = source === 'main' ? source : createHash('sha256').update(source).digest('hex')
  return join(resolveDshHome(), 'storages', 'searsuite', 'drafts', sessionId, id + '.json')
}

async function readDraft(path: string): Promise<StoredDraft | null> {
  try {
    const draft = JSON.parse(await readFile(path, 'utf8'))
    if (draft.version !== 1 || !draft.id || !draft.saved?.sheet?.workbook) throw Error('unreadableDraft')
    return draft
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return null
    throw error
  }
}

export class NodeDraftStore extends DraftStoreAdapter {
  loadDraft(sessionId: string, source: string) {
    return readDraft(draftPath(sessionId, source))
  }

  async saveDraft(sessionId: string, source: string, expectedId: string | null, id: string, saved: DraftSnapshot) {
    if (!saved?.sheet || !('workbook' in saved.sheet) || !id) throw Error('incompleteSnapshot')
    const path = draftPath(sessionId, source)
    await mkdir(dirname(path), { recursive: true, mode: 0o700 })
    // Read, compare and replace under one lock so two windows cannot both overwrite the same revision.
    // A repeated write ID means the previous save succeeded and only its reply was lost.
    return withFileLock(path, async () => {
      const current = await readDraft(path)
      if (current?.id === id) return true
      if ((current?.id ?? null) !== expectedId) return false
      const draft = { version: 1, id, updatedAt: new Date().toISOString(), saved }
      await writeFileAtomic(path, JSON.stringify(draft), { mode: 0o600, dirMode: 0o700 })
      return true
    })
  }
}
