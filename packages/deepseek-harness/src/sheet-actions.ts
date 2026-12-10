import {
  type SheetEditor,
  type SheetCommandResult,
  type CommandExecutionResult,
  type SheetRangeBounds,
  type SheetClipboardStructuredPayload,
  ClearRangeContentsCommand,
  ReadSheetCellStyleQuery,
  PasteRangeCommand,
  SHEET_CLIPBOARD_PAYLOAD_VERSION,
  SelectRangeCommand,
  SetRangeCellFillCommand,
  MergeCellsCommand,
  UnmergeCellsCommand,
  ResizeSheetRowsCommand,
  ResizeSheetColumnsCommand,
} from '../vendor/workbook/index.js'
import type { CellValue, SheetCommand } from './protocol'

// Translate a spreadsheet address into zero-based editor coordinates, e.g. B3 becomes [2, 1].
function coordinate(label: string, shape: readonly number[]): [number, number] {
  const match = /^([A-Z]{1,3})([1-9]\d{0,6})$/i.exec(label)
  if (!match) throw Error('Invalid A1 cell: ' + label)
  const col = [...match[1].toUpperCase()].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1
  const row = Number(match[2]) - 1
  if (row >= shape[0] || col >= shape[1]) throw Error('Cell outside the sheet: ' + label)
  return [row, col]
}

export function rangeBounds(range: string, shape: readonly number[]) {
  const labels = range.split(':')
  if (labels.length > 2) throw Error('Expected an A1 cell or A1:B2 range.')
  const anchor = coordinate(labels[0], shape)
  const focus = coordinate(labels[labels.length - 1], shape)
  if (focus[0] < anchor[0] || focus[1] < anchor[1]) throw Error('Specify a range from top left to bottom right.')
  return { anchor, focus }
}

// Dense reads and editing shortcuts share a per-call area limit.
export function bounds(range: string, shape: readonly number[]) {
  const { anchor, focus } = rangeBounds(range, shape)
  const area = (focus[0] - anchor[0] + 1) * (focus[1] - anchor[1] + 1)
  if (area > 400) throw Error('Use up to 400 cells, top left to bottom right.')
  return { anchor, focus }
}

function clipboardCell(value: CellValue) {
  if (value === null) return null
  if (typeof value === 'string' && value.startsWith('=')) return { type: 'formula', data: { formula: value } }
  const type = typeof value
  if (!['string', 'boolean', 'number'].includes(type)) throw Error('Expected text, number, boolean or null.')
  return { type, data: { type, value } }
}

export function runSheetCommand(editor: SheetEditor, args: SheetCommand, shape: readonly number[]): SheetCommandResult & CommandExecutionResult<boolean | undefined> & { range?: SheetRangeBounds } {
  if (args.command === 'rowHeight' || args.command === 'columnWidth') {
    const rows = args.command === 'rowHeight'
    const axisRange = rows ? /^[1-9]\d*(?::[1-9]\d*)?$/ : /^[a-z]+(?::[a-z]+)?$/i
    const label = axisRange.test(args.range)
      ? args.range.split(':').map(part => rows ? 'A' + part : part + '1').join(':')
      : args.range
    const { anchor, focus } = bounds(label, shape)
    const axis = rows ? 0 : 1
    const index = anchor[axis]
    if (!Number.isFinite(args.pixels) || args.pixels <= 0) throw Error('Specify pixels as a positive number.')
    return editor.commands.run(rows ? ResizeSheetRowsCommand : ResizeSheetColumnsCommand, {
      index, count: focus[axis] - index + 1, size: args.pixels,
    })
  }
  const range = bounds(args.range, shape)
  switch (args.command) {
    case 'merge': return editor.commands.run(MergeCellsCommand, { ranges: [range] })
    case 'unmerge': return editor.commands.run(UnmergeCellsCommand, range)
    case 'select': return editor.commands.run(SelectRangeCommand, range)
    case 'clear': return editor.commands.run(ClearRangeContentsCommand, range)
    case 'fill': return editor.commands.run(SetRangeCellFillCommand, { fills: [{ ...range, fill: args.color }] })
    case 'paste': {
      const rows = args.rows
      if (!Array.isArray(rows) || !rows.length || rows.length > 400 || !rows.every(Array.isArray)) throw Error('Provide an array of up to 400 rows.')
      const width = Math.max(...rows.map(row => row.length))
      if (!width || rows.length * width > 400) throw Error('Paste up to 400 cells per block.')
      if (args.range.includes(':')) {
        const height = range.focus[0] - range.anchor[0] + 1
        const columns = range.focus[1] - range.anchor[1] + 1
        if (height !== rows.length || columns !== width) {
          throw Error(`Range ${args.range} is ${height} by ${columns}, but rows span ${rows.length} by ${width}. Use a matching range or the starting cell ${args.range.split(':')[0]}.`)
        }
      }
      if (rows.reduce((sum, row) => sum + row.reduce<number>((n, v) => n + String(v ?? '').length, 0), 0) > 32000) throw Error('Use up to 32000 characters.')
      // The editor pastes relative to the top-left cell. Each nested array supplies one row.
      const target = range.anchor
      const structured: SheetClipboardStructuredPayload = { kind: 'searsuite.sheet-range', version: SHEET_CLIPBOARD_PAYLOAD_VERSION, source: target, formats: [],
        rows: rows.map(row => row.map(clipboardCell)) }
      return editor.commands.run(PasteRangeCommand, { target, payload: { plainText: '', structured } })
    }
    default: throw Error('Unknown sheet command.')
  }
}

export function readStyle(editor: SheetEditor, label: string, shape: readonly number[]) {
  return editor.queries.run(ReadSheetCellStyleQuery, coordinate(label, shape))
}
