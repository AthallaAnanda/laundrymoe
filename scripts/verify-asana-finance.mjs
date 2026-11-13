import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox']})
const page=await browser.newPage({viewport:{width:1440,height:1000}})
page.setDefaultTimeout(10000)
const base=process.env.BASE_URL||'http://localhost:5173',results=[],errors=[]
page.on('pageerror',error=>errors.push(error.message))
const work=()=>page.locator('.ws-finance-workspace'),rows=()=>work().locator('tr[data-finance-id]'),modal=()=>page.locator('.ws-modal').last()
const tabs=()=>page.getByRole('group',{name:'Tampilan pembayaran dan rekonsiliasi',exact:true})
const quick=()=>page.getByRole('group',{name:'Antrean keuangan',exact:true})
const noModal=()=>page.locator('.ws-modal-layer').waitFor({state:'detached'}),noPopup=()=>page.locator('.ws-popover-layer').waitFor({state:'detached'})
const shot=name=>page.screenshot({path:`docs/design-references/asana-finance/${name}.png`,animations:'disabled'})
const account=id=>page.getByRole('combobox',{name:'Pilih akun prototype',exact:true}).selectOption(id)
const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('lm-prototype-v2')))
const order=id=>page.evaluate(id=>JSON.parse(localStorage.getItem('lm-prototype-v2')).orders.find(order=>order.id===id),id)
async function navigate(){const nav=page.getByRole('navigation',{name:'Navigasi workspace',exact:true});if(!await nav.isVisible())await page.getByRole('button',{name:'Buka navigasi',exact:true}).click();const target=nav.getByRole('button',{name:'Pembayaran & rekonsiliasi',exact:true});if(!await target.isVisible())await nav.getByRole('button',{name:'Layanan & keuangan',exact:true}).click();await target.click();await page.waitForFunction(()=>!document.querySelector('.ws-body').inert)}
async function runtime(fn,arg){return page.evaluate(async({source,arg})=>{const url=performance.getEntriesByType('resource').filter(item=>/\/src\/prototype\.ts(?:\?|$)/.test(item.name)).at(-1).name;const app=await import(url);return await(new Function('app','arg',`return (${source})(app,arg)`))(app,arg)},{source:fn.toString(),arg})}
async function bounds(label,selector){const target=page.locator(selector).last();await target.evaluate(element=>Promise.all(element.getAnimations().map(animation=>animation.finished)));const data=await target.evaluate(element=>{const r=element.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,viewportWidth:innerWidth,viewportHeight:innerHeight,pageOverflow:document.documentElement.scrollWidth>innerWidth}});assert.ok(data.x>=0&&data.y>=0&&data.x+data.width<=data.viewportWidth+1&&data.y+data.height<=data.viewportHeight+1,`${label}: ${JSON.stringify(data)}`);assert.equal(data.pageOverflow,false);results.push({label,...data})}
async function close(){await page.keyboard.press('Escape');await noModal()}
async function openRow(id){await work().locator(`tr[data-finance-id="${id}"]`).locator('.finance-identity').click()}
try{
  await page.goto(`${base}/#owner`,{waitUntil:'networkidle'});await navigate()
  const fixture=await runtime(async app=>{
    const current=()=>JSON.parse(localStorage.getItem('lm-prototype-v2'))
    app.setStaffContext();app.resetPrototype()
    app.setStaffContext({staffId:'nadia',branchId:'sby1'})
    const unpaid=current().orders.filter(order=>order.pricing==='finalized'&&order.payment==='unpaid'&&order.branchId==='sby1'&&!order.cancelled),paid=current().orders.find(order=>order.pricing==='finalized'&&order.payment==='paid'&&order.branchId==='sby1'&&!order.cancelled),pending=current().orders.find(order=>order.payment==='pending')
    app.recordOrderReconciliation(paid.id,{reference:'POS-SEED-MATCH',amount:paid.invoice.total,invoiceId:paid.invoice.id,invoiceTotal:paid.invoice.total})
    app.recordOrderReconciliation(unpaid[0].id,{reference:'POS-SEED-DIFF',amount:unpaid[0].invoice.total-1000,invoiceId:unpaid[0].invoice.id,invoiceTotal:unpaid[0].invoice.total})
    app.updateOrder({...pending,posReference:'POS-LEGACY-REF',reconciliation:'matched'},'Staf','Menyiapkan catatan lama QA')
    for(const [id,name,permissions] of [['qa-payment-reader','Pemantau Pembayaran',['payments.read']],['qa-invoice-reader','Pemantau Invoice',['invoices.read']],['qa-reconcile-reader','Pemantau Pencocokan',['reconciliation.read']],['qa-reconcile-editor','Petugas Pencocokan',['reconciliation.update']]]){
      app.saveAccessUser({id,name,active:true});app.saveAccessRole({id:`${id}-role`,name,description:'Isolated finance QA',active:true,permissions});app.saveRoleAssignment({id:`${id}-grant`,userId:id,roleId:`${id}-role`,branchIds:['sby1'],active:true,createdAt:'',updatedAt:''})
    }
    app.saveAccessUser({id:'qa-finance-worker',name:'Pekerja Finance QA',active:true});app.saveAccessRole({id:'qa-finance-worker-role',name:'Fixture Finance QA',description:'Create a real invoice through the workflow',active:true,permissions:['visits.execute','inspection.finalize']});app.saveRoleAssignment({id:'qa-finance-worker-grant',userId:'qa-finance-worker',roleId:'qa-finance-worker-role',branchIds:['sby2'],active:true,createdAt:'',updatedAt:''})
    const auth=await import(performance.getEntriesByType('resource').find(item=>item.name.includes('/src/auth.ts')).name);auth.loginDemo();app.setStaffContext()
    const remote='qa-finance-west',slotId=`sby2-${app.dateKey(1)}-16`
    app.createOrder({id:remote,code:'LM-FINANCE-WEST',branchId:'sby2',createdAt:new Date().toISOString(),serviceIds:['cks'],addressId:'home',customerName:'Dewi Lestari',pickupSlot:`${app.dayLabel(app.dateKey(1))}, 16.00–18.00`,bags:2,returnMethod:'delivery',stage:0,pricing:'estimated',payment:'unpaid',estimate:[{label:'Cuci Kering Setrika',qty:5,unit:'kg',price:10000}],eta:''})
    app.setStaffContext({staffId:'nadia',branchId:'sby2'});app.saveBatch({id:'QA-FINANCE-ROUTE',branchId:'sby2',slotId,courier:'qa-finance-worker',vehicle:'Motor QA',orderIds:[remote],locked:false,departed:false});app.lockBatch('QA-FINANCE-ROUTE')
    app.setStaffContext({staffId:'qa-finance-worker',branchId:'sby2'});app.departBatch('QA-FINANCE-ROUTE');app.startCourierVisit(remote);app.completeCourierPickup(remote,{bags:2,recipient:'Dewi',proof:'PICKUP-FINANCE'});app.handoverRouteAtBranch('QA-FINANCE-ROUTE',{recipientName:'Petugas Barat',proof:'BRANCH-FINANCE',items:[{orderId:remote,count:2}]})
    const billing=await import('/src/orderBilling.ts'),remoteOrder=current().orders.find(order=>order.id===remote)
    app.updateOrder(billing.finalizeInspection(remoteOrder,remoteOrder.estimate,'Kondisi baik','INSPECTION-FINANCE'),'Staf','Finalisasi invoice QA')
    app.setStaffContext({staffId:'nadia',branchId:'all'});const remoteFinal=current().orders.find(order=>order.id===remote);app.recordOrderReconciliation(remote,{reference:'POS-WEST-PRIVATE',amount:remoteFinal.invoice.total-2000,invoiceId:remoteFinal.invoice.id,invoiceTotal:remoteFinal.invoice.total})
    app.saveAccessUser({id:'qa-finance-mixed',name:'Keuangan Lintas Cabang',active:true});app.saveAccessRole({id:'qa-finance-mixed-full',name:'Keuangan QA Pusat',description:'Full finance in one branch',active:true,permissions:['invoices.read','payments.read','reconciliation.update','orders.read']});app.saveAccessRole({id:'qa-finance-mixed-limited',name:'Keuangan QA Barat',description:'No invoice amount access',active:true,permissions:['payments.read','reconciliation.read']});app.saveRoleAssignment({id:'qa-finance-mixed-grant-one',userId:'qa-finance-mixed',roleId:'qa-finance-mixed-full',branchIds:['sby1'],active:true,createdAt:'',updatedAt:''});app.saveRoleAssignment({id:'qa-finance-mixed-grant-two',userId:'qa-finance-mixed',roleId:'qa-finance-mixed-limited',branchIds:['sby2'],active:true,createdAt:'',updatedAt:''})
    app.setStaffContext({staffId:'nadia',branchId:'sby1'})
    return {target:unpaid[1].id,second:unpaid[2].id,targetCode:unpaid[1].code,targetInvoice:unpaid[1].invoice.number,targetTotal:unpaid[1].invoice.total,secondTotal:unpaid[2].invoice.total,paid:paid.id,receipt:paid.paidVia.receiptNo,pending:pending.id,legacy:pending.id,remote,remoteTotal:remoteFinal.invoice.total}
  })
  assert.equal(await rows().count(),14)
  for(const label of ['Pembayaran','Invoice','Rekonsiliasi']){
    await tabs().getByRole('button',{name:label,exact:true}).click()
    for(const [width,height] of [[1440,1000],[1024,768],[768,1024],[1280,600]]){
      await page.setViewportSize({width,height});await bounds(`${label}-${width}`,'.ws-project-list-scroll');await shot(`${label}-${width}`)
      const cell=work().locator('thead th').first(),before=await cell.boundingBox();await work().locator('.ws-project-list-scroll').evaluate(element=>{element.scrollLeft=400});assert.ok(Math.abs((await cell.boundingBox()).x-before.x)<1);await work().locator('.ws-project-list-scroll').evaluate(element=>{element.scrollLeft=0})
    }
  }
  await page.setViewportSize({width:1440,height:1000})
  await quick().getByRole('button',{name:'Selisih',exact:true}).click();assert.equal(await rows().count(),1);await shot('discrepancy-queue')
  await quick().getByRole('button',{name:/^Semua/}).click()
  const beforeCollapse=await rows().count();await work().locator('.ws-list-group-heading button').first().click();assert.ok(await rows().count()<beforeCollapse);await work().locator('.ws-list-group-heading button').first().click()
  await page.keyboard.press('/');assert.equal(await work().getByRole('textbox',{name:'Cari invoice atau transaksi',exact:true}).evaluate(element=>element===document.activeElement),true)
  await work().getByRole('textbox',{name:'Cari invoice atau transaksi',exact:true}).fill(fixture.targetInvoice);assert.equal(await rows().count(),1)
  await work().getByRole('textbox',{name:'Cari invoice atau transaksi',exact:true}).fill('NOT-A-FINANCIAL-RECORD');assert.equal(await work().getByRole('heading',{name:'Tidak ada catatan yang cocok',exact:true}).count(),1)
  await work().getByRole('button',{name:'Reset filter',exact:true}).last().click()
  await openRow(fixture.target)
  const save=()=>modal().getByRole('button',{name:'Simpan pencocokan',exact:true}),reference=()=>modal().getByRole('textbox',{name:'Referensi transaksi',exact:true}),amount=()=>modal().getByRole('spinbutton',{name:'Nominal sumber (Rp)',exact:true})
  assert.equal(await amount().inputValue(),'','source amount is not invented from invoice')
  assert.equal(await save().isDisabled(),true)
  await reference().fill('POS-UI-MATCH')
  for(const value of ['0','-1','1.5','9007199254740992']){await amount().fill(value);assert.equal(await save().isDisabled(),true)}
  await amount().fill(String(fixture.targetTotal));assert.equal(await modal().getByRole('status').innerText(),'Nominal cocok dengan invoice.')
  await reference().fill('POS-SEED-MATCH');assert.equal(await save().isDisabled(),true)
  await reference().fill('POS-UI-MATCH')
  const protectedBefore=await order(fixture.target)
  for(const [width,height] of [[1440,1000],[768,1024],[390,844],[1280,600]]){
    await page.setViewportSize({width,height});await bounds(`reconcile-form-${width}`,'.ws-modal');const footer=await page.locator('.ws-modal-footer').boundingBox();await page.locator('.ws-modal-body').evaluate(element=>{element.scrollTop=element.scrollHeight});assert.equal((await page.locator('.ws-modal-footer').boundingBox()).y,footer.y);await page.locator('.ws-modal-body').evaluate(element=>{element.scrollTop=0});await shot(`reconcile-form-${width}`)
  }
  await save().click();await noModal()
  const protectedAfter=await order(fixture.target)
  for(const key of ['payment','invoice','checkout','paidVia','paidAt','readyAt','deliveryPaymentDeadline','deliveryEligibilityLost','stage','custody'])assert.deepEqual(protectedAfter[key],protectedBefore[key],key)
  assert.equal(protectedAfter.reconciliation,'matched');assert.equal(protectedAfter.reconciliationRecord.amount,fixture.targetTotal);assert.equal(protectedAfter.reconciliationRecord.by,'Nadia Rahma')
  await page.setViewportSize({width:1440,height:1000});await openRow(fixture.second);await reference().fill('POS-UI-DIFF');await amount().fill(String(fixture.secondTotal+1000));assert.ok((await modal().getByRole('status').innerText()).includes('lebih besar'));await save().click();await noModal();assert.equal((await order(fixture.second)).payment,'unpaid');assert.equal((await order(fixture.second)).reconciliation,'discrepancy')
  await page.reload({waitUntil:'networkidle'});await navigate();await tabs().getByRole('button',{name:'Rekonsiliasi',exact:true}).click();await openRow(fixture.second);assert.equal(await amount().inputValue(),String(fixture.secondTotal+1000));assert.ok((await modal().innerText()).includes('POS-UI-DIFF'));await shot('saved-discrepancy-after-reload')
  await amount().fill(String(fixture.secondTotal));await save().click();await noModal();assert.equal((await order(fixture.second)).reconciliation,'matched');assert.equal((await order(fixture.second)).payment,'unpaid')
  await openRow(fixture.legacy);assert.equal(await amount().inputValue(),'');assert.ok((await modal().innerText()).includes('Catatan lama menyimpan status dan referensi'));await shot('legacy-reconciliation');await close()
  await tabs().getByRole('button',{name:'Pembayaran',exact:true}).click();await quick().getByRole('button',{name:'Pending',exact:true}).click();assert.equal(await rows().count(),2)
  await openRow(fixture.pending);assert.ok((await modal().innerText()).includes('Pending'));await shot('pending-payment-detail');await close()
  await work().getByRole('button',{name:'Reset filter',exact:true}).click()
  await work().getByRole('textbox',{name:'Cari invoice atau transaksi',exact:true}).fill(fixture.receipt);assert.equal(await rows().count(),1);await work().getByRole('button',{name:'Hapus pencarian',exact:true}).click()
  await work().getByRole('button',{name:'Filter keuangan',exact:true}).click();await page.getByRole('combobox',{name:'Sumber pembayaran',exact:true}).selectOption('demo');await page.keyboard.press('Escape');await noPopup();assert.equal(await rows().count(),14);await work().getByRole('button',{name:'Reset filter',exact:true}).click()
  await work().getByRole('button',{name:'Filter keuangan',exact:true}).click();await page.getByRole('textbox',{name:'Invoice sejak',exact:true}).fill('2099-01-01');await page.keyboard.press('Escape');await noPopup();assert.equal(await rows().count(),0);await work().getByRole('button',{name:'Reset filter',exact:true}).last().click()
  await work().getByRole('button',{name:'Kelompokkan berdasarkan status',exact:true}).click();assert.equal(await work().locator('.ws-list-group-heading').count(),0)
  for(const direction of ['Menaik','Menurun']){await work().getByRole('button',{name:'Urutkan keuangan',exact:true}).click();await page.getByRole('menuitemradio',{name:'Nominal invoice',exact:true}).click();await page.getByRole('menuitemradio',{name:direction,exact:true}).click();await noPopup();const totals=await rows().evaluateAll(rows=>rows.map(row=>Number(row.querySelector('.finance-amount').textContent.replace(/\D/g,''))));assert.deepEqual(totals,[...totals].sort((a,b)=>direction==='Menaik'?a-b:b-a))}
  await tabs().getByRole('button',{name:'Invoice',exact:true}).click();await openRow(fixture.target);assert.equal(await modal().getByRole('table',{name:'Rincian nominal invoice',exact:true}).count(),1);assert.equal(await modal().getByText('Total invoice',{exact:true}).count(),1);await shot('invoice-detail');await modal().getByRole('button',{name:'Buka detail pesanan',exact:true}).click();await noModal();assert.equal(await page.locator('.ws-drawer').count(),1);await page.getByRole('button',{name:'Tutup detail',exact:true}).click()
  await account('qa-payment-reader');await navigate();assert.equal(await tabs().getByRole('button').count(),1);assert.equal(await work().getByRole('columnheader',{name:'Nominal invoice',exact:true}).count(),0);assert.equal((await work().innerText()).includes('Rp'),false);await openRow(fixture.paid);assert.equal((await modal().innerText()).includes('Rp'),false);assert.equal(await modal().getByRole('button',{name:'Cocokkan pembayaran',exact:true}).count(),0);await shot('payment-only-detail');await close()
  await account('qa-invoice-reader');await navigate();assert.equal(await tabs().getByRole('button').count(),1);assert.equal(await work().getByRole('columnheader',{name:'Pembayaran',exact:true}).count(),0);await openRow(fixture.paid);assert.equal((await modal().innerText()).includes(fixture.receipt),false);assert.equal(await modal().getByRole('heading',{name:'Catatan pembayaran',exact:true}).count(),0);await shot('invoice-only-detail');await close()
  await account('qa-reconcile-reader');await navigate();assert.equal(await tabs().getByRole('button').count(),1);assert.equal((await work().innerText()).includes('Rp'),false);await openRow(fixture.target);assert.equal((await modal().innerText()).includes('POS-UI-MATCH'),true);assert.equal((await modal().innerText()).includes('Rp'),false);assert.equal(await modal().getByRole('spinbutton').count(),0);await shot('reconciliation-read-only');await close()
  const denied=await runtime((app,id)=>{const before=localStorage.getItem('lm-prototype-v2'),current=JSON.parse(before).orders.find(order=>order.id===id);let denied=false;try{app.recordOrderReconciliation(id,{reference:'FORGED',amount:current.invoice.total,invoiceId:current.invoice.id,invoiceTotal:current.invoice.total})}catch(error){denied=/reconciliation.update/.test(error.message)}return{denied,unchanged:before===localStorage.getItem('lm-prototype-v2')}},fixture.target);assert.deepEqual(denied,{denied:true,unchanged:true})
  await account('qa-reconcile-editor');await navigate();await tabs().getByRole('button',{name:'Rekonsiliasi',exact:true}).click();assert.equal(await work().getByRole('columnheader',{name:'Pembayaran',exact:true}).count(),0);await openRow(fixture.target);assert.equal(await modal().getByRole('spinbutton').count(),1);assert.equal(await modal().getByRole('heading',{name:'Catatan pembayaran',exact:true}).count(),0);await shot('reconciliation-only-editor');await close()
  await account('qa-finance-mixed');await navigate();await page.getByRole('combobox',{name:'Cabang aktif',exact:true}).selectOption('all');await tabs().getByRole('button',{name:'Pembayaran',exact:true}).click();assert.equal(await rows().count(),15)
  const remote=()=>work().locator(`tr[data-finance-id="${fixture.remote}"]`)
  assert.equal((await remote().innerText()).includes('Rp'),false)
  const authorizedSum=await runtime(app=>JSON.parse(localStorage.getItem('lm-prototype-v2')).orders.filter(order=>order.branchId==='sby1'&&order.pricing==='finalized'&&!order.cancelled).reduce((sum,order)=>sum+app.orderTotal(order),0))
  assert.ok((await work().locator('.finance-summary').innerText()).includes('Rp'+authorizedSum.toLocaleString('id-ID')))
  await openRow(fixture.remote);assert.equal((await modal().innerText()).includes('Rp'),false);assert.equal(await modal().getByRole('spinbutton').count(),0);await shot('mixed-scope-payment-detail');await close()
  await tabs().getByRole('button',{name:'Rekonsiliasi',exact:true}).click();assert.equal((await remote().innerText()).includes('Rp'),false);await openRow(fixture.remote);assert.equal((await modal().innerText()).includes('POS-WEST-PRIVATE'),true);assert.equal((await modal().innerText()).includes('Rp'),false);assert.equal(await modal().getByRole('spinbutton').count(),0);await close();await shot('mixed-scope-reconciliation')
  await tabs().getByRole('button',{name:'Invoice',exact:true}).click();assert.equal(await rows().count(),14)
  await account('nadia');await navigate();await page.getByRole('combobox',{name:'Cabang aktif',exact:true}).selectOption('sby3');assert.equal(await rows().count(),0);await shot('empty-branch')
  assert.deepEqual(errors,[])
  results.push({flow:'invoice/payment/reconciliation views, grouped queues, search/filter/sort, invoice and receipt details, source amount comparison, discrepancy correction/reload, unchanged payment/operations, legacy honesty, independent/mixed branch financial permissions',browserErrors:errors})
  await writeFile('docs/research/asana-finance-verification.json',JSON.stringify(results,null,2));console.log('Payment and reconciliation workspace verification passed:',JSON.stringify(results,null,2))
}catch(error){console.log((await page.locator('body').ariaSnapshot()).slice(0,17000));await shot('verification-failure');throw error}finally{await browser.close()}
