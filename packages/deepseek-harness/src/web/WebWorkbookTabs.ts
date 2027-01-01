import { WorkbookTabsAdapter } from '../WorkbookTabsAdapter'
import type { TabInfo } from '../WorkbookTabsAdapter'

export class WebWorkbookTabs extends WorkbookTabsAdapter<HTMLElement> {
  readonly target = document.createElement('div')
  readonly #activate: (id: string) => void

  constructor(activate: (id: string) => void) {
    super()
    this.#activate = activate
    this.target.className = 'sheet-tabs'
  }

  render(sheets: readonly TabInfo[], activeSheet?: string): void {
    const tabs = this.target
    const buttons = sheets.filter(sheet => !sheet.hidden).map(sheet => {
      const button = document.createElement('button')
      button.textContent = sheet.name
      button.setAttribute('aria-pressed', String(sheet.id === activeSheet))
      button.onclick = () => this.#activate(sheet.id)
      return button
    })
    tabs.replaceChildren(...buttons)
    tabs.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
}
