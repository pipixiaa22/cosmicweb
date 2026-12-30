import { release } from '../lib/release'
import * as Dialog from '@radix-ui/react-dialog'
import useEmblaCarousel from 'embla-carousel-react'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Download, X } from 'lucide-react'
import '../styles/overlays.css'
export interface Work {
  name: string
  full: string
  cover: string
  width: number
  height: number
}

function Gallery({ works, index }: { works: Work[]; index: number }) {
  const [current, setCurrent] = useState(index)
  const [ref, carousel] = useEmblaCarousel({ startIndex: index, loop: true })
  useEffect(() => {
    if (!carousel) return
    const select = () => setCurrent(carousel.selectedScrollSnap())
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft') carousel?.scrollPrev()
      if (e.key === 'ArrowRight') carousel?.scrollNext()
    }
    carousel.on('select', select)
    window.addEventListener('keydown', onKey)
    return () => {
      carousel.off('select', select)
      window.removeEventListener('keydown', onKey)
    }
  }, [carousel])
  return (
    <>
      <div ref={ref} className="overflow-hidden">
        <div className="flex touch-pan-y">
          {works.map((work) => (
            <div className="slide" key={work.name}>
              <img src={work.full} alt={work.name} width={work.width} height={work.height} />
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-center items-center gap-6 mt-4">
        <button className="round" aria-label="上一张" onClick={() => carousel?.scrollPrev()}>
          <ArrowLeft />
        </button>
        <div className="text-center" aria-live="polite">
          {works[current].name}　{current + 1} / {works.length}
        </div>
        <button className="round" aria-label="下一张" onClick={() => carousel?.scrollNext()}>
          <ArrowRight />
        </button>
      </div>
    </>
  )
}
const titles: Record<string, string> = {
  download: '下载 Ckrey',
  privacy: '隐私说明',
  about: '版本信息',
  demo: '编辑器操作演示',
}
export default function Viewer({ works }: { works: Work[] }) {
  const [panel, setPanel] = useState('')
  const opener = useRef<HTMLElement | null>(null)
  useEffect(() => {
    function open(e: MouseEvent) {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-open]')
      if (el && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
        e.preventDefault()
        opener.current = el
        setPanel(el.dataset.open!)
      }
    }
    document.addEventListener('click', open)
    return () => document.removeEventListener('click', open)
  }, [])
  const gallery = panel !== '' && !!works[Number(panel)]
  return (
    <Dialog.Root
      open={!!panel}
      onOpenChange={(value) => {
        if (!value) setPanel('')
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="shade" />
        <Dialog.Content
          className={'dialog ' + (gallery ? 'gallery' : panel)}
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            e.preventDefault()
            opener.current?.focus({ preventScroll: true })
          }}
        >
          <Dialog.Title className={gallery || panel === 'demo' ? 'sr-only' : ''}>
            {titles[panel] || '作品展示'}
          </Dialog.Title>
          <Dialog.Close aria-label="关闭" className="round close">
            <X />
          </Dialog.Close>
          {gallery && <Gallery works={works} index={Number(panel)} />}
          {panel === 'demo' && (
            <video
              aria-label="桌面版切换图层、排版和编辑对白演示"
              autoPlay
              playsInline
              muted
              controls
              src="/demo.mp4"
            />
          )}
          {panel === 'download' && (
            <>
              <p>
                {release.version} 预览版 · {release.size} · macOS 15 或更高版本
                <br />
                适用于 Apple Silicon 和 Intel 芯片的 Mac。
              </p>
              <p>打开磁盘映像后，将「漫格」拖到「应用程序」。这是 Ckrey 桌面版目前使用的应用名。</p>
              <p className="note">此版本仅在本地签名，尚未通过 Apple 公证。macOS 可能会阻止打开。</p>
              <a className="btn primary w-full" href={release.url} download>
                <Download />
                下载安装包 (.dmg)
              </a>
            </>
          )}
          {panel === 'about' && (
            <>
              <p>
                <strong>Ckrey {release.version} · Mac 预览版</strong>
              </p>
              <p>
                可将多页漫画编排成视频，按角色配音并同步显字，最高支持 4K MP4。也可以批量导出
                PNG、JPEG、WebP。也可以为本次导出自定义图片顺序，导入抖音、快手的图文编辑页。
              </p>
              <p>
                桌面应用名为「漫格」，基于{' '}
                <a
                  href="https://github.com/longweekendlabs/speech-bubble-editor"
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  Speech Bubble Editor
                </a>
                （Long Weekend Labs），采用 GPL v3 许可。
              </p>
            </>
          )}
          {panel === 'privacy' && (
            <>
              <p>
                在线气泡体验在浏览器本地处理你选择的图片和输入的文字，不将它们发送到服务器。关闭或刷新页面即清空编辑内容，请先下载需要保留的作品。
              </p>
              <p>
                桌面版默认将工程保存在本机。使用 ElevenLabs
                云端配音或对齐时，会发送确认的朗读稿或所选录音片段。主动选择导入第三方平台时，作品会传到你在浏览器登录的对应平台。
              </p>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
