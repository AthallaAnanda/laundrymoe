import test from 'node:test'
import assert from 'node:assert/strict'
import {webcrypto} from 'node:crypto'
import {build} from 'vite'
import {memoryStorage} from './browser-storage.mjs'
Object.defineProperty(globalThis,'localStorage',{value:memoryStorage(),configurable:true})
Object.defineProperty(globalThis,'sessionStorage',{value:memoryStorage(),configurable:true})
Object.defineProperty(globalThis,'navigator',{value:{onLine:true},configurable:true})
Object.defineProperty(globalThis,'crypto',{value:webcrypto,configurable:true})
globalThis.window={addEventListener:()=>{}}
const built=await build({configFile:false,publicDir:false,logLevel:'silent',build:{write:false,minify:false,lib:{entry:'packages/fixtures/customer-runtime.ts',formats:['es']}}})
const out=Array.isArray(built)?built[0]:built
const app=await import(`data:text/javascript;base64,${Buffer.from(out.output.find(item=>item.type==='chunk').code).toString('base64')}`)
const state=()=>JSON.parse(localStorage.getItem('lm-prototype-v2'))
const reset=()=>{app.setStaffContext();app.resetPrototype();app.auth.loginDemo()}
const draft={type:'Status pesanan tidak sesuai',note:'Status diambil tetapi cucian masih di rumah.'}

test('general reports accept every order stage and cancelled orders without requiring laundry completion',()=>{
  for(let stage=0;stage<=9;stage++){
    const ticket=app.supportRequests.buildSupportRequest('a',{id:`o${stage}`,customerId:'a',stage,branchId:'sby1'},draft)
    assert.equal(ticket.stageSnapshot,stage);assert.equal(ticket.status,'submitted');assert.equal(ticket.refund,undefined)
  }
  assert.ok(app.supportRequests.buildSupportRequest('a',{id:'cancelled',customerId:'a',stage:0,cancelled:{}},draft))
  assert.throws(()=>app.supportRequests.buildSupportRequest('b',{customerId:'a'},draft),/pemilik/)
})
test('account/app and catch-all reports can be filed without an order; suggestions never eliminate other topics',()=>{
  const ticket=app.supportRequests.buildSupportRequest('a',undefined,{type:'Masalah lainnya',note:'Aplikasi bermasalah saat mengubah alamat.'})
  assert.equal(ticket.orderId,undefined)
  assert.equal(ticket.customerId,'a')
  assert.ok(app.supportRequests.supportReasons.includes('Kurir belum datang'))
  assert.ok(app.supportRequests.supportReasons.includes('Status diambil, tetapi cucian masih di saya'))
  assert.ok(app.supportRequests.recommendedSupportReasons({stage:2}).includes('Status diambil, tetapi cucian masih di saya'))
})
test('reports persist independently; duplicate active topics are rejected while distinct topics and a claim coexist',()=>{
  reset()
  const order=state().orders.find(item=>item.stage===2)
  const before=JSON.stringify(state().orders)
  const id=app.submitCustomerSupportRequest(order.id,draft)
  assert.equal(JSON.stringify(state().orders),before)
  assert.equal(state().supportRequests[0].id,id)
  assert.throws(()=>app.submitCustomerSupportRequest(order.id,draft),/serupa/)
  app.submitCustomerSupportRequest(order.id,{...draft,type:'Pembayaran bermasalah'})
  assert.equal(state().supportRequests.length,2)
   const complete=state().orders.find(item=>item.stage===9)
   app.updateOrder({...complete,claim:{type:'Barang rusak',note:'Kancing kemeja lepas',status:'submitted'}})
   const claimed=state().orders.find(item=>item.claim)
  app.submitCustomerSupportRequest(claimed.id,draft)
  assert.ok(state().orders.find(item=>item.id===claimed.id).claim)
  app.auth.logout()
  assert.throws(()=>app.replyToSupportRequest(id,'Balasan tanpa akun'),/akun/)
})
test('staff branch scope and workflow permit responses/resolution without modifying order state or payment',()=>{
  reset()
  const order=state().orders.find(item=>item.stage===2)
  const id=app.submitCustomerSupportRequest(order.id,draft)
  const before=JSON.stringify(state().orders)
  app.replyToSupportRequest(id,'Perkembangan terbaru: barang masih di rumah.')
  app.setStaffContext({role:'operator',branchId:'sby1',staffId:'bima'})
   assert.throws(()=>app.handleSupportRequest(id,'resolved','Sudah selesai'),/support.update/)
   app.setStaffContext({role:'admin',branchId:'sby2',staffId:'dina'})
   assert.equal(app.can('support.update'),false)
   assert.equal(app.canForUser('dina','support.update',order.branchId),true)
   app.setStaffContext({role:'admin',branchId:'sby2',staffId:'missing'})
   assert.throws(()=>app.handleSupportRequest(id,'need_info','Nomor alamat?'),/support.update/)
  app.setStaffContext({role:'admin',branchId:'sby1',staffId:'dina'})
  app.handleSupportRequest(id,'need_info','Apakah cucian masih berada di alamat jemput?')
  app.setStaffContext()
  app.replyToSupportRequest(id,'Ya, cucian masih di alamat jemput.')
  app.setStaffContext({role:'admin',branchId:'sby1',staffId:'dina'})
  app.handleSupportRequest(id,'resolved','Sudah berkoordinasi dengan pelanggan dan kurir.')
  assert.equal(JSON.stringify(state().orders),before)
  assert.equal(state().supportRequests[0].status,'resolved')
  assert.equal(state().supportRequests[0].history.at(-1).author,'Dina Safitri')
  app.setStaffContext()
  assert.throws(()=>app.replyToSupportRequest(id,'Tambahan setelah selesai'),/selesai/)
})
test('unassigned reports route to Owner; offline submissions preserve the existing state',()=>{
  reset()
  const id=app.submitCustomerSupportRequest(undefined,{type:'Masalah akun atau aplikasi',note:'Kesulitan memperbarui foto profil.'})
  app.setStaffContext({role:'admin',branchId:'sby1',staffId:'dina'})
   assert.throws(()=>app.handleSupportRequest(id,'reviewing','Kami memeriksa kendala.'),/support.update/)
  app.setStaffContext({role:'owner',staffId:'nadia',branchId:'all'})
  app.handleSupportRequest(id,'resolved','Kendala aplikasi sudah diperiksa.')
  app.setStaffContext();navigator.onLine=false
  const count=state().supportRequests.length
  try{assert.throws(()=>app.submitCustomerSupportRequest(undefined,{type:'Masalah lainnya',note:'Kendala lain membutuhkan bantuan.'}),/Koneksi/);assert.equal(state().supportRequests.length,count)}finally{navigator.onLine=true}
})
