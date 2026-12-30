import { build } from 'esbuild'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeFile } from 'node:fs/promises'

const root = dirname(fileURLToPath(import.meta.url))
const source = resolve(root, '../../../searsuite-browser/packages/sear-browser-adapters/src/web/createWebEditorAdapters.ts')
const target = resolve(root, 'vendor/workbook')

// Bind the shared browser factory to the classes already owned by the vendored runtime.
await build({
  entryPoints: [source],
  outfile: resolve(target, 'browser-adapters.js'),
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  legalComments: 'inline',
  plugins: [{
    name: 'vendored-workbook-adapters',
    setup(build) {
      build.onResolve({ filter: /^(?:\.\/sear-|@searsuite\/sear-render-scroll$)/ }, () => ({
        path: './index.js',
        external: true,
      }))
    },
  }],
})
await writeFile(resolve(target, 'browser-adapters.d.ts'), `import type { SheetEditorAdapters } from './index.js'
/** Shared browser environment bindings for an editor-owned render surface. */
export declare function createWebEditorAdapters(target: HTMLElement | SVGElement, options?: { readonly keyboardEventTarget?: EventTarget }): Pick<SheetEditorAdapters,
  'platform' | 'scroller' | 'eventRegistrar' | 'textInput' | 'keyboardRouter' | 'pointerCapture' | 'cursorEngine' | 'scrollGestures' | 'registerEnvironment'>
/** Creates the three contexts required for Sheet rendering from a host-selected backend. */
export declare function createWebSheetRenderContexts(
  createRenderContext: () => ReturnType<SheetEditorAdapters['createRenderContexts']>['renderContext']
): ReturnType<SheetEditorAdapters['createRenderContexts']>
`)
