import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const baseline = process.argv.includes('--baseline')
const output = process.env.QA_OUTPUT || 'docs/design-references/asana-readability'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })
page.setDefaultTimeout(12000)
const errors = [], captures = [], checks = [], extraction = []
page.on('pageerror', error => errors.push(error.message))

async function navigate(name) {
  const nav = page.getByRole('navigation', { name: 'Navigasi workspace', exact: true })
  if (!await nav.isVisible()) await page.getByRole('button', { name: 'Buka navigasi', exact: true }).click()
  const target = nav.getByRole('button', { name, exact: true, includeHidden: true })
  const group = target.locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," ws-sidebar-group ")][1]')
  if (await group.count() && await group.locator('.ws-sidebar-group-toggle').getAttribute('aria-expanded') === 'false') await group.locator('.ws-sidebar-group-toggle').click()
  await target.click()
  await page.waitForFunction(() => !document.querySelector('.ws-body').inert)
}

async function capture(name) {
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: `${output}/${baseline ? 'before' : 'after'}-${name}.png`, animations: 'disabled' })
  const measurement = await page.evaluate(() => {
    const selectors = ['.ws-project-heading h1', '.ws-section-heading h2', '.ws-home-heading h1', '.ws-home-panel h2', '.ws-home-task-name', '.ws-task-title', '.ws-task-code', '.ws-card-customer-line', '.ws-card-custody', '.ws-work-alert', '.ws-project-list th', '.ws-project-list td', '.finance-amount', '.finance-summary strong', '.settings-identity small', '.settings-policy-copy small', '.users-identity strong', '.users-identity small', '.matrix-help-label', '.ws-detail-title h2', '.ws-property > span:first-child', '.ws-modal-header h2', '.ws-modal-body', '.ws-field-hint', '.ws-popover-caption', '.ws-search-result-copy small', '.ws-badge']
    const elements = selectors.flatMap(selector => [...document.querySelectorAll(selector)].filter(e => e.checkVisibility()).slice(0, 3).map(e => {
      const style = getComputedStyle(e)
      let background = style.backgroundColor, parent = e
      while (background === 'rgba(0, 0, 0, 0)' && parent.parentElement) { parent = parent.parentElement; background = getComputedStyle(parent).backgroundColor }
      const rect = e.getBoundingClientRect()
      return { selector, text: e.textContent.slice(0, 100), font: style.fontFamily, size: parseFloat(style.fontSize), weight: style.fontWeight, lineHeight: style.lineHeight, color: style.color, background, rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height } }
    }))
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    const rgba = color => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].map((v, i) => i === 3 ? v / 255 : v) }
    const blend = (front, back) => [...front.slice(0, 3).map((v, i) => v * front[3] + back[i] * (1 - front[3])), 1]
    const luminance = rgb => rgb.slice(0, 3).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0)
    const lowContrast = [...document.querySelectorAll('.ws-main *, .ws-modal *, .ws-popover *, .ws-drawer-content *, .matrix-tooltip *')].filter(e => {
      const rect = e.getBoundingClientRect()
      return e.checkVisibility() && rect.width && rect.height && rect.top < innerHeight && rect.bottom > 0 && rect.left < innerWidth && rect.right > 0 && !e.closest('[disabled], [aria-disabled="true"], [inert], svg') && [...e.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim())
    }).flatMap(e => {
      const style = getComputedStyle(e), ancestors = []
      for (let parent = e; parent; parent = parent.parentElement) ancestors.unshift(parent)
      const background = ancestors.reduce((back, item) => blend(rgba(getComputedStyle(item).backgroundColor), back), [255, 255, 255, 1])
      const foreground = blend(rgba(style.color), background)
      const a = luminance(foreground), b = luminance(background), contrast = (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
      return contrast >= 4.5 ? [] : [{ tag: e.tagName, className: e.className, text: e.textContent.trim().slice(0, 90), color: style.color, background, size: style.fontSize, contrast }]
    })
    return { viewport: { width: innerWidth, height: innerHeight }, overflow: document.documentElement.scrollWidth > innerWidth, mainOverflow: document.querySelector('.ws-main').scrollWidth > document.querySelector('.ws-main').clientWidth + 1, elements, lowContrast }
  })
  captures.push({ name, ...measurement })
  if (measurement.viewport.width === 1440) {
    extraction.push({ name, components: await page.evaluate(() => ['.ws-home-panel', '.ws-task', '.ws-project-list', '.settings-policy-row', '.ws-property', '.ws-modal', '.ws-popover'].flatMap(selector => {
      const element = document.querySelector(selector)
      return element ? [{ selector, html: element.outerHTML }] : []
    })) })
  }
  if (!baseline) {
    assert.equal(measurement.overflow, false, `${name}: document overflow`)
    assert.equal(measurement.mainOverflow, false, `${name}: workspace overflow`)
    const overlap = await page.evaluate(() => {
      const action = document.querySelector('.ws-main > .ws-section-heading > .ws-action')?.getBoundingClientRect()
      const controls = document.querySelector('.ws-controls')?.getBoundingClientRect()
      return !!(action && controls && action.left < controls.right && action.right > controls.left && action.top < controls.bottom && action.bottom > controls.top)
    })
    assert.equal(overlap, false, `${name}: heading action overlaps branch controls`)
    if (measurement.viewport.width <= 1023) {
      const targets = await page.locator('.ws-modal .ws-action, .ws-drawer .ws-action, .pd-task-actions .ws-action').evaluateAll(elements => elements.filter(e => e.checkVisibility()).map(e => ({ text: e.textContent, height: e.getBoundingClientRect().height })))
      for (const target of targets) assert.ok(target.height >= 44, `${name}: touch action ${target.text} only ${target.height}px`)
    }
    for (const element of measurement.elements) {
      assert.ok(element.size >= 12, `${name} ${element.selector}: ${element.size}px`)
      // All sampled texts have opaque foreground/backgrounds in the theme.
      const rgb = value => value.match(/[\d.]+/g).slice(0, 3).map(Number)
      const luminance = value => rgb(value).map(x => x / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((sum, x, i) => sum + x * [.2126, .7152, .0722][i], 0)
      const a = luminance(element.color), b = luminance(element.background)
      element.contrast = (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
      assert.ok(element.contrast >= 4.5, `${name} ${element.selector}: ${element.contrast.toFixed(2)}:1 (${element.color} on ${element.background})`)
    }
  }
}

try {
  await page.goto(`${process.env.APP_URL || 'http://localhost:5173'}/#owner`)
  await page.locator('.ws-home').waitFor()
  await page.getByRole('combobox', { name: 'Pilih akun prototype', exact: true }).selectOption('nadia')
  for (const width of baseline ? [1440] : [1440, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 })
    await navigate('Beranda tim')
    await capture(`home-${width}`)
    for (const [name, id] of [['Perjalanan pesanan', 'board'], ['Produksi & QC', 'production'], ['Semua pesanan', 'orders'], ['Penerimaan & inspeksi', 'intake'], ['Jadwal & kapasitas', 'schedule'], ['Rute & pengantaran', 'dispatch'], ['Pembayaran & rekonsiliasi', 'finance'], ['Bantuan & laporan', 'support'], ['Klaim & refund', 'claims'], ['Pengguna', 'users'], ['Role & permission', 'roles'], ['Penugasan akses', 'assignments'], ['Izin efektif', 'effective'], ['Cabang & cakupan', 'branches'], ['Data induk', 'master'], ['Kebijakan', 'policies'], ...(!baseline ? [['Laporan', 'reports'], ['Audit aktivitas', 'audit']] : [])]) {
      await navigate(name)
      await capture(`${id}-${width}`)
    }
    await navigate('Perjalanan pesanan')
    await page.locator('.ws-order-task').first().click()
    await page.locator('.ws-drawer-content').waitFor()
    await capture(`detail-${width}`)
    await page.keyboard.press('Escape')
    await page.locator('.ws-drawer-layer').waitFor({ state: 'detached' })
    await navigate('Pengguna')
    await page.getByRole('button', { name: 'Tambah pengguna', exact: true }).click()
    await page.locator('.ws-modal .users-form').waitFor()
    await capture(`user-form-${width}`)
    if (!baseline) {
      const dialog = await page.locator('.ws-modal').boundingBox()
      assert.ok(dialog.x >= 0 && dialog.y >= 0 && dialog.x + dialog.width <= width + 1 && dialog.y + dialog.height <= (width === 390 ? 844 : 1000) + 1)
      await page.getByRole('textbox', { name: 'Nama lengkap', exact: true }).fill('Pemeriksaan keterbacaan')
      assert.equal(await page.getByRole('button', { name: 'Buat pengguna', exact: true }).isEnabled(), true)
    }
    await page.keyboard.press('Escape')
    await page.locator('.ws-modal-layer').waitFor({ state: 'detached' })
    checks.push(`${width}px: all internal modules, order detail, form, typography, contrast and overflow`)
  }
  if (!baseline) {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await navigate('Perjalanan pesanan')
    await page.locator('.ws-filter-tools').getByRole('button', { name: 'Filter', exact: true }).click()
    await page.locator('.ws-popover').waitFor()
    await capture('filter-1440')
    await page.keyboard.press('Escape')
    await page.locator('.ws-popover-layer').waitFor({ state: 'detached' })
    await page.keyboard.press('Control+k')
    const search = page.getByRole('combobox', { name: 'Cari di workspace', exact: true })
    await search.fill('pesanan')
    await page.locator('.ws-search-result').first().waitFor()
    await capture('global-search-1440')
    await page.keyboard.press('Escape')
    await page.locator('.ws-popover-layer').waitFor({ state: 'detached' })
    // Exercise populated dialogs rather than validating empty case queues only.
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 })
      await navigate('Pembayaran & rekonsiliasi')
      await page.locator('.finance-identity').first().click()
      await page.locator('.finance-detail-form').waitFor()
      await capture(`finance-detail-${width}`)
      await page.keyboard.press('Escape')
      await page.locator('.ws-modal-layer').waitFor({ state: 'detached' })
      for (const [name, id] of [['Bantuan & laporan', 'support'], ['Klaim & refund', 'claims']]) {
        await navigate(name)
        const load = page.getByRole('button', { name: 'Muat data demo', exact: true })
        if (await load.count()) await load.click()
        await page.locator('.case-identity').first().click()
        await page.locator('.case-detail-form').waitFor()
        await capture(`${id}-detail-${width}`)
        await page.keyboard.press('Escape')
        await page.locator('.ws-modal-layer').waitFor({ state: 'detached' })
      }
    }
    checks.push('Populated payment, report conversation and claim dialogs at 1440/390px')
    await page.getByRole('combobox', { name: 'Pilih akun prototype', exact: true }).selectOption('satria')
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 })
      for (const [name, id] of [['Monitoring', 'monitoring'], ['Insiden', 'incidents'], ['Pemulihan', 'recovery'], ['Rilis & UAT', 'release']]) {
        await navigate(name)
        await capture(`${id}-${width}`)
      }
    }
    await page.getByRole('combobox', { name: 'Pilih akun prototype', exact: true }).selectOption('nadia')
    // Reflow proxy for 200% zoom on a 1440×900 laptop; not a browser zoom setting.
    await page.setViewportSize({ width: 720, height: 450 })
    await navigate('Pengguna')
    await page.getByRole('button', { name: 'Tambah pengguna', exact: true }).click()
    await capture('zoom-200-short-form')
    const footer = await page.locator('.ws-modal-footer').boundingBox()
    assert.ok(footer.y + footer.height <= 450)
    await page.locator('.ws-modal-body').evaluate(e => { e.scrollTop = e.scrollHeight })
    assert.equal((await page.locator('.ws-modal-footer').boundingBox()).y, footer.y)
    checks.push('Keyboard filter/search/Escape, short 200%-equivalent viewport and persistent form footer')
    await page.keyboard.press('Escape')
    await page.locator('.ws-modal-layer').waitFor({ state: 'detached' })
    await page.getByRole('combobox', { name: 'Pilih akun prototype', exact: true }).selectOption('andi')
    await page.locator('.workspace-courier').waitFor()
    assert.equal(await page.locator('.workspace-courier').evaluate(e => getComputedStyle(e).getPropertyValue('--ws-text')), '')
    await page.getByRole('combobox', { name: 'Pilih akun prototype', exact: true }).selectOption('customer')
    await page.locator('.customer-app').waitFor()
    assert.equal(await page.locator('.customer-app').evaluate(e => getComputedStyle(e).getPropertyValue('--ws-text')), '')
    checks.push('Internal theme scope excludes courier field mode and customer app')
    const findings = [...new Map(captures.flatMap(c => c.lowContrast).map(item => [`${item.className}:${item.color}`, item])).values()]
    assert.deepEqual(findings, [], 'Visible enabled text contrast audit: inspect after-computed.json')
    assert.deepEqual(errors, [])
  }
} finally {
  await writeFile(`${output}/${baseline ? 'before' : 'after'}-computed.json`, JSON.stringify({ boundary: 'Rendered LaundryMoe DOM/computed styles, not Asana source CSS.', errors, checks, captures }, null, 2))
  if (!baseline) await writeFile(`${output}/extracted-components.json`, JSON.stringify({ boundary: 'Reconstructed LaundryMoe component markup, not Asana application source.', extraction }, null, 2))
  await browser.close()
}
console.log(`${baseline ? 'BASELINE' : 'PASS'}: ${captures.length} captures; ${checks.join('; ')}`)
if (!baseline) console.log('Contrast findings:', JSON.stringify([...new Map(captures.flatMap(c => c.lowContrast).map(item => [`${item.className}:${item.color}`, item])).values()], null, 2))
