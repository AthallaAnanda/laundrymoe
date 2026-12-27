import test from 'node:test'
import assert from 'node:assert/strict'
import {webcrypto} from 'node:crypto'
import {build} from 'vite'
import {memoryStorage} from './browser-storage.mjs'
import {fixtureWriter} from '../packages/fixtures/domain-fixtures.mjs'
const storage=new Map()
globalThis.localStorage=memoryStorage(storage)
Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:memoryStorage()})
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}})
Object.defineProperty(globalThis,'crypto',{configurable:true,value:webcrypto})
globalThis.window={addEventListener(){}}
const fixture=fixtureWriter(storage)
async function load(){const result=await build({configFile:false,publicDir:false,logLevel:'silent',build:{write:false,minify:false,lib:{entry:'packages/fixtures/customer-runtime.ts',formats:['es']}}});const output=Array.isArray(result)?result[0]:result;return import('data:text/javascript;base64,'+Buffer.from(output.output.find(item=>item.type==='chunk').code).toString('base64')+'#'+crypto.randomUUID())}
const app=await load()
const state=()=>JSON.parse(storage.get('lm-prototype-v2')),get=id=>state().orders.find(order=>order.id===id)
const context=(id='nadia')=>app.setStaffContext({staffId:id,branchId:'sby1'})
function reset(){app.setStaffContext();app.resetPrototype();navigator.onLine=true;context()}
function unchanged(fn,pattern){const before=storage.get('lm-prototype-v2');assert.throws(fn,pattern);assert.equal(storage.get('lm-prototype-v2'),before)}

test('loading is opt-in and additive, with linked reports, all claim/refund stages and bounded evidence',()=>{
  reset();const before=state();assert.equal(before.caseDemoLoads,undefined);assert.equal(before.supportRequests.length,0)
  app.loadCaseDemoData('support','sby1');app.loadCaseDemoData('claims','sby1')
  const saved=state(),claims=saved.orders.filter(order=>order.id.startsWith('demo-case-claims-'))
  assert.equal(saved.supportRequests.length,5);assert.equal(claims.length,8);assert.equal(saved.orders.length,before.orders.length+12)
  for(const original of before.orders)assert.deepEqual(get(original.id),original)
  assert.deepEqual(saved.access,before.access);assert.deepEqual(saved.slots,before.slots);assert.deepEqual(saved.batches,before.batches)
  assert.deepEqual(saved.supportRequests.reduce((counts,item)=>({...counts,[item.status]:(counts[item.status]??0)+1}),{}),{submitted:2,reviewing:1,need_info:1,resolved:1})
  assert.equal(new Set(saved.supportRequests.map(request=>request.id.slice(0,8))).size,5)
  for(const request of saved.supportRequests){assert.ok(request.history.length);assert.ok(Number.isFinite(Date.parse(request.createdAt)));if(request.orderId)assert.equal(get(request.orderId).code,request.orderCode)}
  assert.equal(claims.filter(order=>order.claim.status==='approved'&&order.claim.refund&&!order.claim.refundApproved).length,1)
  assert.equal(claims.filter(order=>order.claim.status==='approved'&&order.claim.refundApproved).length,1)
  assert.equal(claims.filter(order=>order.claim.status==='refunded').length,1)
  for(const order of claims){assert.equal(order.payment,'paid');assert.equal(order.stage,9);assert.equal(order.custody.holder,'recipient');assert.equal(order.invoice.total,order.paidVia.amount);assert.ok((order.claim.refund??0)<=order.paidVia.amount);if(order.claim.evidence)assert.match(order.claim.evidence[0].dataUrl,/^data:image\/webp;base64,/)}
})
test('repeat load and reload preserve test progress and never duplicate scenarios',async()=>{
  reset();app.loadCaseDemoData('support','sby1');app.loadCaseDemoData('claims','sby1')
  const request=state().supportRequests.find(request=>request.status==='submitted'&&request.branchId)
  app.handleSupportRequest(request.id,'resolved','Contoh ini sudah saya uji.')
  const order=get('demo-case-claims-sby1-1');app.updateOrder({...order,claim:{...order.claim,status:'reviewing',decision:'Investigasi yang sudah saya kerjakan.'}},'Staf','Testing demo')
  const before=storage.get('lm-prototype-v2');app.loadCaseDemoData('support','sby1');app.loadCaseDemoData('claims','sby1');assert.equal(storage.get('lm-prototype-v2'),before)
  const reloaded=await load();reloaded.setStaffContext({staffId:'nadia',branchId:'sby1'});const loaded=storage.get('lm-prototype-v2');reloaded.loadCaseDemoData('claims','sby1');reloaded.loadCaseDemoData('support','sby1');assert.equal(storage.get('lm-prototype-v2'),loaded)
  assert.equal(get(order.id).claim.decision,'Investigasi yang sudah saya kerjakan.');assert.equal(state().supportRequests.find(item=>item.id===request.id).status,'resolved')
})
test('branch staff add scoped scenarios; only an explicitly global handler adds the unassigned report',()=>{
  reset();context('dina');app.loadCaseDemoData('support','sby1');assert.equal(state().supportRequests.length,4);assert.ok(state().supportRequests.every(request=>request.branchId==='sby1'))
  context();app.loadCaseDemoData('support','sby1');assert.equal(state().supportRequests.length,5);assert.equal(state().orders.filter(order=>order.id.startsWith('demo-case-support-')).length,4)
  app.loadCaseDemoData('support','sby2');app.loadCaseDemoData('claims','sby2');assert.equal(state().supportRequests.filter(request=>!request.branchId).length,1);assert.equal(state().supportRequests.filter(request=>request.branchId==='sby2').length,4)
  assert.ok(state().orders.filter(order=>order.id.startsWith('demo-case-claims-sby2')).every(order=>order.branchId==='sby2'))
})
test('permission, branch selection and offline failures never partially insert demo records',()=>{
  reset();context('bima');unchanged(()=>app.loadCaseDemoData('support','sby1'),/support.update/);unchanged(()=>app.loadCaseDemoData('claims','sby1'),/claims.investigate/)
  context('dina');unchanged(()=>app.loadCaseDemoData('claims','sby2'),/claims.investigate/)
  context();for(const branch of ['all','unknown'])unchanged(()=>app.loadCaseDemoData('support',branch),/Pilih satu cabang/)
  navigator.onLine=false;unchanged(()=>app.loadCaseDemoData('claims','sby1'),/Koneksi terputus/);navigator.onLine=true
})
test('existing record collisions and old custom cases are retained',()=>{
  reset();app.loadCaseDemoData('support','sby1');app.loadCaseDemoData('claims','sby1')
  fixture(current=>({...current,caseDemoLoads:undefined,orders:current.orders.map(order=>order.id==='demo-case-claims-sby1-1'?{...order,note:'Pekerjaan pengguna',claim:{...order.claim,decision:'Catatan pengguna'}}:order),supportRequests:current.supportRequests.map(request=>request.branchId?{...request,note:'Laporan pengguna yang dipertahankan'}:request)}))
  const before=state();app.loadCaseDemoData('support','sby1');app.loadCaseDemoData('claims','sby1')
  assert.deepEqual(state().orders,before.orders);assert.deepEqual(state().supportRequests,before.supportRequests)
})
test('loaded examples can complete real response, investigation and separate refund approval/recording flows',()=>{
  reset();app.loadCaseDemoData('support','sby1');app.loadCaseDemoData('claims','sby1')
  const request=state().supportRequests.find(request=>request.status==='need_info')
  app.setStaffContext();app.auth.loginDemo();app.replyToSupportRequest(request.id,'Mohon jelaskan bagian biaya jemput yang tercantum.');context('dina');app.handleSupportRequest(request.id,'resolved','Biaya jemput sudah dijelaskan kepada pelanggan.')
  const target='demo-case-claims-sby1-4',before=get(target)
  context();app.updateOrder({...before,claim:{...before.claim,status:'approved',decision:'Klaim sudah diperiksa dan disetujui.'}},'Staf','Menguji keputusan klaim')
  assert.equal(get(target).claim.status,'approved')
  const ready='demo-case-claims-sby1-6',order=get(ready)
  app.updateOrder({...order,claim:{...order.claim,status:'refunded',decision:'Pelaksanaan demo selesai.',refundProof:'DEMO-TEST-REFUND',extra:[...(order.claim.extra??[]),'Bukti refund: DEMO-TEST-REFUND']}},'Staf','Menguji pencatatan refund')
  assert.equal(get(ready).claim.status,'refunded');assert.equal(get(ready).payment,'paid');assert.deepEqual(get(ready).invoice,order.invoice)
})
