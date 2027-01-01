import { mountSheet } from './mount'
import type { DraftClientAdapter } from './DraftClientAdapter'
import type { SheetFeedbackAdapter } from './SheetFeedbackAdapter'
import type { UiLocale } from './locale'
import { WebDraftClient } from './web/WebDraftClient'
import { WebSheetFeedback } from './web/WebSheetFeedback'

export interface PanelAdapters {
  readonly mountSheet: typeof mountSheet
  createFeedback(frame: HTMLIFrameElement, win: Window, status: HTMLElement, locale: UiLocale): SheetFeedbackAdapter
  createDraftClient(): DraftClientAdapter
}

// The panel lives in the outer window. Keep the workbook bundle in its iframe.
export const panelAdapters: PanelAdapters = {
  mountSheet,
  createFeedback: (frame, win, status, locale) => new WebSheetFeedback(frame, win, status, locale),
  createDraftClient: () => new WebDraftClient(),
}
