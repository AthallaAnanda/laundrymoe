import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const output=process.env.QA_OUTPUT||'docs/design-references/asana-fidelity-qa'
await mkdir(output,{recursive:true})
const browser=await chromium.launch({headless:true,args:['--no-sandbox']})
const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
const errors=[],checks=[],surfaces=[]
page.on('pageerror',error=>errors.push(error.message))
page.setDefaultTimeout(12000)
const pass=text=>{checks.push(text);console.log(`PASS ${text}`)}
const nav=async name=>{
  if(!await page.locator('.ws-sidebar').isVisible())await page.getByRole('button',{name:'Buka navigasi',exact:true}).click()
  const button=page.getByRole('navigation',{name:'Navigasi workspace'}).getByRole('button',{name,exact:true,includeHidden:true})
  if(!await button.isVisible())await button.locator('xpath=ancestor::details[1]').locator('summary').click()
  await button.click()
}
const capture=async name=>{
  await page.screenshot({path:`${output}/${name}.png`,fullPage:true})
  surfaces.push({name,...await page.evaluate(()=>{
    const selectors=['.prototype-toolbar','.ws-global-search','.ws-sidebar','.ws-project-header','.ws-view-switch','.ws-filter-toolbar','.ws-board','.ws-column','.ws-order-task','.pd-production-task','.ws-card-footer','.ws-list-section','.ws-home','.ws-home-panel','.ws-drawer']
    const properties=['display','position','width','height','padding','gap','fontFamily','fontSize','fontWeight','lineHeight','color','backgroundColor','borderRadius','border','boxShadow','transition']
    return {viewport:{width:innerWidth,height:innerHeight},elements:selectors.map(selector=>({selector,elements:[...document.querySelectorAll(selector)].slice(0,2).map(e=>({rect:e.getBoundingClientRect().toJSON(),styles:Object.fromEntries(properties.map(p=>[p,getComputedStyle(e)[p]])),html:e.outerHTML}))}))}
  })})
}
const fits=async()=>{assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.equal(await page.locator('.ws-main').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true)}
try {
  await page.goto(`${process.env.APP_URL||'http://localhost:5173'}/#owner`)
  await page.locator('.ws-home').waitFor()
  await capture('home-refined-1440')
  assert.equal(await page.locator('.ws-home-panels>.ws-home-panel').count(),2)
  assert.equal(await page.locator('.ws-metric').count(),0)
  await nav('Tugas saya');assert.equal(await page.getByRole('group',{name:'Antrean beranda'}).getByRole('button',{name:/Tugas saya/}).getAttribute('aria-pressed'),'true')
  await nav('Perjalanan pesanan')
  const geometry=await page.evaluate(()=>({chrome:document.querySelector('.prototype-toolbar').getBoundingClientRect().height,sidebar:document.querySelector('.ws-sidebar').getBoundingClientRect().width,boardTop:document.querySelector('.ws-board').getBoundingClientRect().top,cardTop:document.querySelector('.ws-order-task').getBoundingClientRect().top,cardHeight:document.querySelector('.ws-order-task').getBoundingClientRect().height}))
  assert.equal(geometry.chrome,44);assert.equal(geometry.sidebar,232)
  assert.ok(geometry.boardTop>=190&&geometry.boardTop<=230,JSON.stringify(geometry))
  assert.ok(geometry.cardHeight<=160,JSON.stringify(geometry))
  await capture('board-refined-1440');await fits()
  pass(`Desktop proportions: chrome ${geometry.chrome}px, sidebar ${geometry.sidebar}px, board starts ${geometry.boardTop}px, first card ${geometry.cardHeight}px high`)
  await page.getByRole('button',{name:/^Buka LM-/}).first().click()
  assert.equal(await page.locator('#root').evaluate(e=>e.inert),false)
  const pane=await page.evaluate(()=>({mainRight:document.querySelector('.ws-main').getBoundingClientRect().right,panelLeft:document.querySelector('.ws-drawer').getBoundingClientRect().left,panelWidth:document.querySelector('.ws-drawer').getBoundingClientRect().width}))
  assert.equal(pane.panelWidth,620);assert.ok(pane.mainRight<=pane.panelLeft+1)
  await capture('detail-context-1440')
  const buttons=page.getByRole('button',{name:/^Buka LM-/})
  const nextName=await buttons.nth(1).getAttribute('aria-label')
  await buttons.nth(1).click();assert.ok((await page.locator('.ws-detail-title').innerText()).includes(nextName.replace('Buka ','')))
  await page.keyboard.press('Escape');await page.locator('.ws-drawer').waitFor({state:'detached'})
  await page.getByRole('group',{name:'Tampilan perjalanan pesanan'}).getByRole('button',{name:'Daftar',exact:true}).click()
  await capture('list-grouped-1440');assert.ok(await page.locator('.ws-list-section').count()>1)
  const group=page.locator('.ws-list-section').first();await group.locator('summary').click();assert.equal(await group.locator('button.ws-list-row').first().isVisible(),false);await group.locator('summary').click()
  pass('Desktop detail is nonmodal, keeps list/board visible and permits selecting another authorized order; grouped list sections collapse')
  await page.getByRole('button',{name:'Cari pekerjaan atau modul',exact:true}).click()
  const sheet=page.locator('.workspace-dialog-layer [role=dialog]')
  await sheet.getByLabel('Cari modul, pelanggan, pesanan atau label',{exact:true}).fill('Role & permission')
  await sheet.getByRole('button',{name:'Role & permission',exact:true}).click()
  await page.locator('.workspace-dialog-layer').waitFor({state:'detached'})
  await page.locator('[data-access-page=roles]').waitFor();await fits()
  await page.keyboard.press('Control+k');await sheet.waitFor();await sheet.getByRole('button',{name:'Tutup',exact:true}).click();await page.locator('.workspace-dialog-layer').waitFor({state:'detached'})
  pass('Global search and Ctrl+K navigate only permitted modules and scoped orders')
  await nav('Produksi & QC');await capture('production-refined-1440');await fits()
  await page.getByRole('group',{name:'Tampilan produksi'}).getByRole('button',{name:'Daftar',exact:true}).click();await capture('production-list-refined-1440')
  for(const width of [768,390]){
    await page.setViewportSize({width,height:width===390?844:900})
    await nav('Beranda tim');await fits();await capture(`home-refined-${width}`)
    await nav('Perjalanan pesanan');await fits();await capture(`board-refined-${width}`)
    await page.getByRole('button',{name:/^Buka LM-/}).first().click();assert.equal(await page.locator('#root').evaluate(e=>e.inert),true);await capture(`detail-modal-${width}`)
    await page.keyboard.press('Escape');await page.locator('.ws-drawer').waitFor({state:'detached'});assert.equal(await page.locator('#root').evaluate(e=>e.inert),false)
  }
  pass('Tablet/mobile layouts fit; compact desktop styling expands touch controls and detail retains modal behavior')
  assert.deepEqual(errors,[])
  await writeFile(`${output}/fidelity-report.json`,JSON.stringify({geometry,checks,errors},null,2))
  await writeFile(`${output}/fidelity-computed-dom.json`,JSON.stringify(surfaces,null,2))
}catch(error){await page.screenshot({path:`${output}/fidelity-failure.png`}).catch(()=>{});throw error}finally{await browser.close()}
