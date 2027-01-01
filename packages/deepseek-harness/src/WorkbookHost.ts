import type { SheetEditor, SheetEditorAdapters } from '../vendor/workbook/index.js'
import type { WorkbookBarAdapter } from './WorkbookBarAdapter'
import type { SharedChangesAdapter } from './SharedChangesAdapter'
import type { SharedHistory } from './protocol'
import type { WorkbookDownloadAdapter } from './WorkbookDownloadAdapter'

/** Per-editor host services. The workbook session owns disposal of the mounted bar. */
export interface WorkbookHost<Button> {
  readonly adapters: SheetEditorAdapters
  readonly viewport: { width: number; height: number }
  readonly downloads: WorkbookDownloadAdapter
  nextId(): string
  createBar(add: () => void, download: () => void, activate: (id: string) => void): WorkbookBarAdapter<Button>
  createSharedChanges(download: Button, history: SharedHistory, onClear: () => void): SharedChangesAdapter
  mountFormulaBar(editor: SheetEditor): void
}
