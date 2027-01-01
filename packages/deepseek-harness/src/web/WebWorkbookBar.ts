import { WorkbookBarAdapter } from '../WorkbookBarAdapter'
import type { UiLocale } from '../locale'
import type { FeedbackLinkAdapter } from '../FeedbackLinkAdapter'
import type { WorkbookTabsAdapter } from '../WorkbookTabsAdapter'
import brandLogo from '../assets/searsuite-logo.png'
import savingIcon from '../assets/saving.svg'

export class WebWorkbookBar extends WorkbookBarAdapter<HTMLButtonElement> {
  readonly download: HTMLButtonElement
  readonly refresh: () => void
  readonly render: WorkbookBarAdapter<HTMLButtonElement>['render']
  readonly destroy: () => void

  constructor(status: HTMLElement, locale: UiLocale, onAdd: () => void, onDownload: () => void,
    tabs: WorkbookTabsAdapter<HTMLElement>, feedback: FeedbackLinkAdapter<HTMLElement>) {
    super()
    const bar = document.createElement('nav')
    bar.className = 'sheet-footer'
    const add = document.createElement('button')
    add.className = 'sheet-add'
    add.textContent = '+'
    const homepage = document.createElement('a')
    homepage.className = 'sheet-brand'
    homepage.href = 'https://searsuite.com/'
    homepage.target = '_blank'
    homepage.rel = 'noopener noreferrer'
    const logo = document.createElement('img')
    logo.src = brandLogo
    logo.width = logo.height = 16
    const spinner = document.createElement('img')
    spinner.className = 'sheet-saving-icon'
    spinner.src = savingIcon
    spinner.width = spinner.height = 16
    spinner.alt = ''
    homepage.append(logo, spinner)
    const beta = document.createElement('span')
    beta.className = 'sheet-beta'
    beta.textContent = 'Beta'
    const download = document.createElement('button')
    download.className = 'sheet-download'
    const downloadLabel = document.createElement('span')
    download.innerHTML = `
      <svg
        aria-hidden="true"
        width="13"
        height="13"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.4"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M8 2v7.5m-3-3 3 3 3-3M2.5 10v2.5a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V10" />
      </svg>
    `
    download.append(downloadLabel)

    this.download = download
    this.render = (sheets, active) => tabs.render(sheets, active)
    download.onclick = onDownload
    add.onclick = onAdd
    bar.append(homepage, beta, tabs.target, add, download, feedback.target)
    status.before(bar)
    this.refresh = () => {
      homepage.setAttribute('aria-label', locale.text('openWebsite'))
      logo.alt = locale.text('website')
      downloadLabel.textContent = locale.text('download')
      add.title = locale.text('addSheet')
      add.setAttribute('aria-label', add.title)
      feedback.refresh()
    }
    this.destroy = () => {
      download.onclick = add.onclick = null
      bar.remove()
    }
  }
}
