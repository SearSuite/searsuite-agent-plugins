import type { StoredDraft, DraftSnapshot } from './protocol'

/** Revision checks and writes form a single operation in the backing store. */
export abstract class DraftStoreAdapter {
  abstract loadDraft(sessionId: string, source: string): Promise<StoredDraft | null>
  abstract saveDraft(sessionId: string, source: string, expectedId: string | null, id: string, saved: DraftSnapshot): Promise<boolean>
}
