const directory = document.querySelector<HTMLElement>('.docs-menu')!
const menu = directory.querySelector<HTMLButtonElement>('.docs-toggle')!
const modules = directory.querySelector<HTMLElement>('.docs-modules')!
const input = directory.querySelector<HTMLInputElement>('input')!
const groups = Array.from(modules.querySelectorAll('section'))
const links = Array.from(modules.querySelectorAll<HTMLAnchorElement>('a'))
const empty = document.getElementById('no-matches')!
const mobile = matchMedia('(max-width: 870px)')

const active = modules.querySelector<HTMLElement>('[aria-current]')!
function positionActive() {
  const box = active.getBoundingClientRect()
  const viewport = modules.getBoundingClientRect()
  if (box.bottom > viewport.bottom || box.top < viewport.top) {
    modules.scrollTop += box.top - viewport.top - viewport.height / 2
  }
}
function setOpen(open: boolean) {
  menu.setAttribute('aria-expanded', String(open))
  directory.classList.toggle('is-open', open)
  if (open) positionActive()
}
function filter() {
  const terms = input.value.trim().toLowerCase().split(/\s+/)
  for (const link of links) {
    const text = link.dataset.terms!.toLowerCase()
    link.hidden = !terms.every((term) => text.includes(term))
  }
  for (const group of groups) group.hidden = !group.querySelector('a:not([hidden])')
  empty.hidden = !groups.every((group) => group.hidden)
  modules.scrollTop = 0
  if (input.value === '') positionActive()
}
menu.addEventListener('click', () => setOpen(!directory.classList.contains('is-open')))
document.addEventListener('click', (event) => {
  if (!directory.contains(event.target as Node)) setOpen(false)
})
mobile.addEventListener('change', () => setOpen(false))
input.addEventListener('input', filter)
document.addEventListener('keydown', (event) => {
  if (event.isComposing || document.querySelector('dialog[open],[role="dialog"]')) return
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    if (mobile.matches) setOpen(true)
    input.focus()
    input.select()
  }
  if (event.key === 'Escape') {
    if (document.activeElement === input && input.value) {
      event.preventDefault()
      input.value = ''
      filter()
    } else if (directory.classList.contains('is-open')) {
      setOpen(false)
      menu.focus()
    } else input.blur()
  }
  if (event.target !== input) return
  const result = links.find((a) => !a.hidden)
  if (event.key === 'Enter') result?.click()
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    result?.focus()
  }
})
// The guide uses static URLs. Hand off the position of the selected row
// across documents, including Back/Forward restores from the browser cache.
const key = 'ckrey:chapter'
window.addEventListener('pagehide', () => {
  document.body.classList.remove('switching')
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({
        path: location.pathname,
        time: Date.now(),
        scroll: modules.scrollTop,
        top: active.hidden || mobile.matches ? null : active.getBoundingClientRect().top,
      }),
    )
  } catch {
    /* Storage is optional. */
  }
})
function enterChapter() {
  setOpen(false)
  if (input.value) filter()
  let previous
  try {
    previous = JSON.parse(sessionStorage.getItem(key) || 'null')
    sessionStorage.removeItem(key)
  } catch {
    /* Keep normal document navigation. */
  }
  const changed = previous && previous.path !== location.pathname && Date.now() - previous.time < 10000
  if (!mobile.matches) {
    if (changed) modules.scrollTop = previous.scroll
    positionActive()
  }
  if (!changed) return
  const delta =
    previous.top === null || mobile.matches ? 0 : previous.top - active.getBoundingClientRect().top
  active.style.setProperty('--selection-offset', delta + 'px')
  document.body.classList.add('switching')
}
enterChapter()
window.addEventListener('pageshow', (event) => {
  if (event.persisted) enterChapter()
})

const copy = document.querySelector<HTMLButtonElement>('#copy-topic')!
const feedback = copy.querySelector('span')!
let timer: number
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(location.origin + location.pathname)
    feedback.textContent = '已复制'
  } catch {
    feedback.textContent = '请复制地址栏链接'
  }
  clearTimeout(timer)
  timer = window.setTimeout(() => {
    feedback.textContent = '复制链接'
  }, 2000)
})
const dialog = document.querySelector<HTMLDialogElement>('#large-shot')
const shot = document.querySelector<HTMLAnchorElement>('.guide-shot')
if (dialog && shot) {
  shot.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    dialog.querySelector('img')!.src = shot.href
    dialog.showModal()
  })
  dialog.addEventListener('click', () => dialog.close())
}
