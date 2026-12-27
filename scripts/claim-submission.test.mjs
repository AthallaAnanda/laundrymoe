import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'vite'
const result=await build({configFile:false,publicDir:false,logLevel:'silent',build:{write:false,minify:false,lib:{entry:'packages/domain/src/claimSubmission.ts',formats:['es']}}})
const out=Array.isArray(result)?result[0]:result
const source=Buffer.from(out.output.find(item=>item.type==='chunk').code).toString('base64')
const {buildCustomerClaim}=await import(`data:text/javascript;base64,${source}`)
const order={id:'order',customerId:'a',stage:9,serviceIds:['cks'],handedOverAt:new Date(Date.now()-3600000).toISOString()}
const draft={type:'Barang rusak',note:'Kancing kemeja lepas',affectedServices:['cks']}

test('claim submission requires the owning customer, handed-over order and no prior request',()=>{
  assert.throws(()=>buildCustomerClaim(order,null,draft),/akun/)
  assert.throws(()=>buildCustomerClaim(order,'b',draft),/akun/)
  assert.throws(()=>buildCustomerClaim({...order,stage:8},'a',draft),/diserahkan/)
  assert.throws(()=>buildCustomerClaim({...order,cancelled:{}},'a',draft),/diserahkan/)
  assert.throws(()=>buildCustomerClaim({...order,claim:{status:'submitted'}},'a',draft),/sudah memiliki/)
})
test('late claims become escalations without granting refund authority',()=>{
  const early=buildCustomerClaim(order,'a',draft)
  assert.equal(early.escalation,false)
  const late=buildCustomerClaim({...order,handedOverAt:new Date(Date.now()-49*3600000).toISOString()},'a',draft)
  assert.equal(late.escalation,true)
  assert.equal(late.status,'submitted')
  assert.equal(late.refund,undefined)
  assert.equal(late.decision,undefined)
})
test('claim reason, description and affected services must match available order data',()=>{
  assert.throws(()=>buildCustomerClaim(order,'a',{...draft,type:'Fake refund'}),/jenis masalah/)
  assert.throws(()=>buildCustomerClaim(order,'a',{...draft,note:'x'}),/keterangan/)
  assert.throws(()=>buildCustomerClaim(order,'a',{...draft,affectedServices:['shoe']}),/layanan/)
  assert.throws(()=>buildCustomerClaim(order,'a',{...draft,affectedServices:[]}),/layanan/)
  assert.deepEqual(buildCustomerClaim(order,'a',{...draft,affectedServices:['cks','cks']}).affectedServices,['cks'])
})
test('claim evidence accepts bounded image data but rejects external URLs and invalid MIME',()=>{
  const evidence=[{name:'bukti.jpg',dataUrl:'data:image/jpeg;base64,YWJj'}]
  assert.deepEqual(buildCustomerClaim(order,'a',{...draft,evidence}).evidence,evidence)
  for(const dataUrl of ['https://example.test/image.jpg','data:text/html;base64,YWJj',`data:image/jpeg;base64,${'a'.repeat(700001)}`]) assert.throws(()=>buildCustomerClaim(order,'a',{...draft,evidence:[{name:'x.jpg',dataUrl}]}),/Foto bukti/)
})
