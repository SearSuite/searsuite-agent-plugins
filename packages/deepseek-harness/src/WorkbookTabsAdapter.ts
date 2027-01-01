export interface TabInfo { readonly id: string; readonly name: string; readonly hidden?: boolean }

export abstract class WorkbookTabsAdapter<Target> {
  abstract readonly target: Target
  abstract render(sheets: readonly TabInfo[], activeSheet?: string): void
}
