import assert from 'node:assert/strict'
import { cp, mkdir, writeFile } from 'node:fs/promises'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const output = process.env.QA_OUTPUT || '/tmp/opencode/cancellation-qa'
await mkdir(output,{ recursive:true })
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH || undefined,headless:true,args:['--no-sandbox'] })
const context = await browser.newContext({ viewport:{ width:390,height:844 },reducedMotion:'reduce' })
await context.addInitScript(() => { localStorage.setItem('lm-onboarding-v1','done'); sessionStorage.setItem('lm-session-v1',JSON.stringify({ customerId:'demo-rina',version:0 })) })
const page = await context.newPage(); const errors = []; const checks = []
page.on('pageerror', error => errors.push(error.message))
const pass = text => { checks.push(text); console.log(`PASS: ${text}`) }
const button = name => page.getByRole('button',{ name,exact:true })
const shot = name => page.screenshot({ path:`${output}/${name}.png` })
const close = async () => { await page.keyboard.press('Escape'); await page.getByRole('dialog').waitFor({ state:'hidden' }) }
const section = selector => page.locator(selector).evaluate(element => { const scroller=document.querySelector('.customer-scroller'); scroller.scrollTop += element.getBoundingClientRect().top-scroller.getBoundingClientRect().top-20 })
const fixedTime = value => page.clock.setFixedTime(new Date(`2026-10-14T${value}+07:00`))
const fixture = async patch => {
  await page.evaluate(async patch => {
    const { change,dayLabel } = await import('/src/prototype.ts')
    const state=JSON.parse(localStorage.getItem('lm-prototype-v2')); const base=window.__cancelBase
    const slot=state.slots.find(slot => slot.branchId==='sby1' && slot.day==='2026-10-14' && slot.start===10)
    const order={ ...base,stage:0,pricing:'estimated',payment:'unpaid',cancelled:undefined,rejectedPrice:undefined,disposition:undefined,invoice:undefined,final:undefined,paidVia:undefined,paidAt:undefined,paymentSource:undefined,checkout:undefined,delivery:undefined,readyAt:undefined,readyHoursAgo:undefined,deliveryPaymentDeadline:undefined,deliveryEligibilityLost:undefined,pickupSlot:`${dayLabel(slot.day)}, ${slot.label}`,pickupAt:new Date(`${slot.day}T10:00:00+07:00`).toISOString(),jobs:base.serviceIds.map(serviceId => ({ serviceId,status:'queued',reworks:0 })),...patch }
    change('Cancellation QA','sby1','Visual fixture','',{ orders:state.orders.map(item => item.id===order.id ? order : item),batches:[] })
    window.dispatchEvent(new StorageEvent('storage',{ key:'lm-prototype-v2',newValue:localStorage.getItem('lm-prototype-v2') }))
  },patch)
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}
const openCancellation = async () => { await section('.cancel-order-entry'); await button('Batalkan pesanan').click(); await page.getByRole('dialog',{ name:'Batalkan pesanan',exact:true }).waitFor() }
const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('lm-prototype-v2')).orders.find(order => order.id==='o1'))
const fit = async () => {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true)
  assert.equal(await page.locator('.tracking-page').evaluate(element => element.scrollWidth <= element.clientWidth),true)
  if (await page.getByRole('dialog').count()) assert.equal(await page.getByRole('dialog').evaluate(element => element.scrollWidth <= element.clientWidth),true)
}
try {
  await fixedTime('07:30:00')
  await page.goto(process.env.APP_URL || 'http://localhost:5173'); await page.locator('.home-order-card').click()
  await page.evaluate(async () => { const { change }=await import('/src/prototype.ts'); change('Cancellation QA','sby1','Initialize','',{});window.__cancelBase=JSON.parse(localStorage.getItem('lm-prototype-v2')).orders.find(order => order.id==='o1') })
  await fixture({}); await section('.tracking-order-actions'); await shot('01-cancel-entry')
  assert.equal(await button('Ubah jadwal').count(),1)
  await page.mouse.move(0,0)
  await page.locator('.tracking-order-actions').screenshot({ path:`${output}/09-order-actions-polish.png` })
  await button('Ubah jadwal').click(); await page.getByRole('dialog',{ name:'Ubah jadwal jemput',exact:true }).waitFor(); await close()
  assert.equal(await button('Catatan pesanan').count(),0)
  await button('Detail pesanan').click(); await page.getByRole('dialog',{ name:'Detail pesanan',exact:true }).waitFor(); await close()
  await button('Rincian perjalanan').click(); await page.getByRole('dialog',{ name:'Perjalanan cucianmu',exact:true }).waitFor(); await close()
  for (const [width,height] of [[320,640],[390,844],[768,1024],[1440,900],[844,390]]) {
    await page.setViewportSize({ width,height }); await fit()
    assert.equal(await button('Ubah jadwal').count(),1)
    await page.locator('.customer-scroller').evaluate(element => element.scrollTop=element.scrollHeight)
    assert.equal(await page.locator('.tracking-order-actions').evaluate(element => element.getBoundingClientRect().bottom <= innerHeight),true)
  }
  await page.setViewportSize({ width:390,height:844 })
  pass('Flat detail/journey rows work, removed note action stays absent, all sizes fit and Ubah jadwal appears only in its schedule panel')
  assert.equal(await button('Batalkan pesanan').isEnabled(),true)
  assert.match(await page.locator('#cancellation-cutoff').innerText(),/08.00/)
  await openCancellation(); assert.equal(await button('Lanjutkan').isEnabled(),false)
  await page.getByRole('radio',{ name:'Lainnya',exact:true }).check()
  await page.getByRole('textbox',{ name:'Alasan pembatalan lainnya',exact:true }).fill('abc'); assert.equal(await button('Lanjutkan').isEnabled(),false)
  await page.getByRole('textbox',{ name:'Alasan pembatalan lainnya',exact:true }).fill('Jadwal kantor berubah.'); assert.equal(await button('Lanjutkan').isEnabled(),true)
  await shot('02-custom-reason')
  await page.getByRole('radio',{ name:'Salah pilih jadwal',exact:true }).check(); await button('Lanjutkan').click()
  await page.getByRole('dialog',{ name:'Yakin batalkan pesanan?',exact:true }).waitFor(); await shot('03-confirmation')
  await button('Tetap pesan').click(); await page.getByRole('dialog').waitFor({ state:'hidden' }); assert.equal((await stored()).cancelled,undefined)
  pass('Cancellation is available before cutoff; reasons/custom validation and confirmation work; keep order makes no mutation')

  await openCancellation(); await page.getByRole('radio',{ name:'Tidak ada di alamat',exact:true }).check(); await button('Lanjutkan').click()
  for (const [width,height] of [[320,640],[390,844],[768,1024],[1440,900],[844,390]]) { await page.setViewportSize({ width,height }); await fit(); assert.equal(await button('Ya, batalkan').isVisible(),true) }
  await page.setViewportSize({ width:390,height:844 }); await fixedTime('08:00:01')
  await page.waitForFunction(() => document.querySelector('.cancel-sheet-error')?.textContent.includes('Batas pembatalan'))
  assert.equal(await button('Ya, batalkan').isEnabled(),false); await shot('04-cutoff-while-confirming'); await close()
  assert.equal((await stored()).cancelled,undefined)
  await section('.cancel-order-entry'); assert.equal(await button('Batalkan pesanan').isEnabled(),false); await shot('05-cutoff-entry-disabled')
  pass('Confirmation fits all viewport sizes; crossing cutoff disables confirmation and the entry without cancelling')

  await fixedTime('07:30:00'); await fixture({}); await openCancellation()
  await page.getByRole('radio',{ name:'Salah pilih jadwal',exact:true }).check(); await button('Lanjutkan').click()
  await page.evaluate(async () => { const { change }=await import('/src/prototype.ts'); const state=JSON.parse(localStorage.getItem('lm-prototype-v2')); change('Cancellation QA','sby1','Lock fixture','',{ batches:[{ id:'qa-lock',branchId:'sby1',slotId:state.slots[0].id,courier:'andi',vehicle:'Motor',orderIds:['o1'],locked:true,departed:false }] });window.dispatchEvent(new StorageEvent('storage',{ key:'lm-prototype-v2',newValue:localStorage.getItem('lm-prototype-v2') })) })
  await page.waitForFunction(() => document.querySelector('.cancel-sheet-error')?.textContent.includes('dikunci'))
  assert.equal(await button('Ya, batalkan').isEnabled(),false); await close()
  pass('Dispatch locking while confirmation is open prevents a stale cancellation')

  await fixedTime('08:00:00'); await fixture({}); await openCancellation()
  await page.getByRole('radio',{ name:'Tidak ada di alamat',exact:true }).check(); await button('Lanjutkan').click(); await button('Ya, batalkan').click()
  await page.getByRole('dialog').waitFor({ state:'hidden' }); await page.locator('.cancelled-order').waitFor()
  const order=await stored(); assert.equal(order.cancelled.reason,'Tidak ada di alamat'); assert.equal(order.cancelled.by,'customer')
  assert.equal(order.cancelled.at,'2026-10-14T01:00:00.000Z')
  assert.equal(await page.locator('.tracking-phase-progress').count(),0)
  assert.match(await page.locator('.cancelled-order-summary').innerText(),/Dilepas/)
  assert.match(await page.locator('.cancelled-order-items').innerText(),/Perkiraan/)
  assert.doesNotMatch(await page.locator('.cancelled-order').innerText(),/Refunded|Refund|Dikembalikan ke|talabat/i)
  await shot('06-cancelled-result')
  for (const [width,height] of [[320,640],[390,844],[768,1024],[1440,900],[844,390]]) {
    await page.setViewportSize({ width,height }); await fit()
    await page.locator('.customer-scroller').evaluate(element => element.scrollTop=element.scrollHeight)
    const visible=await page.evaluate(() => document.querySelector('.cancelled-order-help').getBoundingClientRect().bottom <= document.querySelector('.cancelled-order-actions').getBoundingClientRect().top)
    assert.equal(visible,true,`${width}px result footer hides content`)
    await page.locator('.customer-scroller').evaluate(element => element.scrollTop=0)
    if ([320,1440].includes(width)) await shot(`07-result-${width}`)
  }
  await page.setViewportSize({ width:390,height:844 })
  await button('Detail pesanan').click(); await page.getByRole('dialog',{ name:'Detail pesanan',exact:true }).waitFor(); await close()
  await button('Pesan lagi').click(); await page.locator('.booking-page').waitFor()
  pass('Exact two-hour boundary succeeds with recorded reason/time, dedicated cancellation result, no phantom refund and working detail/reorder')

  await page.reload()
  await page.locator('.customer-nav-item').filter({ hasText:'Pesanan' }).click()
  const cancelledCard=page.locator(`.order-summary[data-order-code="${order.code}"]`)
  await cancelledCard.getByRole('button',{ name:'Lihat rincian',exact:true }).click(); await page.locator('.cancelled-order').waitFor()
  assert.equal((await stored()).cancelled.at,order.cancelled.at)
  await shot('08-reloaded-cancellation')
  pass('Cancellation survives reload and remains reachable from the order history')
  assert.deepEqual(errors,[]); pass('No JavaScript page errors')
  await writeFile(`${output}/results.json`,JSON.stringify({ checks,errors },null,2))
  await mkdir(new URL('../docs/design-references/cancellation-qa/',import.meta.url),{ recursive:true })
  await cp(output,new URL('../docs/design-references/cancellation-qa/',import.meta.url),{ recursive:true })
} catch (error) { await shot('failure'); throw error } finally { await browser.close() }
