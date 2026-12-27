import test from 'node:test'
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { build } from 'vite'
import { memoryStorage } from './browser-storage.mjs'
import { fixtureWriter } from '../packages/fixtures/domain-fixtures.mjs'
const storage=new Map()
globalThis.localStorage=memoryStorage(storage)
Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:memoryStorage()})
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}})
Object.defineProperty(globalThis,'crypto',{configurable:true,value:webcrypto})
globalThis.window={addEventListener(){}}
const fixture=fixtureWriter(storage)
async function load(entry){const result=await build({configFile:false,publicDir:false,logLevel:'silent',build:{write:false,minify:false,lib:{entry,formats:['es']}}});const output=Array.isArray(result)?result[0]:result;return import('data:text/javascript;base64,'+Buffer.from(output.output.find(item=>item.type==='chunk').code).toString('base64'))}
const app=await load('packages/fixtures/customer-runtime.ts'),routes=await load('packages/domain/src/routeHandover.ts')
const state=()=>JSON.parse(storage.get('lm-prototype-v2'))
const order=id=>state().orders.find(item=>item.id===id)
const batch=id=>state().batches.find(item=>item.id===id)
const context=(staffId,branchId='sby1')=>app.setStaffContext({staffId,branchId})
const slot=()=>state().slots.find(item=>item.branchId==='sby1'&&item.day===app.dateKey(1)&&item.start===16)
function reset(){app.setStaffContext();app.resetPrototype();app.auth.loginDemo();navigator.onLine=true}
function create(id){app.setStaffContext();app.createOrder({id,code:`LM-${id}`,branchId:'sby1',createdAt:new Date().toISOString(),serviceIds:['cks'],addressId:'home',pickupSlot:`${app.dayLabel(slot().day)}, ${slot().label}`,bags:2,returnMethod:'delivery',stage:0,pricing:'estimated',payment:'unpaid',estimate:[{label:'Cuci Kering Setrika',qty:5,unit:'kg',price:10000}],eta:''});return id}
function route(ids,id='pickup-route'){context('dina');app.saveBatch({id,branchId:'sby1',slotId:slot().id,courier:'andi',vehicle:'Motor',orderIds:ids,locked:false,departed:false});app.lockBatch(id);context('andi');app.departBatch(id);return id}
function collect(id,count=2){context('andi');app.startCourierVisit(id);app.completeCourierPickup(id,{bags:count,recipient:'Rina',proof:`pickup-${id}`})}
function payload(ids,counts={},notes={}){return{recipientName:'Sari Wulandari',proof:'REF-CABANG',items:ids.map(id=>({orderId:id,count:counts[id]??2,...(notes[id]?{note:notes[id]}:{})}))}}
function unchanged(action,pattern){const before=storage.get('lm-prototype-v2');assert.throws(action,pattern);assert.equal(storage.get('lm-prototype-v2'),before)}

test('finished pickup stops keep a route awaiting physical branch handover, then receipt is atomic and audited',()=>{
  reset();const ids=[create('one'),create('two')],id=route(ids);ids.forEach(item=>collect(item))
  assert.equal(routes.routeProgress(state(),batch(id)).status,'awaiting_branch')
  assert.equal(batch(id).pickupLoads.length,2)
  assert.ok(ids.every(item=>order(item).stage===2&&order(item).custody.holder==='courier'))
  const result=app.handoverRouteAtBranch(id,payload(ids))
  assert.equal(result.driverId,'andi');assert.equal(result.driverName,'Andi Prasetyo')
  assert.equal(result.recipientName,'Sari Wulandari')
  assert.equal(routes.routeProgress(state(),batch(id)).status,'done')
  for(const item of ids){const current=order(item),receipt=current.handoffs.at(-1);assert.equal(current.stage,3);assert.equal(current.custody.holder,'branch');assert.equal(current.pickupProof,`pickup-${item}`);assert.equal(receipt.kind,'intake');assert.equal(receipt.by,'Andi Prasetyo');assert.equal(receipt.recipientName,'Sari Wulandari');assert.equal(receipt.batchId,id);assert.equal(receipt.routeHandoverId,result.id);assert.equal(receipt.at,result.at);assert.equal(current.pricing,'estimated');assert.equal(current.payment,'unpaid');assert.equal(current.invoice,undefined)}
  assert.equal(state().audit.filter(event=>event.action.startsWith('Diterima cabang melalui')).length,2)
  assert.equal(state().audit.filter(event=>event.action.startsWith('Menyerahkan 2 pesanan')).length,1)
})
test('route must close every visit and only the assigned active driver with branch permission may hand over',()=>{
  reset();const ids=[create('one'),create('two')],id=route(ids);collect(ids[0])
  unchanged(()=>app.handoverRouteAtBranch(id,payload([ids[0]])),/seluruh titik/)
  collect(ids[1])
  for(const actor of ['nadia','bima','checker','satria',undefined]){context(actor);unchanged(()=>app.handoverRouteAtBranch(id,payload(ids)),/visits.execute|driver/)}
  context('andi');fixture(current=>({...current,access:{...current.access,users:current.access.users.map(user=>user.id==='andi'?{...user,active:false}:user)}}))
  unchanged(()=>app.handoverRouteAtBranch(id,payload(ids)),/visits.execute/)
})
test('revoked route-driver access cannot be bypassed by the retained assignment or a forged role hint',()=>{
  reset();const ids=[create('one')],id=route(ids);collect(ids[0]);fixture(current=>({...current,access:{...current.access,assignments:current.access.assignments.map(grant=>grant.userId==='andi'?{...grant,active:false}:grant)}}))
  app.setStaffContext({staffId:'andi',branchId:'sby1',role:'owner'})
  unchanged(()=>app.handoverRouteAtBranch(id,payload(ids)),/visits.execute/)
})
test('all counts, names, evidence, identities and notes are checked before any order changes',()=>{
  reset();const ids=[create('one'),create('two')],id=route(ids);ids.forEach(item=>collect(item))
  for(const count of [0,51,1.5,NaN])unchanged(()=>app.handoverRouteAtBranch(id,payload(ids,{two:count})),/1–50/)
  unchanged(()=>app.handoverRouteAtBranch(id,{...payload(ids),recipientName:' '}),/nama penerima/)
  unchanged(()=>app.handoverRouteAtBranch(id,{...payload(ids),proof:' '}),/bukti penyerahan/)
  unchanged(()=>app.handoverRouteAtBranch(id,payload([ids[0]])),/Daftar harus sesuai/)
  unchanged(()=>app.handoverRouteAtBranch(id,payload([ids[0],ids[0]])),/unik/)
  unchanged(()=>app.handoverRouteAtBranch(id,payload([ids[0],'other-route'])),/Daftar harus sesuai/)
  unchanged(()=>app.handoverRouteAtBranch(id,payload(ids,{two:1})),/catatan selisih/)
  navigator.onLine=false;unchanged(()=>app.handoverRouteAtBranch(id,payload(ids)),/Koneksi/);navigator.onLine=true
  assert.ok(ids.every(item=>order(item).stage===2))
})
test('mixed routes unload successful pickups only, preserving failed pickups and completed deliveries',()=>{
  reset();const ids=[create('collected'),create('failed')]
  const delivery=state().orders.find(item=>item.demoCondition==='ready-awaiting-branch')
  context('dina');app.scheduleBranchDelivery(delivery.id,slot().id)
  const routeId='mixed';app.saveBatch({id:routeId,branchId:'sby1',slotId:slot().id,courier:'andi',vehicle:'Motor',orderIds:[...ids,delivery.id],locked:false,departed:false});app.lockBatch(routeId);app.releaseForDelivery(delivery.id,order(delivery.id).packageCount)
  context('andi');app.departBatch(routeId);collect(ids[0]);app.startCourierVisit(ids[1]);app.failCourierVisit(ids[1],'Pelanggan tidak ada');app.startCourierVisit(delivery.id);app.completeCourierDelivery(delivery.id,{bags:order(delivery.id).packageCount,recipient:'Rina',proof:'delivered'})
  const failedBefore=order(ids[1]),deliveryBefore=order(delivery.id)
  unchanged(()=>app.handoverRouteAtBranch(routeId,payload([ids[0],ids[1]])),/Daftar harus sesuai/)
  app.handoverRouteAtBranch(routeId,payload([ids[0]]))
  assert.equal(order(ids[0]).stage,3);assert.deepEqual(order(ids[1]),failedBefore);assert.deepEqual(order(delivery.id),deliveryBefore)
})
test('a branch count discrepancy is received but inspection waits for a separately authorized decision',()=>{
  reset();const ids=[create('different')],id=route(ids);collect(ids[0],1)
  app.handoverRouteAtBranch(id,payload(ids,{different:1},{different:'Satu kantong diterima sesuai hitungan jemput'}))
  const current=order(ids[0]);assert.equal(current.stage,3);assert.equal(current.bagDiscrepancy.actual,1);assert.equal(current.bagDiscrepancy.expected,2);assert.equal(current.bagDiscrepancy.status,'open');assert.match(current.bagDiscrepancy.reason,/Penjemputan mencatat 1/)
  assert.throws(()=>app.billing.finalizeInspection(current,current.estimate,'Baik','proof'),/selisih/)
  unchanged(()=>app.updateOrder({...current,bags:1,bagDiscrepancy:{...current.bagDiscrepancy,status:'resolved',decision:'Driver menyetujui'}},'Driver'),/keputusan selisih|intake.resolve/)
  context('dina');app.updateOrder({...current,bags:1,bagDiscrepancy:{...current.bagDiscrepancy,status:'resolved',decision:'Bukti sesuai'}},'Staf')
  context('bima');app.updateOrder(app.billing.finalizeInspection(order(ids[0]),current.estimate,'Baik','inspection-proof'),'Staf')
  assert.equal(order(ids[0]).stage,5)
})
test('retries after progression are idempotent, reordered rows normalize, conflicting receipts cannot overwrite history',()=>{
  reset();const ids=[create('one'),create('two')],id=route(ids);ids.forEach(item=>collect(item))
  const original=app.handoverRouteAtBranch(id,payload(ids)),before=storage.get('lm-prototype-v2'),notices=storage.get('lm-customer-v3:demo-rina')
  const repeated=app.handoverRouteAtBranch(id,{...payload([...ids].reverse()),recipientName:' Sari Wulandari ',proof:' REF-CABANG '})
  assert.deepEqual(repeated,original);assert.equal(storage.get('lm-prototype-v2'),before);assert.equal(storage.get('lm-customer-v3:demo-rina'),notices)
  repeated.items[0].count=50;assert.equal(batch(id).branchHandover.items[0].count,2)
  unchanged(()=>app.handoverRouteAtBranch(id,payload(ids,{one:3},{one:'Berbeda'})),/sudah diserahkan/)
  context('bima');app.updateOrder(app.billing.finalizeInspection(order(ids[0]),order(ids[0]).estimate,'Baik','inspection'),'Staf');context('andi')
  const advanced=storage.get('lm-prototype-v2');assert.deepEqual(app.handoverRouteAtBranch(id,payload(ids)),original);assert.equal(storage.get('lm-prototype-v2'),advanced)
})
test('forged route cargo/receipts cannot be saved through public draft/configuration commands',()=>{
  reset();const id=create('one');context('dina')
  const draft={id:'forged',branchId:'sby1',slotId:slot().id,courier:'andi',vehicle:'Motor',orderIds:[id],locked:false,departed:false}
  unchanged(()=>app.saveBatch({...draft,pickupLoads:[]}),/tanpa riwayat/)
  unchanged(()=>app.saveBatch({...draft,branchHandover:{}}),/tanpa riwayat/)
  unchanged(()=>app.change('Staf','sby1','Forged','forged',{batches:[draft]}),/perintah domain/)
})
test('failed delivery returns still keep a mixed route awaiting branch custody after pickup unloading',()=>{
  reset();const id=create('one'),delivery=state().orders.find(item=>item.demoCondition==='ready-awaiting-branch')
  context('dina');app.scheduleBranchDelivery(delivery.id,slot().id);app.saveBatch({id:'return',branchId:'sby1',slotId:slot().id,courier:'andi',vehicle:'Motor',orderIds:[id,delivery.id],locked:false,departed:false});app.lockBatch('return');app.releaseForDelivery(delivery.id,order(delivery.id).packageCount)
  context('andi');app.departBatch('return');collect(id);app.startCourierVisit(delivery.id);app.failCourierVisit(delivery.id,'Penerima tidak ada')
  app.handoverRouteAtBranch('return',payload([id]))
  assert.equal(routes.routeProgress(state(),batch('return')).status,'awaiting_branch')
  context('dina');app.acceptFailedDeliveryReturn(delivery.id,order(delivery.id).packageCount)
  assert.equal(routes.routeProgress(state(),batch('return')).status,'done')
})
test('migration associates an old completed route only with a real unambiguous pickup event',()=>{
  reset();const id=create('legacy'),routeId=route([id]);collect(id)
  fixture(current=>({...current,batches:current.batches.map(({pickupLoads,...batch})=>batch),orders:current.orders.map(order=>order.id===id?{...order,handoffs:order.handoffs.map(({batchId,driverId,...event})=>event)}:order)}))
  assert.equal(routes.routePickupLoads(state(),batch(routeId)).length,1)
  app.handoverRouteAtBranch(routeId,payload([id]));assert.equal(order(id).stage,3)
})

test('all-failed routes finish without a fabricated branch receipt and ambiguous legacy ownership is not inferred',()=>{
  reset();const id=create('failed'),routeId=route([id]);app.startCourierVisit(id);app.failCourierVisit(id,'Tidak ada yang menyerahkan kantong')
  assert.equal(routes.routeProgress(state(),batch(routeId)).status,'done')
  unchanged(()=>app.handoverRouteAtBranch(routeId,payload([id])),/Daftar harus sesuai/)
  assert.equal(order(id).custody.holder,'customer')
  reset();const collected=create('ambiguous'),original=route([collected]);collect(collected)
  const legacy={...batch(original),pickupLoads:undefined}
  const snapshot=state();snapshot.orders=snapshot.orders.map(order=>order.id===collected?{...order,handoffs:order.handoffs.map(({batchId,driverId,...event})=>event)}:order)
  snapshot.batches=[legacy,{...legacy,id:'another-old-route'}]
  assert.deepEqual(routes.routePickupLoads(snapshot,legacy),[])
})

test('branch custody commands do not accept a route belonging to another branch even for the same named driver',()=>{
  reset();const ids=[create('one')],id=route(ids);collect(ids[0])
  fixture(current=>({...current,batches:current.batches.map(batch=>batch.id===id?{...batch,branchId:'sby2'}:batch)}))
  context('andi','sby2')
  unchanged(()=>app.handoverRouteAtBranch(id,payload(ids)),/visits.execute/)
  assert.equal(order(ids[0]).custody.holder,'courier')
})
