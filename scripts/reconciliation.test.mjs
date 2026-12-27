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
function reset(){app.setStaffContext();app.resetPrototype();app.setStaffContext({staffId:'nadia',branchId:'sby1'});navigator.onLine=true}
const unpaid=()=>state().orders.find(order=>order.pricing==='finalized'&&order.payment==='unpaid'&&order.branchId==='sby1'&&!order.cancelled)
const draft=(order,extra={})=>({reference:'POS-RECONCILE',amount:order.invoice.total,invoiceId:order.invoice.id,invoiceTotal:order.invoice.total,...extra})
function unchanged(fn,pattern){const before=storage.get('lm-prototype-v2');assert.throws(fn,pattern);assert.equal(storage.get('lm-prototype-v2'),before)}
const excludingRecord=order=>{const {posReference,reconciliation,reconciliationRecord,...rest}=order;return rest}

test('matching persists the source amount, invoice snapshot and real actor without changing payment or operational state',()=>{
  reset();const order=unpaid(),sideStorage=[...storage].filter(([key])=>key!=='lm-prototype-v2')
  app.recordOrderReconciliation(order.id,draft(order,{reference:'  POS-RECONCILE  '}))
  const after=get(order.id)
  assert.equal(after.reconciliation,'matched');assert.equal(after.posReference,'POS-RECONCILE');assert.equal(after.payment,'unpaid')
  assert.deepEqual(excludingRecord(after),excludingRecord(order))
  assert.deepEqual(after.reconciliationRecord,{amount:order.invoice.total,invoiceId:order.invoice.id,invoiceTotal:order.invoice.total,at:after.reconciliationRecord.at,by:'Nadia Rahma',staffId:'nadia'})
  assert.ok(Number.isFinite(Date.parse(after.reconciliationRecord.at)))
  assert.equal(state().audit[0].actor,'Nadia Rahma');assert.equal(state().audit[0].target,order.code)
  assert.deepEqual([...storage].filter(([key])=>key!=='lm-prototype-v2'),sideStorage)
})
test('positive discrepancies in both directions are recorded and correcting them does not pay or reset the invoice',()=>{
  reset();const order=unpaid()
  for(const amount of [order.invoice.total-1000,order.invoice.total+1000,order.invoice.total]){
    app.recordOrderReconciliation(order.id,draft(order,{amount}))
    assert.equal(get(order.id).reconciliation,amount===order.invoice.total?'matched':'discrepancy')
    assert.equal(get(order.id).reconciliationRecord.amount,amount)
    assert.deepEqual(excludingRecord(get(order.id)),excludingRecord(order))
  }
  assert.equal(state().audit.filter(event=>event.action.startsWith('Mencatat hasil rekonsiliasi')).length,3)
})
test('invalid amounts/references and stale invoice identity or total fail without any state mutation',()=>{
  reset();const order=unpaid()
  for(const amount of [0,-1,1.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1,'100'])unchanged(()=>app.recordOrderReconciliation(order.id,draft(order,{amount})),/bilangan bulat positif/)
  for(const reference of ['', ' ', 'a'.repeat(121),42])unchanged(()=>app.recordOrderReconciliation(order.id,draft(order,{reference})),/referensi transaksi/)
  unchanged(()=>app.recordOrderReconciliation(order.id,draft(order,{invoiceId:'stale-invoice'})),/Invoice berubah/)
  unchanged(()=>app.recordOrderReconciliation(order.id,draft(order,{invoiceTotal:order.invoice.total+1})),/Invoice berubah/)
  const estimated=state().orders.find(order=>order.pricing==='estimated'&&!order.cancelled)
  unchanged(()=>app.recordOrderReconciliation(estimated.id,draft(order)),/Invoice berubah/)
})
test('reference uniqueness is enforced within a branch, with no cross-branch reference conflict',()=>{
  reset();const order=unpaid(),other=state().orders.find(item=>item.id!==order.id&&item.pricing==='finalized'&&item.branchId==='sby1'&&!item.cancelled)
  app.recordOrderReconciliation(order.id,draft(order))
  unchanged(()=>app.recordOrderReconciliation(other.id,draft(other)),/Referensi sudah dipakai/)
  const remote={...order,id:'remote-reconciliation',code:'LM-REMOTE-RECONCILIATION',branchId:'sby2',invoice:{...order.invoice,id:'demo-invoice-remote',number:'INV-REMOTE'}}
  fixture(current=>({...current,orders:[...current.orders,remote]}));app.setStaffContext({staffId:'nadia',branchId:'all'})
  app.recordOrderReconciliation(remote.id,draft(remote));assert.equal(get(remote.id).posReference,'POS-RECONCILE')
})
test('read-only, wrong-branch, revoked and inactive identities cannot write, including an identical retry',()=>{
  reset();const order=unpaid();app.recordOrderReconciliation(order.id,draft(order))
  app.saveAccessUser({id:'recon-reader',name:'Pemantau',active:true});app.saveAccessRole({id:'recon-reader-role',name:'Pemantau',description:'Read-only finance',active:true,permissions:['reconciliation.read']});app.saveRoleAssignment({id:'recon-reader-grant',userId:'recon-reader',roleId:'recon-reader-role',branchIds:['sby1'],active:true,createdAt:'',updatedAt:''})
  app.setStaffContext({staffId:'recon-reader',branchId:'sby1',role:'owner'});unchanged(()=>app.recordOrderReconciliation(order.id,draft(order)),/reconciliation.update/)
  const remote={...order,id:'other-branch-reconciliation',code:'LM-OTHER-BRANCH',branchId:'sby2',invoice:{...order.invoice,id:'demo-invoice-other-branch',number:'INV-OTHER-BRANCH'}}
  fixture(current=>({...current,orders:[...current.orders,remote]}))
  app.setStaffContext({staffId:'dina',branchId:'sby1'});unchanged(()=>app.recordOrderReconciliation(remote.id,draft(remote)),/reconciliation.update/)
  app.setStaffContext({staffId:'nadia',branchId:'sby1'});fixture(current=>({...current,access:{...current.access,assignments:current.access.assignments.map(grant=>grant.userId==='nadia'?{...grant,active:false}:grant)}}));unchanged(()=>app.recordOrderReconciliation(order.id,draft(order)),/reconciliation.update/)
  app.setStaffContext({staffId:'dina',branchId:'sby1'});fixture(current=>({...current,access:{...current.access,users:current.access.users.map(user=>user.id==='dina'?{...user,active:false}:user)}}));unchanged(()=>app.recordOrderReconciliation(order.id,draft(order)),/reconciliation.update/)
})
test('identical normalized retries are idempotent; offline new comparisons preserve the previous result',()=>{
  reset();const order=unpaid();app.recordOrderReconciliation(order.id,draft(order));const before=storage.get('lm-prototype-v2')
  app.recordOrderReconciliation(order.id,draft(order,{reference:' POS-RECONCILE '}));assert.equal(storage.get('lm-prototype-v2'),before)
  navigator.onLine=false;unchanged(()=>app.recordOrderReconciliation(order.id,draft(order,{amount:order.invoice.total+1})),/Koneksi terputus/);navigator.onLine=true
})
test('pending and paid transactions retain their original receipt, checkout, delivery eligibility and custody',()=>{
  reset()
  for(const payment of ['pending','paid']){
    const order=state().orders.find(item=>item.payment===payment&&item.pricing==='finalized'&&item.branchId==='sby1'&&!item.cancelled)
    app.recordOrderReconciliation(order.id,draft(order,{reference:`POS-${payment}`,amount:order.invoice.total+100}))
    assert.deepEqual(excludingRecord(get(order.id)),excludingRecord(order))
  }
})
test('generic order updates cannot forge reconciliation evidence, and stored metadata survives reload',async()=>{
  reset();const order=unpaid();app.recordOrderReconciliation(order.id,draft(order));const saved=get(order.id)
  unchanged(()=>app.updateOrder({...saved,reconciliationRecord:{...saved.reconciliationRecord,amount:1,by:'Forged actor'}},'Nadia'),/perintah pencocokan/)
  const reloaded=await load();reloaded.setStaffContext({staffId:'nadia',branchId:'sby1'})
  assert.deepEqual(get(order.id).reconciliationRecord,saved.reconciliationRecord)
  const before=storage.get('lm-prototype-v2');reloaded.recordOrderReconciliation(order.id,draft(saved));assert.equal(storage.get('lm-prototype-v2'),before)
})
test('new customer bookings cannot inject an internal reconciliation snapshot',()=>{
  reset();app.setStaffContext();app.auth.loginDemo()
  app.createOrder({id:'forged-reconciliation-booking',code:'LM-FORGED-RECON',branchId:'sby1',createdAt:new Date().toISOString(),serviceIds:['cks'],addressId:'home',pickupSlot:`${app.dayLabel(app.dateKey(1))}, 16.00–18.00`,bags:1,returnMethod:'delivery',stage:0,pricing:'estimated',payment:'unpaid',estimate:[{label:'Cuci Kering Setrika',qty:5,unit:'kg',price:10000}],eta:'',reconciliationRecord:{amount:1,invoiceId:'FORGED',invoiceTotal:1,at:new Date().toISOString(),by:'Nadia Rahma',staffId:'nadia'}})
  assert.equal(get('forged-reconciliation-booking').reconciliationRecord,undefined)
  assert.equal(get('forged-reconciliation-booking').payment,'unpaid')
})
