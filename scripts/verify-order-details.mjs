import assert from 'node:assert/strict'
import { cp, mkdir, writeFile } from 'node:fs/promises'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const output = process.env.QA_OUTPUT || '/tmp/opencode/order-details-qa'
await mkdir(output,{ recursive:true })
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH || undefined,headless:true,args:['--no-sandbox'] })
const context = await browser.newContext({ viewport:{ width:390,height:844 },reducedMotion:'reduce' })
await context.addInitScript(() => { localStorage.setItem('lm-onboarding-v1','done'); sessionStorage.setItem('lm-session-v1',JSON.stringify({ customerId:'demo-rina',version:0 })) })
const page = await context.newPage(); const errors = []; const checks = []
page.on('pageerror', error => errors.push(error.message))
const pass = text => { checks.push(text); console.log(`PASS: ${text}`) }
const dialog = () => page.getByRole('dialog',{ name:'Detail pesanan',exact:true })
const close = async () => { await page.keyboard.press('Escape'); await page.getByRole('dialog').waitFor({ state:'hidden' }) }
const shot = name => page.screenshot({ path:`${output}/${name}.png` })
const open = async () => { await page.locator('.customer-scroller').evaluate(element => element.scrollTop = element.scrollHeight); await page.getByRole('button',{ name:'Detail pesanan',exact:true }).click(); await dialog().waitFor(); await dialog().locator('.customer-dialog-scroll').evaluate(element => element.scrollTop = 0) }
const scenario = async patch => {
  await page.evaluate(async patch => {
    const { change } = await import('/src/prototype.ts')
    const { issueDemoInvoice } = await import('/src/orderBilling.ts')
    const state = JSON.parse(localStorage.getItem('lm-prototype-v2'))
    const order = { ...window.__detailsBase,code:'LM-261013-2CACB',createdAt:'13/10/2026, 18.29.32',stage:0,pricing:'estimated',payment:'unpaid',serviceIds:['shoe'],bags:1,returnMethod:'delivery',pickupSlot:'Rab, 14 Okt, 10.00–12.00',estimate:[{ label:'Deep Clean Sepatu',qty:1,unit:'pasang',price:45000 },{ label:'Jemput & antar',qty:1,unit:'',price:5000 }],addressSnapshot:{ id:'office',label:'Kantor',line:'Area Darmo, Surabaya · alamat demo' },returnAddressSnapshot:undefined,returnAddressId:undefined,invoice:undefined,final:undefined,cancelled:undefined,readyAt:undefined,deliveryPaymentDeadline:undefined,deliveryEligibilityLost:undefined,paidVia:undefined,paidAt:undefined,paymentSource:undefined,checkout:undefined,promo:undefined,note:'',repeat:undefined,repeatSchedule:undefined,...patch }
    if (order.pricing === 'finalized') { order.final = patch.final ?? order.estimate; order.invoice = issueDemoInvoice(order,order.final,new Date().toISOString()) }
    if (order.payment === 'paid') { order.paidVia = { method:'Virtual Account BCA',at:new Date().toISOString(),amount:order.invoice.total,receiptNo:'QA-DETAILS' };order.paymentSource='legacy' }
    change('Details QA','sby1','Visual fixture','',{ orders:state.orders.map(item => item.id === order.id ? order : item),batches:[] })
    window.dispatchEvent(new StorageEvent('storage',{ key:'lm-prototype-v2',newValue:localStorage.getItem('lm-prototype-v2') }))
  },patch)
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}
const fits = async () => {
  assert.equal(await dialog().evaluate(element => element.scrollWidth <= element.clientWidth),true)
  assert.equal(await dialog().locator('.order-details-content').evaluate(element => element.scrollWidth <= element.clientWidth),true)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true)
}
try {
  await page.goto(process.env.APP_URL || 'http://localhost:5173/app/'); await page.locator('.home-order-card').click()
  await page.evaluate(async () => { const { change } = await import('/src/prototype.ts');change('Details QA','sby1','Initialize','',{});window.__detailsBase=JSON.parse(localStorage.getItem('lm-prototype-v2')).orders.find(order => order.id === 'o1') })
  await scenario({}); await open(); await page.evaluate(() => document.fonts.ready)
  assert.equal(await dialog().locator('.order-details-total strong').innerText(),'Rp50.000')
  assert.match(await dialog().locator('.order-details-identity').innerText(),/13 Okt 2026 · 18.29/)
  assert.match(await dialog().innerText(),/Diantar ke alamat jemput/)
  assert.equal(await dialog().getByText('Deep Clean Sepatu',{ exact:false }).count(),1)
  assert.equal(await dialog().getByRole('button',{ name:'Bayar tagihan',exact:true }).count(),0)
  assert.equal(await dialog().getByRole('button',{ name:'Lihat invoice',exact:true }).count(),0)
  await shot('01-estimated-shoe-mobile')
  for (const [width,height] of [[320,640],[390,844],[768,1024],[1440,900],[844,390]]) {
    await page.setViewportSize({ width,height }); await fits()
    await dialog().locator('.customer-dialog-scroll').evaluate(element => element.scrollTop = element.scrollHeight)
    assert.equal(await dialog().locator('.order-details-total').isVisible(),true)
    if ([320,1440].includes(width)) { await dialog().locator('.customer-dialog-scroll').evaluate(element => element.scrollTop = 0); await shot(`02-estimated-${width}`) }
  }
  await page.setViewportSize({ width:390,height:844 }); await close()
  pass('Estimated shoe order totals Rp50.000, compact date/ID and no premature pay/invoice; sheet fits 320/390/768/1440 and landscape')

  await scenario({ serviceIds:['cks'],estimate:[{ label:'Jemput & antar',qty:1,unit:'',price:5000 }] }); await open()
  assert.match(await dialog().innerText(),/Ditimbang di cabang/)
  assert.match(await dialog().locator('.order-details-total').innerText(),/Subtotal diketahui/)
  assert.equal(await dialog().locator('.order-details-total strong').innerText(),'Rp5.000')
  await shot('03-unknown-weight'); await close()
  pass('Unweighed service stays visible, known subtotal is accurately labeled and unknown charges are not represented as zero')

   await scenario({ stage:5,pricing:'finalized',promo:{ code:'HEMAT10',amount:10000 } })
   const payName = 'Bayar tagihan Rp40.000'
   assert.equal(await page.locator('.tracking-actions').getByRole('button',{ name:payName,exact:true }).count(),1)
   await open()
   assert.equal(await dialog().locator('.order-details-total strong').innerText(),'Rp40.000')
   assert.match(await dialog().locator('.order-details-discount').innerText(),/HEMAT10/)
   const pay = dialog().locator('.customer-dialog-footer').getByRole('button',{ name:payName,exact:true })
   assert.equal(await pay.isVisible(),true)
  await shot('04-finalized-promo')
  await dialog().getByRole('button',{ name:'Lihat invoice',exact:true }).click(); await page.getByRole('dialog',{ name:'Invoice',exact:true }).waitFor(); await close()
   await open(); await pay.click(); await page.getByRole('dialog',{ name:'Bayar tagihan',exact:true }).waitFor(); await close()
  pass('Final invoice uses canonical amount/discount and invoice/payment actions open existing flows')

  await scenario({ stage:5,pricing:'finalized',payment:'pending' }); await open()
  assert.match(await dialog().locator('.order-details-status').innerText(),/Menunggu pembayaran/)
   assert.equal(await dialog().getByRole('button',{ name:'Lanjutkan pembayaran Rp50.000',exact:true }).count(),1); await close()
  await scenario({ stage:6,pricing:'finalized',payment:'paid',returnMethod:'branch' }); await open()
  assert.equal(await dialog().locator('.order-details-status').innerText(),'Lunas')
  assert.doesNotMatch(await dialog().innerText(),/Virtual Account|BCA/)
  assert.match(await dialog().innerText(),/Ambil di LaundryMoe Surabaya Pusat/)
  assert.equal(await dialog().getByRole('button',{ name:'Bayar tagihan',exact:true }).count(),0)
  await shot('05-paid-branch')
  await dialog().getByRole('button',{ name:'Lihat kuitansi',exact:true }).click(); await page.getByRole('dialog',{ name:'Kuitansi',exact:true }).waitFor(); await close()
  pass('Pending offers resume; paid shows only Lunas, effective branch destination and working receipt action')

  await scenario({ serviceIds:['shoe','bed'],estimate:[{ label:'Deep Clean Sepatu',qty:1,unit:'pasang',price:45000 },{ label:'Bed Cover',qty:1,unit:'item',price:35000 },{ label:'Jemput & antar',qty:1,unit:'',price:5000 }],returnAddressSnapshot:{ id:'home',label:'Apartemen keluarga LaundryMoe Residence Tower Anggrek',line:'Jalan Mulyorejo nomor 18, gedung sebelah pusat perbelanjaan, Surabaya',unit:'A-1203',floor:'12' },note:'Titip di resepsionis lantai 1.\nHubungi penerima sebelum tiba.',repeat:'weekly',repeatSchedule:{ day:'2026-10-14',start:10 } }); await open()
  assert.equal(await dialog().getByText('Deep Clean Sepatu',{ exact:false }).count(),1)
  assert.equal(await dialog().getByText('Bed Cover',{ exact:false }).count(),1)
  assert.equal(await dialog().locator('.order-details-total strong').innerText(),'Rp85.000')
  assert.match(await dialog().locator('.order-details-note').innerText(),/resepsionis/)
  for (const [width,height] of [[320,640],[390,844],[768,1024],[1440,900]]) { await page.setViewportSize({ width,height }); await fits() }
  await page.setViewportSize({ width:390,height:844 }); await shot('06-multiple-long-address-recurring')
  await dialog().getByRole('button',{ name:'Atur',exact:true }).click(); await page.getByRole('dialog',{ name:'Atur pesanan berulang',exact:true }).waitFor(); await close()
  pass('Multiple services, separate long return address, unit/floor, multiline notes and recurring settings remain usable')
  await scenario({}); await open(); await page.keyboard.press('Escape'); await page.getByRole('dialog').waitFor({ state:'hidden' })
  assert.deepEqual(errors,[]); pass('Escape dismisses sheet; no JavaScript page errors')
  await writeFile(`${output}/results.json`,JSON.stringify({ checks,errors },null,2))
  await mkdir(new URL('../docs/design-references/order-details-qa/',import.meta.url),{ recursive:true })
  await cp(output,new URL('../docs/design-references/order-details-qa/',import.meta.url),{ recursive:true })
} catch (error) { await shot('failure'); throw error } finally { await browser.close() }
