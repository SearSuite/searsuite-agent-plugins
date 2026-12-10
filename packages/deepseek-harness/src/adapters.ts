import {
  type SheetEditorAdapters,
  BrowserPlatform,
  WebCanvasRenderContext,
  WebCursorEngine,
  WebEventRegistrar,
  WebKeyboardRouter,
  WebPointerCapture,
  WebScroller,
  WebSocketTransport,
  WebTextInput,
  SearWebToolbar,
  WebFormulaBar,
  WebSheetAdapterDefaults,
  Scroller,
} from '../vendor/workbook/index.js'

// This helper belongs to the application and supplies its selected browser adapters.
export function createBrowserAdapters(
  canvas: HTMLCanvasElement
): SheetEditorAdapters {
  return {
    ...WebSheetAdapterDefaults,
    platform: BrowserPlatform,
    createRenderContexts() {
      const context = new WebCanvasRenderContext(
        canvas,
        false,
        new BrowserPlatform()
      );
      return {
        renderContext: context,
        offScreenRenderContext: context.cloneNode(),
        hitRenderContext: context.createHitNode(),
      };
    },
    scroller: WebScroller,
    eventRegistrar: WebEventRegistrar,
    textInput: WebTextInput,
    keyboardRouter: WebKeyboardRouter,
    pointerCapture: WebPointerCapture,
    cursorEngine: WebCursorEngine,
    collabTransport: WebSocketTransport,
    toolbar: SearWebToolbar,
    formulaBar: WebFormulaBar,
    registerEnvironment(container) {
      container.registerInstance(Scroller.ContainerSymbol, canvas);
      container.registerInstance(
        WebKeyboardRouter.eventTargetSymbol,
        canvas.ownerDocument
      );
      container.registerInstance(
        WebPointerCapture.eventTargetSymbol,
        canvas.ownerDocument
      );
    },
  };
}
