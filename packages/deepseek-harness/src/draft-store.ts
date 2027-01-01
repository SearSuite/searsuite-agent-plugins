import type { DraftStoreAdapter } from './DraftStoreAdapter'
import { NodeDraftStore } from './node/NodeDraftStore'

export function createDraftStore(): DraftStoreAdapter {
  return new NodeDraftStore()
}
