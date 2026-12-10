import {
  type WorkbookChangesEvent,
  type WorkbookSheetDescriptor,
} from '../vendor/workbook/index.js'
import type { HumanEdit } from './protocol'

export function address([row, column]: readonly number[]) {
  let col = column + 1, letters = ''
  while (col) { letters = String.fromCharCode(65 + (col - 1) % 26) + letters; col = Math.floor((col - 1) / 26) }
  return letters + (row + 1)
}

// Only cell updates use a row/column address. Other operation families still report their modules.
export function summarizeChange(event: WorkbookChangesEvent, revision: string, sheets: readonly WorkbookSheetDescriptor[]): HumanEdit {
  const { scope, sequence } = event
  if (event.scope === 'sheet') {
    const cells = new Set<string>()
    const rows = new Set<number>(), columns = new Set<string>()
    let top = Infinity, left = Infinity, bottom = -1, right = -1
    const modules = new Set<string>()
    for (const change of event.changes) {
      for (const key of change.modules) modules.add(key)
      if (change.detail?.family !== 'sear.matrix' || change.detail.version !== 1) continue
      for (const batch of change.detail.batches) {
        if (!Array.isArray(batch)) continue
        for (const op of batch) {
          if (Array.isArray(op?.p) && op.p.length === 1 && Number.isSafeInteger(op.p[0]) && op.p[0] >= 0) {
            if (op.rr && rows.size < 12) rows.add(op.p[0] + 1)
            if (op.rc && columns.size < 12) columns.add(address([0, op.p[0]]).slice(0, -1))
          }
          if (op?.uc && Array.isArray(op.p) && op.p.length === 2 && op.p.every((n: unknown) => Number.isSafeInteger(n) && Number(n) >= 0)) {
            cells.add(address(op.p))
            const [row, col] = op.p
            top = Math.min(top, row); left = Math.min(left, col)
            bottom = Math.max(bottom, row); right = Math.max(right, col)
          }
        }
      }
    }
    return { revision, scope, sequence, sheetId: event.sheetId, sheet: sheets.find(s => s.id === event.sheetId)?.name,
      ...(rows.size && { rows: [...rows] }), ...(columns.size && { columns: [...columns] }),
      ...(cells.size > 1 && cells.size === (bottom - top + 1) * (right - left + 1) && {
        range: address([top, left]) + ':' + address([bottom, right]),
      }),
      modules: [...modules], count: cells.size, cells: Array.from(cells).slice(0, 12) }
  }

  const before = new Map(event.beforeSheets.map((sheet, index) => [sheet.id, { sheet, index }]))
  const after = new Map(event.afterSheets.map((sheet, index) => [sheet.id, { sheet, index }]))
  const affected = new Set(event.changedSheetIds)
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const previous = before.get(id), next = after.get(id)
    if (previous?.index !== next?.index || JSON.stringify(previous?.sheet) !== JSON.stringify(next?.sheet)) affected.add(id)
  }
  const affectedSheets = Array.from(affected).slice(0, 12).map(id => ({ id, before: before.get(id)?.sheet.name, after: after.get(id)?.sheet.name }))
  return { revision, scope, sequence, transactionId: event.transactionId, historyAction: event.historyAction,
    affectedSheetCount: affected.size, affectedSheets, metadataChanged: event.metadataChanged }
}
