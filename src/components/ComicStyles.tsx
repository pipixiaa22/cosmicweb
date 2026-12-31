import { useState } from 'react'
import { ArrowRight, Palette, RotateCcw } from 'lucide-react'
import type { Work } from './Viewer'
import '../styles/comic-styles.css'

// Four example page arrangements from the Mac editor's multi-panel layouts.
const layouts = [
  { label: '特写', rows: [[0], [1, 2], [3]], note: '把开场和结尾留给大特写，中间两格交代细节。' },
  {
    label: '经典',
    rows: [
      [0, 4],
      [1, 2],
      [5, 3],
    ],
    note: '三行双格，让两个角色交替出场。',
  },
  {
    label: '对话',
    rows: [
      [0, 4],
      [1, 6, 2],
      [5, 3],
    ],
    note: '在两次发言之间插入眼神和动作，留一点停顿。',
  },
  {
    label: '动作',
    rows: [
      [0, 4],
      [7, 1, 5],
      [6, 2, 3],
    ],
    note: '把动作拆成连续的小格，让节奏更紧凑。',
  },
]
// Coordinates use the original art's pixel grid. Keep the baked-in dialogue outside the frame.
const crops = [
  [0, '0 140 1024 440'],
  [0, '244 848 535 330'],
  [1, '606 817 330 496'],
  [1, '0 158 940 534'],
  [0, '745 165 274 460'],
  [1, '244 234 420 236'],
  [0, '273 327 371 177'],
  [1, '22 0 326 358'],
] as const

// Paper / panel border and balloon fill / ink / text match PageStyle and Balloon.
const themes = [
  ['暖纸', '#f2eee5', '#241f1b'],
  ['经典墨色', '#fff', '#111'],
  ['黑白', '#171717', '#f0ece2'],
  ['玫瑰', '#f3dadd', '#4b232b'],
  ['夜蓝', '#17202b', '#d5e1ec'],
]
const colors = [
  ['经典', '#fffffff0', '#141414', '#0f0f0f'],
  ['反色', '#121212f0', '#fff', '#f5f5f5'],
  ['透明', 'transparent', '#fff', '#fff'],
  ['喊叫', '#ffd800', '#141414', '#0f0f0f'],
  ['警示', '#d62828', '#141414', '#fff'],
]
const adjustments = ['曝光', '对比度', '饱和度']
export default function ComicStyles({ works }: { works: Work[] }) {
  const [style, setStyle] = useState(0)
  const [theme, setTheme] = useState(0)
  const [color, setColor] = useState(0)
  const [levels, setLevels] = useState([0, 0, 0])
  const [ev, contrast, saturation] = levels
  const filter =
    'brightness(' +
    2 ** (ev / 10) +
    ') contrast(' +
    (100 + contrast) +
    '%) saturate(' +
    (100 + saturation) +
    '%)'
  const layout = layouts[style]
  const [, fill, outline, ink] = colors[color]
  return (
    <div className="style-lab" id="styles">
      <div className="style-heading">
        <div className="sticker">
          <Palette size={19} />
          漫画风格与调色板
        </div>
        <h3>同一组图，换个讲法。</h3>
        <p>试试四种分格示例，换一套纸色和对白配色，再微调图片明暗。</p>
      </div>
      <figure className="style-art">
        <div
          className="comic-sheet"
          style={{ backgroundColor: themes[theme][1] }}
          aria-label="漫画风格预览"
        >
          {layout.rows.map((row, i) => (
            <div className="comic-row" key={i}>
              {row.map((n) => {
                const [art, view] = crops[n]
                const source = works[art]
                return (
                  <div key={n} className="comic-cell" style={{ borderColor: themes[theme][2] }}>
                    <svg
                      width="100%"
                      height="100%"
                      viewBox={view}
                      preserveAspectRatio="xMidYMid slice"
                      aria-hidden="true"
                      style={{ filter }}
                    >
                      <image
                        href={source.cover}
                        width={source.width}
                        height={source.height}
                        preserveAspectRatio="none"
                      />
                    </svg>
                    {(n === 0 || n === 3) && (
                      <svg
                        className={'line-art ' + (n === 0 ? 'ask' : 'reply')}
                        viewBox="0 0 142 88"
                        aria-hidden="true"
                      >
                        <path
                          d="M22 56Q4 46 5 31C7 -7 137 -6 137 31Q136 66 54 62L14 82Z"
                          fill={fill}
                          stroke={outline}
                          strokeWidth="2.6"
                          strokeLinejoin="round"
                        />
                        <text
                          x="71"
                          y="41"
                          textAnchor="middle"
                          fontWeight="800"
                          fontSize="23"
                          fill={ink}
                          style={{
                            paintOrder: 'stroke',
                            stroke: color === 2 ? '#222' : 'none',
                            strokeWidth: 4,
                          }}
                        >
                          {n === 0 ? '等一下…' : '嗯？'}
                        </text>
                      </svg>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
        <figcaption aria-live="polite">
          {layout.label} · {themes[theme][0]}主题 · {colors[color][0]}气泡
        </figcaption>
      </figure>
      <div className="style-controls">
        <fieldset>
          <legend>多格漫画</legend>
          <div className="style-options layouts">
            {layouts.map((item, i) => (
              <button key={item.label} aria-pressed={i === style} onClick={() => setStyle(i)}>
                {item.label} <span>{item.rows.flat().length} 格</span>
              </button>
            ))}
          </div>
          <p className="style-note">{layout.note}</p>
        </fieldset>
        <fieldset>
          <legend>页面主题</legend>
          <div className="style-options">
            {themes.map(([name, paper, border], i) => (
              <button key={name} aria-pressed={i === theme} onClick={() => setTheme(i)}>
                <i
                  style={{ background: 'linear-gradient(115deg,' + paper + ' 57%,' + border + ' 57%)' }}
                />
                {name}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>气泡配色</legend>
          <div className="style-options">
            {colors.map(([name, bg, , text], i) => (
              <button key={name} aria-pressed={i === color} onClick={() => setColor(i)}>
                <span style={{ background: i === 2 ? '#706d7c' : bg, color: text }}>{name}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <div className="tune">
          <div>
            <strong>图片调色</strong>
            <button onClick={() => setLevels([0, 0, 0])}>
              <RotateCcw size={14} />
              还原调色
            </button>
          </div>
          {adjustments.map((name, i) => (
            <label key={name}>
              {name}
              <input
                type="range"
                aria-label={name}
                min={i === 0 ? -10 : -100}
                max={i === 0 ? 10 : 100}
                value={levels[i]}
                onChange={(e) => setLevels(levels.map((v, j) => (j === i ? Number(e.target.value) : v)))}
              />
              <output>{i === 0 ? (ev / 10).toFixed(1) + ' EV' : levels[i] + '%'}</output>
            </label>
          ))}
        </div>
        <div className="style-links">
          <a href="/docs/styles/">
            多格构图教程 <ArrowRight size={16} />
          </a>
          <a href="/docs/palette/">
            调色板教程 <ArrowRight size={16} />
          </a>
          <a href="/docs/color/">
            图片调色 <ArrowRight size={16} />
          </a>
        </div>
      </div>
    </div>
  )
}
