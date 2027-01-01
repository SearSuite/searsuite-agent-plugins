import type { SharedHistory } from './protocol'

// A late acknowledgement must not erase newer or still-undelivered edits.
export function applySharedReceipt(shared: SharedHistory, through: number, clearedAt: number): void {
  shared.through = Math.max(shared.through, through)
  shared.clearedAt = Math.max(shared.clearedAt, clearedAt)
  shared.entries = shared.entries.filter(entry => entry.at > shared.clearedAt || entry.number > shared.through)
}
