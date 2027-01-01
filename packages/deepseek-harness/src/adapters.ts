import {
  type SheetEditorAdapters,
  SheetViewCapability,
  Injectable,
  WebCanvasRenderContext,
  WebPlatform,
  WebSocketTransport,
  WebToolbar,
  WebFormulaBar,
  WebNameBoxNavigationSymbol,
  WebSheetAdapterDefaults,
} from '../vendor/workbook/index.js'
import type { UiLocale } from './locale'
import type { WorkbookHost } from './WorkbookHost'
import { WebSharedChanges } from './web/WebSharedChanges'
import { WebWorkbookBar } from './web/WebWorkbookBar'
import { WebWorkbookDownload } from './web/WebWorkbookDownload'
import { WebWorkbookTabs } from './web/WebWorkbookTabs'
import { WebFeedbackLink } from './web/WebFeedbackLink'
import { createWebEditorAdapters, createWebSheetRenderContexts } from '../vendor/workbook/browser-adapters.js'

type HostPlatform = InstanceType<SheetEditorAdapters['platform']>
type HostAdapters = SheetEditorAdapters & {
  readonly platformInstance: HostPlatform
  createRenderContexts(platform?: HostPlatform): ReturnType<SheetEditorAdapters['createRenderContexts']>
}

/** Register a constructor in the workbook's own container without taking ownership of the host. */
function borrowPlatform(host: HostPlatform): SheetEditorAdapters['platform'] {
  class BorrowedPlatform implements HostPlatform {
    requestAnimationFrame = host.requestAnimationFrame.bind(host)
    cancelAnimationFrame = host.cancelAnimationFrame.bind(host)
    setTimeout = host.setTimeout.bind(host)
    clearTimeout = host.clearTimeout.bind(host)
    setInterval = host.setInterval.bind(host)
    clearInterval = host.clearInterval.bind(host)
    now = host.now.bind(host)
    currentDateTime = host.currentDateTime.bind(host)
    queueMicrotask = host.queueMicrotask.bind(host)
    warn = host.warn.bind(host)
    createId = host.createId.bind(host)
    toLowerCase = host.toLowerCase.bind(host)
    addEventListener = host.addEventListener.bind(host)
    observeResize = host.observeResize.bind(host)
    readViewOffset = host.readViewOffset.bind(host)
  }
  Injectable()(BorrowedPlatform)
  return BorrowedPlatform
}

/** Supplies the browser adapters selected by the application. */
export function createBrowserAdapters(canvas: HTMLCanvasElement, platform: HostPlatform = new WebPlatform()): HostAdapters {
  const webAdapters = createWebEditorAdapters(canvas)
  return {
    ...WebSheetAdapterDefaults,
    ...webAdapters,
    platformInstance: platform,
    platform: borrowPlatform(platform),
    registerEnvironment: container => {
      webAdapters.registerEnvironment?.(container)
      if (!container.hasBinding(WebNameBoxNavigationSymbol)) {
        container.registerInstance(WebNameBoxNavigationSymbol, undefined)
      }
    },
    // The vendored runtime omits the argument. It shares the platform already selected for DI.
    createRenderContexts: (editorPlatform: HostPlatform = platform) => createWebSheetRenderContexts(() =>
      new WebCanvasRenderContext(canvas, false, editorPlatform)),
    collabTransport: WebSocketTransport,
    toolbar: WebToolbar,
    formulaBar: WebFormulaBar,
  }
}

/** Resolve frame targets before allocating an editor or its subscriptions. */
export function createWorkbookHost(
  canvas: HTMLCanvasElement, locale: UiLocale,
  overrides: Partial<WorkbookHost<HTMLButtonElement>> & { platform?: HostPlatform } = {},
): WorkbookHost<HTMLButtonElement> {
  const createBar = overrides.createBar?.bind(overrides)
  const mountFormulaBar = overrides.mountFormulaBar?.bind(overrides)
  const status = createBar ? null : canvas.ownerDocument.querySelector('output')
  const formulaBar = mountFormulaBar ? null : canvas.ownerDocument.querySelector<HTMLElement>('#formula')
  if ((!status && !createBar) || (!formulaBar && !mountFormulaBar)) throw Error(locale.text('panelMissing'))
  return {
    adapters: overrides.adapters ?? createBrowserAdapters(canvas, overrides.platform),
    viewport: overrides.viewport ?? { width: canvas.clientWidth, height: canvas.clientHeight },
    downloads: overrides.downloads ?? new WebWorkbookDownload(),
    nextId: overrides.nextId?.bind(overrides) ?? (() => crypto.randomUUID()),
    createBar: createBar ?? ((add, download, activate) => new WebWorkbookBar(status!, locale, add, download,
      new WebWorkbookTabs(activate), new WebFeedbackLink(locale))),
    createSharedChanges: overrides.createSharedChanges?.bind(overrides) ?? ((download, history, onClear) => new WebSharedChanges(download, history, locale, onClear)),
    mountFormulaBar: mountFormulaBar ?? (editor => editor.services.require(SheetViewCapability.FormulaBar).mount(formulaBar!)),
  }
}
