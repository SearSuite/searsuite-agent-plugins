import type { WorkbookHost } from './WorkbookHost'
import { errorDetail, type SheetUI } from './locale'
import {
  SetSheetLocaleCommand,
  SheetI18nPlugin,
  type SheetEditor,
  createWorkbookDocumentState,
  createEmptySheetDocumentState,
  importExcelWorkbook,
  exportExcelWorkbook,
  createWorkbookEditor,
  createSheetDocumentStateExportRegistry,
  ActivateWorkbookSheetCommand,
  AddWorkbookSheetCommand,
  ExportWorkbookStateCommand,
  WorkbookActiveSheetEditorObservation,
  WorkbookSheetListObservation,
  WorkbookFormulaPlugin,
  WorkbookChangesObservation,
  type WorkbookChangesEvent,
  serializeWorkbookDocumentState,
  deserializeWorkbookDocumentState,
} from '../vendor/workbook/index.js'
import type { DraftSnapshot, WorkbookFile } from './protocol'

export function openWorkbook<Button>(
  file: WorkbookFile | null, saved: DraftSnapshot | null, host: WorkbookHost<Button>, ui: SheetUI,
  onActiveEditor: (editor: SheetEditor) => void,
  onCommit: (event: WorkbookChangesEvent) => void,
) {
  const codecs = { sheetRegistry: createSheetDocumentStateExportRegistry() }
  let documentState
  // Restore the last saved workbook before considering the original attachment or a blank sheet.
  if (saved?.sheet) documentState = deserializeWorkbookDocumentState(saved.sheet, codecs)
  else if (file) documentState = importExcelWorkbook({ bytes: new Uint8Array(file.bytes), workbookId: file.address })
  else documentState = createWorkbookDocumentState({
    id: host.nextId(), sheets: [{ id: 'main', name: 'Sheet1' }],
    sheetStates: { main: createEmptySheetDocumentState(1000, 26) }
  })
  const workbook = createWorkbookEditor({
    documentState, plugins: [WorkbookFormulaPlugin], sheetPlugins: [SheetI18nPlugin], adapters: host.adapters,
    viewport: host.viewport
  })
  let sheets = documentState.sheets
  const exportState = () => serializeWorkbookDocumentState(
    workbook.commands.run(ExportWorkbookStateCommand, undefined).result.documentState, codecs)
  if (saved?.activeSheet && sheets.some(sheet => !sheet.hidden && sheet.id === saved.activeSheet)) {
    workbook.commands.run(ActivateWorkbookSheetCommand, { sheetId: saved.activeSheet })
  }
  let activeSheet: string | undefined
  let activeEditor: SheetEditor | undefined
  let appliedLanguage: string | undefined
  function refreshLanguage() {
    const language = ui.locale.language()
    bar.refresh()
    if (activeEditor && language !== appliedLanguage) {
      activeEditor.commands.run(SetSheetLocaleCommand, { locale: language })
      appliedLanguage = language
    }
  }
  function downloadWorkbook() {
    try {
      const bytes = exportExcelWorkbook(exportState())
      host.downloads.save(bytes, file ? file.name.replace(/\.xlsx$/i, '') + ' (SearSuite).xlsx' : ui.locale.text('workbookName'))
    } catch (error) { ui.showStatus('exportFailed', errorDetail(error)) }
  }
  function addSheet() {
    const names = new Set(sheets.map(sheet => sheet.name.toLowerCase()))
    let index = 1
    while (names.has('sheet' + index)) index++
    try {
      workbook.commands.run(AddWorkbookSheetCommand, {
        sheet: { id: host.nextId(), name: 'Sheet' + index },
        sheetState: createEmptySheetDocumentState(1000, 26), activate: true
      })
    } catch (error) { ui.showStatus('addSheetFailed', errorDetail(error)) }
  }
  const bar = host.createBar(addSheet, downloadWorkbook,
    sheetId => workbook.commands.run(ActivateWorkbookSheetCommand, { sheetId }))
  const stopList = workbook.observations.subscribe(WorkbookSheetListObservation, list => {
    sheets = list
    bar.render(sheets, activeSheet)
  })
  // Switching tabs mounts a different sheet editor. Reconnect the formula bar and change listeners.
  const stop = workbook.observations.subscribe(WorkbookActiveSheetEditorObservation, ({ editor, sheetId }) => {
    activeEditor = editor
    appliedLanguage = undefined
    refreshLanguage()
    activeSheet = sheetId
    bar.render(sheets, activeSheet)
    host.mountFormulaBar(editor)
    onActiveEditor(editor)
  })
  const stopChanges = workbook.observations.subscribe(WorkbookChangesObservation, onCommit)
  const stopLocale = ui.locale.subscribe(refreshLanguage)
  return { exportState, download: bar.download, commands: workbook.commands, get sheets() { return sheets }, get activeSheet() { return activeSheet }, destroy() { stopLocale(); stopList(); stopChanges(); stop(); bar.destroy(); workbook.destroy() } }
}
