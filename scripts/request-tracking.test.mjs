import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'vite'
import {webcrypto} from 'node:crypto'
Object.defineProperty(globalThis,'crypto',{value:webcrypto,configurable:true})
const result=await build({configFile:false,publicDir:false,logLevel:'silent',build:{write:false,minify:false,lib:{entry:'packages/domain/src/requestTracking.ts',formats:['es']}}})
const output=Array.isArray(result)?result[0]:result
const source=Buffer.from(output.output.find(item=>item.type==='chunk').code).toString('base64')
const {appendRequestHistory,requestHistory,buildRequestReply,requestClosed}=await import(`data:text/javascript;base64,${source}`)
const initial={type:'Barang rusak',note:'Kancing lepas',status:'submitted'}

test('tracking captures initial report, staff question and customer answer with real timestamps',()=>{
  const report=appendRequestHistory(undefined,initial,'Pelanggan','2026-10-01T10:00:00Z')
  const question=appendRequestHistory(report,{...report,status:'need_info',decision:'Warna kemeja apa?'},'Dina Safitri','2026-10-01T11:00:00Z')
  const reply=buildRequestReply({customerId:'a',claim:question},'a','Kemeja biru')
  const recorded=appendRequestHistory(question,reply,'Pelanggan','2026-10-01T12:00:00Z')
  assert.deepEqual(recorded.history.map(item=>item.side),['customer','staff','customer'])
  assert.equal(recorded.history[1].text,'Warna kemeja apa?')
  assert.equal(recorded.history[2].text,'Kemeja biru')
  assert.equal(recorded.history[0].at,'2026-10-01T10:00:00Z')
  assert.equal(recorded.status,'reviewing')
})
test('legacy requests keep original text without inventing dates or staff messages',()=>{
  assert.equal(requestHistory(initial)[0].at,undefined)
  const history=requestHistory({...initial,status:'need_info',decision:'Tambahkan rincian'})
  assert.equal(history.length,2)
  assert.equal(history[1].text,'Tambahkan rincian')
})
test('reply gate respects ownership, current requested-info status and terminal decisions',()=>{
  const order={customerId:'a',claim:{...initial,status:'need_info'}}
  assert.throws(()=>buildRequestReply(order,'b','Kemeja biru'),/akun/)
  assert.throws(()=>buildRequestReply(order,'a','x'),/3 dan/)
  for(const status of ['submitted','reviewing','approved','rejected','refunded']) assert.throws(()=>buildRequestReply({...order,claim:{...initial,status}},'a','Kemeja biru'),/petugas/)
  assert.equal(requestClosed({...initial,status:'approved'}),false)
  assert.equal(requestClosed({...initial,status:'refunded'}),true)
})
