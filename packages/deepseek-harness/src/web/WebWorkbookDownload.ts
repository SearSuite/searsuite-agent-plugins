import { WorkbookDownloadAdapter } from '../WorkbookDownloadAdapter'

export class WebWorkbookDownload extends WorkbookDownloadAdapter {
  save(bytes: Uint8Array, name: string): void {
    const blob = new Blob([bytes.buffer instanceof ArrayBuffer
      ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)
      : Uint8Array.from(bytes)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = name
    try { link.click() }
    finally { setTimeout(() => URL.revokeObjectURL(url), 60000) }
  }
}
