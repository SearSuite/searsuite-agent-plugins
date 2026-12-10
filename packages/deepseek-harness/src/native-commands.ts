import {
  type SheetEditor,
  type SheetCommandResult,
  type CommandExecutionResult,
  type WorkbookEditor,
  createEmptySheetDocumentState,
  deserializeSheetDocumentState,
  AddWorkbookSheetCommand,
} from '../vendor/workbook/index.js'
import type { CommandFilter, CommandScope } from './protocol'

interface CommandBuses {
  sheet: SheetEditor['commands']
  workbook: WorkbookEditor['commands']
}

interface CatalogEntry {
  scope: CommandScope
  id: string
  description?: string
  parameters?: string
  input?: string
  note?: string
  example?: unknown
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object'
}

// The live buses determine availability, including commands supplied by editor extensions.
const contracts = SEARSUITE_COMMAND_CONTRACTS

// Look up availability on the open editor. An exact ID also returns its parameter description.
export function listNativeCommands(buses: CommandBuses, { scope, search = '', id }: CommandFilter) {
  const scopes: CommandScope[] = scope ? [scope] : ['sheet', 'workbook']
  const keyword = search.trim().toLowerCase()
  const commands = []
  for (const owner of scopes) {
    for (const definition of buses[owner].getRegisteredCommands()) {
      const contract = contracts[owner][definition.id]
      if (id && definition.id !== id) continue
      if (!id && keyword && ![definition.id, contract?.description, contract?.input, contract?.parameters, contract?.note]
        .some(text => text?.toLowerCase().includes(keyword))) continue
      const entry: CatalogEntry = { scope: owner, id: definition.id }
      if (id && contract) Object.assign(entry, contract)
      commands.push(entry)
    }
  }
  return commands
}

export async function runNativeCommand(buses: CommandBuses, scope: CommandScope, id: string, input: unknown) {
  if (scope === 'workbook') {
    const definition = buses.workbook.getRegisteredCommands().find(command => command.id === id)
    if (!definition) throw Error('Command is not registered on this editor: ' + id)
    if (definition === AddWorkbookSheetCommand) {
      if (!isRecord(input)) throw Error('Expected an object for ' + id)
      input = { ...input, sheetState: input.sheetState === undefined
        ? createEmptySheetDocumentState(1000, 26)
        : deserializeSheetDocumentState(input.sheetState) }
    }
    return (await buses.workbook.run(definition, input)).result
  }
  const definition = buses.sheet.getRegisteredCommands().find(command => command.id === id)
  if (!definition) throw Error('Command is not registered on this editor: ' + id)
  return sheetCommandData(buses.sheet.run(definition, input))
}

// Both shortcuts and native commands send the committed data through the same JSON boundary.
export async function sheetCommandData(result: SheetCommandResult & CommandExecutionResult<boolean | undefined>) {
  const { pipeline, effects, completion, success, ...data } = result
  if (completion) await completion
  return data
}
