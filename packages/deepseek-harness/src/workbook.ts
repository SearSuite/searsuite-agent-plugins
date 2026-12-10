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
  SheetViewCapability,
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
import brandLogo from './assets/searsuite-logo.png'
import savingIcon from './assets/saving.svg'
import { createBrowserAdapters } from './adapters'

export function openWorkbook(
  file: WorkbookFile | null, saved: DraftSnapshot | null, canvas: HTMLCanvasElement, ui: SheetUI,
  onActiveEditor: (editor: SheetEditor) => void,
  onCommit: (event: WorkbookChangesEvent) => void
) {
  const codecs = { sheetRegistry: createSheetDocumentStateExportRegistry() }
  let documentState
  // Restore the last saved workbook before considering the original attachment or a blank sheet.
  if (saved?.sheet) documentState = deserializeWorkbookDocumentState(saved.sheet, codecs)
  else if (file) documentState = importExcelWorkbook({ bytes: new Uint8Array(file.bytes), workbookId: file.address })
  else documentState = createWorkbookDocumentState({
    id: crypto.randomUUID(), sheets: [{ id: 'main', name: 'Sheet1' }],
    sheetStates: { main: createEmptySheetDocumentState(1000, 26) }
  })
  const workbook = createWorkbookEditor({
    documentState, plugins: [WorkbookFormulaPlugin], sheetPlugins: [SheetI18nPlugin], adapters: createBrowserAdapters(canvas),
    viewport: { width: canvas.clientWidth, height: canvas.clientHeight }
  })
  let sheets = documentState.sheets
  const exportState = () => serializeWorkbookDocumentState(
    workbook.commands.run(ExportWorkbookStateCommand, undefined).result.documentState, codecs)
  const status = document.querySelector('output')
  const formulaBar = document.querySelector<HTMLElement>('#formula')
  if (!status || !formulaBar) throw Error(ui.locale.text('panelMissing'))
  const bar = document.createElement('nav')
  bar.className = 'sheet-footer'
  const tabs = document.createElement('div')
  tabs.className = 'sheet-tabs'
  const add = document.createElement('button')
  add.className = 'sheet-add'
  add.textContent = '+'
  const homepage = document.createElement('a')
  homepage.className = 'sheet-brand'
  homepage.href = 'https://searsuite.com/'
  homepage.target = '_blank'
  homepage.rel = 'noopener noreferrer'
  const logo = document.createElement('img')
  logo.src = brandLogo
  logo.width = logo.height = 16
  const spinner = document.createElement('img')
  spinner.className = 'sheet-saving-icon'
  spinner.src = savingIcon
  spinner.width = spinner.height = 16
  spinner.alt = ''
  homepage.append(logo, spinner)
  const beta = document.createElement('span')
  beta.className = 'sheet-beta'
  beta.textContent = 'Beta'
  if (saved?.activeSheet && sheets.some(sheet => !sheet.hidden && sheet.id === saved.activeSheet)) {
    workbook.commands.run(ActivateWorkbookSheetCommand, { sheetId: saved.activeSheet })
  }
  let activeSheet: string | undefined
  const download = document.createElement('button')
  download.className = 'sheet-download'
  const downloadLabel = document.createElement('span')
  download.innerHTML = `
    <svg
      aria-hidden="true"
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d="M8 2v7.5m-3-3 3 3 3-3M2.5 10v2.5a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V10" />
    </svg>
  `
  download.append(downloadLabel)

  const feedback = document.createElement('a')
  feedback.className = 'sheet-feedback'
  feedback.href = 'https://github.com/SearSuite/searsuite-agent-plugins/issues/new'
  feedback.target = '_blank'
  feedback.rel = 'noopener noreferrer'
  feedback.innerHTML = `
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16"
         fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round">
      <path d="M3 2.8h10a1 1 0 0 1 1 1v6.6a1 1 0 0 1-1 1H7l-3.5 2.5v-2.5H3a1 1 0 0 1-1-1V3.8a1 1 0 0 1 1-1Z" />
      <path d="M5 6.3h6M5 8.5h4" />
    </svg>
  `
  const feedbackLabel = document.createElement('span')
  feedback.append(feedbackLabel)
  let activeEditor: SheetEditor | undefined
  let appliedLanguage: string | undefined
  function refreshLanguage() {
    const language = ui.locale.language()
    homepage.setAttribute('aria-label', ui.locale.text('openWebsite'))
    logo.alt = ui.locale.text('website')
    downloadLabel.textContent = ui.locale.text('download')
    feedbackLabel.textContent = ui.locale.text('feedback')
    feedback.title = ui.locale.text('reportIssue')
    feedback.setAttribute('aria-label', feedback.title)
    add.title = ui.locale.text('addSheet')
    add.setAttribute('aria-label', add.title)
    if (activeEditor && language !== appliedLanguage) {
      activeEditor.commands.run(SetSheetLocaleCommand, { locale: language })
      appliedLanguage = language
    }
  }
  download.onclick = () => {
    try {
      const bytes = exportExcelWorkbook(exportState())
      const blob = new Blob([bytes.buffer instanceof ArrayBuffer
        ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)
        : Uint8Array.from(bytes)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = file ? file.name.replace(/\.xlsx$/i, '') + ' (SearSuite).xlsx' : ui.locale.text('workbookName')
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch (error) { ui.showStatus('exportFailed', errorDetail(error)) }
  }
  add.onclick = () => {
    const names = new Set(sheets.map(sheet => sheet.name.toLowerCase()))
    let index = 1
    while (names.has('sheet' + index)) index++
    try {
      workbook.commands.run(AddWorkbookSheetCommand, {
        sheet: { id: crypto.randomUUID(), name: 'Sheet' + index },
        sheetState: createEmptySheetDocumentState(1000, 26), activate: true
      })
    } catch (error) { ui.showStatus('addSheetFailed', errorDetail(error)) }
  }
  status.before(bar)
  bar.append(homepage, beta, tabs, add, download, feedback)
  function paintTabs() {
    const buttons = sheets.filter(sheet => !sheet.hidden).map(sheet => {
      const button = document.createElement('button')
      button.textContent = sheet.name
      button.setAttribute('aria-pressed', String(sheet.id === activeSheet))
      button.onclick = () => workbook.commands.run(ActivateWorkbookSheetCommand, { sheetId: sheet.id })
      return button
    })
    tabs.replaceChildren(...buttons)
    tabs.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  const stopList = workbook.observations.subscribe(WorkbookSheetListObservation, list => {
    sheets = list
    paintTabs()
  })
  // Switching tabs mounts a different sheet editor. Reconnect the formula bar and change listeners.
  const stop = workbook.observations.subscribe(WorkbookActiveSheetEditorObservation, ({ editor, sheetId }) => {
    activeEditor = editor
    appliedLanguage = undefined
    refreshLanguage()
    activeSheet = sheetId
    paintTabs()
    editor.services.require(SheetViewCapability.FormulaBar).mount(formulaBar)
    onActiveEditor(editor)
  })
  const stopChanges = workbook.observations.subscribe(WorkbookChangesObservation, onCommit)
  const stopLocale = ui.locale.subscribe(refreshLanguage)
  return { exportState, download, commands: workbook.commands, get sheets() { return sheets }, get activeSheet() { return activeSheet }, destroy() { stopLocale(); stopList(); stopChanges(); stop(); workbook.destroy() } }
}
