import {
  type SheetEditorAdapters,
  BrowserPlatform,
  WebCanvasRenderContext,
  WebSocketTransport,
  SearWebToolbar,
  WebFormulaBar,
  WebSheetAdapterDefaults,
} from '../vendor/workbook/index.js'
import { createWebEditorAdapters, createWebSheetRenderContexts } from '../vendor/workbook/browser-adapters.js'

/** Supplies the browser adapters selected by the application. */
export function createBrowserAdapters(canvas: HTMLCanvasElement): SheetEditorAdapters {
  return {
    ...WebSheetAdapterDefaults,
    ...createWebEditorAdapters(canvas),
    createRenderContexts: () => createWebSheetRenderContexts(() => new WebCanvasRenderContext(canvas, false, new BrowserPlatform())),
    collabTransport: WebSocketTransport,
    toolbar: SearWebToolbar,
    formulaBar: WebFormulaBar,
  }
}
