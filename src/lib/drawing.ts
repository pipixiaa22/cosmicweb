import { gsap } from 'gsap'
import { clamp } from './comic'

// Scroll the illustration on a separate layer so scrubbing never mutates the
// live drawing, selection or history, even after an image has been imported.
export function drawingSequence() {
  const section = document.querySelector<HTMLElement>('#play')!
  const find = <T extends Element = HTMLElement>(selector: string) => section.querySelector<T>(selector)!
  const pin = find('.play-pin')
  const wrap = find('.play-pin .wrap')
  const header = document.querySelector('header')!
  const drawing = find('.drawing')
  const paper = find('.paper')
  const caption = find('.play-caption .sub')
  const steps = find('.steps')
  const controls = find('.drawing-controls')
  const editor = find('.editor-reveal')
  const contour = find<SVGPathElement>('.contour')
  const paint = find<SVGPathElement>('.paint')
  const pencil = find<SVGGElement>('.pencil')
  const ink = find<SVGGElement>('.draft > g')
  const center = ink.transform.baseVal.getItem(0).matrix
  ink.style.transformOrigin = center.e + 'px ' + center.f + 'px'
  const labels = Array.from(steps.children)
  const pulse = (t: number) => Math.sin(t * Math.PI * 2) * Math.sin(Math.PI * t) * (1 - t)
  let lastStep = -1,
    lastCount = -1
  const letters = Array.from(section.querySelectorAll<SVGTSpanElement>('.letter'))
  const skip = find<HTMLButtonElement>('.skip')
  section.dataset.animated = ''
  drawing.hidden = false
  const outlineLength = contour.getTotalLength()
  const fillLength = paint.getTotalLength()
  const ease = gsap.parseEase('power2.inOut')
  let tx = 0,
    ty = 0,
    scale = 1,
    offset = 0

  contour.style.strokeDasharray = String(outlineLength)
  paint.style.strokeDasharray = String(fillLength)

  function align() {
    const origin = drawing.getBoundingClientRect()
    const transform = editor.style.transform
    editor.style.transform = ''
    const target = find('.sheet').getBoundingClientRect()
    editor.style.transform = transform
    tx = target.left - origin.left - paper.offsetLeft
    ty = target.top - origin.top - paper.offsetTop
    scale = target.width / paper.offsetWidth
    const contentBottom = controls.getBoundingClientRect().bottom - wrap.getBoundingClientRect().top
    offset = Math.max(
      0,
      (innerHeight - header.offsetHeight - contentBottom) / 2 -
        parseFloat(getComputedStyle(pin).paddingTop),
    )
  }

  function render(p: number) {
    const stage = (from: number, to: number) => clamp((p - from) / (to - from), 0, 1)
    const stroke = stage(0.035, 0.405)
    const white = stage(0.405, 0.565)
    const count = Math.floor(stage(0.565, 0.815) * letters.length)
    const dock = ease(stage(0.87, 0.995))
    const editing = p >= 0.999
    const step = stroke === 0 ? 0 : stroke < 1 ? 1 : white < 1 ? 2 : 3
    if (step !== lastStep)
      labels.forEach((label, i) => {
        if (i === step) label.setAttribute('aria-current', 'step')
        else label.removeAttribute('aria-current')
      })
    lastStep = step
    contour.style.strokeDashoffset = String((1 - stroke) * outlineLength)
    paint.style.strokeDashoffset = String((1 - white) * fillLength)
    contour.style.visibility = stroke === 0 ? 'hidden' : ''
    contour.style.fill = white === 1 ? 'white' : 'none'
    paint.style.visibility = white === 0 ? 'hidden' : ''
    if (stroke > 0 && stroke < 1) {
      const pt = contour.getPointAtLength(stroke * outlineLength)
      pencil.setAttribute('transform', 'translate(' + pt.x + ' ' + pt.y + ') scale(.78)')
    }
    pencil.style.visibility = stroke > 0 && stroke < 1 ? 'visible' : 'hidden'
    if (count !== lastCount)
      letters.forEach((glyph, i) => (glyph.style.visibility = i < count ? '' : 'hidden'))

    lastCount = count
    // Follow the wheel even during the short sticky interval.
    const bounce = pulse(stage(0.395, 0.61)) * 0.126 + pulse(stage(0.71, 0.89)) * 0.085
    ink.style.scale = 1 - bounce * 0.48 + ' ' + (1 + bounce)
    const travel = Math.min(48, innerHeight * 0.05)
    wrap.style.transform = editing
      ? ''
      : 'translateY(' + (offset * (1 - dock) + travel * (0.55 - p) * (1 - dock)) + 'px)'
    paper.style.transform =
      'translate(' + tx * dock + 'px,' + ty * dock + 'px) scale(' + (1 + (scale - 1) * dock) + ')'
    paper.style.setProperty('--edge', String(1 - dock))
    drawing.style.visibility = editing ? 'hidden' : 'visible'
    editor.style.visibility = dock > 0.6 ? 'visible' : 'hidden'
    editor.style.transform = editing ? '' : 'scale(' + (1 + 0.068 * pulse(stage(0.91, 1))) + ')'
    editor.style.clipPath =
      dock < 1 ? 'inset(' + (1 - dock) * 74 + '% ' + (1 - dock) * 111 + '% round 18px)' : ''
    editor.inert = !editing
    steps.style.visibility = dock < 0.5 ? 'visible' : 'hidden'
    caption.style.visibility = dock < 0.5 ? 'hidden' : 'visible'
    controls.style.visibility = dock > 0.08 ? 'hidden' : 'visible'
  }

  const progress = { value: 0 }
  const animation = gsap.to(progress, {
    value: 1,
    ease: 'none',
    onUpdate: () => render(progress.value),
    scrollTrigger: {
      trigger: section,
      scrub: 0.12,
      start: () => 'top ' + header.offsetHeight + 'px',
      end: () => '+=' + (section.clientHeight - pin.offsetHeight),
      onRefresh: () => {
        align()
        render(progress.value)
      },
    },
  })
  const finish = () => window.scrollTo({ top: animation.scrollTrigger!.end + 1, behavior: 'instant' })
  skip.addEventListener('click', finish)
  align()
  render(animation.scrollTrigger!.progress)
  return () => {
    skip.removeEventListener('click', finish)
    section.removeAttribute('data-animated')
    drawing.hidden = true
    editor.inert = false
    for (const el of [wrap, editor, caption, steps]) el.removeAttribute('style')
  }
}
