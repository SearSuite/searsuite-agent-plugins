import type { SheetEditorAdapters } from './index.js'
/** Shared browser environment bindings for an editor-owned render surface. */
export declare function createWebEditorAdapters(target: HTMLElement | SVGElement, options?: { readonly keyboardEventTarget?: EventTarget }): Pick<SheetEditorAdapters,
  'platform' | 'scroller' | 'eventRegistrar' | 'textInput' | 'keyboardRouter' | 'pointerCapture' | 'cursorEngine' | 'scrollGestures' | 'registerEnvironment'>
/** Creates the three contexts required for Sheet rendering from a host-selected backend. */
export declare function createWebSheetRenderContexts(
  createRenderContext: () => ReturnType<SheetEditorAdapters['createRenderContexts']>['renderContext']
): ReturnType<SheetEditorAdapters['createRenderContexts']>
