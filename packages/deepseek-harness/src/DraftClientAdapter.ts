/** Browser state used by the draft queue, independently of the remote store. */
export abstract class DraftClientAdapter {
  abstract readLegacy(key: string): string | null
  abstract nextId(): string
  abstract waitForRetry(delay: number): Promise<void>
}
