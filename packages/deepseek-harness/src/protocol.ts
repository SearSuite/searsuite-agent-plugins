import type { serializeWorkbookDocumentState } from '../vendor/workbook/index.js'

import type { MessageKey, SheetUI } from './locale'

export type CommandScope = 'sheet' | 'workbook'
export type CellValue = string | number | boolean | null

export type SheetCommand = { range: string; revision: string } & (
  | { command: 'clear' | 'select' | 'merge' | 'unmerge' }
  | { command: 'fill'; color: `#${string}` | null }
  | { command: 'paste'; rows: CellValue[][] }
  | { command: 'rowHeight' | 'columnWidth'; pixels: number }
)

export interface CommandFilter {
  scope?: CommandScope
  search?: string
  id?: string
}

export interface ToolArguments {
  searsuite_command: SheetCommand
  searsuite_commands: CommandFilter
  searsuite_run_command: { scope: CommandScope; id: string; input?: unknown; revision: string }
  searsuite_query: { query: 'selection' | 'style' | 'cells'; range?: string; format?: 'rows' | 'entries'; limit?: number }
  searsuite_observe: Record<string, never>
}

export type SheetRequest = {
  [Name in keyof ToolArguments]: { name: Name; args: ToolArguments[Name] }
}[keyof ToolArguments]
export type SheetJob = SheetRequest & { id: string; expires: number }

// Keep notifications small enough to include directly in the next model step.
export interface HumanEdit {
  revision: string
  sequence: number
  scope: CommandScope
  sheetId?: string
  sheet?: string
  modules?: string[]
  cells?: string[]
  range?: string
  rows?: number[]
  columns?: string[]
  count?: number
  transactionId?: string
  historyAction?: string
  affectedSheets?: { id: string; before?: string; after?: string }[]
  affectedSheetCount?: number
  metadataChanged?: boolean
}

export interface SharedEdit {
  number: number
  at: number
  edit: HumanEdit
}

// Hidden edits stay in the delivery queue until Harness acknowledges them.
export interface SharedHistory {
  stream: string
  number: number
  through: number
  clearedAt: number
  entries: SharedEdit[]
}

export interface DraftSnapshot {
  sharedHistory?: SharedHistory
  sheet: ReturnType<typeof serializeWorkbookDocumentState>
  activeSheet?: string
  revision?: string
  lastEdit?: { by: string; at: string } | null
  notice?: HumanEdit | null
}

export interface DraftWrite {
  id: string
  saved: DraftSnapshot
}

export interface StoredDraft extends DraftWrite {
  version: 1
  updatedAt: string
}

export interface DraftAddress {
  sessionId: string
  source: string
}

export interface DraftRpc {
  (method: 'loadDraft', args: DraftAddress): Promise<StoredDraft | null>
  (method: 'saveDraft', args: DraftAddress & DraftWrite & { expectedId: string | null }): Promise<boolean>
}

export interface Draft {
  saved: DraftSnapshot | null
  migrate: boolean
  status: MessageKey
  readonly pending: boolean
  attach(notify: (status: MessageKey) => void): () => void
  update(saved: DraftSnapshot): void
}

export interface WorkbookFile {
  address: string
  name: string
  bytes: Uint8Array<ArrayBuffer>
}

export interface SheetReply {
  id: string
  result?: string
  error?: string
}
export interface PanelState { sheet?: string; editing: boolean; recentHumanEdits: HumanEdit[]; stream: string; pending: SharedEdit[] }
export interface ExchangeResponse { job: SheetJob | null; through: number; clearedAt: number }
// The sidebar sends its previous result and current selection, then receives the next pending job.
export type Exchange = (reply: SheetReply | null, selection: string, signal: AbortSignal,
  notice: HumanEdit | null, state: PanelState) => Promise<ExchangeResponse | null>

export type StartSheet = (sessionId: string, exchange: Exchange, signal: AbortSignal,
  file: WorkbookFile | null, memory: Draft, ui: SheetUI) => Promise<void>
