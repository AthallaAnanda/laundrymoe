import assert from 'node:assert/strict'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })

const WIDTH = Number(process.env.AUDIT_WIDTH || 320)
const HEIGHT = Number(process.env.AUDIT_HEIGHT || 720)

// These are size flags for manual review, not WCAG conformance checks.
const findings = []

const record = (screen, kind, detail) => findings.push({ screen, kind, detail })

try {
  const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  await context.addInitScript(() => {
    localStorage.setItem('lm-onboarding-v1', 'done')
    sessionStorage.setItem('lm-session-v1', JSON.stringify({ customerId: 'demo-rina', version: 0 }))
  })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  const cdp = await context.newCDPSession(page)
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34 } })
  await page.goto(process.env.APP_URL || 'http://localhost:5173')

  const audit = async screen => {
    const report = await page.evaluate(({ width }) => {
      const visible = el => {
        const rect = el.getBoundingClientRect()
        const style = getComputedStyle(el)
        return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0
      }
      const describe = el => {
        const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''
        const label = el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 40) || el.getAttribute('placeholder') || ''
        return `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}${label ? ` "${label}"` : ''}`
      }
      const root = document.scrollingElement
      const scroller = document.querySelector('.customer-scroller')
      const overflow = []
      for (const el of document.querySelectorAll('body *')) {
        if (!visible(el)) continue
        if (el.closest('[aria-hidden="true"]')) continue
        if (el.closest('.home-promo-rail, .filter-chips, .booking-date-options')) continue
        const rect = el.getBoundingClientRect()
        if (rect.right > width + 1) overflow.push({ selector: describe(el), right: Math.round(rect.right) })
      }
      const small = []
      const smallTextInputs = []
      const controls = document.querySelectorAll('button, a[href], input, select, textarea, summary, [role="button"], [role="tab"], [role="checkbox"], [role="switch"]')
      for (const el of controls) {
        if (!visible(el)) continue
        if (el.closest('[inert], [aria-hidden="true"], .prototype-toolbar, .sr-only') || el.matches(':disabled')) continue
        const rect = el.getBoundingClientRect()
        if (rect.width < 24 || rect.height < 24) small.push({ selector: describe(el), size: `${Math.round(rect.width)}x${Math.round(rect.height)}`, kind: 'under 24' })
        else if (rect.width < 44 || rect.height < 44) small.push({ selector: describe(el), size: `${Math.round(rect.width)}x${Math.round(rect.height)}`, kind: 'under 44' })
        if ((el.tagName === 'INPUT' && !['checkbox', 'radio', 'range', 'hidden', 'file'].includes(el.type)) || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') {
          const size = Number.parseFloat(getComputedStyle(el).fontSize)
          if (size < 16) smallTextInputs.push({ selector: describe(el), fontSize: size })
        }
      }
      const clipped = []
      for (const el of document.querySelectorAll('h1, h2, h3, p, span, strong, dt, dd, li, button, label')) {
        if (!visible(el)) continue
        if (el.children.length) continue
        if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible') clipped.push({ selector: describe(el), scroll: el.scrollWidth, client: el.clientWidth })
      }
      return {
        docOverflowX: root.scrollWidth > width + 1,
        docWidth: root.scrollWidth,
        scrollerOverflowX: scroller ? scroller.scrollWidth > scroller.clientWidth + 1 : false,
        scrollerWidth: scroller?.scrollWidth ?? null,
        overflow: overflow.slice(0, 8),
        small: small.slice(0, 20),
        smallTextInputs,
        clipped: clipped.slice(0, 8),
      }
    }, { width: WIDTH })
    if (report.docOverflowX || report.scrollerOverflowX) record(screen, 'horizontal-overflow', report)
    if (report.overflow.length) record(screen, 'off-screen-element', report.overflow)
    if (report.small.length) record(screen, 'small-targets', report.small)
    if (report.smallTextInputs.length) record(screen, 'zooming-inputs', report.smallTextInputs)
    if (report.clipped.length) record(screen, 'clipped-text', report.clipped)
  }

  await audit('home')
  await page.getByRole('button', { name: 'Semua', exact: true }).click()
  await audit('services')
  await page.locator('.catalog-card').first().click()
  await audit('service-detail')
  await page.getByRole('button', { name: 'Lanjut ke pemesanan' }).click()
  await audit('booking')
  await page.getByRole('button', { name: 'Pilih layanan' }).click()
  if (!(await page.locator('.booking-service-select[aria-checked="true"], .booking-service-select input:checked').count())) {
    await page.locator('.booking-service-select').first().click()
  }
  await audit('booking-services')
  await page.getByRole('button', { name: 'Pilih jadwal' }).click()
  await page.locator('.booking-date-option').nth(1).click()
  await page.locator('.booking-slot-option[data-disabled="false"]').first().click()
  await audit('booking-schedule')
  await page.getByRole('button', { name: 'Cek pesanan' }).click()
  await audit('checkout')

  await page.goto(process.env.APP_URL || 'http://localhost:5173')
  await page.getByRole('button', { name: /^Pesanan/ }).click()
  await audit('orders')
  const ordersTab = page.getByRole('navigation', { name: 'Status pesanan' })
  const tabTop = () => ordersTab.evaluate(element => element.getBoundingClientRect().top)
  const initialTabTop = await tabTop()
  const search = page.getByRole('searchbox', { name: 'Cari nomor pesanan atau layanan' })
  assert.equal(await search.isVisible(), true)
  assert.equal(await search.evaluate(element => document.activeElement === element), false)
  await search.tap()
  assert.equal(await tabTop(), initialTabTop)
  await search.fill('pesanan-tidak-ada-123')
  await page.getByText('Pesanan tidak ditemukan', { exact: true }).waitFor()
  assert.equal(await tabTop(), initialTabTop)
  await page.getByRole('button', { name: 'Hapus pencarian pesanan' }).tap()
  assert.equal(await search.inputValue(), '')
  assert.equal(await search.evaluate(element => document.activeElement === element), true)
  await search.press('Enter')
  assert.equal(await search.evaluate(element => document.activeElement === element), false)
  assert.equal(await tabTop(), initialTabTop)
  const track = page.locator('.order-summary').getByRole('button', { name: /Lihat pesanan/ }).first()
  await track.click()
  await page.locator('.tracking-page').waitFor()
  await audit('order-detail')

  await page.goto(process.env.APP_URL || 'http://localhost:5173')
  await page.getByRole('button', { name: 'Akun', exact: true }).click()
  await audit('account')
  await page.getByRole('button', { name: 'Pengaturan akun', exact: true }).click()
  await audit('settings')
  const addresses = page.getByRole('button', { name: /Alamat tersimpan/ })
  await addresses.click()
  await audit('addresses')

  console.log(JSON.stringify({ width: WIDTH, findings }, null, 2))
} finally {
  await browser.close()
}
