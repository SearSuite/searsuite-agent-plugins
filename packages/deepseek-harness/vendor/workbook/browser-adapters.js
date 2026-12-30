// ../../../searsuite-browser/packages/sear-browser-adapters/src/web/createWebEditorAdapters.ts
import { Scroller } from "./index.js";
import { WebPlatform } from "./index.js";
import { WebCursorEngine } from "./index.js";
import { WebEventRegistrar } from "./index.js";
import { WebKeyboardRouter } from "./index.js";
import { WebPointerCapture } from "./index.js";
import { WebTextInput } from "./index.js";
import { WebScrollGestureAdapter } from "./index.js";
import { WebScroller } from "./index.js";
function createWebEditorAdapters(target, options) {
  return {
    platform: WebPlatform,
    scroller: WebScroller,
    scrollGestures: WebScrollGestureAdapter,
    eventRegistrar: WebEventRegistrar,
    textInput: WebTextInput,
    keyboardRouter: WebKeyboardRouter,
    pointerCapture: WebPointerCapture,
    cursorEngine: WebCursorEngine,
    registerEnvironment(container) {
      container.registerInstance(Scroller.ContainerSymbol, target);
      container.registerInstance(WebKeyboardRouter.eventTargetSymbol, options?.keyboardEventTarget ?? target.ownerDocument);
      container.registerInstance(WebPointerCapture.eventTargetSymbol, target.ownerDocument);
    }
  };
}
function createWebSheetRenderContexts(createRenderContext) {
  const renderContext = createRenderContext();
  return {
    renderContext,
    offScreenRenderContext: renderContext.cloneNode(),
    hitRenderContext: renderContext.createHitNode()
  };
}
export {
  createWebEditorAdapters,
  createWebSheetRenderContexts
};
