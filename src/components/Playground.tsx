import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type MouseEvent,
  type KeyboardEvent,
} from 'react'
import {
  Plus,
  Trash2,
  Undo2,
  Redo2,
  MessageCircle,
  MessageSquare,
  Cloud,
  Zap,
  ImagePlus,
  Check,
  Download,
  RotateCcw,
  Columns2,
  MousePointer2,
} from 'lucide-react'
import {
  clamp,
  exportPng,
  first,
  fit,
  loadImage,
  plane,
  sample,
  type Bubble,
  type Drawing,
  type Point,
  type Scene,
} from '../lib/comic'
import type { Work } from './Viewer'
import Balloon from './Balloon'
import '../styles/play.css'

const shapes = [
  ['speech', '对白', MessageCircle],
  ['box', '方框', MessageSquare],
  ['thought', '思考', Cloud],
  ['shout', '爆炸', Zap],
] as const
const colors = [
  ['#ffffff', '白色'],
  ['#ffe582', '黄色'],
  ['#ffbcca', '粉色'],
  ['#cdb6ff', '紫色'],
  ['#a5d9ff', '蓝色'],
  ['#a7ebd3', '绿色'],
]
type Gesture = { origin: Point; before: Drawing; target: Bubble; tip: boolean; moved: boolean }

export default function Playground({ works }: { works: Work[] }) {
  const [drawing, setDrawing] = useState(() => first(sample(works[0], 0)))
  const { scene, bubbles, id } = drawing
  const { w, h, scale } = plane(scene)
  const active = bubbles.find((b) => b.id === id)
  const [compare, setCompare] = useState(false)
  const [slider, setSlider] = useState(50)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const undo = useRef<Drawing[]>([]),
    redo = useRef<Drawing[]>([])
  const canvas = useRef<SVGSVGElement>(null)
  const pen = useRef<HTMLTextAreaElement>(null)
  const upload = useRef<HTMLInputElement>(null)
  const gesture = useRef<Gesture | null>(null)
  const merge = useRef('')
  const urls = useRef(new Set<string>())
  useEffect(() => {
    const list = urls.current
    return () => list.forEach((url) => URL.revokeObjectURL(url))
  }, [])
  function commit(next: Drawing, group = '', before = drawing) {
    if (!group || group !== merge.current) undo.current = [...undo.current.slice(-39), before]
    redo.current = []
    merge.current = group
    setDrawing({ ...next })
    setCompare(false)
    setNotice('')
    const scenes = new Set([...undo.current, next].map((d) => d.scene.src))
    urls.current.forEach((src) => {
      if (!scenes.has(src)) {
        URL.revokeObjectURL(src)
        urls.current.delete(src)
      }
    })
  }
  function step(back: boolean) {
    const from = back ? undo : redo,
      to = back ? redo : undo
    const last = from.current.pop()
    if (!last) return
    to.current.push(drawing)
    setDrawing(last)
    merge.current = ''
    setCompare(false)
    setNotice('')
  }
  function change(values: Partial<Bubble>, group = '') {
    commit(
      { ...drawing, bubbles: bubbles.map((b) => (b.id === id ? fit({ ...b, ...values }, scene) : b)) },
      group,
    )
  }
  function select(next: number) {
    merge.current = ''
    setDrawing({ ...drawing, id: next })
    setCompare(false)
  }
  function add(p?: Point) {
    if (bubbles.length >= 10) {
      setNotice('画面最多容纳 10 个气泡。')
      return
    }
    const next = Math.max(0, ...bubbles.map((b) => b.id)) + 1
    const x = p?.x ?? w * (bubbles.length % 2 ? 0.24 : 0.76)
    const y = p?.y ?? h * (0.24 + 0.14 * (bubbles.length % 5))
    const b = fit(
      {
        id: next,
        x,
        y,
        text: '写下台词',
        style: active?.style ?? 'speech',
        size: active?.size ?? 39,
        color: active?.color ?? '#ffffff',
        tail: { x: x + (x > w / 2 ? -170 : 170), y: y + (y > h * 0.62 ? -175 : 175) },
      },
      scene,
    )
    commit({ scene, id: next, bubbles: [...bubbles, b] })
    if (window.matchMedia('(pointer:fine)').matches)
      requestAnimationFrame(() => {
        pen.current?.focus({ preventScroll: true })
        pen.current?.select()
      })
  }
  function remove() {
    const rest = bubbles.filter((b) => b.id !== id)
    commit({ scene, bubbles: rest, id: rest.at(-1)?.id ?? 0 })
  }
  function point(e: MouseEvent<SVGSVGElement>) {
    const mat = canvas.current!.getScreenCTM()!
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(mat.inverse())
  }
  function start(e: PointerEvent<SVGSVGElement>) {
    if (e.button !== 0 || !e.isPrimary) return
    const el = e.target as Element
    const key = Number(el.closest('[data-balloon]')?.getAttribute('data-balloon'))
    const b = bubbles.find((v) => v.id === key)
    if (!b) {
      select(0)
      return
    }
    select(key)
    gesture.current = {
      target: b,
      origin: point(e),
      before: drawing,
      tip: !!el.closest('[data-tip]'),
      moved: false,
    }
    el.closest('[data-balloon]')!.setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current
    if (!g || !e.isPrimary) return
    const p = point(e),
      dx = p.x - g.origin.x,
      dy = p.y - g.origin.y
    if (!g.moved && Math.hypot(dx, dy) < 3) return
    g.moved = true
    const b = g.target
    const next = fit(
      {
        ...b,
        x: g.tip ? b.x : b.x + dx,
        y: g.tip ? b.y : b.y + dy,
        tail: { x: b.tail.x + dx, y: b.tail.y + dy },
      },
      scene,
    )
    setDrawing({
      ...drawing,
      id: b.id,
      bubbles: bubbles.map((item) => (item.id === b.id ? next : item)),
    })
  }
  function stop(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary) return
    if (gesture.current?.moved) commit(drawing, '', gesture.current.before)
    gesture.current = null
  }
  function double(e: MouseEvent<SVGSVGElement>) {
    if ((e.target as Element).closest('[data-balloon]')) {
      pen.current?.focus()
      pen.current?.select()
    } else add(point(e))
  }
  function keys(e: KeyboardEvent<SVGSVGElement>) {
    if (!active) return
    if (['Delete', 'Backspace'].includes(e.key)) {
      e.preventDefault()
      remove()
      return
    }
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    const dx = e.key === 'ArrowRight' ? 7 : e.key === 'ArrowLeft' ? -7 : 0
    const dy = e.key === 'ArrowDown' ? 7 : e.key === 'ArrowUp' ? -7 : 0
    change(
      {
        x: active.x + (e.shiftKey ? 0 : dx),
        y: active.y + (e.shiftKey ? 0 : dy),
        tail: { x: active.tail.x + dx, y: active.tail.y + dy },
      },
      'move',
    )
  }
  async function useImage(file?: File) {
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 25 * 1024 * 1024) {
      setNotice('请选择 25 MB 以内的 PNG、JPEG 或 WebP 图片。')
      return
    }
    const src = URL.createObjectURL(file)
    setBusy(true)
    try {
      const img = await loadImage(src)
      const { naturalWidth: width, naturalHeight: height } = img
      if (
        width * height > 32000000 ||
        Math.max(width, height) > 8192 ||
        Math.max(width / height, height / width) > 5
      ) {
        URL.revokeObjectURL(src)
        setNotice('请选择 3200 万像素以内、长边不超过 8192 像素、长宽比在 1:5 到 5:1 之间的图片。')
        return
      }
      const source: Scene = {
        src,
        width,
        height,
        top: 0,
        crop: height,
        label: file.name.replace(/\.[^.]+$/, ''),
      }
      urls.current.add(src)
      commit(first(source))
    } catch {
      URL.revokeObjectURL(src)
      setNotice('未能打开这张图片，请换一张再试。')
    } finally {
      setBusy(false)
    }
  }
  async function save() {
    if (!canvas.current) return
    setBusy(true)
    try {
      await exportPng(canvas.current, scene)
      setNotice('已生成 PNG，请在浏览器下载列表查看。')
    } catch {
      setNotice('导出失败，请尝试使用尺寸较小的图片。')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="studio">
      <div className="tools">
        <div className="row">
          <button onClick={() => upload.current?.click()} disabled={busy}>
            <ImagePlus />
            选择图片
          </button>
          <input
            type="file"
            hidden
            ref={upload}
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              useImage(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <button className="add" onClick={() => add()}>
            <Plus />
            添加气泡
          </button>
        </div>
        <div className="row">
          <button
            title="撤销"
            aria-label="撤销"
            disabled={!undo.current.length}
            onClick={() => step(true)}
          >
            <Undo2 />
          </button>
          <button
            title="重做"
            aria-label="重做"
            disabled={!redo.current.length}
            onClick={() => step(false)}
          >
            <Redo2 />
          </button>
          <button title="重置当前画面" aria-label="重置当前画面" onClick={() => commit(first(scene))}>
            <RotateCcw />
          </button>
          <button
            aria-pressed={compare}
            onClick={() => {
              setSlider(50)
              setCompare(!compare)
            }}
          >
            <Columns2 />
            {compare ? '结束对比' : '对比'}
          </button>
        </div>
      </div>
      <div className="workspace">
        <div className="canvas-area">
          <div className="mat">
            <div
              className="sheet"
              style={{
                aspectRatio: w + '/' + h,
                width: 'min(100%, ' + (w / h) * 500 + 'px, ' + (w / h) * 52 + 'svh)',
              }}
            >
              <svg
                className="art"
                viewBox={'0 0 ' + w + ' ' + h}
                ref={canvas}
                aria-label="气泡画布，方向键移动气泡，Shift 加方向键移动尾巴"
                tabIndex={compare ? -1 : 0}
                onDoubleClick={double}
                onPointerDown={start}
                onPointerMove={move}
                onPointerUp={stop}
                onPointerCancel={stop}
                onKeyDown={keys}
              >
                <image
                  href={scene.preview || scene.src}
                  width={w}
                  height={scene.height * scale}
                  y={-scene.top * scale}
                  preserveAspectRatio="none"
                />
                {bubbles.map((b) => (
                  <Balloon key={b.id} bubble={b} selected={id === b.id && !compare} />
                ))}
                {compare && (
                  <svg data-ui="" width={(w * slider) / 100} height={h} overflow="hidden">
                    <image
                      href={scene.preview || scene.src}
                      width={w}
                      height={scene.height * scale}
                      y={-scene.top * scale}
                      preserveAspectRatio="none"
                    />
                  </svg>
                )}
              </svg>
              {compare && (
                <div className="comparison">
                  <div style={{ left: slider + '%' }}>
                    <span>↔</span>
                  </div>
                  <b>原图</b>
                  <b>成品</b>
                  <input
                    type="range"
                    aria-label="原图与成品对比"
                    min="0"
                    max="100"
                    value={slider}
                    onChange={(e) => setSlider(+e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>
          <div className="samples">
            <span>示例</span>
            {works.map((work, i) => (
              <button
                key={work.name}
                aria-label={'使用示例「' + work.name + '」'}
                disabled={busy}
                aria-pressed={scene.src === work.full}
                onClick={() => {
                  if (scene.src !== work.full) commit(first(sample(work, i)))
                }}
              >
                <img src={work.cover} alt="" />
              </button>
            ))}
            <small>
              {scene.width} × {scene.crop} px
            </small>
          </div>
        </div>
        <div className="inspector">
          {active ? (
            <div className="settings">
              <div className="row">
                <label htmlFor="words">气泡文字</label>
                <select aria-label="选择气泡" value={id} onChange={(e) => select(+e.target.value)}>
                  {bubbles.map((b, i) => (
                    <option key={b.id} value={b.id}>
                      {'气泡 ' + (i + 1)}
                    </option>
                  ))}
                </select>
                <button aria-label="删除气泡" title="删除气泡" onClick={remove}>
                  <Trash2 />
                </button>
              </div>
              <textarea
                id="words"
                ref={pen}
                value={active.text}
                rows={2}
                maxLength={40}
                placeholder="输入台词…"
                onBlur={() => (merge.current = '')}
                onChange={(e) => {
                  const value = e.target.value
                  if (value.split('\n').length <= 6) change({ text: value }, 'text')
                }}
              />
              <div className="control-label">气泡样式</div>
              <div className="shapes">
                {shapes.map(([style, title, Icon]) => (
                  <button
                    key={style}
                    aria-pressed={active.style === style}
                    onClick={() => change({ style })}
                  >
                    <Icon />
                    {title}
                  </button>
                ))}
              </div>
              <div className="control-label">填充颜色</div>
              <div className="swatches">
                {colors.map(([color, label]) => (
                  <button
                    key={color}
                    style={{ background: color }}
                    aria-pressed={active.color === color}
                    aria-label={label}
                    onClick={() => change({ color })}
                  >
                    {active.color === color && <Check />}
                  </button>
                ))}
              </div>
              <div className="size">
                <label htmlFor="size">字号</label>
                <input
                  id="size"
                  type="range"
                  min={26}
                  max={62}
                  value={active.size}
                  onPointerUp={() => (merge.current = '')}
                  onChange={(e) => change({ size: clamp(+e.target.value, 26, 62) }, 'size')}
                />
                <output htmlFor="size">{active.size}</output>
              </div>
            </div>
          ) : (
            <div className="empty">
              <MousePointer2 />
              {bubbles.length ? '点选气泡即可编辑' : '双击画面或点「添加气泡」'}
              {bubbles.length > 0 && (
                <button onClick={() => select(bubbles[0].id)}>选择第一个气泡</button>
              )}
            </div>
          )}
          <button className="btn primary w-full" onClick={save} disabled={busy}>
            <Download />
            保存 PNG
          </button>
        </div>
      </div>
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
    </div>
  )
}
