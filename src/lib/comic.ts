import type { Work } from '../components/Viewer'

export type Style = 'speech' | 'box' | 'thought' | 'shout'
export type Point = { x: number; y: number }
export interface Bubble extends Point {
  id: number
  style: Style
  text: string
  color: string
  size: number
  tail: Point
}
export interface Scene {
  src: string
  preview?: string
  width: number
  height: number
  top: number
  crop: number
  label: string
}
export interface Drawing {
  scene: Scene
  bubbles: Bubble[]
  id: number
}

export function sample(work: Work, index: number): Scene {
  return {
    src: work.full,
    preview: work.cover,
    width: work.width,
    height: work.height,
    top: index ? 154 : 0,
    crop: index ? 538 : 588,
    label: work.name,
  }
}

// Keep sizes independent of screen pixels, even for portrait photos.
export function plane(scene: Scene) {
  const scale = 1000 / Math.min(scene.width, (scene.crop * 16) / 9)
  return { w: scene.width * scale, h: scene.crop * scale, scale }
}
export function first(scene: Scene): Drawing {
  const { w, h } = plane(scene)
  return {
    scene,
    id: 1,
    bubbles: [
      {
        id: 1,
        x: w * 0.774,
        y: h * 0.308,
        tail: { x: w * 0.605, y: h * 0.79 },
        color: '#ffffff',
        style: 'speech',
        size: 39,
        text: '那个…\n我有话想说。',
      },
    ],
  }
}
export function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(n, max))
}

export function measure(b: Bubble) {
  const lines: string[] = []
  for (const line of b.text.split('\n')) {
    const chars = Array.from(line)
    do {
      lines.push(chars.splice(0, 8).join(''))
    } while (chars.length)
  }
  const longest = Math.max(3, ...lines.map((line) => Array.from(line).length))
  const pad = b.style === 'box' ? 1.16 : 1.34
  const lineHeight = 1.3
  const size = Math.min(b.size, 500 / ((lines.length * lineHeight + 1) * pad))
  const rx = (longest + 0.95) * size * 0.5 * pad
  const ry = Math.max(1.61 * size, (lines.length * lineHeight + 0.76) * size * 0.5 * pad)
  return { lines, rx, ry, size, gap: size * lineHeight }
}
export function fit(b: Bubble, scene: Scene): Bubble {
  const { rx, ry } = measure(b)
  const { w, h } = plane(scene)
  const edge = b.style === 'shout' ? 1.14 : b.style === 'thought' ? 1.08 : 1
  return {
    ...b,
    x: clamp(b.x, rx * edge + 7, w - rx * edge - 7),
    y: clamp(b.y, ry * edge + 7, h - ry * edge - 7),
    tail: { x: clamp(b.tail.x, 14, w - 14), y: clamp(b.tail.y, 14, h - 14) },
  }
}

export async function loadImage(url: string) {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}

// Rasterize only the independent SVG ink layer. The local image never leaves the page.
export async function exportPng(svg: SVGSVGElement, scene: Scene) {
  const canvas = document.createElement('canvas')
  canvas.width = scene.width
  canvas.height = scene.crop
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error()
  const base = await loadImage(scene.src)
  ctx.drawImage(base, 0, scene.top, scene.width, scene.crop, 0, 0, canvas.width, canvas.height)
  const layer = svg.cloneNode(true) as SVGSVGElement
  layer.querySelectorAll('[data-ui], image').forEach((el) => el.remove())
  layer.setAttribute('width', String(scene.width))
  layer.setAttribute('height', String(scene.crop))
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(layer)], { type: 'image/svg+xml;charset=utf-8' }),
  )
  try {
    const overlay = await loadImage(url)
    ctx.drawImage(overlay, 0, 0)
    const png = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((file) => (file ? resolve(file) : reject()), 'image/png'),
    )
    const a = document.createElement('a')
    a.href = URL.createObjectURL(png)
    a.download = 'Ckrey-' + scene.label + '.png'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  } finally {
    URL.revokeObjectURL(url)
  }
}

// One uninterrupted contour gives the pen a path around the oval and down both sides
// of its tail. Use the same geometry on the editable canvas and in the scroll scene.
export function speechPath(b: Bubble) {
  const { rx, ry, size } = measure(b)
  const dx = b.tail.x - b.x,
    dy = b.tail.y - b.y
  const angle = Math.atan2(dy / ry, dx / rx)
  const point = (a: number) => [(rx * Math.cos(a)).toFixed(3), (ry * Math.sin(a)).toFixed(3)].join(' ')
  const arc = 'A ' + rx + ' ' + ry + ' 0 0 1 '
  const start = angle - Math.PI
  const distance = Math.hypot(dx / rx, dy / ry)
  const half =
    distance > 1
      ? Math.min(0.36, (size * 0.79) / Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle)))
      : 0
  const tail = distance > 1 ? ' L ' + dx + ' ' + dy + ' L ' + point(angle + half) : ''
  return 'M ' + point(start) + ' ' + arc + point(angle - half) + tail + ' ' + arc + point(start) + ' Z'
}
