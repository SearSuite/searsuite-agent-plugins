import type { LocaleRuntime } from '@deepseek-ai/dsh-client-locale/client'

const en = {
  clearHistory: 'Clear history',
  sharedChanges: 'Edits shared with Agent',
  sharedEmpty: 'Your spreadsheet edits will be shared with the agent on its next step.',
  sharedPending: 'Pending',
  sharedDelivered: 'Agent notified',
  sharedCells: 'Edited cell contents',
  sharedStyle: 'Changed formatting',
  sharedRows: 'Changed row height',
  sharedCols: 'Changed column width',
  sharedSheet: 'Updated worksheet',
  sharedBook: 'Updated workbook',
  sharedAdd: 'Added worksheet',
  sharedRename: 'Renamed worksheet',
  sharedRemove: 'Removed worksheet',
  sharedMove: 'Moved worksheet',
  sharedUndo: 'Undid a change',
  sharedRedo: 'Redid a change',
  rowLabel: 'Row',
  columnLabel: 'Column',
  sheet: 'SearSuite Sheet',
  openSheet: 'Open this conversation’s spreadsheet',
  guide: 'Edit the spreadsheet with the agent in this conversation',
  opening: 'Opening spreadsheet…',
  alreadyOpen: 'This spreadsheet is open in another panel.',
  openFailed: 'Could not open the spreadsheet',
  panelMissing: 'The spreadsheet panel is incomplete.',
  website: 'SearSuite website',
  openWebsite: 'Open the SearSuite website',
  addSheet: 'New sheet',
  addSheetFailed: 'Could not add the sheet',
  download: 'Download Excel',
  feedback: 'Feedback',
  reportIssue: 'Report an issue on GitHub',
  workbookName: 'SearSuite Workbook.xlsx',
  exportFailed: 'Excel export failed',
  connectionLost: 'Connection interrupted',
  draftFailed: 'Could not create the draft. Download Excel to keep your changes.',
  draftRestored: 'Draft restored',
  draftReady: 'Edits are saved automatically',
  draftSaving: 'Saving draft…',
  draftSaved: 'Draft saved',
  draftConflict: 'Another window updated the draft. Download Excel to keep your changes in this window.',
  draftRetry: 'Could not save the draft. Retrying… Download Excel before quitting.',
  invalidSession: 'Invalid session ID.',
  unreadableDraft: 'This draft version cannot be read.',
  incompleteSnapshot: 'The workbook snapshot is incomplete.',
}

export type MessageKey = keyof typeof en
const zh: Record<MessageKey, string> = {
  clearHistory: '清空记录',
  sharedChanges: '与 Agent 共享的修改',
  sharedEmpty: '你修改表格后，Agent 会在下一步收到变更摘要。',
  sharedPending: '待发送',
  sharedDelivered: '已告知 Agent',
  sharedCells: '修改了单元格内容',
  sharedStyle: '调整了格式',
  sharedRows: '调整了行高',
  sharedCols: '调整了列宽',
  sharedSheet: '修改了工作表',
  sharedBook: '修改了工作簿',
  sharedAdd: '新建了工作表',
  sharedRename: '重命名了工作表',
  sharedRemove: '删除了工作表',
  sharedMove: '移动了工作表',
  sharedUndo: '撤销了修改',
  sharedRedo: '重做了修改',
  rowLabel: '行',
  columnLabel: '列',
  sheet: 'SearSuite 表格',
  openSheet: '打开当前会话的表格',
  guide: '与当前对话的 Agent 共同编辑',
  opening: '正在打开表格…',
  alreadyOpen: '此表格已在另一个面板打开',
  openFailed: '无法打开表格',
  panelMissing: '表格面板元素缺失',
  website: 'SearSuite 官网',
  openWebsite: '打开 SearSuite 官网',
  addSheet: '新建工作表',
  addSheetFailed: '无法新建工作表',
  download: '下载 Excel',
  feedback: '反馈',
  reportIssue: '在 GitHub 上反馈问题',
  workbookName: 'SearSuite 工作簿.xlsx',
  exportFailed: '导出 Excel 失败',
  connectionLost: '连接中断',
  draftFailed: '草稿生成失败，请下载 Excel 保留修改',
  draftRestored: '草稿已恢复',
  draftReady: '编辑后自动保存草稿',
  draftSaving: '正在保存草稿…',
  draftSaved: '草稿已保存',
  draftConflict: '另一窗口已更新草稿。请下载 Excel 保留本窗口的修改',
  draftRetry: '草稿保存失败，正在重试。退出前请下载 Excel',
  invalidSession: '无效的会话 ID',
  unreadableDraft: '无法读取此版本的表格草稿',
  incompleteSnapshot: '工作簿快照不完整',
}

// Harness resolves its automatic/system setting before publishing the active language.
export function followHarnessLocale(runtime: Pick<LocaleRuntime, 'getSnapshot' | 'subscribe'>) {
  const language = () => /^zh(?:-|$)/i.test(runtime.getSnapshot().active) ? 'zh' : 'en'
  return {
    language,
    text: (key: MessageKey) => (language() === 'zh' ? zh : en)[key],
    subscribe: (listener: () => void) => runtime.subscribe(listener),
  }
}

export type UiLocale = ReturnType<typeof followHarnessLocale>
export interface SheetUI {
  locale: UiLocale
  showStatus(key: MessageKey, detail?: string): void
}

export function errorDetail(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
