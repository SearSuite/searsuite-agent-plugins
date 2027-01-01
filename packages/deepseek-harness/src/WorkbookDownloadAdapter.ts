export abstract class WorkbookDownloadAdapter {
  abstract save(bytes: Uint8Array, name: string): void
}
