import assert from 'node:assert/strict'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, headless: true, args: ['--no-sandbox'] })
const errors = []
const url = process.env.APP_URL || 'http://localhost:5173/app/'
const open = async page => {
  await page.goto(url)
  await page.locator('.home-page').waitFor()
  await page.getByRole('button', { name:'Akun', exact:true }).click()
  await page.getByRole('button', { name:/Cabang kami/ }).click()
  await page.locator('.branches-page').waitFor()
}
const close = async page => { await page.keyboard.press('Escape'); await page.getByRole('dialog').waitFor({ state:'hidden' }) }
try {
  const context = await browser.newContext({ viewport:{ width:390, height:844 }, reducedMotion:'reduce' })
  await context.addInitScript(() => { localStorage.setItem('lm-onboarding-v1', 'done'); sessionStorage.setItem('lm-session-v1', JSON.stringify({ customerId:'demo-rina', version:0 })) })
  const page = await context.newPage()
  page.on('pageerror', e => errors.push(e.message))
  await open(page)
  assert.equal(await page.locator('.branches-item').count(), 4)
  assert.match(await page.locator('.branches-matched').innerText(), /Melayani alamat ini/)
  assert.equal(await page.locator('.branches-matched').count(), 1)
  assert.doesNotMatch(await page.locator('.branches-page').innerText(), /SB01|DOKU|Rp5.000/)
  for (const [width,height] of [[320,640],[390,844],[768,1024],[1440,900],[844,390]]) {
    await page.setViewportSize({width,height})
    assert.equal(await page.locator('.branches-page').evaluate(el => el.scrollWidth <= el.clientWidth), true)
    await page.screenshot({path:`/tmp/opencode/branches-list-${width}.png`})
    await page.locator('.branches-item').first().click()
    const dialog = page.getByRole('dialog', {name:'Informasi cabang'})
    await dialog.waitFor()
    assert.equal(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth), true)
    assert.match(await dialog.innerText(), /Lokasi|Jam layanan/)
    const directions = page.locator('.branches-directions')
    assert.match(await directions.getAttribute('href'), /destination=-7.2808,112.7383/)
    assert.equal(await directions.getAttribute('target'), '_blank')
    assert.ok(await directions.evaluate(el => el.getBoundingClientRect().height >= 44))
    await page.screenshot({path:`/tmp/opencode/branches-detail-${width}.png`})
    await close(page)
  }
  await page.setViewportSize({width:390,height:844})
  await page.getByRole('button', {name:'Surabaya',exact:true}).click()
  assert.equal(await page.locator('.branches-item').count(),3)
  await page.getByRole('button', {name:'Sidoarjo',exact:true}).click()
  assert.equal(await page.locator('.branches-item').count(),1)
  await page.getByRole('button', {name:'Semua',exact:true}).click()
  await page.locator('.branches-address').click()
  await page.getByRole('dialog', {name:'Alamat jemput'}).waitFor()
  await page.locator('.branches-address-options button').nth(1).click()
  await page.getByRole('dialog').waitFor({state:'hidden'})
  assert.match(await page.locator('.branches-address').innerText(), /Kantor/)
  assert.match(await page.locator('.branches-range').first().innerText(), /dari Kantor/)
  console.log('PASS: compact list, regional filters, selected-address coverage, directions and responsive sheets at five viewports')

  const guest = await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'})
  await guest.addInitScript(() => localStorage.setItem('lm-onboarding-v1','done'))
  const g = await guest.newPage()
  g.on('pageerror',e => errors.push(e.message))
  await open(g)
  assert.equal(await g.locator('.branches-range').count(),0)
  assert.equal(await g.locator('.branches-matched').count(),0)
  assert.match(await g.locator('.branches-context').innerText(), /Pilih alamat/)
  await g.locator('.branches-item').first().click()
  assert.match(await g.locator('.branches-facts').innerText(), /Radius 5 km/)
  await close(g)
  await g.screenshot({path:'/tmp/opencode/branches-guest.png'})
  await g.locator('.branches-address').click()
  await g.getByRole('heading',{name:'Berapa nomor teleponmu?',exact:true}).waitFor()
  console.log('PASS: guest location browsing and sign-in gate for saved addresses')

  await page.evaluate(() => {
    const key='lm-customer-v3:demo-rina'
    const data=JSON.parse(localStorage.getItem(key)) ?? {profile:{name:'Rina Pratiwi'},addresses:[],notifs:[]}
    data.addresses=[{id:'outside',label:'Luar area',line:'Alamat di luar Surabaya',lat:-6.2,lng:106.8}]
    localStorage.setItem(key,JSON.stringify(data))
  })
  await open(page)
  assert.match(await page.locator('.branches-context').innerText(), /belum terjangkau/)
  assert.equal(await page.locator('.branches-matched').count(),0)
  assert.equal(await page.locator('.branches-range[data-covered="false"]').count(),4)
  await page.locator('.branches-item').first().click()
  assert.match(await page.locator('.branches-facts').innerText(), /di luar jangkauan/)
  assert.deepEqual(errors,[])
  console.log('PASS: out-of-coverage address keeps discovery available and makes no fulfillment promise; no page errors')
} finally {await browser.close()}
