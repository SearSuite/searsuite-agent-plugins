export abstract class FeedbackLinkAdapter<Target> {
  abstract readonly target: Target
  abstract refresh(): void
}
