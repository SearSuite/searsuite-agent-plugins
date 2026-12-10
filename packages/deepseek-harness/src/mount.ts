import type { StartSheet } from './protocol'

// Run SearSuite inside its own document so Canvas input and editor popovers stay in the panel.
export async function mountSheet(win: Window, ...args: Parameters<StartSheet>) {
  const script = win.document.createElement('script')
  script.text = SHEET_SCRIPT
  win.document.head.appendChild(script)
  await win.startSearSuite(...args)
}
