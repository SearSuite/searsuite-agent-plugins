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
  const platformInstance = options?.platform;
  return {
    platform: WebPlatform,
    ...platformInstance && { platformInstance },
    scroller: WebScroller,
    scrollGestures: WebScrollGestureAdapter,
    eventRegistrar: WebEventRegistrar,
    textInput: WebTextInput,
    keyboardRouter: WebKeyboardRouter,
    pointerCapture: WebPointerCapture,
    cursorEngine: WebCursorEngine,
    registerEnvironment(container) {
      if (!container.hasBinding(Scroller.ContainerSymbol)) {
        container.registerBorrowedInstance(Scroller.ContainerSymbol, target);
      }
      if (!container.hasBinding(WebKeyboardRouter.eventTargetSymbol)) {
        container.registerBorrowedInstance(WebKeyboardRouter.eventTargetSymbol, options?.keyboardEventTarget ?? target.ownerDocument);
      }
      if (!container.hasBinding(WebPointerCapture.eventTargetSymbol)) {
        container.registerBorrowedInstance(WebPointerCapture.eventTargetSymbol, target.ownerDocument);
      }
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
