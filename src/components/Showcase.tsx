import { popFeatures } from '../lib/pop'
import { useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Layers3, MessageCircleMore, PanelsTopLeft, Play } from 'lucide-react'
const features = [
  {
    icon: MessageCircleMore,
    title: '对白与气泡',
    text: '双击画面写下台词。在 21 种样式里选内心气泡、爆炸框或字幕条。弯曲尾巴，给关键台词加上局部强调。',
  },
  {
    icon: PanelsTopLeft,
    title: '漫画分格',
    text: '竖屏双格可以拉斜分隔线。切换到多格漫画，选择经典、特写或动作构图，再调整格子大小。',
  },
  {
    icon: Layers3,
    title: '双图对照',
    text: '把两张照片并排放在一起，用分隔线或羽化处理交界处。两张图片可以分别调色，也能同步参数。',
  },
]
export default function Showcase({ shots }: { shots: string[] }) {
  const [active, setActive] = useState(0)
  const reduced = useReducedMotion()
  const parent = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!reduced && parent.current) return popFeatures(parent.current)
  }, [reduced])
  return (
    <div className="showcase" ref={parent}>
      <div className="feature-list">
        {features.map(({ icon: Icon, title, text }, i) => (
          <button key={title} aria-pressed={active === i} onClick={() => setActive(i)}>
            <span>
              <Icon />
              {title}
            </span>
            {active === i && (
              <motion.p
                initial={reduced ? false : { y: 9, scale: 0.95 }}
                animate={{ y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 390, damping: 18 }}
              >
                {text}
              </motion.p>
            )}
          </button>
        ))}
        <button className="watch" data-open="demo">
          <Play size={16} fill="currentColor" />
          观看操作演示
        </button>
      </div>
      <div className="monitor">
        <AnimatePresence initial={false}>
          <motion.img
            key={active}
            loading="lazy"
            src={shots[active]}
            alt={features[active].title + '操作界面'}
            initial={reduced ? false : { scale: 0.78, y: 36, rotate: 2 }}
            animate={{ scale: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.12 } }}
            transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 350, damping: 17 }}
          />
        </AnimatePresence>
      </div>
    </div>
  )
}
