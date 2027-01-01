import { randomUUID } from 'node:crypto'
import type { SheetReply, ToolArguments } from '../protocol'
import { SheetRequestAdapter, type PendingSheetCommand } from '../SheetRequestAdapter'

interface PendingRequest {
  readonly command: PendingSheetCommand
  finish(error?: Error, result?: string): void
}

export class NodeSheetRequests extends SheetRequestAdapter<AbortSignal> {
  readonly #pending = new Map<string, PendingRequest>()

  // Keep one pending tool call per conversation. The sidebar picks it up on its next exchange.
  // The tool promise settles when the sidebar returns a reply with the same request ID.
  request(sessionId: string, name: keyof ToolArguments, args: unknown, signal?: AbortSignal) {
    if (this.#pending.has(sessionId)) throw Error('Another sheet request is running. Retry after it finishes.')
    signal?.throwIfAborted()
    return new Promise<string>((resolve, reject) => {
      const finish: PendingRequest['finish'] = (error, result) => {
        this.#pending.delete(sessionId)
        clearTimeout(timeout)
        signal?.removeEventListener('abort', cancel)
        if (error) reject(error)
        else if (result !== undefined) resolve(result)
        else reject(Error('Missing sheet response.'))
      }
      const cancel = () => finish(Error('Sheet request cancelled. Read the sheet before retrying.'))
      const timeout = setTimeout(() => finish(Error('No reply from the sheet. Open SearSuite in this conversation’s right sidebar and read before retrying.')), 10000)
      signal?.addEventListener('abort', cancel, { once: true })
      this.#pending.set(sessionId, { command: { id: randomUUID(), name, args, expires: Date.now() + 9500 }, finish })
    })
  }

  pendingId(sessionId: string): string | null {
    return this.#pending.get(sessionId)?.command.id ?? null
  }

  exchange(sessionId: string, reply: SheetReply | null): PendingSheetCommand | null {
    const job = this.#pending.get(sessionId)
    if (!job) return null
    if (reply?.id !== job.command.id) return job.command
    job.finish(reply.error ? Error(reply.error) : undefined, reply.result)
    return null
  }

  close(): void {
    for (const job of this.#pending.values()) job.finish(new Error('SearSuite was closed.'))
  }
}
