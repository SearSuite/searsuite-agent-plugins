import {
  type SheetEditorAdapters,
  BrowserPlatform,
  WebCanvasRenderContext,
  WebSocketTransport,
  SearWebToolbar,
  WebFormulaBar,
  WebNameBoxNavigationSymbol,
  WebSheetAdapterDefaults,
} from '../vendor/workbook/index.js'
import { createWebEditorAdapters, createWebSheetRenderContexts } from '../vendor/workbook/browser-adapters.js'

/** Supplies the browser adapters selected by the application. */
export function createBrowserAdapters(canvas: HTMLCanvasElement): SheetEditorAdapters {
  const webAdapters = createWebEditorAdapters(canvas)
  return {
    ...WebSheetAdapterDefaults,
    ...webAdapters,
    registerEnvironment: container => {
      webAdapters.registerEnvironment?.(container)
      container.registerInstance(WebNameBoxNavigationSymbol, undefined)
    },
    createRenderContexts: () => createWebSheetRenderContexts(() => new WebCanvasRenderContext(canvas, false, new BrowserPlatform())),
    collabTransport: WebSocketTransport,
    toolbar: SearWebToolbar,
    formulaBar: WebFormulaBar,
  }
}
