import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox']})
const page=await browser.newPage({viewport:{width:1440,height:1000}})
page.setDefaultTimeout(10000)
const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'})
await page.clock.install({time:new Date(`${today}T09:00:00+07:00`)})
const base=process.env.BASE_URL||'http://localhost:5173',results=[],errors=[]
let runtimeUrl,authUrl
page.on('request',request=>{if(/\/src\/prototype\.ts(?:\?|$)/.test(request.url()))runtimeUrl=request.url();if(/\/src\/auth\.ts(?:\?|$)/.test(request.url()))authUrl=request.url()})
page.on('pageerror',error=>errors.push(error.message))
const work=()=>page.locator('.ws-scheduling-workspace'),modal=()=>page.locator('.ws-modal').last(),events=()=>work().locator('.schedule-calendar-event'),rows=()=>work().locator('tr[data-slot-id]')
const tabs=()=>page.getByRole('group',{name:'Tampilan jadwal dan kapasitas',exact:true})
const noModal=()=>page.locator('.ws-modal-layer').waitFor({state:'detached'}),noPopup=()=>page.locator('.ws-popover-layer').waitFor({state:'detached'})
const shot=name=>page.screenshot({path:`docs/design-references/asana-scheduling/${name}.png`,animations:'disabled'})
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('lm-prototype-v2')))
const account=id=>page.getByRole('combobox',{name:'Pilih akun prototype',exact:true}).selectOption(id)
async function navigate(){const nav=page.getByRole('navigation',{name:'Navigasi workspace',exact:true});if(!await nav.isVisible())await page.getByRole('button',{name:'Buka navigasi',exact:true}).click();const target=nav.getByRole('button',{name:'Jadwal & kapasitas',exact:true});if(!await target.isVisible())await nav.getByRole('button',{name:'Jemput & antar',exact:true}).click();await target.click();await page.waitForFunction(()=>!document.querySelector('.ws-body').inert)}
async function runtime(fn,arg){return page.evaluate(async({source,arg,url})=>{const app=await import(url);return await(new Function('app','arg',`return (${source})(app,arg)`))(app,arg)},{source:fn.toString(),arg,url:runtimeUrl})}
async function bounds(label,selector){const target=page.locator(selector).last();await target.evaluate(element=>Promise.all(element.getAnimations().map(animation=>animation.finished)));const rect=await target.evaluate(element=>{const r=element.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,viewportWidth:innerWidth,viewportHeight:innerHeight,pageOverflow:document.documentElement.scrollWidth>innerWidth}});assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=rect.viewportWidth+1&&rect.y+rect.height<=rect.viewportHeight+1,`${label}: ${JSON.stringify(rect)}`);assert.equal(rect.pageOverflow,false);results.push({label,...rect})}
async function filter(status,time=''){await work().getByRole('button',{name:'Filter slot',exact:true}).click();await page.getByRole('combobox',{name:'Filter ketersediaan slot',exact:true}).selectOption(status);await page.getByRole('combobox',{name:'Filter jam slot',exact:true}).selectOption(time);await page.keyboard.press('Escape');await noPopup()}
async function close(){await page.keyboard.press('Escape');await noModal()}
try{
  await page.goto(`${base}/#owner`,{waitUntil:'networkidle'});await navigate()
  assert.equal(await events().count(),14)
  const fixture=await page.evaluate(async({runtimeUrl,authUrl})=>{
    const app=await import(runtimeUrl)
    const auth=await import(authUrl);auth.loginDemo()
    const make=(id,bags,offset,start,bed=false)=>{app.setStaffContext();app.createOrder({id,code:`LM-${id}`,branchId:'sby1',createdAt:new Date().toISOString(),serviceIds:[bed?'bed':'cks'],addressId:'home',customerName:'Rina Pratiwi',pickupSlot:`${app.dayLabel(app.dateKey(offset))}, ${start}.00–${start+2}.00`,bags,returnMethod:'delivery',stage:0,pricing:'estimated',payment:'unpaid',estimate:[{label:bed?'Bed Cover':'Cuci Kering Setrika',qty:bed?1:5,unit:bed?'item':'kg',price:bed?35000:10000}],eta:''})}
    for(const [id,bags] of [['capacity-one',2],['capacity-two',3],['capacity-three',4]])make(id,bags,3,10)
    make('capacity-full',3,4,16);make('capacity-bed',1,2,10,true)
    app.setStaffContext({staffId:'nadia',branchId:'sby1'})
    const full=`sby1-${app.dateKey(4)}-16`,closed=`sby1-${app.dateKey(2)}-10`
    const slots=JSON.parse(localStorage.getItem('lm-prototype-v2')).slots
    app.change('QA','sby1','Capacity fixture','qa',{slots:slots.map(slot=>slot.id===full?{...slot,maxUnits:3}:slot.id===closed?{...slot,closed:true}:slot)})
    app.saveAccessUser({id:'qa-capacity-reader',name:'Pemantau Kapasitas',active:true});app.saveAccessRole({id:'qa-capacity-reader-role',name:'Pemantau slot QA',description:'Read only scheduling',active:true,permissions:['scheduling.read']});app.saveRoleAssignment({id:'qa-capacity-reader-grant',userId:'qa-capacity-reader',roleId:'qa-capacity-reader-role',branchIds:['sby1'],active:true,createdAt:'',updatedAt:''})
    app.saveAccessUser({id:'qa-capacity-mixed',name:'Pengelola Kapasitas',active:true});app.saveAccessRole({id:'qa-capacity-editor-role',name:'Pengelola slot QA',description:'Scoped schedule editor',active:true,permissions:['scheduling.update','orders.read']});app.saveRoleAssignment({id:'qa-capacity-mixed-edit',userId:'qa-capacity-mixed',roleId:'qa-capacity-editor-role',branchIds:['sby1'],active:true,createdAt:'',updatedAt:''});app.saveRoleAssignment({id:'qa-capacity-mixed-read',userId:'qa-capacity-mixed',roleId:'qa-capacity-reader-role',branchIds:['sby2'],active:true,createdAt:'',updatedAt:''})
    return {today:app.dateKey(),nearDay:app.dateKey(3),near:`sby1-${app.dateKey(3)}-10`,full,closed,closedDay:app.dateKey(2),future:app.dateKey(20),other:`sby2-${app.dateKey(3)}-10`}
  },{runtimeUrl,authUrl})
  assert.equal(await events().filter({hasText:'Hampir penuh'}).count(),1)
  assert.equal(await work().locator(`[data-slot-id="${fixture.closed}"]`).getAttribute('data-slot-status'),'closed')
  assert.equal(await work().locator(`[data-slot-id="${fixture.full}"]`).getAttribute('data-slot-status'),'full')
  for(const [width,height] of [[1440,1000],[1024,768],[768,1024],[1280,600],[390,844]]){await page.setViewportSize({width,height});await bounds(`week-${width}`,'.schedule-calendar-scroll');await shot(`week-${width}`)}
  await page.setViewportSize({width:1440,height:1000})
  await page.keyboard.press('/');assert.equal(await work().getByRole('textbox',{name:'Cari slot',exact:true}).evaluate(element=>element===document.activeElement),true)
  await work().getByRole('textbox',{name:'Cari slot',exact:true}).fill('NOT-A-SLOT');assert.equal(await work().getByRole('heading',{name:'Tidak ada slot yang cocok',exact:true}).count(),1)
  await work().getByRole('button',{name:'Reset filter',exact:true}).last().click()
  await filter('near','10');assert.equal(await events().count(),1)
  await shot('filtered-near-capacity');await work().getByRole('button',{name:'Reset filter',exact:true}).click()
  await work().getByRole('button',{name:'Pekan berikutnya',exact:true}).click();assert.ok(await events().count()<14)
  await work().getByRole('button',{name:'Pekan sebelumnya',exact:true}).click();assert.equal(await events().count(),14)
  await work().getByLabel('Tanggal jadwal',{exact:true}).fill(fixture.future);assert.equal(await work().getByRole('heading',{name:'Belum ada slot pada periode ini',exact:true}).count(),1)
  await work().getByRole('button',{name:'Kembali ke hari ini',exact:true}).click();assert.equal(await events().count(),14)
  await work().getByRole('button',{name:`Lihat daftar slot ${fixture.nearDay}`,exact:true}).click();assert.equal(await tabs().getByRole('button',{name:'Daftar harian',exact:true}).getAttribute('aria-pressed'),'true');assert.equal(await rows().count(),2)
  for(const [width,height] of [[1440,1000],[1024,768],[768,1024],[1280,600]]){
    await page.setViewportSize({width,height});await bounds(`list-${width}`,'.ws-project-list-scroll');await shot(`list-${width}`)
    const header=work().locator('thead th').first(),before=await header.boundingBox();await work().locator('.ws-project-list-scroll').evaluate(element=>{element.scrollLeft=450});assert.ok(Math.abs((await header.boundingBox()).x-before.x)<1);await shot(`list-scrolled-${width}`);await work().locator('.ws-project-list-scroll').evaluate(element=>{element.scrollLeft=0})
  }
  await page.setViewportSize({width:1440,height:1000})
  await work().getByRole('button',{name:'Urutkan slot',exact:true}).click();await page.getByRole('menuitemradio',{name:'Pemakaian muatan',exact:true}).click();await page.getByRole('menuitemradio',{name:'Menurun',exact:true}).click();await noPopup();assert.equal(await rows().first().getAttribute('data-slot-id'),fixture.near)
  await work().getByRole('button',{name:'Urutkan slot',exact:true}).click();await page.getByRole('menuitemradio',{name:'Menaik',exact:true}).click();await noPopup();assert.notEqual(await rows().first().getAttribute('data-slot-id'),fixture.near)
  await work().locator(`tr[data-slot-id="${fixture.near}"]`).getByRole('button',{name:'Kelola slot',exact:true}).click()
  const save=()=>modal().getByRole('button',{name:'Simpan kapasitas',exact:true}),stops=()=>modal().getByRole('spinbutton',{name:'Maksimum titik (1–8)',exact:true}),units=()=>modal().getByRole('spinbutton',{name:'Maksimum unit (1–12)',exact:true})
  assert.equal(await save().isDisabled(),true)
  const beforeInvalid=JSON.stringify(await state())
  for(const value of ['0','2','8.5','9']){await stops().fill(value);assert.equal(await save().isDisabled(),true)}
  await stops().fill('3')
  for(const value of ['0','8','12.5','13']){await units().fill(value);assert.equal(await save().isDisabled(),true)}
  assert.equal(JSON.stringify(await state()),beforeInvalid)
  await units().fill('9');assert.equal(await save().isDisabled(),false)
  assert.equal(await modal().getByText('Setelah disimpan: sisa 0 titik dan 0 unit.',{exact:true}).count(),1)
  await runtime(app=>{app.setStaffContext();app.createOrder({id:'capacity-live',code:'LM-capacity-live',branchId:'sby1',createdAt:new Date().toISOString(),serviceIds:['cks'],addressId:'home',customerName:'Dewi Lestari',pickupSlot:`${app.dayLabel(app.dateKey(3))}, 10.00–12.00`,bags:1,returnMethod:'delivery',stage:0,pricing:'estimated',payment:'unpaid',estimate:[{label:'Cuci Kering Setrika',qty:5,unit:'kg',price:10000}],eta:''});app.setStaffContext({staffId:'nadia',branchId:'sby1'})})
  assert.equal(await save().isDisabled(),true,'live reservation raises minimum before save')
  await stops().fill('4');await units().fill('10')
  for(const [width,height] of [[1440,1000],[768,1024],[390,844],[1280,600]]){
    await page.setViewportSize({width,height});await bounds(`capacity-form-${width}`,'.ws-modal');const footer=await page.locator('.ws-modal-footer').boundingBox();await page.locator('.ws-modal-body').evaluate(element=>{element.scrollTop=element.scrollHeight});assert.equal((await page.locator('.ws-modal-footer').boundingBox()).y,footer.y);await page.locator('.ws-modal-body').evaluate(element=>{element.scrollTop=0});await shot(`capacity-form-${width}`)
  }
  await save().click();await noModal()
  let stored=await state(),saved=stored.slots.find(slot=>slot.id===fixture.near)
  assert.equal(saved.maxStops,4);assert.equal(saved.maxUnits,10)
  assert.equal(await work().locator(`[data-slot-id="${fixture.near}"]`).getAttribute('data-slot-status'),'full')
  assert.equal(stored.audit.find(event=>event.target===fixture.near&&event.action==='Memperbarui kapasitas').actor,'Nadia Rahma')
  await page.setViewportSize({width:1440,height:1000});await work().getByLabel('Tanggal jadwal',{exact:true}).fill(fixture.closedDay)
  await work().locator(`tr[data-slot-id="${fixture.closed}"]`).getByRole('button',{name:'Kelola slot',exact:true}).click()
  assert.equal(await modal().getByRole('progressbar',{name:'Unit terpakai',exact:true}).getAttribute('aria-valuenow'),'2','bed cover load is included')
  assert.equal(await modal().getByRole('button',{name:'LM-capacity-bed',exact:true}).count(),1)
  const beforeReopen=(await state()).orders
  const blocked=await runtime((app,id)=>{app.setStaffContext();let rejected=false;try{app.createOrder({id:'capacity-blocked',code:'LM-capacity-blocked',branchId:'sby1',createdAt:new Date().toISOString(),serviceIds:['cks'],addressId:'home',customerName:'Rina Pratiwi',pickupSlot:`${app.dayLabel(app.dateKey(2))}, 10.00–12.00`,bags:1,returnMethod:'delivery',stage:0,pricing:'estimated',payment:'unpaid',estimate:[{label:'Cuci Kering Setrika',qty:5,unit:'kg',price:10000}],eta:''})}catch(error){rejected=/Slot tidak lagi tersedia/.test(error.message)}app.setStaffContext({staffId:'nadia',branchId:'sby1'});return rejected},fixture.closed)
  assert.equal(blocked,true)
  await modal().getByRole('button',{name:'Buka slot',exact:true}).click();assert.deepEqual((await state()).orders,beforeReopen)
  assert.equal(await modal().getByText('Tersedia',{exact:true}).count(),1)
  await modal().getByRole('button',{name:'Tutup slot',exact:true}).click();assert.deepEqual((await state()).orders,beforeReopen)
  await shot('closed-slot-preserves-reservations')
  await modal().getByRole('button',{name:'LM-capacity-bed',exact:true}).click();await noModal();assert.equal(await page.locator('.ws-drawer').count(),1);await page.getByRole('button',{name:'Tutup detail',exact:true}).click()
  await page.reload({waitUntil:'networkidle'});await navigate();await work().getByLabel('Tanggal jadwal',{exact:true}).fill(fixture.nearDay);assert.equal(await work().locator(`[data-slot-id="${fixture.near}"]`).getAttribute('data-slot-status'),'full')
  await account('qa-capacity-reader');await navigate();await work().getByLabel('Tanggal jadwal',{exact:true}).fill(fixture.nearDay);await work().locator(`[data-slot-id="${fixture.near}"]`).click()
  assert.equal(await modal().getByRole('spinbutton').count(),0);assert.equal(await modal().getByRole('button',{name:'Simpan kapasitas',exact:true}).count(),0);assert.equal(await modal().getByRole('button',{name:'Tutup slot',exact:true}).count(),0)
  assert.equal((await modal().innerText()).includes('LM-capacity'),false)
  assert.equal((await modal().innerText()).includes('4 reservasi tercatat.'),true)
  await shot('read-only-capacity');await close()
  const rejected=await runtime(app=>{const before=localStorage.getItem('lm-prototype-v2'),s=JSON.parse(before);let denied=false;try{app.change('Nadia','sby1','Menutup slot','forged',{slots:s.slots.map(slot=>slot.branchId==='sby1'?{...slot,closed:true}:slot)})}catch(error){denied=/scheduling.update/.test(error.message)}return{denied,unchanged:before===localStorage.getItem('lm-prototype-v2')}})
  assert.deepEqual(rejected,{denied:true,unchanged:true})
  await account('qa-capacity-mixed');await navigate();await page.getByRole('combobox',{name:'Cabang aktif',exact:true}).selectOption('all');await work().getByLabel('Tanggal jadwal',{exact:true}).fill(fixture.nearDay)
  await work().locator(`[data-slot-id="${fixture.near}"]`).click();assert.equal(await modal().getByRole('spinbutton').count(),2);await close()
  await work().locator(`[data-slot-id="${fixture.other}"]`).click();assert.equal(await modal().getByRole('spinbutton').count(),0);await close()
  await shot('mixed-branch-permissions')
  await work().getByRole('textbox',{name:'Cari slot',exact:true}).fill('Surabaya Barat');assert.ok(await events().count()>0);assert.equal(await events().filter({hasText:'Surabaya Pusat'}).count(),0)
  await account('nadia');await navigate();await page.getByRole('combobox',{name:'Cabang aktif',exact:true}).selectOption('all');await work().getByRole('button',{name:'Hari ini',exact:true}).click()
  const expected=await runtime(app=>JSON.parse(localStorage.getItem('lm-prototype-v2')).slots.filter(slot=>slot.day>=app.dateKey()&&slot.day<app.dateKey(7)).length)
  assert.equal(await events().count(),expected)
  for(const [width,height] of [[1440,1000],[768,1024],[1280,600]]){await page.setViewportSize({width,height});await bounds(`all-branches-${width}`,'.schedule-calendar-scroll');await shot(`all-branches-${width}`)}
  const calendar=work().locator('.schedule-calendar-scroll'),header=work().locator('.schedule-calendar-day > header').first(),headerBefore=await header.boundingBox();await calendar.evaluate(element=>{element.scrollTop=200});assert.ok(Math.abs((await header.boundingBox()).y-headerBefore.y)<1,'calendar day headings remain pinned')
  await page.setViewportSize({width:1440,height:1000});await page.getByRole('combobox',{name:'Cabang aktif',exact:true}).selectOption('sby1')
  await page.clock.setSystemTime(new Date(`${fixture.nearDay}T08:29:00+07:00`));await page.clock.runFor(30000)
  await work().getByLabel('Tanggal jadwal',{exact:true}).fill(fixture.nearDay)
  assert.equal(await work().locator(`[data-slot-id="${fixture.near}"]`).getAttribute('data-slot-status'),'full')
  await page.clock.setSystemTime(new Date(`${fixture.nearDay}T08:30:00+07:00`));await page.clock.runFor(30000)
  assert.equal(await work().locator(`[data-slot-id="${fixture.near}"]`).getAttribute('data-slot-status'),'cutoff','cutoff takes precedence and refreshes without reload')
  assert.deepEqual(errors,[])
  results.push({flow:'week/day navigation, search/filter/sort, live capacity floors, saved limits, open/close preserving reservations, booking rejection, order detail, reload, read-only and mixed branch grants, cutoff refresh',browserErrors:errors})
  await writeFile('docs/research/asana-scheduling-verification.json',JSON.stringify(results,null,2));console.log('Schedule and capacity workspace verification passed:',JSON.stringify(results,null,2))
}catch(error){console.log((await page.locator('body').ariaSnapshot()).slice(0,17000));await shot('verification-failure');throw error}finally{await browser.close()}
