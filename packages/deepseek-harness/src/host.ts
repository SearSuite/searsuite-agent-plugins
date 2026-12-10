import systemPrompt from './system-prompt.txt'
import { z } from 'zod'
import type {} from '@deepseek-ai/dsh-session-projection'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-system-prompt'
import type { DraftSnapshot, HumanEdit, PanelState, SheetReply, ToolArguments } from './protocol'
import { agentTools } from './agent-tools'
import { loadDraft, saveDraft } from './draft-store'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import { randomUUID } from 'node:crypto'
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { defineTool } from '@deepseek-ai/dsh-tools'

declare module '@deepseek-ai/dsh-llm' {
  interface MessageSourceMap {
    searsuite: { kind: 'searsuite'; form: 'snapshot'; receipt?: { stream: string; through: number }; sections: { name: string; text: string }[] }
  }
}

interface PendingRequest {
  command: { id: string; name: keyof ToolArguments; args: unknown; expires: number }
  finish(error?: Error, result?: string): void
}

interface OpenPanel {
  selection: string
  notice: HumanEdit | null
  state: PanelState
  deliveredContext?: string
  time: number
}

export const inject = ['tools', 'typert', 'systemPrompt', 'sessions', 'sessionProjections']

// The open canvas owns the document. The broker routes a tool call to that same editor.
export default class SheetBridge extends TypertRemoteService {
  static inject = inject
  pending = new Map<string, PendingRequest>()
  panels = new Map<string, OpenPanel>()

  private readonly receipts

  constructor(ctx: Context) {
    super(ctx, 'searsuite')
    // Replaying the session log restores receipts after a sidebar or desktop restart.
    this.receipts = ctx.sessionProjections.register({
      key: 'searsuite.sharedChanges', stateVersion: 1,
      stateSchema: z.object({ clearedAt: z.number(), streams: z.record(z.string(), z.number()) }),
      init: () => ({ clearedAt: 0, streams: {} }),
      apply(state, event) {
        if (event.type === 'agent/inbox/spliced' && event.data.inserted.some(message => message.source.kind === 'user')) {
          return { ...state, clearedAt: event.time }
        }
        if (event.type !== 'user/message' || event.surfaceOp !== 'append') return state
        const source = event.data.source
        if (source.kind !== 'searsuite' || !source.receipt) return state
        const { stream, through } = source.receipt
        if ((state.streams[stream] ?? 0) >= through) return state
        return { ...state, streams: { ...state.streams, [stream]: through } }
      },
    })
    ctx.systemPrompt.section({
      name: 'tool:searsuite', order: 300,
      text: [
        ...systemPrompt.trim().split(/\r?\n\r?\n/).map(paragraph => paragraph.replace(/\r?\n/g, ' ')),
        SEARSUITE_COMMAND_REFERENCE,
      ].join('\n')
    })
    // Include the latest human edit when the running agent starts its next step.
    // Keep consecutive commits between model steps, including structural and layout changes.
    ctx.on('agent/pre-step', async ({ agent, step }, next) => {
      const decision = await next()
      const panel = this.panels.get(agent.session.header.id)
      if (decision.kind === 'reject' || !panel || Date.now() - panel.time > 5000) return decision
      const receipts = (await this.receipts).stateOf(agent.session)
      const stream = panel.state.stream
      const batch = panel.state.pending.filter(entry => entry.number > (receipts.streams[stream] ?? 0))
      const through = batch.at(-1)?.number
      const edits = batch.map(entry => entry.edit)
      const changed = edits.length > 0
      const currentContext = JSON.stringify([panel.state?.sheet, panel.selection, panel.state?.editing])
      if (step !== 1 && !changed && panel.deliveredContext === currentContext) return decision
      panel.deliveredContext = currentContext
      const text = 'SearSuite sidebar is open. Worksheet: ' + (panel.state?.sheet ?? '') + '. Current selection: ' + panel.selection + '. Editing: ' + Boolean(panel.state?.editing) +
        '. ' + (changed ? 'Human workbook commits (oldest first): ' + JSON.stringify(edits) + '. ' : '') +
        'Use the affected sheet IDs and modules to choose what to query: cells for values, style for formatting, searsuite_commands for workbook tabs. Use the current active sheet revision before editing.'
      return { ...decision, messages: [...decision.messages, createUserMessage({
        content: [{ type: 'text', text }], source: { kind: 'searsuite', form: 'snapshot', ...(through && { receipt: { stream, through } }), sections: [{ name: 'searsuite', text }] }
      })] }
    }, { prepend: true })
    const cleanup = setInterval(() => {
      for (const [id, panel] of this.panels) if (Date.now() - panel.time > 10000) this.panels.delete(id)
    }, 10000)
    ctx.effect(() => () => clearInterval(cleanup))
    for (const [name, description, parameters] of agentTools) {
      ctx.tools.register(defineTool({
        name, description, parameters,
        output: { schema: { type: 'string' }, render: (_, value) => [{ type: 'text', text: value }] },
        execute: async (args, exec) => {
          try {
            if (!exec.agent || exec.agent.session.header.origin === 'subagent') throw Error('Use the main conversation with the sheet open.')
            return await this.request(exec.agent.session.header.id, name, args, exec.signal)
          } catch (error) {
            if (exec.signal.aborted || (name !== 'searsuite_command' && name !== 'searsuite_run_command')) throw error
            return JSON.stringify({ success: false, error: error instanceof Error ? error.message : String(error) })
          }
        }
      }))
    }
    ctx.effect(() => () => {
      for (const job of this.pending.values()) job.finish(new Error('SearSuite was closed.'))
    })
  }

  // Keep one pending tool call per conversation. The sidebar picks it up on its next exchange.
  // The tool promise settles when the sidebar returns a reply with the same request ID.
  request(sessionId: string, name: keyof ToolArguments, args: unknown, signal?: AbortSignal) {
    if (this.pending.has(sessionId)) throw Error('Another sheet request is running. Retry after it finishes.')
    signal?.throwIfAborted()
    return new Promise<string>((resolve, reject) => {
      const finish: PendingRequest['finish'] = (error, result) => {
        this.pending.delete(sessionId)
        clearTimeout(timeout)
        signal?.removeEventListener('abort', cancel)
        if (error) reject(error)
        else if (result !== undefined) resolve(result)
        else reject(Error('Missing sheet response.'))
      }
      const cancel = () => finish(Error('Sheet request cancelled. Read the sheet before retrying.'))
      const timeout = setTimeout(() => finish(Error('No reply from the sheet. Open SearSuite in this conversation’s right sidebar and read before retrying.')), 10000)
      signal?.addEventListener('abort', cancel, { once: true })
      this.pending.set(sessionId, { command: { id: randomUUID(), name, args, expires: Date.now() + 9500 }, finish })
    })
  }

  @Remote
  loadDraft(sessionId: string, source: string) {
    if (this.ctx.invocation?.peer.principal.kind !== 'owner') throw Error('The local owner is required.')
    return loadDraft(sessionId, source)
  }

  @Remote
  saveDraft(sessionId: string, source: string, expectedId: string | null, id: string, saved: DraftSnapshot) {
    if (this.ctx.invocation?.peer.principal.kind !== 'owner') throw Error('The local owner is required.')
    return saveDraft(sessionId, source, expectedId, id, saved)
  }

  @Remote
  pendingSheet(sessionId: string) {
    if (this.ctx.invocation?.peer.principal.kind !== 'owner') throw Error('The local owner is required.')
    return this.pending.get(sessionId)?.command.id ?? null
  }

  @Remote
  async exchange(sessionId: SessionId, reply: SheetReply | null, selection: string, notice: HumanEdit | null, state: PanelState) {
    if (this.ctx.invocation?.peer.principal.kind !== 'owner') throw Error('The local owner is required.')
    if (!/^[A-Z]{1,3}[1-9][0-9]{0,6}:[A-Z]{1,3}[1-9][0-9]{0,6}$/.test(selection)) throw Error('Invalid sheet selection.')
    const previous = this.panels.get(sessionId)
    this.panels.set(sessionId, { selection, notice, state, deliveredContext: previous?.deliveredContext, time: Date.now() })
    const session = this.ctx.sessions.get(sessionId)
    const receipts = session && (await this.receipts).stateOf(session)
    const through = receipts?.streams[state.stream] ?? 0
    const clearedAt = receipts?.clearedAt ?? 0
    const job = this.pending.get(sessionId)
    if (job && reply && reply.id === job.command.id) {
      job.finish(reply.error ? Error(reply.error) : undefined, reply.result)
      return { job: null, through, clearedAt }
    }
    return { job: job?.command ?? null, through, clearedAt }
  }
}
