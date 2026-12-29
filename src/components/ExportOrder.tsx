import { useState } from 'react'
import { Reorder, useReducedMotion } from 'motion/react'
import { ArrowDown, ArrowUp, Check, GripVertical, RotateCcw } from 'lucide-react'
import type { Work } from './Viewer'
import '../styles/order.css'

const platforms = ['抖音', '快手']

export default function ExportOrder({ works }: { works: Work[] }) {
  const [order, setOrder] = useState(works)
  const [targets, setTargets] = useState(platforms)
  const reduced = useReducedMotion()

  function move(index: number, offset: number) {
    const items = [...order]
    const [work] = items.splice(index, 1)
    items.splice(index + offset, 0, work)
    setOrder(items)
  }
  function toggle(platform: string) {
    setTargets((selected) =>
      selected.includes(platform)
        ? selected.filter((p) => p !== platform)
        : platforms.filter((p) => selected.includes(p) || p === platform),
    )
  }
  return (
    <div className="preview-order" aria-label="多平台导出示例">
      <div className="order-head">
        <strong>导出预览</strong>
        <div className="flex gap-2" role="group" aria-label="选择预览平台">
          {platforms.map((platform) => (
            <button
              key={platform}
              aria-pressed={targets.includes(platform)}
              onClick={() => toggle(platform)}
            >
              {targets.includes(platform) && <Check size={15} strokeWidth={3} />}
              {platform}
            </button>
          ))}
        </div>
      </div>
      <div className="sort-title">
        <span>自定义顺序</span>
        <button disabled={order.every((item, i) => item === works[i])} onClick={() => setOrder(works)}>
          <RotateCcw size={14} />
          恢复默认
        </button>
      </div>
      <Reorder.Group axis="y" values={order} onReorder={setOrder} aria-label="图片导出顺序">
        {order.map((work, index) => (
          <Reorder.Item
            key={work.name}
            value={work}
            dragMomentum={false}
            dragElastic={0.08}
            transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 450, damping: 35 }}
            whileDrag={{ boxShadow: '3px 4px #19171d', backgroundColor: '#f1ecff' }}
            style={{ position: 'relative', touchAction: 'none' }}
          >
            <GripVertical size={18} color="#716a80" />
            <span className="item-num">{index + 1}</span>
            <img src={work.cover} draggable={false} alt="" />
            <strong>{work.name}</strong>
            <div className="sort-arrows" onPointerDown={(event) => event.stopPropagation()}>
              <button
                disabled={index === 0}
                aria-label={'上移' + work.name}
                onClick={() => move(index, -1)}
              >
                <ArrowUp />
              </button>
              <button
                disabled={index === order.length - 1}
                aria-label={'下移' + work.name}
                onClick={() => move(index, 1)}
              >
                <ArrowDown />
              </button>
            </div>
          </Reorder.Item>
        ))}
      </Reorder.Group>
      <div className="order-result" aria-live="polite">
        {targets.length ? (
          <>
            <b>{targets.join('、')}</b>
            <span>{order.map((item) => item.name).join(' → ')}</span>
          </>
        ) : (
          '选择抖音或快手，预览图片顺序'
        )}
      </div>
    </div>
  )
}
