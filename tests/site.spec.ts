import { expect, test, type Page } from '@playwright/test'
import sharp from 'sharp'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

const byName = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const ready = async (p: Page) => {
  await p.goto('/#play')
  await p.locator('astro-island:not([ssr]) .studio').waitFor()
}
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => {
    throw e
  })
  page.on('response', (res) => expect(res.status(), res.url()).toBeLessThan(400))
})
test('gallery, FAQ and application download', async ({ page: p }) => {
  await p.goto('/', { waitUntil: 'networkidle' })
  await p.locator('.print').nth(1).click()
  const dialog = p.getByRole('dialog')
  await expect(dialog).toContainText('黛尔的拥抱')
  await byName(p, '上一张').click()
  await expect(dialog).toContainText('走廊里的告白')
  await p.keyboard.press('Escape')
  await p.getByText('我选择的图片会上传吗？').click()
  await expect(p.locator('details[open] p')).toBeVisible()
  await p.locator('.nav-download').click()
  await expect(dialog).toContainText('Apple 公证')
  const download = p.waitForEvent('download')
  await dialog.getByText('下载安装包').click()
  const file = await download
  expect(file.suggestedFilename()).toBe('ckrey-mac-1.5.dmg')
  const digest = async (path: string) =>
    createHash('sha256')
      .update(await readFile(path))
      .digest('hex')
  expect(await digest(await file.path())).toEqual(
    await digest('public/downloads/' + file.suggestedFilename()),
  )
})
test('product feature tabs and video', async ({ page: p }) => {
  await p.goto('/#features', { waitUntil: 'networkidle' })
  await p.getByText('漫画分格', { exact: true }).click()
  await expect(p.getByAltText('漫画分格操作界面')).toBeVisible()
  await byName(p, '观看操作演示').click()
  await expect
    .poll(() => p.locator('[role=dialog] video').evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0)
  await p.keyboard.press('Escape')
  await expect(p.locator('[role=dialog] video')).toHaveCount(0)
})
test('bubble editing, dragging, comparison and clean PNG', async ({ page: p }, info) => {
  await ready(p)
  const art = p.locator('.art'),
    bubble = p.locator('[data-balloon]'),
    words = p.locator('#words')
  const bounds = (await art.boundingBox())!
  async function drag(x: number, y: number, dx: number, dy: number) {
    await p.mouse.move(bounds.x + bounds.width * x, bounds.y + bounds.height * y)
    await p.mouse.down()
    await p.mouse.move(bounds.x + bounds.width * (x + dx), bounds.y + bounds.height * (y + dy), {
      steps: 6,
    })
    await p.mouse.up()
  }
  await drag(0.774, 0.308, -0.1, 0.03)
  await expect(bubble).toHaveAttribute('transform', /^translate\(67/)
  await byName(p, '撤销').click()
  await expect(bubble).toHaveAttribute('transform', /^translate\(774 /)
  await drag(0.605, 0.79, 0.03, -0.11)
  await expect(p.locator('[data-tip]')).toHaveAttribute('transform', /^translate\(-13/)
  await art.dblclick({ position: { x: bounds.width * 0.78, y: bounds.height * 0.31 } })
  await expect(bubble).toHaveCount(1)
  await expect(words).toBeFocused()
  await words.fill('明天见！')
  await byName(p, '黄色').click()
  await byName(p, '方框').click()
  await art.dblclick({ position: { x: bounds.width * 0.19, y: bounds.height * 0.46 } })
  await expect(bubble).toHaveCount(2)
  await words.fill('嗯！')
  await byName(p, '思考').click()
  await byName(p, '粉色').click()
  await byName(p, '删除气泡').click()
  await expect(bubble).toHaveCount(1)
  await byName(p, '撤销').click()
  await expect(bubble).toHaveCount(2)
  await byName(p, '对比').click()
  const slide = p.getByLabel('原图与成品对比')
  await slide.press('End')
  await expect(slide).toHaveValue('100')
  const download = p.waitForEvent('download')
  await byName(p, '保存 PNG').click()
  const file = await download
  const out = info.outputPath('export.png')
  await file.saveAs(out)
  const { data, info: meta } = await sharp(out).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  expect(meta.width).toEqual(1024)
  expect(meta.height).toEqual(588)
  const count = (r: number, g: number, b: number) => {
    let total = 0
    for (let i = 0; i < data.length; i += 3)
      if (data[i] === r && data[i + 1] === g && data[i + 2] === b) total++
    return total
  }
  expect(count(255, 229, 130)).toBeGreaterThan(15000)
  expect(count(255, 188, 202)).toBeGreaterThan(5000)
  expect(count(129, 81, 244)).toBe(0)
  expect(count(23, 21, 28)).toBeGreaterThan(400)
})
test('local file does not upload and export preserves portrait dimensions', async ({ page: p }) => {
  await ready(p)
  const requests: string[] = []
  p.on('request', (req) => {
    if (req.method() !== 'GET') requests.push(req.url())
  })
  await p.locator('input[type=file]').setInputFiles('src/assets/hug.png')
  await expect(p.locator('.samples small')).toHaveText('941 × 1672 px')
  await byName(p, '爆炸').click()
  await p.locator('#words').fill('好久不见！')
  const download = p.waitForEvent('download')
  await byName(p, '保存 PNG').click()
  const result = await download
  const meta = await sharp(await result.path()).metadata()
  expect([meta.width, meta.height]).toEqual([941, 1672])
  expect(requests).toHaveLength(0)
})
test('mobile navigation, editor controls and layout', async ({ page: p }) => {
  await p.setViewportSize({ width: 375, height: 812 })
  await p.goto('/', { waitUntil: 'networkidle' })
  await byName(p, '导航菜单').click()
  await p.locator('nav').getByText('在线体验').click()
  await expect(p.locator('nav')).not.toBeVisible()
  await byName(p, '使用示例「黛尔的拥抱」').click()
  await expect(p.locator('.samples small')).toHaveText('941 × 538 px')
  await byName(p, '添加气泡').click()
  await expect(p.locator('[data-balloon]')).toHaveCount(2)
  for (const width of [320, 390, 768, 850, 1024, 1280, 1600]) {
    await p.setViewportSize({ width, height: 850 })
    expect(await p.evaluate(() => document.body.scrollWidth)).toBe(width)
  }
})

test.describe('touch screen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  test('dragging a bubble with a finger keeps the canvas still', async ({ page: p }) => {
    await ready(p)
    const box = (await p.locator('.art').boundingBox())!
    const cdp = await p.context().newCDPSession(p)
    const initial = await p.evaluate(() => window.scrollY)
    const finger = (t: number) => ({
      x: box.x + box.width * (0.774 - 0.15 * t),
      y: box.y + box.height * (0.308 + 0.25 * t),
      id: 1,
    })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger(0)] })
    for (let i = 1; i <= 6; i++)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [finger(i / 6)] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    expect(await p.evaluate(() => window.scrollY)).toBe(initial)
    await expect(p.locator('[data-balloon]')).toHaveAttribute('transform', /^translate\(62/)
    await byName(p, '撤销').tap()
    await expect(p.locator('[data-balloon]')).toHaveAttribute('transform', /^translate\(774 /)
  })
})

test('centered hero, reversible pencil line, paint and individual letters', async ({ page: p }) => {
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.goto('/', { waitUntil: 'networkidle' })
  const intro = (await p.locator('.intro').boundingBox())!
  const left = (await p.locator('.print').first().boundingBox())!
  const right = (await p.locator('.print').last().boundingBox())!
  expect(left.x + left.width).toBeLessThan(intro.x)
  expect(right.x).toBeGreaterThan(intro.x + intro.width)
  expect(intro.x + intro.width / 2).toBeCloseTo(p.viewportSize()!.width / 2, 0)
  await p.locator('nav a[href="#play"]').click()
  const { start, range } = await p.locator('#play').evaluate((el) => ({
    start: (el as HTMLElement).offsetTop - document.querySelector('header')!.offsetHeight,
    range: el.clientHeight - el.querySelector('.play-pin')!.clientHeight,
  }))
  await expect.poll(() => p.evaluate(() => scrollY)).toBe(start)
  const scrollTo = async (fraction: number) => {
    const y = start + Math.round(range * fraction)
    const delta = y - (await p.evaluate(() => scrollY))
    await p.mouse.wheel(0, delta)
    await expect.poll(() => p.evaluate(() => scrollY)).toBe(y)
  }
  const traced = () =>
    p
      .locator('.contour')
      .evaluate(
        (path: SVGPathElement) => 1 - parseFloat(path.style.strokeDashoffset) / path.getTotalLength(),
      )
  const letters = () =>
    p.locator('.letter').evaluateAll((glyphs) =>
      glyphs
        .filter((el) => getComputedStyle(el).visibility === 'visible')
        .map((el) => el.textContent)
        .join(''),
    )
  const top = async () => (await p.locator('.paper').boundingBox())!.y
  const initialTop = await top()
  await expect(p.locator('.contour')).toBeHidden()
  await expect(p.locator('.paint')).toBeHidden()
  expect(await letters()).toBe('')
  await scrollTo(0.22)
  await expect.poll(traced).toBeCloseTo(0.5, 2)
  expect(range).toBeLessThan(0.5 * p.viewportSize()!.height)
  expect(await top()).toBeLessThan(initialTop - 4)
  await expect(p.locator('.pencil')).toBeVisible()
  await expect(p.locator('.paint')).toBeHidden()
  await scrollTo(0.485)
  await expect
    .poll(() =>
      p
        .locator('.paint')
        .evaluate(
          (path: SVGPathElement) => parseFloat(path.style.strokeDashoffset) / path.getTotalLength(),
        ),
    )
    .toBeCloseTo(0.5, 2)
  await expect.poll(traced).toBeCloseTo(1)
  expect(await letters()).toBe('')
  await scrollTo(0.69)
  await expect.poll(letters).toBe('那个…我')
  await scrollTo(0.84)
  await expect.poll(letters).toBe('那个…我有话想说。')
  await scrollTo(0.22)
  await expect.poll(traced).toBeCloseTo(0.5, 2)
  expect(await letters()).toBe('')
  await scrollTo(0)
  await expect(p.locator('.contour')).toBeHidden()
  await byName(p, '直接编辑').click()
  await expect(p.locator('#words')).toBeEditable()
  await expect(p.locator('.letter').first()).toBeHidden()
  await p.locator('#words').fill('滚动后还在')
  await scrollTo(0.485)
  await expect(p.locator('.paint')).toBeVisible()
  await scrollTo(1.02)
  await expect(p.locator('#words')).toBeEditable()
  await expect(p.locator('#words')).toHaveValue('滚动后还在')
})

test('feature cards pop one after another, overshoot and settle in both directions', async ({
  page: p,
}) => {
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.goto('/', { waitUntil: 'networkidle' })
  const list = p.locator('.feature-list')
  const top = (await list.boundingBox())!.y
  const height = p.viewportSize()!.height
  const jump = async (ratio: number) =>
    p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), top - height * (0.85 - 0.68 * ratio))
  const scale = (i: number) =>
    list
      .locator('button')
      .nth(i)
      .evaluate((button) => new DOMMatrix(getComputedStyle(button).transform).d)
  await jump(0.217)
  await expect.poll(() => scale(0)).toBeGreaterThan(1.05)
  expect(await scale(2)).toBe(0)
  await jump(0.39)
  await expect.poll(() => scale(1)).toBeGreaterThan(1.05)
  await jump(0.567)
  await expect.poll(() => scale(2)).toBeGreaterThan(1.05)
  await jump(1.02)
  await expect.poll(() => scale(2)).toBeCloseTo(1, 3)
  await jump(0.217)
  await expect.poll(() => scale(2)).toBe(0)
  await expect.poll(() => scale(0)).toBeGreaterThan(1.05)
})
test('preview platform selection, drag, reset and arrow reordering', async ({ page: p }) => {
  await p.goto('/', { waitUntil: 'networkidle' })
  await p.locator('nav a[href="#platforms"]').click()
  await p.locator('astro-island:not([ssr]) .preview-order').waitFor()
  const preview = p.locator('.order-result')
  await expect(preview).toContainText('抖音、快手')
  await byName(p, '抖音').click()
  await expect(preview).not.toContainText('抖音')
  await expect(preview).toContainText('快手')
  await byName(p, '下移走廊里的告白').click()
  await expect(preview).toContainText('黛尔的拥抱 → 走廊里的告白')
  await byName(p, '恢复默认').click()
  await expect(preview).toContainText('走廊里的告白 → 黛尔的拥抱')
  const rows = p.locator('.preview-order li')
  await rows.first().hover()
  const start = (await rows.first().boundingBox())!
  await p.mouse.down()
  await p.mouse.move(start.x + start.width / 2, start.y + 1.6 * start.height, { steps: 12 })
  await p.mouse.up()
  await expect(preview).toContainText('黛尔的拥抱 → 走廊里的告白')
  await byName(p, '抖音').click()
  await expect(preview).toContainText('抖音、快手')
})
test('comic to video sample, tutorial and GitHub', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/', { waitUntil: 'networkidle' })
  await expect(page.locator('header .github')).toHaveAttribute(
    'href',
    'https://github.com/pipixiaa22/ckreyApp',
  )
  await page.locator('.film-link').click()
  await expect
    .poll(() => page.locator('#film video').evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0)
  await page.getByText('查看成片教程').click()
  await expect(page).toHaveURL(/\/docs\/film\/$/)
  await expect(page.locator('article')).toContainText('角色与音色')
})
