import { applySharedReceipt } from './shared-changes'
import { errorDetail } from './locale'
import {
  type SheetEditor,
  ReadSheetCellDataQuery,
  type CellMatrixElement,
  GetSelection,
  SelectRangeCommand,
  IsCellEditingQuery,
  SheetFormulaBarObservation,
  waitForFormulaIdle,
  GetFormulaCellStatusCommand,
  serializeSheetDocumentState,
  type WorkbookChangesEvent,
  type WorkbookDocumentState,
} from '../vendor/workbook/index.js'
import type { SheetReply, SheetRequest, SharedHistory, StartSheet } from './protocol'
import { isRecord, listNativeCommands, runNativeCommand, sheetCommandData } from './native-commands'
import { openWorkbook } from './workbook'
import { createWorkbookHost } from './adapters'
import { bounds, rangeBounds, readStyle, runSheetCommand } from './sheet-actions'
import { address, summarizeChange } from './workbook-changes'

export function createSheetStarter(createHost: typeof createWorkbookHost): StartSheet {
  return (...args) => startSheet(createHost, ...args)
}

window.startSearSuite = createSheetStarter(createWorkbookHost)

async function startSheet(createHost: typeof createWorkbookHost,
  ...[sessionId, exchange, signal, file, memory, ui]: Parameters<StartSheet>) {
  const saved = memory.saved
  const canvas = document.querySelector('canvas')
  if (!canvas) throw Error(ui.locale.text('panelMissing'))
  let editor: SheetEditor
  const host = createHost(canvas, ui.locale)
  let workbook: ReturnType<typeof openWorkbook<HTMLButtonElement>>
  let stopSheet: (() => void) | undefined
  let changedBy = 'human', revision = saved?.revision ?? host.nextId(), lastEdit = saved?.lastEdit ?? null
  let latestNotice = saved?.notice ?? null
  const recentHumanEdits = latestNotice ? [latestNotice] : []
  const shared: SharedHistory = saved?.sharedHistory ?? {
    stream: host.nextId(), number: 0, through: 0, clearedAt: 0, entries: [],
  }
  let renderHistory: (() => void) | undefined
  let latestCommit: ReturnType<typeof summarizeChange> | null = null
  const sheetName = () => workbook.sheets.find(sheet => sheet.id === workbook.activeSheet)?.name
  let agentEditOwner: SheetEditor | undefined
  function releaseAgentEdit() { agentEditOwner = undefined }
  for (const event of ['pointerdown', 'keydown', 'beforeinput', 'compositionstart']) {
    document.addEventListener(event, () => { releaseAgentEdit(); changedBy = 'human' }, { capture: true, signal })
  }
  let observedCell: string | null = null
  let observedEditing = false
  let wakeExchange: (() => void) | undefined
  let noticePending = false
  const selection = () => editor.queries.run(GetSelection, undefined) ?? { start: [0,0], end: [0,0] }
  // Document commits from every sheet share the same revision guard and draft writer.
  function onCommit(event: WorkbookChangesEvent) {
    revision = host.nextId()
    latestCommit = summarizeChange(event, revision, workbook.sheets)
    lastEdit = { by: changedBy, at: new Date().toISOString() }
    if (changedBy === 'human') {
      latestNotice = latestCommit
      recentHumanEdits.push(latestNotice)
      if (recentHumanEdits.length > 8) recentHumanEdits.shift()
      shared.entries.push({ edit: latestNotice, number: ++shared.number, at: Date.now() })
      renderHistory?.()
      noticePending = true
      wakeExchange?.()
    }
    queueSave()
  }
  async function execute({ name, args }: SheetRequest) {
    const targetRevision = () => revision + ':' + workbook.activeSheet
    const context = () => {
      const { start, end } = selection()
      return { revision: targetRevision(), sheet: sheetName(), lastEdit, selection: address(start) + ':' + address(end),
        editing: editor.queries.run(IsCellEditingQuery, undefined) }
    }
    if (name === 'searsuite_observe') {
      return { ...context(), activeCell: observedCell, editing: observedEditing,
        commit: latestCommit, latestHumanEdit: latestNotice, recentHumanEdits }
    }
    const buses = { sheet: editor.commands, workbook: workbook.commands }
    if (name === 'searsuite_commands') {
      return { ...context(), activeSheetId: workbook.activeSheet, sheets: workbook.sheets,
        commands: listNativeCommands(buses, args) }
    }
    const data = editor.queries.run(ReadSheetCellDataQuery, undefined)
    if (name === 'searsuite_command' || name === 'searsuite_run_command') {
      // A tool call carries the revision the agent last read. An intervening edit requires a fresh read.
      if (args.revision !== targetRevision()) throw Error('Sheet changed. Query the sheet again before writing.')
      const editing = editor.queries.run(IsCellEditingQuery, undefined)
      const native = name === 'searsuite_run_command'
      if (editing && !(native && agentEditOwner === editor)) throw Error('The user is editing a cell. Retry after they commit.')
      changedBy = 'Agent'
      try {
        if (name === 'searsuite_run_command') {
          const pending = runNativeCommand(buses, args.scope, args.id, args.input)
          if (args.scope === 'sheet' && editor.queries.run(IsCellEditingQuery, undefined)) agentEditOwner = editor
          else releaseAgentEdit()
          const result = await pending
          if (isRecord(result) && result.documentState) {
            if (args.id === 'workbook.exportState') result.documentState = workbook.exportState()
            else {
              const { id, sheets, metadata } = result.documentState as WorkbookDocumentState<unknown>
              result.workbook = { id, sheets, metadata }
              delete result.documentState
            }
          }
          if (isRecord(result) && result.sheetState) {
            result.sheetState = serializeSheetDocumentState(result.sheetState as Parameters<typeof serializeSheetDocumentState>[0])
          }
          return { success: true, ...context(), scope: args.scope, id: args.id, result }
        }
        const result = runSheetCommand(editor, args, data.shape)
        const dataResult = await sheetCommandData(result)
        return { success: true, ...context(), command: args.command, result: dataResult,
          range: result.range ? address(result.range.start) + ':' + address(result.range.end) : args.range }
      } finally { changedBy = 'human' }
    }
    if (name !== 'searsuite_query') throw Error('Unknown sheet operation.')
    const { query } = args
    if (query !== 'cells' && (args.format !== undefined || args.limit !== undefined)) {
      throw Error('format and limit apply to cells queries only.')
    }
    if (query === 'selection') return { ...context(), shape: data.shape }
    if (query === 'style') {
      const label = args.range ?? address(selection().start)
      return { ...context(), cell: label, style: readStyle(editor, label, data.shape) }
    }
    if (query !== 'cells') throw Error('Unknown sheet query.')
    const format = args.format === undefined ? 'rows' : args.format
    if (format !== 'entries' && format !== 'rows') throw Error('Expected format rows or entries.')
    if (format === 'rows' && args.limit !== undefined) throw Error('limit applies to entries only.')
    const limit = args.limit === undefined ? 20 : args.limit
    if (!Number.isInteger(limit) || limit < 1 || limit > 400) throw Error('Specify an integer limit from 1 to 400.')
    const active = editor
    const requestedRevision = targetRevision()
    // Formula results can settle asynchronously. Check the editor and revision again after waiting.
    await waitForFormulaIdle(active.commands)
    if (active !== editor || requestedRevision !== targetRevision()) throw Error('The worksheet changed during the query. Query again.')
    const snapshot = context()
    const range = args.range ?? snapshot.selection
    const readValue = (cell: CellMatrixElement | null, row: number, col: number) => {
      if (cell?.type !== 'formula') return cell?.value ?? null
      const { status } = active.commands.run(GetFormulaCellStatusCommand, { row, col })
      return { formula: cell.formula, result: status.result }
    }
    if (format === 'entries') {
      const { anchor, focus } = rangeBounds(range, data.shape)
      if (!data.someStoredInRange) throw Error('The sheet reader does not support stored entries.')
      const entries: [string, unknown][] = []
      data.someStoredInRange(...anchor, ...focus, (cell, row, col) => {
        entries.push([address([row, col]), readValue(cell, row, col)])
        return entries.length === limit
      })
      return { revision: snapshot.revision, entries }
    }
    const { anchor: [r,c], focus: [r2,c2] } = bounds(range, data.shape)
    const rows = []
    for (let row = r; row <= r2; row++) {
      const values = []
      for (let col = c; col <= c2; col++) {
        const cell = data.getItem(row,col)
        values.push(readValue(cell, row, col))
      }
      rows.push(values)
    }
    return { ...snapshot, range, rows }
  }
  workbook = openWorkbook(file, saved, host, ui, active => {
    stopSheet?.()
    releaseAgentEdit()
    editor = active
    if (!active.queries.run(GetSelection, undefined)) {
      active.commands.run(SelectRangeCommand, { anchor: [0, 0], focus: [0, 0] })
    }
    stopSheet = active.observations.subscribe(SheetFormulaBarObservation, state => {
      observedCell = state.cell ? address(state.cell) : null
      observedEditing = state.editing
    })
    if (workbook && (lastEdit || memory.saved)) queueSave()
  }, onCommit)
  function updateHistory(through: number, clearedAt: number) {
    applySharedReceipt(shared, through, clearedAt)
    renderHistory?.()
    if (shared.number) queueSave()
  }
  const historyView = host.createSharedChanges(workbook.download, shared, () => {
    updateHistory(shared.through, Date.now())
  })
  renderHistory = () => historyView.render()
  let scheduled = false
  const detachStatus = memory.attach(ui.showStatus)
  const save = () => {
    if (!scheduled) return
    scheduled = false
    try {
      memory.update({ sheet: workbook.exportState(), activeSheet: workbook.activeSheet, revision, lastEdit, notice: latestNotice, sharedHistory: structuredClone(shared) })
    } catch (error) {
      ui.showStatus('draftFailed', errorDetail(error))
    }
  }
  // One editor action can publish several changes. Capture the final workbook once they finish.
  function queueSave() {
    if (scheduled) return
    scheduled = true
    queueMicrotask(save)
  }
  if (memory.migrate) queueSave()
  signal.addEventListener('abort', save, { once: true })
  let reply: SheetReply | null = null
  try {
    while (!signal.aborted) {
      try {
        noticePending = false
        const current = selection()
        const previousReplyId: string | undefined = reply ? reply.id : undefined
        const response = await exchange(reply, address(current.start) + ':' + address(current.end), signal, latestNotice, { sheet: sheetName(), editing: observedEditing, recentHumanEdits,
          stream: shared.stream, pending: shared.entries.filter(entry => entry.number > shared.through).slice(0, 8) })
        if (signal.aborted) break
        if (response && (response.through > shared.through || response.clearedAt > shared.clearedAt)) {
          updateHistory(response.through, response.clearedAt)
        }
        const job = response?.job
        if (!job) reply = null
        else if (job.id !== previousReplyId && Date.now() < job.expires) {
          try { reply = { id: job.id, result: JSON.stringify(await execute(job)) } }
          catch (error) { reply = { id: job.id, error: (error instanceof Error ? error.message : String(error)) } }
          continue
        }
      } catch (error) { if (!signal.aborted) ui.showStatus('connectionLost', errorDetail(error)) }
      if (noticePending || signal.aborted) continue
      await new Promise<void>(resolve => {
        const timer = setTimeout(done, 300)
        function done() {
          clearTimeout(timer)
          signal.removeEventListener('abort', done)
          wakeExchange = undefined
          resolve()
        }
        wakeExchange = done
        signal.addEventListener('abort', done, { once: true })
      })
    }
  } finally { signal.removeEventListener('abort', save); detachStatus(); historyView.destroy(); stopSheet?.(); workbook.destroy() }
}
