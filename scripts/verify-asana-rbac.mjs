import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const output=process.env.QA_OUTPUT||'docs/design-references/asana-rbac-qa'
await mkdir(output,{recursive:true})
const browser=await chromium.launch({headless:true,args:['--no-sandbox']})
const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})
const page=await context.newPage();page.setDefaultTimeout(12000)
const base=process.env.APP_URL||'http://localhost:5173'
const errors=[],checks=[],extractions=[]
page.on('pageerror',e=>errors.push(e.message))
const pass=text=>{checks.push(text);console.log(`PASS ${text}`)}
const snapshot=async name=>{
  await page.screenshot({path:`${output}/${name}.png`,fullPage:true})
  extractions.push({name,...await page.evaluate(()=>{
    const props=['fontFamily','fontSize','fontWeight','lineHeight','color','backgroundColor','padding','gap','width','height','borderRadius','border','display','position','overflow','transition']
    const selectors=['.ws-shell','.ws-sidebar','.ws-topbar','.ws-view-switch','.ws-column','.ws-task','.ws-drawer','.am-table','.am-module','.ws-filter-toolbar']
    return {viewport:{width:innerWidth,height:innerHeight},components:selectors.map(selector=>({selector,elements:[...document.querySelectorAll(selector)].slice(0,2).map(e=>({styles:Object.fromEntries(props.map(p=>[p,getComputedStyle(e)[p]])),html:e.outerHTML}))}))}
  })})
}
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('lm-prototype-v2')))
const runtime=async(fn,arg)=>page.evaluate(async({source,arg})=>{
  const url=performance.getEntriesByType('resource').filter(e=>/\/src\/prototype\.ts(?:\?|$)/.test(e.name)).at(-1)?.name??'/src/prototype.ts'
  const p=await import(url)
  return await(new Function('p','arg',`return (${source})(p,arg)`))(p,arg)
},{source:fn.toString(),arg})
const account=async id=>{await page.getByLabel('Pilih akun prototype').selectOption(id);await page.locator('.ws-main').waitFor()}
const fieldMode=async()=>{if(!await page.locator('.workspace-courier').count())await page.getByRole('button',{name:'Tugas lapangan',exact:true}).click()}
const nav=async name=>{
  if(!await page.locator('.ws-sidebar').isVisible())await page.getByRole('button',{name:'Buka navigasi',exact:true}).click()
  const button=page.getByRole('navigation',{name:'Navigasi workspace'}).getByRole('button',{name,exact:true,includeHidden:true})
  if(!await button.isVisible())await button.locator('xpath=ancestor::details[1]').locator('summary').click()
  await button.click()
}
const sheet=()=>page.locator('.workspace-dialog-layer [role=dialog]').last()
const closeSheet=async()=>{await sheet().getByRole('button',{name:'Tutup',exact:true}).first().click();await page.locator('.workspace-dialog-layer').waitFor({state:'detached'})}
const fits=async label=>{
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${label} document overflow`)
  assert.equal(await page.locator('.ws-main').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true,`${label} main overflow`)
}
async function createRole(name,permissions) {
  await nav('Role & permission');await page.getByRole('button',{name:'Buat role',exact:true}).click()
  await sheet().getByLabel('Nama role').fill(name)
  await sheet().getByLabel('Deskripsi',{exact:true}).fill('Role kustom untuk QA lintas cabang')
  for(const permission of permissions)await sheet().locator(`[data-permission="${permission}"]`).check()
  await snapshot(`role-editor-${name.replaceAll(' ','-')}`)
  await sheet().getByRole('button',{name:'Buat role',exact:true}).click();await page.locator('.workspace-dialog-layer').waitFor({state:'detached'})
  return (await state()).access.roles.find(r=>r.name===name).id
}
async function grantUser(userId,roleId,branchNames) {
  await nav('Penugasan akses');await page.getByRole('button',{name:'Berikan role',exact:true}).click()
  await sheet().getByLabel('Pengguna',{exact:true}).selectOption(userId)
  await sheet().getByLabel('Role',{exact:true}).selectOption(roleId)
  for(const name of branchNames)await sheet().locator('.am-branch-picker label').filter({has:page.getByText(name,{exact:true})}).getByRole('checkbox').check()
  await snapshot('assignment-preview')
  await sheet().getByRole('button',{name:'Berikan role',exact:true}).click();await page.locator('.workspace-dialog-layer').waitFor({state:'detached'})
}
try {
  await page.goto(`${base}/#owner`);await page.locator('.ws-main').waitFor()
  await runtime(p=>{p.setStaffContext(undefined);p.resetPrototype();p.setStaffContext({staffId:'nadia',branchId:'sby1'})})
  for(const width of [1440,768,390]) {
    await page.setViewportSize({width,height:width===390?844:900})
    for(const id of ['dina','bima','nadia','satria']) {
      await account(id)
      const names=await page.locator('.ws-sidebar .ws-nav-link').evaluateAll(elements=>elements.map(e=>e.getAttribute('aria-label')??e.textContent))
      for(const name of names.filter(name=>!name.includes('Sisi pelanggan'))) {await nav(name.trim());await fits(`${id}/${name}/${width}`)}
      await nav(id==='satria'?'Monitoring':'Beranda tim');await snapshot(`${id}-${width}`)
    }
    await account('andi');await fieldMode();await fits(`driver/${width}`);await snapshot(`driver-${width}`)
    await page.getByRole('navigation',{name:'Navigasi kurir'}).getByRole('button',{name:'Akun',exact:true}).click();await fits(`driver-account/${width}`)
    await account('nadia');await nav('Perjalanan pesanan');await snapshot(`board-${width}`)
    await page.getByRole('button',{name:'Filter',exact:true}).click();await fits(`filter/${width}`);await snapshot(`filter-${width}`)
    if(width===1440) {
      await sheet().getByLabel('Status').selectOption('care')
      await sheet().getByLabel('Layanan').selectOption('ckl')
      await sheet().getByRole('button',{name:'Lihat 1 hasil',exact:true}).click();await page.locator('.workspace-dialog-layer').waitFor({state:'detached'})
      assert.equal(await page.locator('button.ws-task').count(),1)
      assert.ok((await page.locator('button.ws-task').innerText()).includes('Cuci Kering Lipat'))
      await page.getByRole('button',{name:'Reset filter',exact:true}).click()
      assert.ok(await page.locator('button.ws-task').count()>1)
    } else await closeSheet()
    await page.getByRole('button',{name:/^Buka LM-/}).first().click();await snapshot(`detail-${width}`)
    await page.getByRole('button',{name:'Tutup detail',exact:true}).click()
  }
  pass('All accounts and authorized module screens fit 1440/768/390px; Asana shell, filters, board/list and driver mode work')
  await page.setViewportSize({width:1440,height:900});await account('nadia');await page.getByLabel('Cabang aktif',{exact:true}).selectOption('all')
  const workerRole=await createRole('Tim perawatan',['production.start','production.complete','qc.inspect','qc.rework','packing.confirm','labels.reprint'])
  const readerRole=await createRole('Baca pesanan',['orders.read'])
  const workerPermissions=(await state()).access.roles.find(r=>r.id===workerRole).permissions
  assert.ok(workerPermissions.includes('orders.read'));assert.ok(!workerPermissions.includes('invoices.read'))
  await nav('Pengguna');await page.getByRole('button',{name:'Tambah pengguna',exact:true}).click()
  await sheet().getByLabel('Nama lengkap',{exact:true}).fill('Ayu Operasional')
  await sheet().getByLabel('Email (opsional)',{exact:true}).fill('ayu@example.test')
  await sheet().getByRole('button',{name:'Buat pengguna',exact:true}).click();await page.locator('.workspace-dialog-layer').waitFor({state:'detached'})
  const userId=(await state()).access.users.find(u=>u.name==='Ayu Operasional').id
  await grantUser(userId,workerRole,['Surabaya Pusat'])
  await grantUser(userId,readerRole,['Surabaya Barat'])
  for(const width of [768,390]) {
    await page.setViewportSize({width,height:900})
    await nav('Pengguna');await snapshot(`users-${width}`)
    await nav('Role & permission');await page.getByRole('button',{name:'Buat role',exact:true}).click();await snapshot(`role-editor-${width}`);await fits(`role-editor/${width}`);await closeSheet()
    await nav('Penugasan akses');await page.getByRole('button',{name:'Berikan role',exact:true}).click();await snapshot(`assignment-editor-${width}`);await fits(`assignment-editor/${width}`);await closeSheet()
  }
  await page.setViewportSize({width:1440,height:900})
  await nav('Izin efektif');await page.locator('.am-form-pair').getByLabel('Pengguna',{exact:true}).selectOption(userId);await page.locator('.am-form-pair').getByLabel('Cabang',{exact:true}).selectOption('sby1');await snapshot('effective-worker')
  assert.ok((await page.locator('.am-effective').innerText()).includes('Tim perawatan'))
  await account(userId);await nav('Produksi & QC')
  assert.equal(await page.locator('.ws-sidebar').getByRole('button',{name:'Pembayaran & rekonsiliasi',exact:true}).count(),0)
  await page.getByLabel('Cabang aktif',{exact:true}).selectOption('sby2')
  assert.equal(await page.locator('.ws-sidebar').getByRole('button',{name:'Produksi & QC',exact:true}).count(),0)
  await nav('Perjalanan pesanan');await snapshot('custom-user-west-reader')
  assert.equal((await page.locator('.ws-main').innerText()).includes('Rp'),false)
  await page.getByLabel('Cabang aktif',{exact:true}).selectOption('sby1');await nav('Produksi & QC')
  pass('UI creates custom roles/user, pairs different roles with separate branches, shows effective provenance and hides financial access')
  // Fresh customer order and pickup fixture through guarded commands; custom user performs real UI production/QC.
  const fixture=await runtime(async p=>{
    const auth=await import('/src/auth.ts');p.setStaffContext(undefined);auth.loginDemo()
    const saved=JSON.parse(localStorage.getItem('lm-prototype-v2'))
    const slot=saved.slots.find(s=>s.branchId==='sby1'&&s.day===p.dateKey(2)&&s.start===16)
    const address={id:'qa-address',label:'Rumah',line:'Jalan QA Surabaya',contact:'Rina 081234567890',note:'Pagar merah',recipientName:'Rina QA',recipientPhone:'081234567890'}
    const order={id:'rbac-browser-order',code:'LM-RBAC-QA',branchId:'sby1',customerName:'Rina QA',createdAt:new Date().toISOString(),serviceIds:['cks'],bags:2,addressId:address.id,addressSnapshot:address,returnAddressSnapshot:address,pickupSlot:`${p.dayLabel(slot.day)}, ${slot.label}`,returnMethod:'delivery',stage:0,pricing:'estimated',payment:'unpaid',estimate:[{label:'Cuci Kering Setrika',qty:5,unit:'kg',price:10000}],eta:''}
    p.createOrder(order);p.setStaffContext({staffId:'dina',branchId:'sby1'});p.saveBatch({id:'rbac-pickup',branchId:'sby1',slotId:slot.id,courier:'andi',vehicle:'Motor',orderIds:[order.id],locked:false,departed:false});p.lockBatch('rbac-pickup');p.setStaffContext({staffId:'andi',branchId:'sby1'});p.departBatch('rbac-pickup');p.startCourierVisit(order.id);p.completeCourierPickup(order.id,{bags:2,recipient:'Rina QA',proof:'pickup.jpg'});p.setStaffContext({staffId:'bima',branchId:'sby1'});p.receiveAtBranch(order.id,2)
    const bill=await import('/src/orderBilling.ts');const current=JSON.parse(localStorage.getItem('lm-prototype-v2')).orders.find(o=>o.id===order.id);p.updateOrder(bill.finalizeInspection(current,current.estimate,'Baik','inspection.jpg'),'Staf')
    return {id:order.id,code:order.code,slotId:slot.id}
  })
  await runtime((p,arg)=>p.setStaffContext({staffId:arg,branchId:'sby1'}),userId)
  await page.getByLabel('Cari pesanan, pelanggan atau label').fill(fixture.code)
  let task=page.locator('.pd-production-task').filter({hasText:fixture.code})
  await task.getByRole('button',{name:'Mulai kerjakan',exact:true}).click();await task.getByRole('button',{name:'Selesai, lanjut QC',exact:true}).click();await task.getByRole('button',{name:'Periksa & kemas',exact:true}).click()
  await sheet().getByLabel('Jumlah paket akhir (seluruh pesanan)',{exact:true}).fill('3');await sheet().getByLabel('Lokasi penyimpanan',{exact:true}).fill('Rak RBAC A2')
  await sheet().getByRole('button',{name:'Lulus QC & kemas',exact:true}).click();await page.locator('.workspace-dialog-layer').waitFor({state:'detached'})
  let order=(await state()).orders.find(o=>o.id===fixture.id)
  assert.equal(order.stage,6);assert.equal(order.payment,'unpaid');assert.equal(order.jobs[0].qc.by,'Ayu Operasional');await snapshot('custom-worker-packed')
  await nav('Perjalanan pesanan');await page.getByLabel('Cari pesanan, pelanggan atau label').fill(fixture.code);await page.getByRole('button',{name:`Buka ${fixture.code}`,exact:true}).click()
  assert.equal((await page.locator('.ws-drawer').innerText()).includes('Rp'),false)
  assert.equal((await page.locator('.ws-drawer').innerText()).includes('Tagihan final'),false)
  await page.getByRole('button',{name:'Tutup detail',exact:true}).click()
  pass('Custom user works and performs own QC, packs while unpaid, with no invoice nominal access')
  // Guarded payment fixture only, dispatch/driver actions remain normal workflow.
  await account('nadia')
  await runtime(async(p,arg)=>{
    p.setStaffContext(undefined)
    const current=JSON.parse(localStorage.getItem('lm-prototype-v2')).orders.find(o=>o.id===arg.id)
    const pending=p.startPrototypePayment(arg.id,current.invoice.total,'qris');p.resolvePrototypePayment(arg.id,pending.checkout.id,'succeeded')
    p.setStaffContext({staffId:'dina',branchId:'sby1'});p.scheduleBranchDelivery(arg.id,arg.slotId);p.saveBatch({id:'rbac-delivery',branchId:'sby1',slotId:arg.slotId,courier:'andi',vehicle:'Motor',orderIds:[arg.id],locked:false,departed:false});p.lockBatch('rbac-delivery');p.releaseForDelivery(arg.id,3);p.setStaffContext({staffId:'nadia',branchId:'sby1'})
  },fixture)
  await account('andi');await fieldMode();await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Mulai perjalanan',exact:true}).click();await page.getByRole('button',{name:'Mulai pengantaran',exact:true}).click()
  await snapshot('driver-active-custom-order')
  await sheet().getByRole('button',{name:'Kunjungan gagal / ada kendala',exact:true}).click()
  await sheet().getByLabel('Alasan kunjungan gagal',{exact:true}).fill('Penerima tidak berada di lokasi')
  await sheet().getByRole('button',{name:'Catat kunjungan gagal',exact:true}).click();await page.locator('.workspace-dialog-layer').waitFor({state:'detached'})
  assert.equal((await state()).orders.find(o=>o.id===fixture.id).custody.holder,'courier')
  await snapshot('failed-driver-custody')
  await account('nadia');await page.setViewportSize({width:1440,height:900});await nav('Perjalanan pesanan')
  await page.getByLabel('Cari pesanan, pelanggan atau label').fill(fixture.code)
  await page.getByRole('button',{name:`Buka ${fixture.code}`,exact:true}).click()
  await page.locator('.ws-drawer').getByRole('button',{name:'Terima kembali di cabang',exact:true}).click()
  assert.equal((await state()).orders.find(o=>o.id===fixture.id).custody.holder,'branch')
  await page.getByRole('button',{name:'Tutup detail',exact:true}).click()
  await nav('Rute & pengantaran')
  await page.getByRole('group',{name:'Tampilan rute dan pengantaran',exact:true}).getByRole('button',{name:'Jadwal pengantaran',exact:true}).click()
  await page.locator('tr[data-delivery-id]').filter({hasText:fixture.code}).getByRole('button',{name:'Atur pengantaran ulang',exact:true}).click()
  await sheet().getByLabel('Jadwal pengantaran').selectOption(fixture.slotId)
  await sheet().getByRole('button',{name:'Simpan jadwal antar',exact:true}).click();await page.locator('.workspace-dialog-layer').waitFor({state:'detached'})
  await page.getByRole('button',{name:'Rute baru',exact:true}).click()
  await sheet().getByLabel('Jadwal rute').selectOption(fixture.slotId)
  await sheet().getByLabel('Driver').selectOption('andi')
  await sheet().getByRole('checkbox',{name:new RegExp(fixture.code)}).check()
  await sheet().getByRole('button',{name:'Simpan draft rute',exact:true}).click();await page.locator('.workspace-dialog-layer').waitFor({state:'detached'})
  const createdRoute=await page.evaluate(()=>JSON.parse(localStorage.getItem('lm-prototype-v2')).batches.at(-1).id)
  await page.getByRole('button',{name:`Buka rute ${createdRoute}`,exact:true}).click()
  await page.getByRole('button',{name:'Kunci & tugaskan',exact:true}).click()
  await page.getByRole('button',{name:'Serahkan paket',exact:true}).click()
  await page.locator('.ws-drawer').getByRole('button',{name:'Serahkan paket ke kurir',exact:true}).click()
  await page.getByRole('button',{name:'Tutup detail',exact:true}).click()
  await account('andi');await fieldMode();await page.setViewportSize({width:390,height:844})
  await page.getByRole('button',{name:'Mulai perjalanan',exact:true}).click();await page.getByRole('button',{name:'Mulai pengantaran',exact:true}).click()
  await sheet().getByLabel('Nama penerima',{exact:true}).fill('Rina QA');await sheet().getByLabel('Bukti serah terima: referensi',{exact:true}).fill('delivery.jpg');await sheet().getByRole('button',{name:'Konfirmasi paket diterima',exact:true}).click();await page.locator('.workspace-dialog-layer').waitFor({state:'detached'})
  assert.equal((await state()).orders.find(o=>o.id===fixture.id).stage,9)
  await page.reload();assert.equal((await state()).orders.find(o=>o.id===fixture.id).stage,9)
  pass('RBAC-aware route, paid release, assigned driver delivery and persisted completed custody still fulfill end-to-end workflow')
  await account('nadia');await page.setViewportSize({width:1440,height:900})
  const split=await runtime(p=>{
    p.setStaffContext({staffId:'nadia',branchId:'sby1'})
    for(const [id,name,permissions] of [['qa-qc','Pemeriksa QA',['qc.inspect']],['qa-packer','Pengemas QA',['packing.confirm']]]) {
      p.saveAccessUser({id,name,active:true});p.saveAccessRole({id:`role-${id}`,name,description:'Pemisahan QC/pengemasan',active:true,permissions});p.saveRoleAssignment({id:`grant-${id}`,userId:id,roleId:`role-${id}`,branchIds:['sby1'],active:true,createdAt:'',updatedAt:''})
    }
    const saved=JSON.parse(localStorage.getItem('lm-prototype-v2'))
    const order=saved.orders.find(o=>o.demoCondition==='care-paid')
    const job=order.jobs.find(j=>j.status==='working');p.moveProductionJob(order.id,job.serviceId,'qc')
    return {id:order.id,code:order.code}
  })
  await account('qa-qc');await nav('Produksi & QC');await page.getByLabel('Cari pesanan, pelanggan atau label').fill(split.code)
  await page.locator('.pd-production-task').getByRole('button',{name:'Periksa QC',exact:true}).click()
  assert.equal(await sheet().getByLabel('Jumlah paket akhir (seluruh pesanan)',{exact:true}).count(),0)
  await sheet().getByRole('button',{name:'Simpan QC lulus',exact:true}).click();await page.locator('.workspace-dialog-layer').waitFor({state:'detached'})
  assert.equal((await state()).orders.find(o=>o.id===split.id).stage,5)
  await account('qa-packer');await nav('Produksi & QC');await page.getByLabel('Cari pesanan, pelanggan atau label').fill(split.code)
  await page.locator('.pd-production-task').getByRole('button',{name:'Kemas layanan',exact:true}).click()
  assert.equal(await sheet().getByRole('group',{name:'Hasil pemeriksaan QC'}).count(),0)
  await sheet().getByLabel('Jumlah paket akhir (seluruh pesanan)',{exact:true}).fill('2');await sheet().getByLabel('Lokasi penyimpanan',{exact:true}).fill('Rak split-QC')
  await sheet().getByRole('button',{name:'Kemas layanan',exact:true}).click();await page.locator('.workspace-dialog-layer').waitFor({state:'detached'})
  order=(await state()).orders.find(o=>o.id===split.id);assert.equal(order.stage,6);assert.equal(order.jobs[0].qc.by,'Pemeriksa QA')
  await snapshot('separate-qc-packer')
  pass('QC-only staff record a pass; packing-only staff finish using existing QC without receiving QC authority')
  await page.setViewportSize({width:1440,height:900});await account('nadia');await page.getByLabel('Cabang aktif',{exact:true}).selectOption('all')
  await nav('Role & permission');await page.getByLabel('Cari nama atau deskripsi role').fill('Tim perawatan');await page.getByRole('button',{name:'Kelola role',exact:true}).click();await sheet().getByLabel('Nama role').fill('Tim serba bisa');await sheet().getByRole('button',{name:'Simpan role',exact:true}).click();await page.locator('.workspace-dialog-layer').waitFor({state:'detached'})
  await account(userId);await nav('Produksi & QC');assert.equal(await page.locator('.pd-production').count(),1)
  // In a second real same-origin tab revoke the primary grant; first tab must update immediately.
  const other=await context.newPage();await other.goto(`${base}/#owner`);await other.locator('.ws-main').waitFor()
  await other.evaluate(async ({uid,rid})=>{const url=performance.getEntriesByType('resource').filter(e=>/\/src\/prototype\.ts(?:\?|$)/.test(e.name)).at(-1)?.name??'/src/prototype.ts';const p=await import(url);p.setStaffContext({staffId:'nadia',branchId:'sby1'});const a=p.getAccessState();p.revokeRoleAssignment(a.assignments.find(g=>g.userId===uid&&g.roleId===rid).id)},{uid:userId,rid:workerRole})
  await page.waitForFunction(()=>!document.querySelector('.pd-production'))
  assert.equal(await page.locator('.ws-sidebar').getByRole('button',{name:'Produksi & QC',exact:true}).count(),0)
  assert.equal((await state()).orders.find(o=>o.id===fixture.id).stage,9)
  await other.close();await snapshot('revocation-live')
  await page.reload();await page.locator('.ws-main').waitFor();assert.equal(await page.getByLabel('Pilih akun prototype').inputValue(),userId);assert.equal(await page.locator('.ws-sidebar').getByRole('button',{name:'Produksi & QC',exact:true}).count(),0)
  pass('Role rename preserves permissions; cross-tab revocation removes menus/actions immediately without deleting workflow history')
  await account('nadia');await page.getByLabel('Cabang aktif',{exact:true}).selectOption('all');await nav('Penugasan akses');await page.getByLabel('Cari pengguna atau role penugasan').fill('Ayu Operasional');await snapshot('revoked-assignment-history')
  await page.getByLabel('Cabang aktif',{exact:true}).selectOption('sby1')
  const recovery=await runtime(p=>{
    p.setStaffContext({staffId:'nadia',branchId:'sby1'})
    const saved=JSON.parse(localStorage.getItem('lm-prototype-v2')),o=saved.orders.find(o=>o.demoCondition==='ready-awaiting-branch')
    const slot=saved.slots.find(s=>s.branchId==='sby1'&&s.day===p.dateKey(3)&&s.start===16)
    p.scheduleBranchDelivery(o.id,slot.id);p.saveBatch({id:'qa-recovery-delivery',branchId:'sby1',slotId:slot.id,courier:'andi',vehicle:'Motor',orderIds:[o.id],locked:false,departed:false});p.lockBatch('qa-recovery-delivery');p.releaseForDelivery(o.id,o.packageCount)
    p.setStaffContext({staffId:'andi',branchId:'sby1'});p.departBatch('qa-recovery-delivery');p.startCourierVisit(o.id)
    p.setStaffContext({staffId:'nadia',branchId:'sby1'});p.revokeRoleAssignment('legacy-andi-builtin-courier')
    return {id:o.id,code:o.code,readyAt:o.readyAt}
  })
  await nav('Perjalanan pesanan');await page.getByLabel('Cari pesanan, pelanggan atau label').fill(recovery.code);await page.getByRole('button',{name:`Buka ${recovery.code}`,exact:true}).click()
  assert.equal(await page.locator('.ws-drawer').getByRole('button',{name:'Terima pengembalian dari rute berjalan',exact:true}).isDisabled(),true)
  await page.locator('.ws-drawer').getByLabel('Alasan pengembalian dari rute berjalan',{exact:true}).fill('Driver kehilangan akses, seluruh paket benar-benar tiba kembali')
  await snapshot('running-route-recovery')
  await page.locator('.ws-drawer').getByRole('button',{name:'Terima pengembalian dari rute berjalan',exact:true}).click()
  let returned=(await state()).orders.find(o=>o.id===recovery.id)
  assert.equal(returned.stage,6);assert.equal(returned.custody.holder,'branch');assert.equal(returned.delivery.status,'failed');assert.equal(returned.readyAt,recovery.readyAt);assert.equal(returned.handedOverAt,undefined)
  await page.getByRole('button',{name:'Tutup detail',exact:true}).click()
  const interrupted=await runtime(p=>{
    p.setStaffContext({staffId:'nadia',branchId:'sby1'})
    const grant=p.getAccessState().assignments.find(a=>a.id==='legacy-andi-builtin-courier');p.saveRoleAssignment({...grant,active:true})
    const saved=JSON.parse(localStorage.getItem('lm-prototype-v2')),slot=saved.slots.find(s=>s.branchId==='sby1'&&s.day===p.dateKey(3)&&s.start===16),next=saved.slots.find(s=>s.branchId==='sby1'&&s.day===p.dateKey(4)&&s.start===16)
    const original=saved.orders.find(o=>o.id==='rbac-browser-order'),id='qa-interrupted-pickup',code='LM-INTERRUPTED-QA'
    p.setStaffContext(undefined);p.createOrder({id,code,branchId:'sby1',customerName:'Rina QA',createdAt:new Date().toISOString(),serviceIds:['cks'],bags:2,addressId:original.addressId,addressSnapshot:original.addressSnapshot,pickupSlot:`${p.dayLabel(slot.day)}, ${slot.label}`,returnMethod:'branch',stage:0,pricing:'estimated',payment:'unpaid',estimate:original.estimate,eta:''})
    p.setStaffContext({staffId:'nadia',branchId:'sby1'});p.saveBatch({id:'qa-interrupted-route',branchId:'sby1',slotId:slot.id,courier:'andi',vehicle:'Motor',orderIds:[id],locked:false,departed:false});p.lockBatch('qa-interrupted-route');p.setStaffContext({staffId:'andi',branchId:'sby1'});p.departBatch('qa-interrupted-route');p.startCourierVisit(id);p.setStaffContext({staffId:'nadia',branchId:'sby1'});p.revokeRoleAssignment('legacy-andi-builtin-courier')
    return {id,code,nextSlot:next.id}
  })
  await page.getByLabel('Cari pesanan, pelanggan atau label').fill(interrupted.code);await page.getByRole('button',{name:`Buka ${interrupted.code}`,exact:true}).click()
  await page.locator('.ws-drawer').getByLabel('Jadwal jemput pengganti').selectOption(interrupted.nextSlot)
  await page.locator('.ws-drawer').getByLabel('Alasan penghentian kunjungan',{exact:true}).fill('Driver kehilangan akses, kantong masih pada pelanggan')
  await page.locator('.ws-drawer').getByRole('button',{name:'Atur ulang & lepaskan kunjungan lama',exact:true}).click()
  returned=(await state()).orders.find(o=>o.id===interrupted.id)
  assert.equal(returned.stage,0);assert.equal(returned.custody.holder,'customer');assert.equal(returned.assignedCourier,undefined);assert.equal(returned.pickupProof,undefined)
  await snapshot('interrupted-pickup-recovery');await page.getByRole('button',{name:'Tutup detail',exact:true}).click()
  pass('After driver revocation, branch receives actual returned packages or reschedules an uncollected pickup without forging handovers or resetting deadlines')
  assert.deepEqual(errors,[])
  // Delay text writes: Vite watches research artifacts and otherwise reloads during QA.
  await writeFile(`${output}/report.json`,JSON.stringify({checks,errors},null,2))
  await writeFile(`${output}/computed-components.json`,JSON.stringify(extractions,null,2))
} catch(error) {await page.screenshot({path:`${output}/failure.png`});console.log('FAILURE VIEW',await page.locator('body').innerText());throw error}
finally{await browser.close()}
