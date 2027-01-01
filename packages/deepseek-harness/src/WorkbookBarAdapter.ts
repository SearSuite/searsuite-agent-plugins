import type { TabInfo } from './WorkbookTabsAdapter'

export abstract class WorkbookBarAdapter<Button> {
  abstract readonly download: Button
  abstract refresh(): void
  abstract render(sheets: readonly TabInfo[], activeSheet?: string): void
  abstract destroy(): void
}
