declare module '*.html' {
  const html: string
  export default html
}

declare module '*.txt' {
  const text: string
  export default text
}

declare module '*.svg' {
  const dataUrl: string
  export default dataUrl
}

declare module '*.png' {
  const dataUrl: string
  export default dataUrl
}

declare const SHEET_SCRIPT: string
declare const SEARSUITE_COMMAND_REFERENCE: string
declare const SEARSUITE_COMMAND_CONTRACTS: Record<import('./protocol').CommandScope,
  Record<string, { description: string; input: string; parameters?: string; note?: string; example?: unknown }>>

interface Window {
  startSearSuite: import('./protocol').StartSheet
}
