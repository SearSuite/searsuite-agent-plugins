import type { MessageKey } from './locale'

/** Per-panel feedback. Closing a panel cancels its pending status work. */
export abstract class SheetFeedbackAdapter {
  abstract showStatus(key: MessageKey, detail?: string): void
  abstract destroy(): void
}
