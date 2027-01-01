import type { SheetReply, ToolArguments } from './protocol'

/** Transport envelope before the sheet validates the tool payload. */
export interface PendingSheetCommand {
  readonly id: string
  readonly name: keyof ToolArguments
  readonly args: unknown
  readonly expires: number
}

export abstract class SheetRequestAdapter<Signal> {
  abstract request(sessionId: string, name: keyof ToolArguments, args: unknown, signal?: Signal): Promise<string>
  abstract pendingId(sessionId: string): string | null
  abstract exchange(sessionId: string, reply: SheetReply | null): PendingSheetCommand | null
  abstract close(): void
}
