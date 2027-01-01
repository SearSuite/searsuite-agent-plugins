import { SheetFeedbackAdapter } from '../SheetFeedbackAdapter'
import type { MessageKey, UiLocale } from '../locale'

export class WebSheetFeedback extends SheetFeedbackAdapter {
  readonly showStatus: SheetFeedbackAdapter['showStatus']
  readonly destroy: () => void

  constructor(canvasFrame: HTMLIFrameElement, win: Window, status: HTMLElement, locale: UiLocale) {
    super()
    let disposed = false
    let message: MessageKey = 'opening'
    let detail = ''
    let saving = false
    let visibleUntil = 0
    let hideTimer: number | undefined
    const renderStatus = () => {
      canvasFrame.title = locale.text('sheet')
      win.document.documentElement.lang = locale.language()
      status.textContent = [locale.text(message), detail].filter(Boolean).join(' ')
      const logo = win.document.querySelector<HTMLAnchorElement>('.sheet-brand')
      if (logo) {
        logo.toggleAttribute('data-saving', saving)
        logo.title = locale.text(saving ? 'draftSaving' : 'openWebsite')
        logo.setAttribute('aria-busy', String(saving))
        if (saving) logo.setAttribute('aria-description', logo.title)
        else logo.removeAttribute('aria-description')
      }
    }
    this.showStatus = (key: MessageKey, text = '') => {
      if (disposed) return
      // Draft progress belongs to the brand icon. Actionable errors remain visible above the footer.
      const quiet = key === 'draftSaving' || key === 'draftSaved' || key === 'draftReady' || key === 'draftRestored'
      if (key === 'draftSaving' || key === 'draftRetry') {
        win.clearTimeout(hideTimer)
        if (!saving) visibleUntil = win.performance.now() + 500
        saving = true
      } else if (quiet || key === 'draftConflict') {
        win.clearTimeout(hideTimer)
        const remaining = Math.ceil(visibleUntil - win.performance.now())
        if (saving && remaining > 0) {
          hideTimer = win.setTimeout(() => {
            saving = false
            renderStatus()
          }, remaining)
        } else saving = false
      }
      status.hidden = quiet
      message = key
      detail = text
      renderStatus()
    }
    renderStatus()
    const stopRendering = locale.subscribe(renderStatus)
    this.destroy = () => {
      if (disposed) return
      disposed = true
      win.clearTimeout(hideTimer)
      stopRendering()
    }
  }
}
