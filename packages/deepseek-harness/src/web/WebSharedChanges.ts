import { SharedChangesAdapter } from '../SharedChangesAdapter'
import clearIcon from '../assets/clear-history.svg'
import type { HumanEdit, SharedHistory } from '../protocol'
import type { MessageKey, UiLocale } from '../locale'

function describe(edit: HumanEdit): MessageKey {
  if (edit.scope === 'workbook') {
    if (edit.historyAction === 'undo') return 'sharedUndo'
    if (edit.historyAction === 'redo') return 'sharedRedo'
    const actions: Record<string, MessageKey> = {
      'workbook.addSheet': 'sharedAdd', 'workbook.removeSheet': 'sharedRemove',
      'workbook.renameSheet': 'sharedRename', 'workbook.moveSheet': 'sharedMove',
    }
    return actions[edit.transactionId ?? ''] ?? 'sharedBook'
  }
  if (edit.rows?.length) return 'sharedRows'
  if (edit.columns?.length) return 'sharedCols'
  if (edit.modules?.includes('sheet.data')) return 'sharedCells'
  if (edit.modules?.some(name => /style|format|fill|border|alignment/i.test(name))) return 'sharedStyle'
  return 'sharedSheet'
}

function location(edit: HumanEdit, locale: UiLocale) {
  if (edit.scope === 'workbook') {
    return edit.affectedSheets?.map(tab => tab.before && tab.after && tab.before !== tab.after
      ? tab.before + ' → ' + tab.after : tab.after ?? tab.before ?? tab.id).join(', ')
  }
  let target = edit.range ?? edit.cells?.join(', ')
  if (!edit.range && (edit.count ?? 0) > (edit.cells?.length ?? 0)) target += '…'
  if (edit.rows?.length) target = locale.text('rowLabel') + ' ' + edit.rows.join(', ')
  if (edit.columns?.length) target = locale.text('columnLabel') + ' ' + edit.columns.join(', ')
  return [edit.sheet ?? edit.sheetId, target].filter(Boolean).join(' · ')
}


export class WebSharedChanges extends SharedChangesAdapter {
  readonly render: () => void
  readonly destroy: () => void

  constructor(download: HTMLButtonElement, history: SharedHistory, locale: UiLocale, onClear: () => void) {
    super()
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'sheet-shared'
    const panel = document.createElement('section')
    panel.popover = 'auto'
    panel.className = 'sheet-shared-panel'
    panel.id = 'shared-edits'
    button.popoverTargetElement = panel
    const header = document.createElement('header')
    const clear = document.createElement('button')
    clear.type = 'button'
    const image = document.createElement('img')
    image.src = clearIcon
    image.alt = ''
    image.width = image.height = 16
    clear.append(image)
    clear.addEventListener('click', onClear)
    const title = document.createElement('strong')
    title.id = 'shared-edits-title'
    panel.setAttribute('aria-labelledby', title.id)
    const list = document.createElement('ul')
    header.append(title, clear)
    panel.append(header, list)
    download.before(button)
    document.body.append(panel)

    function render() {
      const visible = history.entries.filter(entry => entry.at > history.clearedAt)
      title.textContent = locale.text('sharedChanges')
      clear.title = locale.text('clearHistory')
      clear.setAttribute('aria-label', clear.title)
      clear.disabled = visible.length === 0
      button.textContent = title.textContent + (visible.length ? ' · ' + visible.length : '')
      if (!panel.matches(':popover-open')) return
      const items = visible.slice().reverse().map(entry => {
        const row = document.createElement('li')
        const subject = document.createElement('div')
        const where = document.createElement('small')
        where.textContent = location(entry.edit, locale) ?? ''
        subject.append(locale.text(describe(entry.edit)), where)
        const status = document.createElement('span')
        const delivered = entry.number <= history.through
        status.textContent = locale.text(delivered ? 'sharedDelivered' : 'sharedPending')
        status.className = delivered ? 'delivered' : 'pending'
        row.append(subject, status)
        return row
      })
      if (!items.length) {
        const empty = document.createElement('li')
        empty.className = 'empty'
        empty.textContent = locale.text('sharedEmpty')
        items.push(empty)
      }
      list.replaceChildren(...items)
    }
    panel.addEventListener('toggle', render)
    const stop = locale.subscribe(render)
    render()
    this.render = render
    this.destroy = () => {
      stop()
      panel.removeEventListener('toggle', render)
      clear.removeEventListener('click', onClear)
      button.remove()
      panel.remove()
    }
  }
}
