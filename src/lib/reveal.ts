import { drawingSequence } from './drawing'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// Animate the static wrappers, so hydration, editing and PNG export stay independent of scrolling.
const media = gsap.matchMedia()
media.add('(prefers-reduced-motion: no-preference)', () => {
  const timeline = (trigger: string, end = 48) =>
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger, start: 'clamp(top 96%)', end: 'clamp(top ' + end + '%)', scrub: true },
    })
  const cleanupDrawing = drawingSequence()
  timeline('#play', 56)
    .from('#play h2', { scale: 0.6, y: 50, rotation: -4, duration: 0.7, ease: 'back.out(1.9)' }, 0)
    .from('.play-caption', { y: 24, scale: 0.74, duration: 0.55, ease: 'back.out(1.8)' }, 0.25)

  timeline('#film', 47)
    .from('#film figure', { y: 45, scale: 0.9, rotation: -3, ease: 'back.out(1.8)', duration: 0.7 })
    .from(
      '#film .film-copy li',
      { y: 26, scale: 0.88, stagger: 0.08, ease: 'back.out(2)', duration: 0.52 },
      0.1,
    )

  timeline('#features', 56).from('#features h2', {
    y: 62,
    rotation: -4,
    scale: 0.5,
    ease: 'back.out(2.2)',
  })

  timeline('#platforms', 30)
    .from(
      '.export-copy',
      { x: -38, y: 70, scale: 0.78, rotation: -3, ease: 'back.out(1.8)', duration: 0.64 },
      0,
    )
    .from(
      '.order-reveal',
      { scale: 0.55, y: 90, rotation: 5, duration: 0.8, ease: 'elastic.out(1,.6)' },
      0.18,
    )
  timeline('#faq', 40)
    .from('#faq h2', { scale: 0.55, y: 52, ease: 'back.out(2)', duration: 0.46 }, 0)
    .from(
      '.questions details',
      {
        y: 36,
        scaleY: 0,
        transformOrigin: '50% 0',
        ease: 'back.out(1.6)',
        duration: 0.44,
        stagger: 0.068,
      },
      0.25,
    )
  timeline('#download', 58).from('#download h2,#download .sub,#download .btn', {
    scale: 0.5,
    y: 34,
    ease: 'back.out(2)',
    stagger: 0.12,
    duration: 0.56,
  })

  // The order demo and accordion can change the document height without a viewport resize.
  const observer = new ResizeObserver(() => ScrollTrigger.refresh())
  observer.observe(document.querySelector('main')!)
  return () => {
    observer.disconnect()
    cleanupDrawing()
  }
})
if (import.meta.hot) import.meta.hot.dispose(() => media.revert())
