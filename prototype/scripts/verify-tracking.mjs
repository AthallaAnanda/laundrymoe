import assert from 'node:assert/strict'
import { cp, mkdir, writeFile } from 'node:fs/promises'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const output = process.env.QA_OUTPUT || '/tmp/opencode/tracking-qa'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, headless: true, args: ['--no-sandbox'] })
const context = await browser.newContext({ viewport: { width:390, height:844 }, reducedMotion:'reduce' })
await context.addInitScript(() => { localStorage.setItem('lm-onboarding-v1','done'); sessionStorage.setItem('lm-session-v1',JSON.stringify({ customerId:'demo-rina',version:0 })) })
const page = await context.newPage(); const errors = []; const checks = []
page.on('pageerror', error => errors.push(error.message))
const pass = text => { checks.push(text); console.log(`PASS: ${text}`) }
const button = name => page.getByRole('button', { name, exact:true })
const shot = name => page.screenshot({ path:`${output}/${name}.png` })
const close = async () => { await page.keyboard.press('Escape'); await page.getByRole('dialog').waitFor({ state:'hidden' }) }
const top = () => page.locator('.customer-scroller').evaluate(element => element.scrollTop = 0)
const section = selector => page.locator(selector).evaluate(element => { const scroller = document.querySelector('.customer-scroller'); scroller.scrollTop += element.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 20 })
const scenario = async (patch = {}) => {
  await page.evaluate(async patch => {
    const { change } = await import('/src/prototype.ts')
    const { issueDemoInvoice } = await import('/src/orderBilling.ts')
    const state = JSON.parse(localStorage.getItem('lm-prototype-v2'))
    const base = window.__trackingBase
    const order = { ...base, stage:5, pricing:'finalized', payment:'unpaid', returnMethod:'delivery', cancelled:undefined, rejectedPrice:undefined, disposition:undefined, pickupFailure:undefined, delivery:undefined, readyAt:undefined, readyHoursAgo:undefined, deliveryPaymentDeadline:undefined, deliveryEligibilityLost:undefined, handedOverAt:undefined, claim:undefined, checkout:undefined, paidAt:undefined, paidVia:undefined, paymentSource:undefined, ...patch }
    order.final = order.pricing === 'finalized' ? base.final ?? base.estimate : undefined
    order.invoice = order.final ? issueDemoInvoice(order, order.final, new Date().toISOString()) : undefined
    if (order.stage >= 6) { order.readyAt = patch.readyAt ?? new Date(Date.now() - 2*3600000).toISOString(); order.deliveryPaymentDeadline = new Date(Date.parse(order.readyAt) + 24*3600000).toISOString() }
    if (order.payment === 'paid') { order.paidAt = new Date().toISOString(); order.paymentSource = 'legacy'; order.paidVia = { method:'QRIS',at:order.paidAt,amount:order.invoice.total,receiptNo:'QA-RECEIPT' } }
    if (order.stage >= 9) order.handedOverAt = new Date().toISOString()
    order.jobs = order.serviceIds.map(serviceId => ({ serviceId, status:order.stage >= 6 ? 'packed' : order.stage === 5 ? 'working' : 'queued',reworks:0 }))
    change('Tracking QA','sby1','Fixture for visual verification',order.code,{ orders:state.orders.map(item => item.id === order.id ? order : item),batches:[] })
    window.dispatchEvent(new StorageEvent('storage',{ key:'lm-prototype-v2',newValue:localStorage.getItem('lm-prototype-v2') }))
  }, patch)
  await top()
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}
const fit = async () => {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true)
  assert.equal(await page.locator('.tracking-page').evaluate(element => element.scrollWidth <= element.clientWidth),true)
  const cancelled = await page.locator('.tracking-page').getAttribute('data-state') === 'cancelled'
  assert.equal(await page.locator('.tracking-phase').count(),cancelled ? 0 : 5)
  const broken = await page.locator('.tracking-page img').evaluateAll(images => images.filter(image => image.complete && image.naturalWidth === 0).map(image => image.src))
  assert.deepEqual(broken,[])
}
try {
  await page.goto(process.env.APP_URL || 'http://localhost:5173/app/')
  await page.locator('.home-order-card').click(); await page.locator('.tracking-page').waitFor()
  await page.evaluate(async () => { const { change } = await import('/src/prototype.ts'); change('Tracking QA','sby1','Initialize visual fixtures','',{}); const state = JSON.parse(localStorage.getItem('lm-prototype-v2')); window.__trackingBase = state.orders.find(order => order.id === 'o1') })
  await scenario(); await page.evaluate(() => document.fonts.ready)
  await shot('01-care-mobile')
  for (const [width,height] of [[320,640],[390,844],[768,1024],[1440,900],[844,390]]) {
    await page.setViewportSize({ width,height }); await fit(); await top()
    assert.equal(await page.locator('.tracking-actions').evaluate(element => element.getBoundingClientRect().bottom <= innerHeight + 1),true)
    await page.locator('.customer-scroller').evaluate(element => element.scrollTop = element.scrollHeight)
    const lastVisible = await page.evaluate(() => document.querySelector('.tracking-shortcuts').getBoundingClientRect().bottom <= document.querySelector('.tracking-actions').getBoundingClientRect().top)
    assert.equal(lastVisible,true,`${width}px footer hides last actions`)
    await top(); if ([320,1440].includes(width)) await shot(`02-care-${width}`)
  }
  await page.setViewportSize({ width:390,height:844 })
  pass('Five labeled phases, no overflow/broken images at 320/390/768/1440 and landscape; primary footer never hides final actions')
  await button('Rincian perjalanan pesanan').click(); await page.getByRole('dialog',{ name:'Perjalanan cucianmu' }).waitFor()
  assert.equal(await page.locator('.journey-timeline [data-state="current"]').count(),1)
  assert.ok(await page.locator('.journey-timeline [data-state="upcoming"]').count() > 0)
  await shot('03-journey-mobile'); await close()
  await section('.tracking-billing'); await button('Lihat invoice & rincian').click()
  await page.getByRole('dialog',{ name:'Invoice',exact:true }).waitFor(); await close()
  await page.getByRole('button',{ name:/^Bayar tagihan Rp/ }).click(); await page.getByRole('dialog',{ name:'Bayar tagihan',exact:true }).waitFor(); await close()
  await top(); await button('Bantuan pesanan').click(); await page.getByRole('dialog',{ name:'Bantuan pesanan',exact:true }).waitFor(); await close()
  assert.equal(await page.locator('.tracking-contact').count(),0)
  await page.evaluate(async () => { const { change } = await import('/src/prototype.ts'); const state = JSON.parse(localStorage.getItem('lm-prototype-v2')); change('Tracking QA','sby1','Contact fixture','',{ staff:state.staff.map(person => person.id === 'andi' ? { ...person,phone:'+6281234567890' } : person) }); window.dispatchEvent(new StorageEvent('storage',{ key:'lm-prototype-v2',newValue:localStorage.getItem('lm-prototype-v2') })) })
  assert.equal(await page.getByRole('link',{ name:'Telepon Andi Prasetyo',exact:true }).count(),0)
  pass('Hero, invoice, payment and help sheets work; courier information is hidden during care even with an assigned courier')

  for (const [name,patch,state] of [
    ['04-scheduled',{ stage:0,pricing:'estimated' },'scheduled'],
    ['05-collected',{ stage:2,pricing:'estimated' },'collected'],
    ['06-inspecting',{ stage:3,pricing:'estimated' },'inspecting'],
  ]) {
     await scenario(patch); assert.equal(await page.locator('.tracking-page').getAttribute('data-state'),state)
     assert.equal(await page.locator('.tracking-contact').count(),0)
    assert.equal(await page.locator('.tracking-billing').count(),0); assert.equal(await page.locator('.tracking-actions').count(),0)
    await fit(); await shot(name)
  }
  await scenario({ stage:0,pricing:'estimated',pickupSlot:'Rab, 14 Okt, 10.00–12.00',addressSnapshot:{ label:'Kantor',line:'Area Darmo, Surabaya',lat:-7.285,lng:112.742 },note:'Titip di resepsionis lantai 1. Hubungi penerima sebelum tiba.' }); await section('.tracking-destination')
  assert.match(await page.locator('.tracking-pickup-schedule').innerText(),/Rab, 14 Okt/)
  assert.equal(await page.locator('.tracking-pickup-schedule').getByRole('button',{ name:'Ubah jadwal',exact:true }).count(),1)
  await page.locator('.tracking-destination').screenshot({ path:`${output}/22-pickup-details-polish.png` })
  await page.locator('.tracking-address-note summary').click()
  assert.equal(await page.locator('.tracking-address-note').getAttribute('open'),'')
  assert.match(await page.locator('.tracking-address-note p').innerText(),/resepsionis/)
  await page.locator('.tracking-destination').screenshot({ path:`${output}/23-pickup-notes-open.png` })
  await page.locator('.tracking-address-note summary').click()
  assert.equal(await page.locator('.tracking-address-note').getAttribute('open'),null)
  await page.setViewportSize({ width:320,height:640 }); await fit()
  assert.equal(await page.locator('.tracking-pickup-schedule').evaluate(element => element.scrollWidth <= element.clientWidth),true)
  await page.setViewportSize({ width:390,height:844 }); await section('.tracking-destination')
  await button('Ubah jadwal').click(); await page.getByRole('dialog',{ name:'Ubah jadwal jemput' }).waitFor(); await close()
  pass('Scheduled/collected/inspection show contextual banners without premature invoice/payment; valid schedule edit opens')

  await scenario({ payment:'pending' }); assert.equal(await page.getByRole('button',{ name:/^Cek pembayaran Rp/ }).count(),1)
  assert.match(await page.locator('.tracking-billing').innerText(),/Menunggu konfirmasi/)
  await shot('07-payment-pending')
  await scenario({ checkout:{ status:'expired' } }); assert.match(await page.locator('.tracking-billing').innerText(),/Sesi kedaluwarsa/)
  await scenario({ stage:6 }); assert.ok(await page.locator('.payment-deadline').count()); await shot('08-ready-unpaid')
  await scenario({ stage:6,readyAt:new Date(Date.now()-26*3600000).toISOString() })
  assert.equal(await page.locator('.tracking-page').getAttribute('data-state'),'branch-pickup')
  assert.match(await page.locator('.tracking-status-bottom').innerText(),/antar gugur/)
  assert.match(await page.locator('.tracking-destination').innerText(),/Ambil di cabang/)
  assert.equal(await page.locator('.tracking-contact').getAttribute('aria-label'),'Cabang yang menangani')
  assert.equal(await page.locator('.payment-deadline').count(),0)
  await shot('09-delivery-expired')
  pass('Pending/expired checkout, 24-hour readiness deadline and lost-delivery branch collection are communicated correctly')

  await scenario({ stage:6,payment:'paid' }); assert.equal(await page.locator('.tracking-contact').count(),0); await button('Jadwalkan pengantaran').click(); await page.getByRole('dialog',{ name:'Jadwalkan pengantaran',exact:true }).waitFor(); await close()
  await section('.tracking-destination'); await button('Ubah').click(); await page.getByRole('dialog',{ name:'Metode penyerahan' }).waitFor(); await close()
  await scenario({ stage:6,payment:'paid',returnMethod:'branch' }); await button('Tampilkan kode ambil').click()
  await page.getByRole('dialog',{ name:'Ambil di cabang' }).waitFor(); await close(); await shot('10-paid-branch')
   await scenario({ stage:7,payment:'paid',delivery:{ slot:'Rabu, 14 Oktober, 16.00–18.00',status:'scheduled' } })
   assert.equal(await page.locator('.tracking-contact').count(),0)
  assert.equal(await page.locator('.tracking-map').count(),0)
  assert.match(await page.locator('.tracking-eta').innerText(),/Rabu, 14 Oktober/)
  pass('Paid readiness opens scheduling/method change; branch code requires paid branch state; scheduled delivery uses its own slot')

   await scenario({ stage:1,pricing:'estimated' })
   assert.equal(await page.locator('.tracking-contact').getAttribute('aria-label'),'Kurir pesanan')
   assert.equal(await page.getByRole('link',{ name:'Telepon Andi Prasetyo',exact:true }).getAttribute('href'),'tel:+6281234567890')
   await button('Bantuan kurir dan pesanan').click(); await page.getByRole('dialog',{ name:'Bantuan pesanan',exact:true }).waitFor(); await close()
  await page.locator('.tracking-map').waitFor(); assert.equal(await page.locator('.tracking-billing').count(),0)
  // The real library/map is used, not a screenshot or mock.
  await page.waitForFunction(() => !!document.querySelector('.courier-map-canvas .maplibregl-canvas'),{},{ timeout:20000 })
  await page.waitForFunction(() => !document.querySelector('.tracking-map')?.textContent.includes('Memuat peta'),{},{ timeout:25000 })
  assert.equal(await page.locator('.courier-map-canvas').evaluate(element => getComputedStyle(element).position),'absolute')
  assert.ok(await page.locator('.courier-map-canvas').evaluate(element => element.clientHeight) > 400)
  await page.evaluate(async () => { const { publishCourierPosition } = await import('/src/courierTracking.ts'); publishCourierPosition({ courierId:'andi',sessionId:'tracking-qa',visitIds:['o1:pickup'],lat:-7.2788,lng:112.736,accuracy:8,updatedAt:Date.now(),sharing:true }) })
  await page.waitForFunction(() => !!document.querySelector('.courier-map-marker'))
  assert.match(await page.locator('.tracking-location-status').innerText(),/Lokasi kurir live/)
  await shot('11-pickup-live-map')
  await page.evaluate(async () => { const { publishCourierPosition } = await import('/src/courierTracking.ts'); publishCourierPosition({ courierId:'andi',sessionId:'tracking-qa',visitIds:['o1:pickup'],lat:-7.2788,lng:112.736,accuracy:8,updatedAt:Date.now()-180000,sharing:true }) })
  assert.match(await page.locator('.tracking-location-status').innerText(),/Posisi terakhir/)
  for (const [width,height] of [[320,640],[768,1024],[1440,900],[844,390]]) { await page.setViewportSize({ width,height }); await fit() }
  await page.setViewportSize({ width:390,height:844 })
   await scenario({ stage:8,payment:'paid',delivery:{ slot:'Rabu, 14 Oktober, 16.00–18.00',status:'on_the_way' } })
   assert.equal(await page.locator('.tracking-contact').getAttribute('aria-label'),'Kurir pesanan')
   assert.match(await page.locator('.tracking-contact-copy').innerText(),/Mengantar cucianmu kembali/)
  assert.match(await page.locator('.tracking-location-status').innerText(),/Menunggu kurir/)
  await page.waitForFunction(() => !document.querySelector('.tracking-map')?.textContent.includes('Memuat peta'),{},{ timeout:25000 })
  await shot('12-delivery-map')
  pass('Real MapLibre canvas keeps its height/absolute positioning, live/stale GPS labels work, and pickup coordinates never leak into delivery')

  await scenario({ stage:9,payment:'paid' }); await shot('13-complete')
  assert.equal(await page.locator('.tracking-phase[data-state="done"]').count(),5)
  await section('.tracking-billing'); await button('Lihat kuitansi').click(); await page.getByRole('dialog',{ name:'Kuitansi',exact:true }).waitFor(); await close()
  await top(); await button('Bantuan pesanan').click(); await button('Ajukan klaim').click(); await page.getByRole('dialog',{ name:'Ajukan klaim',exact:true }).waitFor(); await close()
  assert.equal(await button('Pesan lagi').count(),1)
  pass('Completion has a separate success hero, five completed phases, receipt, claim access and reorder')

  for (const [name,patch,state] of [
    ['14-cancelled',{ stage:0,pricing:'estimated',cancelled:{ reason:'Tidak ada di rumah' } },'cancelled'],
    ['15-pickup-failed',{ stage:1,pricing:'estimated',pickupFailure:'Penerima belum tersedia' },'pickup-failed'],
    ['16-return-pending',{ rejectedPrice:true },'return-pending'],
    ['17-returned',{ rejectedPrice:true,disposition:'returned' },'returned'],
    ['18-delivery-failed',{ stage:6,payment:'paid',delivery:{ slot:'Hari ini',status:'failed',failReason:'Penerima tidak tersedia' } },'delivery-failed'],
  ]) {
    await scenario(patch); assert.equal(await page.locator('.tracking-page').getAttribute('data-state'),state)
    assert.equal(await page.locator('.tracking-page').getAttribute('data-exception'),'true')
    assert.equal(await page.locator('.tracking-map').count(),0)
    assert.equal(await page.locator('.tracking-phase[data-state="current"]').count(),0)
    if (state !== 'delivery-failed') assert.equal(await page.locator('.tracking-billing').count(),0)
    await fit(); await shot(name)
  }
  pass('Cancelled, failed pickup/delivery and rejected-price returns stop normal progress/map and keep only relevant actions')
  await scenario({ serviceIds:['cks','ckl','str','bed','jeans','shoe'],addressSnapshot:{ label:'Apartemen keluarga LaundryMoe Residence Tower Anggrek',line:'Jalan Mulyorejo nomor 18, gedung sebelah pusat perbelanjaan, Surabaya',unit:'A-1203',floor:'12' } })
  for (const [width,height] of [[320,640],[390,844],[768,1024],[1440,900]]) { await page.setViewportSize({ width,height }); await fit() }
  await page.setViewportSize({ width:390,height:844 }); await section('.tracking-care-section')
  await page.getByText('4 layanan lainnya',{ exact:true }).click(); assert.equal(await page.locator('.care-service-row').count(),6)
  await section('.tracking-destination'); await shot('19-long-address-and-services')
  await scenario({ stage:1,pricing:'estimated',addressSnapshot:{ label:'Rumah',line:'Alamat tanpa pin' } })
  assert.match(await page.locator('.tracking-map').innerText(),/Titik alamat belum tersedia/)
  await shot('20-map-no-pin')
  pass('Long addresses/six services fit all sizes and missing map pin has a useful fallback')
  await page.route('https://tiles.openfreemap.org/styles/liberty',route => route.abort())
  await scenario({ stage:1,pricing:'estimated' })
  await page.getByText('Peta belum dapat dimuat',{ exact:true }).waitFor({ timeout:20000 })
  await shot('21-map-network-fallback')
  await page.unroute('https://tiles.openfreemap.org/styles/liberty')
  await button('Coba lagi').click()
  await page.waitForFunction(() => !document.querySelector('.tracking-map')?.textContent.includes('Memuat peta') && !document.querySelector('.tracking-map')?.textContent.includes('Peta belum dapat dimuat'),{},{ timeout:25000 })
  pass('Map network failure preserves tracking and retry successfully reloads the real map')
  assert.deepEqual(errors,[]); pass('No JavaScript page errors')
  await writeFile(`${output}/results.json`,JSON.stringify({ checks,errors },null,2))
  await mkdir(new URL('../docs/design-references/tracking-qa/',import.meta.url),{ recursive:true })
  await cp(output,new URL('../docs/design-references/tracking-qa/',import.meta.url),{ recursive:true })
} catch (error) { await shot('failure'); throw error } finally { await browser.close() }
