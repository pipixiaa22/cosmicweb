import { test, expect } from '@playwright/test'

test('site navigation leads to illustrated instructions with zoom, copy and chapter links', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  await page.locator('#nav').getByText('使用文档').click()
  await expect(page).toHaveURL(/\/docs\/$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('快速上手')
  await page.getByLabel('放大操作截图').click()
  await expect(page.locator('#large-shot')).toBeVisible()
  await expect
    .poll(() => page.locator('#large-shot img').evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(1000)
  await page.keyboard.press('Escape')
  await expect(page.locator('#large-shot')).toBeHidden()
  await page.locator('.docs-pagination a[rel=next]').click()
  await expect(page).toHaveURL(/\/docs\/film\/$/)
  await page.locator('#copy-topic').click()
  await expect(page.locator('#copy-topic')).toHaveText('已复制')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toEqual(page.url())
  await page.goBack()
  await expect(page.locator('.docs-modules [aria-current]')).toHaveText('快速上手')
  await page.locator('#nav').getByText('产品功能').click()
  await expect(page).toHaveURL(/\/#features$/)
})
test('all modules have usable direct links, navigation and instructions', async ({ page }) => {
  await page.goto('/docs/')
  const chapters = await page
    .locator('.docs-modules a')
    .evaluateAll((items) =>
      items.map((a) => ({ href: a.getAttribute('href')!, label: a.textContent!.trim() })),
    )
  expect(chapters).toHaveLength(24)
  for (const [i, chapter] of chapters.entries()) {
    const r = await page.goto(chapter.href)
    expect(r?.status()).toBe(200)
    await expect(page.locator('article h1')).toHaveText(chapter.label)
    await expect(page.locator('.docs-modules [aria-current]')).toHaveText(chapter.label)
    expect(await page.locator('.guide-step').count()).toBeGreaterThan(1)
    if (i > 0) await expect(page.locator('[rel=prev]')).toHaveAttribute('href', chapters[i - 1].href)
    if (i + 1 < chapters.length)
      await expect(page.locator('[rel=next]')).toHaveAttribute('href', chapters[i + 1].href)
    const pic = page.locator('.guide-shot img')
    if (await pic.count())
      expect(await pic.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(500)
  }
})
test('search matches the body, clears on Escape and opens the first result on Enter', async ({
  page,
}) => {
  await page.goto('/docs/')
  await page.keyboard.press('Control+k')
  const input = page.getByRole('searchbox')
  await expect(input).toBeFocused()
  await input.fill('ABCXYZ空结果')
  await expect(page.locator('#no-matches')).toBeVisible()
  await input.press('Escape')
  await expect(page.locator('.docs-modules a:visible')).toHaveCount(24)
  await input.fill('白平衡')
  await expect(page.locator('.docs-modules a:visible')).toHaveText('调色与特效')
  await input.press('Enter')
  await expect(page).toHaveURL(/\/docs\/color\/$/)
  await expect(page.locator('article')).toContainText('白平衡')
  await page.locator('.nav-download').click()
  await expect(page.getByRole('dialog')).toContainText('Apple 公证')
})
test('phone navigation and directory work at narrow widths', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 790 })
  await page.goto('/')
  await page.locator('.menu').click()
  await page.locator('#nav').getByText('使用文档').click()
  await page.locator('.docs-toggle').click()
  await page.locator('.docs-modules').getByText('抖音与快手').click()
  await expect(page.locator('.docs-toggle')).toContainText('抖音与快手')
  await expect(page.locator('#docs-sidebar')).toBeHidden()
  await expect(page.locator('article')).toContainText('自定义顺序')
  for (const width of [320, 390, 768, 870, 871, 960, 1024, 1440]) {
    await page.setViewportSize({ width, height: 820 })
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width)
  }
})

test('wide guide keeps compact gutters and slides the selected row across chapters', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1640, height: 1026 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    document.addEventListener('animationstart', (event) => {
      if (event.animationName === 'slide-selection') document.body.dataset.slide = 'yes'
    })
  })
  await page.goto('/docs/', { waitUntil: 'networkidle' })
  const heading = await page.locator('.docs-heading').boundingBox()
  expect(heading!.x).toBeLessThanOrEqual(32)
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/ckrey-64.png')
  await expect(page.locator('.brand img')).toHaveAttribute('src', '/ckrey-192.png')
  await page.locator('.docs-modules a[href="/docs/panels/"]').click()
  await expect(page.locator('body')).toHaveAttribute('data-slide', 'yes')
  await expect(page.locator('.docs-modules [aria-current]')).toHaveText('漫画分格')
  await page.setViewportSize({ width: 1280, height: 680 })
  await page.locator('.docs-modules').evaluate((el) => (el.scrollTop = el.scrollHeight))
  const scroll = await page.locator('.docs-modules').evaluate((el) => el.scrollTop)
  await page.locator('.docs-modules a[href="/docs/shortcuts/"]').click()
  await expect(page.locator('body')).toHaveAttribute('data-slide', 'yes')
  expect(await page.locator('.docs-modules').evaluate((el) => el.scrollTop)).toBeCloseTo(scroll, 0)
  await page.goBack()
  await expect(page.locator('.docs-modules [aria-current]')).toHaveText('漫画分格')
})
