import { DraftClientAdapter } from '../DraftClientAdapter'

export class WebDraftClient extends DraftClientAdapter {
  readLegacy(key: string): string | null { return localStorage.getItem(key) }
  nextId(): string { return crypto.randomUUID() }
  waitForRetry(delay: number): Promise<void> { return new Promise(resolve => setTimeout(resolve, delay)) }
}
