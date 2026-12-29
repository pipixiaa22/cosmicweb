import { measure, speechPath, type Bubble } from '../lib/comic'

function rim(rx: number, ry: number, burst: boolean) {
  const steps = burst ? 19 : 13
  const point = (i: number, s: number) => {
    const angle = (i * 2 * Math.PI) / steps
    return [Math.cos(angle) * s * rx, Math.sin(angle) * s * ry].join(' ')
  }
  const base = burst ? 0.89 : 0.91
  return (
    'M ' +
    point(0, base) +
    Array.from(
      { length: steps },
      (_, i) =>
        (burst ? ' L ' : ' Q ') +
        point(i + 0.5, burst ? 1.13 : 1.22) +
        (burst ? ' L ' : ' ') +
        point(i + 1, base),
    ).join('') +
    ' Z'
  )
}
export default function Balloon({ bubble: b, selected }: { bubble: Bubble; selected: boolean }) {
  const { rx, ry, size, lines, gap } = measure(b)
  const dx = b.tail.x - b.x,
    dy = b.tail.y - b.y
  const angle = Math.atan2(dy, dx)
  const sideX = Number((Math.sin(angle) * size).toFixed(3)),
    sideY = Number((Math.cos(angle) * size).toFixed(3))
  const shape =
    b.style === 'speech' ? (
      <path d={speechPath(b)} />
    ) : b.style === 'box' ? (
      <rect x={-rx} y={-ry} width={rx * 2} height={ry * 2} rx={24} />
    ) : (
      <path d={rim(rx, ry, b.style === 'shout')} />
    )
  const thought = b.style === 'thought'
  const tail =
    b.style === 'speech' ? null : thought ? (
      <g>
        <circle cx={dx} cy={dy} r={8} />
        <circle cx={dx * 0.82} cy={dy * 0.82} r={14} />
        <circle cx={dx * 0.65} cy={dy * 0.65} r={18} />
      </g>
    ) : (
      <path
        d={'M ' + -sideX + ' ' + sideY + ' L ' + dx + ' ' + dy + ' ' + sideX + ' ' + -sideY + ' Z'}
      />
    )
  return (
    <g
      data-balloon={b.id}
      transform={'translate(' + b.x + ' ' + b.y + ')'}
      aria-label={b.text || '空白气泡'}
    >
      <g stroke="#16141c" strokeWidth="6" strokeLinejoin="round" fill={b.color}>
        {tail}
        {shape}
      </g>
      <g fill={b.color}>
        {tail}
        {shape}
      </g>
      <text
        textAnchor="middle"
        fontWeight="700"
        fontSize={size}
        fill="#17151c"
        fontFamily="PingFang SC, Microsoft YaHei, sans-serif"
        pointerEvents="none"
      >
        {lines.map((line, i) => (
          <tspan key={i} x={0} y={(i - (lines.length - 1) / 2) * gap + size * 0.35}>
            {line}
          </tspan>
        ))}
      </text>
      {selected && (
        <g data-ui="">
          <rect
            x={-rx - 10}
            y={-ry - 10}
            width={2 * rx + 20}
            height={2 * ry + 20}
            rx={12}
            stroke="#8753fa"
            strokeWidth={2.5}
            strokeDasharray="9 7"
            fill="none"
            pointerEvents="none"
          />
          <g data-tip="" transform={'translate(' + dx + ' ' + dy + ')'}>
            <circle r="34" fill="transparent" />
            <circle r="12" fill="#8151f4" stroke="white" strokeWidth="4" />
          </g>
        </g>
      )}
    </g>
  )
}
