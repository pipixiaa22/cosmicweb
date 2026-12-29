import './reveal'
const nav = document.querySelector('#nav')!
const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'))
const sections = links.map((a) => document.querySelector<HTMLElement>(a.hash)!)
function highlight() {
  const index = sections.reduce(
    (current, el, i) => (el.getBoundingClientRect().top <= innerHeight * 0.32 ? i : current),
    0,
  )
  links.forEach((a, i) =>
    i === index ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'),
  )
}
highlight()
window.addEventListener('scroll', highlight, { passive: true })
