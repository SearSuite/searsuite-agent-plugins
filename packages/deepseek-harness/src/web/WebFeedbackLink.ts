import { FeedbackLinkAdapter } from '../FeedbackLinkAdapter'
import type { UiLocale } from '../locale'

export class WebFeedbackLink extends FeedbackLinkAdapter<HTMLElement> {
  readonly target: HTMLElement
  readonly refresh: () => void

  constructor(locale: UiLocale) {
    super()
    const feedback = document.createElement('a')
    feedback.className = 'sheet-feedback'
    feedback.href = 'https://github.com/SearSuite/searsuite-agent-plugins/issues/new'
    feedback.target = '_blank'
    feedback.rel = 'noopener noreferrer'
    feedback.innerHTML = `
      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16"
           fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round">
        <path d="M3 2.8h10a1 1 0 0 1 1 1v6.6a1 1 0 0 1-1 1H7l-3.5 2.5v-2.5H3a1 1 0 0 1-1-1V3.8a1 1 0 0 1 1-1Z" />
        <path d="M5 6.3h6M5 8.5h4" />
      </svg>
    `
    const feedbackLabel = document.createElement('span')
    feedback.append(feedbackLabel)
    this.target = feedback
    this.refresh = () => {
      feedbackLabel.textContent = locale.text('feedback')
      feedback.title = locale.text('reportIssue')
      feedback.setAttribute('aria-label', feedback.title)
    }
  }
}
