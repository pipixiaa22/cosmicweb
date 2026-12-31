# Ckrey 官网

独立的静态前端，用 Astro、React、TypeScript 和 Tailwind CSS 构建。作品查看器使用 Radix Dialog 和 Embla，功能展示使用 Motion 与 GSAP。字体、图片、录屏均由本站提供。运行时不读取桌面端仓库。

## 本地开发

本机使用 Node.js 24 和 npm 11。安装依赖后启动开发服务器。

```sh
npm ci
npm run dev
```

首页为 http://localhost:4321/ ，在线体验为 http://localhost:4321/#play 。如 Astro 在后台启动，使用 `npx astro dev status` 查看地址，使用 `npx astro dev stop` 停止。

## 检查和构建

```sh
npm run check
npm run build
npm test
```

`dist/` 是静态部署目录。Playwright 测试使用本机 Chrome，自动在 4601 端口预览构建结果。测试覆盖原图预览、视频、DMG 文件完整性、桌面和触屏编辑、PNG 像素与尺寸、移动导航和屏幕宽度，并验证滚轮正向与反向的动画进度、台词保留和平台预览排序。

## 使用文档

打开 http://localhost:4321/docs/ 。文档按网站提供的 Mac 1.5 预览版和网页试玩编写。更换下载版本时一起核对操作名称、默认快捷键和配图。

- 章节顺序、模块分组、步骤、图片与快捷键表在 `src/lib/guide.ts`。首章使用空 slug，其他章节使用独立路径，如 `/docs/platforms/`。正文中用大括号标出快捷键，例如 `{⌘E}`。
- `src/pages/docs/[...slug].astro` 生成每一章的静态页面。截图从 `src/assets/guide/` 和官网已用的素材读取，文内显示 WebP，点击时加载原图。
- `src/lib/docs.ts` 负责全文筛选、键盘操作、复制链接和手机目录。按 ⌘K 或 Ctrl+K 开始搜索，按回车打开首条结果，Esc 清除搜索。
- 文档导航、章节页、搜索与移动端回归测试见 `tests/docs.spec.ts`。

## 漫画风格和配音展示

- 首页 `/#styles` 的 `ComicStyles.tsx` 使用两张现有作品的局部示意多格版式。页面与气泡色值取自桌面版。浏览器用 CSS 滤镜近似展示曝光、对比度和饱和度，不改变工程或原图。
- `/#voices` 的三种工作流程由 `VoicePaths.astro` 展示，配套文档在 `src/lib/voiceGuides.ts`。网页只展示截图和步骤，不接收 API 密钥或请求合成。
- 1.5 已有导入录音和 ElevenLabs 角色配音。多页文本转语音编辑器是开发版预览，标记在 `VoicePaths.astro` 与 `voiceGuides.ts` 的 preview 字段。正式发布时同步核对下载包、截图、FAQ 与测试。
- 新功能的桌面和手机交互测试见 `tests/features.spec.ts`。

## 滚动与多平台导出预览

- 首页下方各区的可逆滚动效果在 `src/lib/reveal.ts`，通过 GSAP ScrollTrigger 直接绑定滚动位置。开启系统的减少动态效果后，内容直接完整显示。回滚不会撤销用户对气泡的修改。
- `src/components/InkScene.astro` 使用与编辑器相同的 SVG 气泡轮廓。滚动时，`src/lib/drawing.ts` 先移动铅笔并描线，再按裁剪路径填色，最后逐字显示对白并切入编辑器。可点「直接编辑」跳过。演示始终使用首张示例图，编辑器保留当前作品。
- `src/lib/pop.ts` 管理功能卡片的依次弹入、形变与回弹。桌面浏览器的演示录屏在 `previews/scroll.mp4`。
- 访问 http://localhost:4321/#platforms 可试用 `src/components/ExportOrder.tsx` 实现的排序预览。点选抖音或快手，拖动缩略图或用箭头调整顺序。所有操作只改变当前页面中的预览，实际导入由 Mac 版和 Chrome 扩展完成。

## 内容与发布

- 首页入口在 `src/pages/index.astro`。作品原件为 `src/assets/confession.png` 和 `src/assets/hug.png`。首屏使用 WebP，查看作品时加载整张原图。示例画布采用原图中没有旧对白的局部。调整取景可编辑 `src/lib/comic.ts` 的 sample 函数。
- 在线编辑位于 `src/components/Playground.tsx` 和 `Balloon.tsx`。图片仅在浏览器内处理。双击空白处添加，双击气泡改字，拖动紫色手柄调整尾巴。聚焦画布后用方向键移动，Shift 加方向键可移动尾巴。最多 10 个气泡，撤销历史保留 40 步。刷新页面会清空作品。
- 版本、文件大小和下载地址在 `src/lib/release.ts`。当前使用本地文件 `public/downloads/ckrey-mac-1.5.dmg`，构建时会复制到 `dist/downloads/`。DMG 未纳入 Git。异地构建时复制该文件，或设置 `PUBLIC_MAC_DOWNLOAD_URL` 指向已发布的安装包。内置下载测试针对本地包。
- 当前 DMG 取自桌面版 1.5 源码的独立构建。包内的应用名仍为「漫格」。支持 macOS 15+、arm64 和 x86_64。本地签名，未经 Apple 公证。公开发行前建议换成正式签名、公证的版本，并准备对应版本的源码和许可。替换后同步更新页面安装说明。
- 当前预览包 SHA-256 为 `df761b4f91dfb34b40edf01de4802d9f28fb39566b0507ceacb0d3e396b010a0`。
- 标题使用 Noto Sans SC 的字形子集。如改动标题，可同步修改 `scripts/font.py` 的字表，使用 `uv run --with fonttools --with brotli scripts/font.py` 重新生成字体文件。字体许可在 public 目录。
