import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

// Keep the rebound on the scroll timeline, including the small second overshoot.
// A compressed landing and a taller first jump keep each beat distinct.
export function popFeatures(root: HTMLElement) {
  gsap.registerPlugin(ScrollTrigger)
  const ctx = gsap.context(() => {
    const buttons = root.querySelectorAll<HTMLButtonElement>('.feature-list button')
    const list = gsap.timeline({
      scrollTrigger: {
        trigger: root.querySelector('.feature-list'),
        start: 'clamp(top 85%)',
        end: 'clamp(top 17%)',
        scrub: 0.28,
      },
    })
    buttons.forEach((button, i) => {
      const sign = i % 2 === 0 ? -1 : 1
      const at = i * 0.255
      list
        .fromTo(
          button,
          { scaleX: 0, scaleY: 0, x: sign * 24, y: 68, rotation: sign * 11, transformOrigin: '50% 75%' },
          {
            scaleX: 1.045,
            scaleY: 1.105,
            x: 0,
            y: -4,
            rotation: sign * -0.75,
            duration: 0.32,
            ease: 'power2.out',
          },
          at,
        )
        .to(
          button,
          {
            scaleX: 1.025,
            scaleY: 0.91,
            y: 2,
            rotation: sign * 0.55,
            duration: 0.13,
            ease: 'power1.inOut',
          },
          at + 0.32,
        )
        .to(
          button,
          {
            scaleX: 0.992,
            scaleY: 1.035,
            y: -2,
            rotation: sign * -0.34,
            duration: 0.12,
            ease: 'sine.inOut',
          },
          at + 0.45,
        )
        .to(
          button,
          { scaleX: 1, scaleY: 1, y: 0, rotation: 0, duration: 0.13, ease: 'sine.inOut' },
          at + 0.57,
        )
    })
    const screen = root.querySelector('.monitor')
    gsap
      .timeline({
        scrollTrigger: { trigger: screen, start: 'clamp(top 96%)', end: 'clamp(top 43%)', scrub: 0.28 },
      })
      .fromTo(
        screen,
        { y: 98, scale: 0.45, rotation: 6 },
        { y: -10, scale: 1.035, rotation: -1, duration: 0.55, ease: 'power2.out' },
      )
      .to(screen, { y: 4, scale: 0.98, rotation: 0.4, duration: 0.21, ease: 'sine.inOut' })
      .to(screen, { y: 0, scale: 1, rotation: 0, duration: 0.24, ease: 'back.out(1.8)' })
  }, root)
  return () => ctx.revert()
}
