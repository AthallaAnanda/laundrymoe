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
async function load(){const built=await build({configFile:false,publicDir:false,logLevel:'silent',build:{write:false,minify:false,lib:{entry:'packages/domain/src/prototype.ts',formats:['es']}}});const output=Array.isArray(built)?built[0]:built;return import('data:text/javascript;base64,'+Buffer.from(output.output.find(item=>item.type==='chunk').code).toString('base64')+'#'+crypto.randomUUID())}
const app=await load(),state=()=>JSON.parse(storage.get('lm-prototype-v2')),role=id=>state().access.roles.find(role=>role.id===id)
function reset(){app.setStaffContext();app.resetPrototype();app.setStaffContext({staffId:'nadia',branchId:'sby1'});navigator.onLine=true;for(const id of ['one','two'])app.saveAccessRole({id,name:`Role ${id}`,description:'Matrix QA',active:true,permissions:['orders.read']})}
function unchanged(fn,pattern){const before=storage.get('lm-prototype-v2');assert.throws(fn,pattern);assert.equal(storage.get('lm-prototype-v2'),before)}
test('multi-role updates close dependencies atomically, preserve metadata/grants/work and create one audit',()=>{
  reset();const before=state()
  app.saveRolePermissionChanges([{expected:role('one'),permissions:['dispatch.create']},{expected:role('two'),permissions:['qc.inspect']}])
  assert.deepEqual([...role('one').permissions].sort(),['dispatch.create','dispatch.read','orders.read','scheduling.read'].sort())
  assert.ok(role('two').permissions.includes('production.read'));assert.ok(role('two').permissions.includes('orders.read'))
  assert.deepEqual(state().access.assignments,before.access.assignments);assert.deepEqual(state().orders,before.orders)
  assert.equal(role('one').name,'Role one');assert.equal(state().audit.length,before.audit.length+1);assert.equal(state().audit[0].actor,'Nadia Rahma')
})
test('a stale second role prevents every role from being written',()=>{
  reset();const one=role('one'),two=role('two');app.saveAccessRole({...two,description:'Changed from another session'})
  unchanged(()=>app.saveRolePermissionChanges([{expected:one,permissions:['dispatch.create']},{expected:two,permissions:['qc.inspect']}]),/telah berubah/)
  assert.deepEqual(role('one').permissions,['orders.read'])
})
test('last-global-admin protection considers the complete final role set and rejects without partial writes',()=>{
  reset();const owner=role('builtin-owner')
  unchanged(()=>app.saveRolePermissionChanges([{expected:role('one'),permissions:['dispatch.create']},{expected:owner,permissions:owner.permissions.filter(id=>id!=='access.assign')}]),/terakhir/)
  assert.deepEqual(role('one').permissions,['orders.read'])
})
test('unknown permissions, duplicate role IDs, unknown roles and invalid batches preserve all state',()=>{
  reset()
  unchanged(()=>app.saveRolePermissionChanges([]),/unik/)
  unchanged(()=>app.saveRolePermissionChanges([{expected:role('one'),permissions:['orders.read']},{expected:role('one'),permissions:[]}]),/unik/)
  unchanged(()=>app.saveRolePermissionChanges([{expected:role('one'),permissions:['orders.read']},{expected:role('two'),permissions:['invented.permission']}]),/tidak dikenal/)
  unchanged(()=>app.saveRolePermissionChanges([{expected:{...role('one'),id:'missing'},permissions:[]}]),/telah berubah/)
})
test('read-only, branch-scoped, revoked and global-limited actors cannot escalate through a matrix batch',()=>{
  reset();app.setStaffContext({staffId:'dina',branchId:'sby1',role:'owner'});unchanged(()=>app.saveRolePermissionChanges([{expected:role('one'),permissions:['orders.read']}]),/roles.update/)
  app.setStaffContext({staffId:'nadia',branchId:'sby1'});app.saveAccessUser({id:'limited',name:'Limited',active:true});app.saveAccessRole({id:'limited-role',name:'Limited',description:'',active:true,permissions:['roles.update','orders.read']});app.saveRoleAssignment({id:'limited-grant',userId:'limited',roleId:'limited-role',branchIds:['*'],active:true,createdAt:'',updatedAt:''})
  app.setStaffContext({staffId:'limited',branchId:'sby1'});unchanged(()=>app.saveRolePermissionChanges([{expected:role('one'),permissions:['orders.read']},{expected:role('two'),permissions:['qc.inspect']}]),/Izin/)
  fixture(current=>({...current,access:{...current.access,assignments:current.access.assignments.map(grant=>grant.userId==='limited'?{...grant,active:false}:grant)}}));unchanged(()=>app.saveRolePermissionChanges([{expected:role('one'),permissions:[]}]),/roles.update/)
})
test('offline batches have no partial effects and semantically unchanged batches create no duplicate audit',()=>{
  reset();navigator.onLine=false;unchanged(()=>app.saveRolePermissionChanges([{expected:role('one'),permissions:['orders.cancel']},{expected:role('two'),permissions:[]}]),/Koneksi/);navigator.onLine=true
  const before=storage.get('lm-prototype-v2');app.saveRolePermissionChanges([{expected:role('one'),permissions:['orders.read','orders.read']}]);assert.equal(storage.get('lm-prototype-v2'),before)
})
test('saved matrix permissions affect effective access, retain grants and survive reload',async()=>{
  reset();app.saveAccessUser({id:'worker',name:'Worker',active:true});app.saveRoleAssignment({id:'worker-grant',userId:'worker',roleId:'one',branchIds:['sby1'],active:true,createdAt:'',updatedAt:''})
  app.saveRolePermissionChanges([{expected:role('one'),permissions:['support.update']}]);assert.equal(app.canForUser('worker','support.update','sby1'),true);assert.equal(app.canForUser('worker','support.update','sby2'),false)
  const grant=state().access.assignments.find(grant=>grant.id==='worker-grant')
  const reloaded=await load();reloaded.setStaffContext({staffId:'nadia',branchId:'sby1'});assert.equal(reloaded.canForUser('worker','support.update','sby1'),true)
  reloaded.saveRolePermissionChanges([{expected:role('one'),permissions:[]}]);assert.equal(reloaded.canForUser('worker','support.update','sby1'),false);assert.deepEqual(state().access.assignments.find(item=>item.id===grant.id),grant)
})
