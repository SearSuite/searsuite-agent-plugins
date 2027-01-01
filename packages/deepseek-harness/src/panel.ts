import { panelAdapters, type PanelAdapters } from './panelAdapters'
import type { SheetFeedbackAdapter } from './SheetFeedbackAdapter'
import sheetFrameHtml from './sheet-frame.html'
import type { Context } from '@deepseek-ai/cordis'
import type { } from '@deepseek-ai/dsh-client-ui-input-trigger/client'
import type { } from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type { ConnectionHandle } from '@deepseek-ai/dsh-client-connection/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { } from '@deepseek-ai/dsh-client-ui-renderer/client'
import type { } from '@deepseek-ai/dsh-client-ui-slots'
import type { DocumentContent } from '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/client'
import type { Draft, DraftAddress, DraftRpc, Exchange, ExchangeResponse, StoredDraft, WorkbookFile } from './protocol'
import { errorDetail, followHarnessLocale, type UiLocale } from './locale'
import React, { useLayoutEffect, useRef, useMemo } from 'react'
import { openDraft } from './draft-client'
import brandLogo from './assets/searsuite-logo.png'

interface PanelRuntime {
  readonly adapters: PanelAdapters
  readonly drafts: Map<string, Draft>
  readonly fileFrames: Map<HTMLIFrameElement, string>
}

interface PanelProps {
  runtime: PanelRuntime
  sessionId: string
  exchange: Exchange
  rpc: DraftRpc
  locale: UiLocale
  file?: WorkbookFile | null
}

export const inject = ['slots', 'sidebarRightTabs', 'sidebarRight', 'connection', 'documentPreviews', 'inputTriggers', 'locale']
const id = 'dsh-plugin-searsuite'
function SearSuiteIcon({ size = 14 }: { size?: number }) {
  return React.createElement('img', { src: brandLogo, alt: '', width: size, height: size })
}

function visibleFile(sessionId: string, { fileFrames }: PanelRuntime) {
  const matching = [...fileFrames].filter(([frame, owner]) => owner === sessionId && frame.checkVisibility())
  return matching.find(([frame]) => frame === document.activeElement)?.[0] ?? matching.at(-1)?.[0]
}
function ExcelDocument({ runtime, sessionId, exchange, rpc, locale, resourceAddress, content }: PanelProps & { resourceAddress: string; content: DocumentContent }) {
  const bytes = content.kind === 'bytes' ? content.data : null
  const file = useMemo(() => {
    if (!bytes) return null
    const name = decodeURIComponent(resourceAddress.split('/').pop() || 'Workbook.xlsx').split('/').pop() || 'Workbook.xlsx'
    return { address: resourceAddress, name, bytes }
  }, [bytes, resourceAddress])
  return file ? React.createElement(SheetPanel, { runtime, sessionId, exchange, rpc, locale, file }) : null
}
function SheetPanel({ runtime, sessionId, exchange, rpc, locale, file = null }: PanelProps) {
  const frame = useRef<HTMLIFrameElement>(null)
  useLayoutEffect(() => {
    const { adapters, drafts, fileFrames } = runtime
    const abort = new AbortController()
    const closed = new Promise<void>(resolve => abort.signal.addEventListener('abort', () => resolve(), { once: true }))
    const canvasFrame = frame.current
    if (!canvasFrame) return
    if (file) fileFrames.set(canvasFrame, sessionId)
    // Only the selected attachment or session sheet may claim new work. A panel can still send
    // a reply for work it already claimed if focus moved to another panel.
    const route: Exchange = (reply, selection, signal, notice, state) => {
      const target = visibleFile(sessionId, runtime)
      if (!reply && (target ? target !== canvasFrame : file)) return Promise.resolve(null)
      return exchange(reply, selection, signal, notice, state)
    }
    const run = async () => {
      const win = canvasFrame.contentWindow
      const status = win?.document.querySelector('output')
      if (!win || !status) return
      const feedback = adapters.createFeedback(canvasFrame, win, status, locale)
      const showStatus: SheetFeedbackAdapter['showStatus'] = (key, detail) => feedback.showStatus(key, detail)
      abort.signal.addEventListener('abort', () => feedback.destroy(), { once: true })
      try {
        await navigator.locks.request('searsuite-sheet:' + sessionId + (file ? ':' + file.address : ''), { ifAvailable: true }, async lock => {
          if (!lock) { showStatus('alreadyOpen'); return }
          if (abort.signal.aborted) return
          const digest = file && Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', file.bytes)), b => b.toString(16).padStart(2, '0')).join('')
          if (abort.signal.aborted) return
          const key = file ? 'dsh-searsuite-xlsx:' + sessionId + ':' + file.address + ':' + digest : 'dsh-searsuite-v1:' + sessionId
          let draft = drafts.get(key)
          if (!draft) {
            draft = await openDraft(rpc, sessionId, file ? key : 'main', key, adapters.createDraftClient())
            drafts.set(key, draft)
          }
          if (!abort.signal.aborted) await Promise.race([adapters.mountSheet(win, sessionId, route, abort.signal, file, draft, { locale, showStatus }), closed])
        })
      } catch (error) {
        if (!abort.signal.aborted) {
          const detail = errorDetail(error)
          if (detail === 'invalidSession' || detail === 'unreadableDraft' || detail === 'incompleteSnapshot') showStatus(detail)
          else showStatus('openFailed', detail)
        }
      }
    }
    canvasFrame.addEventListener('load', run)
    canvasFrame.srcdoc = sheetFrameHtml
    return () => { fileFrames.delete(canvasFrame); canvasFrame.removeEventListener('load', run); abort.abort() }
  }, [runtime, sessionId, exchange, rpc, file, locale])
  return React.createElement('iframe', { ref: frame, title: locale.text('sheet'), style: { border: 0, width: '100%', height: '100%', flex: '1 1 auto', minHeight: 0 } })
}

export function apply(ctx: Context & { connection: ConnectionHandle }) {
  return installPanel(ctx, panelAdapters)
}

export function installPanel(ctx: Context & { connection: ConnectionHandle }, adapters: PanelAdapters) {
  // Closing a tab keeps this installation's writes alive; another host owns a separate queue.
  const runtime: PanelRuntime = { adapters, drafts: new Map(), fileFrames: new Map() }
  const locale = followHarnessLocale(ctx.locale)
  function rpc(method: 'loadDraft', args: DraftAddress): Promise<StoredDraft | null>
  function rpc(method: 'saveDraft', args: Parameters<DraftRpc>[1]): Promise<boolean>
  async function rpc(method: 'saveDraft' | 'loadDraft', args: DraftAddress): Promise<unknown> {
    const response = await ctx.connection.rpc.call('/api', 'searsuite/' + method, { args })
    if (!response.ok) throw Error(response.error.message)
    return response.value
  }
  ctx.effect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if ([...runtime.drafts.values()].some(draft => draft.pending)) {
        event.preventDefault()
        event.returnValue = true
      }
    }
    window.addEventListener('beforeunload', beforeUnload)
    return () => window.removeEventListener('beforeunload', beforeUnload)
  })
  const sheetProps = (sessionId: string): PanelProps => ({
    runtime, sessionId, rpc, locale, exchange: async (reply, selection, signal, notice, state) => {
      const response = await ctx.connection.rpc.call('/api', 'searsuite/exchange', { args: { sessionId, reply, selection, notice, state } }, signal)
      if (!response.ok) throw Error(response.error.message)
      return response.value as ExchangeResponse
    }
  })
  const mention = '@SearSuite'
  function openSheet(sessionId: SessionId) {
    if (!visibleFile(sessionId, runtime)) ctx.sidebarRight.openTabIn(sessionId, 'searsuite')
  }
  ctx.effect(() => ctx.inputTriggers.registerSource({
    name: 'SearSuite', trigger: '@', showGroupTitle: false,
    async candidates(_, { query, quoted, drilled }) {
      if (quoted || drilled || !'searsuite'.startsWith(query.toLowerCase())) return []
      return [{ name: 'SearSuite', icon: SearSuiteIcon, description: locale.text('openSheet') }]
    },
    onPick({ session }) {
      openSheet(session.sessionId)
      return { insert: { source: 'SearSuite', ref: mention, label: 'SearSuite', clipboardText: mention } }
    },
    openReference(session, { ref }) {
      if (ref !== mention) return false
      openSheet(session.sessionId)
      return true
    },
    codec: { clipboardText: () => mention, serialize: async () => mention }
  }))
  const viewer = id + '/xlsx'
  ctx.effect(() => ctx.documentPreviews.register({
    id: viewer, extensions: ['xlsx'], binaryExtensions: ['xlsx'], priority: 'extension',
    title: () => locale.text('sheet'), loading: 'bytes-complete'
  }))
  ctx.effect(() => ctx.slots.inject('sidebar.right.tab.document', () => ctx.slots.register({
    name: 'sidebar.right.tab.document', key: viewer, inject: sheetProps
  }, ExcelDocument)))

  ctx.effect(() => ctx.sidebarRightTabs.register({
    id, kind: 'searsuite', title: () => 'SearSuite', guide: [{ id: 'sheet', order: 35, title: () => locale.text('sheet'), description: () => locale.text('guide') }]
  }))
  // Monitor only the displayed conversation. One request may reveal its tab once.
  ctx.effect(() => {
    const abort = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    let openedRequest: string | undefined
    async function watch() {
      try {
        const sessionId = ctx.sidebarRight.mounted.getSnapshot()
        if (sessionId && !document.hidden) {
          const result = await ctx.connection.rpc.call('/api', 'searsuite/pendingSheet', { args: { sessionId } }, abort.signal)
          if (!abort.signal.aborted && result.ok && typeof result.value === 'string' && result.value && result.value !== openedRequest &&
            sessionId === ctx.sidebarRight.mounted.getSnapshot()) {
            if (!visibleFile(sessionId, runtime)) ctx.sidebarRight.openTabIn(sessionId, 'searsuite')
            openedRequest = result.value
          }
        }
      } catch {
        // The desktop transport can be between connections while switching workspaces.
      } finally {
        if (!abort.signal.aborted) timer = setTimeout(watch, 1000)
      }
    }
    void watch()
    return () => { abort.abort(); clearTimeout(timer) }
  })
  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab', key: id,
    inject: sheetProps
  }, SheetPanel)))
}
