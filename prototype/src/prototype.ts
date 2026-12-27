import { useSyncExternalStore } from 'react'
import { customerId, resetAuth } from './auth'
import { services, lineTotal, orderDiscount, estimateIncomplete, deliveryLost, addresses, type Order, type SupportRequest } from './data'
import { branches, pushNotif, resetCustomerData } from './store'
import { resolvePromo } from './orderOptions'
import { clearCourierPositions } from './courierTracking'
import { migrateOrder } from './orderBilling'
import { canDispatchDelivery, canScheduleDelivery, DEADLINE_HOURS } from './paymentPolicy'
import { getCancellationEligibility, resolvePickupAt, slotPickupAt } from './cancellationPolicy'
import { reconcilePayment } from './payments/reconcile'
import type { PaymentSnapshot } from './payments/contracts'
import { paymentsClient } from './payments/client'
import { createDemoCheckout, resolveDemoCheckout, type DemoPaymentMethod, type DemoPaymentOutcome } from './payments/demo'

import { loadUnits, validateBatch, validateClaim, validateJobs, validateBagDiscrepancy } from './workflow'
import { buildCustomerClaim, type ClaimDraft } from './claimSubmission'
import { appendRequestHistory, buildRequestReply, requestLabels } from './requestTracking'
import { buildSupportRequest, replySupportRequest, type SupportDraft } from './supportRequests'
import { getOrderTrackingState } from './orderTracking'
import { createJourneyDemoOrders, isJourneyDemoOrder, JOURNEY_DEMO_VERSION } from './demoOrders'
import { caseDemoGeneralKey, caseDemoKey, createCaseDemoData, type CaseDemoKind } from './demoCases'
import { getOrderContainers, migrateOperations, productionCorrection, productionLabels, validateContainerCount, withContainerCount, type ContainerKind, type ProductionStatus } from './operations'
import type { AccessState, InternalUser, AccessRole, RoleAssignment } from './access/types'
import { accessCan, effectivePermissions, migrateAccess, permissionClosure } from './access/rbac'
import { latestPickup, pendingRoutePickups, routePickupLoads, type RoutePickupLoad, type RouteBranchReceipt, type RouteBranchDraft } from './routeHandover'

export type Role = 'customer' | 'admin' | 'operator' | 'courier' | 'owner' | 'system'
export const roles: { id: Role; label: string; name: string; description: string }[] = [
  { id: 'customer', label: 'Pelanggan', name: 'Rina Pratiwi', description: 'Pesan, pantau, dan terima cucian' },
  { id: 'admin', label: 'Admin Cabang', name: 'Dina Safitri', description: 'Pesanan, dispatch, dan pembayaran' },
  { id: 'operator', label: 'Operator', name: 'Bima Putra', description: 'Inspeksi, produksi, dan quality control' },
  { id: 'courier', label: 'Kurir', name: 'Andi Prasetyo', description: 'Kunjungan dan serah terima barang' },
  { id: 'owner', label: 'Owner', name: 'Nadia Rahma', description: 'Kinerja, konfigurasi, dan akses staf' },
  { id: 'system', label: 'Pengelola Sistem', name: 'Satria', description: 'Monitoring, insiden, dan kesiapan rilis' },
]
export type Slot = { id: string; branchId: string; day: string; start: number; label: string; maxStops: number; maxUnits: number; closed: boolean }
export type Batch = { id: string; branchId: string; slotId: string; courier: string; vehicle: string; orderIds: string[]; completedOrderIds?: string[]; locked: boolean; departed: boolean; pickupLoads?:RoutePickupLoad[]; branchHandover?:RouteBranchReceipt; cancelled?: { at: string; by: string; reason: string } }
export type Staff = { id: string; name: string; role: Role; branchId: string; active: boolean; phone?: string }
export type Master = { id: string; group: string; name: string; value: string; active: boolean }
export type Audit = { id: string; at: string; actor: string; branchId: string; action: string; target: string }
export type Incident = { id: string; title: string; severity: string; status: 'open' | 'investigating' | 'resolved' }
export type State = {
  access: AccessState
  journeyDemoVersion?: number
  orders: Order[]; slots: Slot[]; batches: Batch[]; staff: Staff[]; masters: Master[]; audit: Audit[]; incidents: Incident[]
  checks: Record<string, boolean>; policies: { cutoff: number; claimHours: number; deliveryHours: number }
  supportRequests?: SupportRequest[]
  caseDemoLoads?: string[]
}
export const MAX_PICKUP_DAYS_AHEAD = 7
export const dateKey = (offset = 0) => new Date(Date.now() + offset * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
export const dayLabel = (day: string) => new Date(day + 'T12:00:00+07:00').toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' })
const normalizeDash = (value?: string) => value?.replace(/\s*[–—]\s*/g, '-') ?? ''
const sameSlotCaption = (a?: string, b?: string) => normalizeDash(a) === normalizeDash(b)
const newSeed = (id: string, stage: number, branchId = 'sby1'): Order => ({ id, code: `LM-261010-${id.slice(-4)}`, createdAt: '10 Okt 2026 · data demo', customerId: branchId === 'sby1' ? 'demo-rina' : 'demo-other', addressSnapshot: { ...addresses[0], lat: branches.find((b) => b.id === branchId)!.lat, lng: branches.find((b) => b.id === branchId)!.lng }, branchId, customerName: branchId === 'sby1' ? 'Rina Pratiwi' : 'Dewi Lestari', serviceIds: ['cks'], addressId: 'home', pickupSlot: `${dayLabel(dateKey(1))}, 10.00-12.00`, bags: 2, returnMethod: 'delivery', stage, pricing: 'estimated', payment: 'unpaid', estimate: [{ label: 'Cuci Kering Setrika', qty: 5, unit: 'kg', price: 10000 }, { label: 'Biaya jemput-antar', qty: 1, unit: '', price: 5000 }], eta: 'Diperbarui setelah inspeksi', assignedCourier: 'andi', jobs: [{ serviceId: 'cks', status: 'queued', reworks: 0 }], handover: 'direct' })
function seedSlots(): Slot[] {
  return branches.flatMap((branch) => Array.from({ length: MAX_PICKUP_DAYS_AHEAD + 1 }, (_, offset) => {
    const day = dateKey(offset)
    return [10, 16].map((start) => ({
      id: `${branch.id}-${day}-${start}`, branchId: branch.id, day, start,
      label: `${start}.00-${start + 2}.00`, maxStops: 8, maxUnits: 12, closed: false,
    }))
  }).flat())
}
function seed(): State {
  const slots = seedSlots()
  const staff: Staff[] = [
    { id: 'dina', name: 'Dina Safitri', role: 'admin', branchId: 'sby1', active: true },
    { id: 'bima', name: 'Bima Putra', role: 'operator', branchId: 'sby1', active: true },
    { id: 'andi', name: 'Andi Prasetyo', role: 'courier', branchId: 'sby1', active: true },
    { id: 'checker', name: 'Sari Wulandari', role: 'admin', branchId: 'sby1', active: true },
    { id: 'nadia', name: 'Nadia Rahma', role: 'owner', branchId: 'sby1', active: true },
    { id: 'satria', name: 'Satria', role: 'system', branchId: 'sby1', active: true },
  ]
  return {
    access: migrateAccess(staff, branches.map(branch => branch.id)),
    journeyDemoVersion: JOURNEY_DEMO_VERSION,
    orders: [...createJourneyDemoOrders(), ...branches.slice(1).map((b, i) => newSeed(`demo02${i}0`, 0, b.id))].map(order => ({ ...migrateOperations(migrateOrder(order)), pickupAt:resolvePickupAt(order, slots) })),
    slots,
    batches: [], staff,
    masters: [
      ...services.map((s) => ({ id: s.id, group: 'Layanan & tarif', name: s.name, value: `${s.price}/${s.unit}`, active: true })),
      ...branches.map((b) => ({ id: b.id, group: 'Cabang & cakupan', name: b.name, value: `${b.radiusKm} km · ${b.hours}`, active: true })),
      { id: 'vehicle1', group: 'Armada', name: 'Motor · L 1234 DM', value: '12 unit kantong', active: true },
      { id: 'vehicle2', group: 'Armada', name: 'Motor · L 5678 DM', value: '12 unit kantong', active: true },
      { id: 'q1', group: 'Checklist QC', name: 'Bersih, kering, rapi, jumlah sesuai', value: 'Wajib sebelum dikemas', active: true },
      { id: 'f1', group: 'Biaya', name: 'Jemput & antar (demo)', value: '5000', active: true },
      { id: 'p2', group: 'Metode pembayaran', name: 'DOKU', value: 'Belum terhubung', active: false },
      { id: 'c1', group: 'Kategori klaim', name: 'Barang rusak', value: 'Perlu bukti dan investigasi', active: true },
      { id: 'n1', group: 'Template notifikasi', name: 'Harga final', value: 'Invoice terbit. Cucian mulai dirawat dan pembayaran dapat dilakukan sekarang.', active: true },
    ], audit: [], incidents: [], checks: {}, supportRequests: [], policies: { cutoff: 90, claimHours: 48, deliveryHours: DEADLINE_HOURS },
  }
}
function normalizeState(saved: State): State {
  const access = migrateAccess(saved.staff, branches.map(branch => branch.id), saved.access)
  const staff = [...saved.staff]
  for (const user of access.users) if (!staff.some(item => item.id === user.id)) staff.push({ ...user, role:user.id === 'nadia' ? 'owner' : user.id === 'satria' ? 'system' : 'operator', branchId:branches[0].id })
  saved = { ...saved, access, staff }
  if ((saved.journeyDemoVersion ?? 0) < JOURNEY_DEMO_VERSION) {
    // Keep orders involved in actual demo interactions or support history.
    const preserved = saved.orders.filter(order => !isJourneyDemoOrder(order)
      || saved.audit.some(event => event.target === order.id || event.target === order.code)
      || saved.batches.some(batch => batch.orderIds.includes(order.id))
      || saved.supportRequests?.some(request => request.orderId === order.id))
    const existingIds = new Set(preserved.map(order => order.id))
    saved = { ...saved, journeyDemoVersion: JOURNEY_DEMO_VERSION, orders: [...createJourneyDemoOrders().filter(order => !existingIds.has(order.id)), ...preserved] }
  }
  const slots = saved.slots.map(slot => ({ ...slot, label: normalizeDash(slot.label) }))
  const batches=saved.batches.map(batch=>{if(batch.pickupLoads)return batch;const loads=routePickupLoads(saved,batch);return loads.length?{...batch,pickupLoads:loads}:batch})
  return { ...saved, slots, batches, supportRequests:saved.supportRequests??[], orders: saved.orders.map(order => ({ ...migrateOperations(migrateOrder(order)), pickupSlot: normalizeDash(order.pickupSlot), ...(order.delivery ? { delivery: { ...order.delivery, slot: normalizeDash(order.delivery.slot) } } : {}), pickupAt:resolvePickupAt(order, slots) })), policies: { ...saved.policies, deliveryHours: DEADLINE_HOURS },
    masters: saved.masters.filter(master => master.id !== 'p1').map(master => master.id === 'n1' ? { ...master, value: 'Invoice terbit. Cucian mulai dirawat dan pembayaran dapat dilakukan sekarang.' } : master) }
}
const KEY = 'lm-prototype-v2'
let state = seed()
try {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
  if (saved?.orders && Array.isArray(saved?.slots) && saved?.policies) {
    const existingSlotIds = new Set(saved.slots.map((slot: Slot) => slot.id))
    state = normalizeState({ ...saved, slots: [...saved.slots, ...seedSlots().filter((slot) => !existingSlotIds.has(slot.id))] })
    localStorage.setItem(KEY, JSON.stringify(state))
  }
} catch { /* seed */ }
const listeners = new Set<() => void>()
if (typeof window !== 'undefined') window.addEventListener('storage', event => {
  if (event.key !== KEY || !event.newValue) return
  try {
    const saved = JSON.parse(event.newValue)
    if (!Array.isArray(saved.orders) || !Array.isArray(saved.slots) || !saved.policies) return
    state = normalizeState(saved)
    notifyListeners()
  } catch { /* Ignore incomplete storage updates. */ }
})
function commit(next: State) {
  state = structuredClone(next)
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* session tetap berjalan */ }
  notifyListeners()
}
export function usePrototype<T>(select: (s: State) => T) {
  return useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f) }, () => select(state))
}
export function submitCustomerClaim(orderId: string, draft: ClaimDraft) {
  const order = state.orders.find(item => item.id === orderId)
  if (!order) throw new Error('Pesanan tidak ditemukan.')
  const claim = buildCustomerClaim(order, customerId(), draft)
  updateOrder({ ...order, claim })
  pushNotif({ kind:'claim', title:claim.escalation ? 'Pengajuan peninjauan terkirim' : 'Klaimmu sudah terkirim', body:`${order.code}: ${claim.type}. Lihat tanggapan tim kami di Permintaan bantuan.`, orderId }, order.customerId)
}
export function replyToCustomerRequest(orderId: string, message: string) {
  const order=state.orders.find(item=>item.id===orderId)
  if(!order) throw new Error('Permintaan tidak ditemukan.')
  const claim=buildRequestReply(order,customerId(),message)
  updateOrder({...order,claim},'Pelanggan','Melengkapi permintaan bantuan')
  pushNotif({kind:'claim',title:'Balasan permintaan terkirim',body:`${order.code}: informasi tambahan siap ditinjau petugas.`,orderId},order.customerId)
}
export function submitCustomerSupportRequest(orderId:string|undefined,draft:SupportDraft) {
  const order=orderId?state.orders.find(item=>item.id===orderId):undefined
  if(orderId&&!order)throw new Error('Pesanan tidak ditemukan.')
  const request=buildSupportRequest(customerId(),order,draft)
  if(state.supportRequests?.some(item=>item.customerId===request.customerId&&item.orderId===request.orderId&&item.type===request.type&&item.status!=='resolved'))throw new Error('Permintaan serupa masih diproses. Lihat perkembangannya di Permintaan bantuan.')
  changeInternal('Pelanggan',request.branchId??'unassigned','Mengajukan laporan bantuan',request.id,{supportRequests:[request,...state.supportRequests??[]]})
  pushNotif({kind:'claim',title:'Laporanmu sudah terkirim',body:`${request.type}. Lihat tanggapan tim kami di Permintaan bantuan.`,orderId},request.customerId)
  return request.id
}
export function replyToSupportRequest(requestId:string,message:string) {
  const current=state.supportRequests?.find(item=>item.id===requestId)
  if(!current)throw new Error('Permintaan tidak ditemukan.')
  const next=replySupportRequest(current,customerId(),message)
  changeInternal('Pelanggan',current.branchId??'unassigned','Melengkapi laporan bantuan',requestId,{supportRequests:state.supportRequests!.map(item=>item.id===requestId?next:item)})
  pushNotif({kind:'claim',title:'Balasan laporan terkirim',body:current.type,orderId:current.orderId},current.customerId)
}
export function handleSupportRequest(requestId:string,status:'reviewing'|'need_info'|'resolved',message:string) {
  const current=state.supportRequests?.find(item=>item.id===requestId)
  if(!current)throw new Error('Permintaan tidak ditemukan.')
  requirePermission('support.update',current.branchId??'*')
  if(!['reviewing','need_info','resolved'].includes(status)||current.status==='resolved')throw new Error('Status laporan tidak dapat diubah.')
  const text=message.trim()
  if(text.length<3||text.length>2000)throw new Error('Isi tanggapan antara 3 dan 2.000 karakter.')
  const actor=activeStaff()!.name
  const at=new Date().toISOString()
  const next:SupportRequest={...current,status,decision:text,updatedAt:at,history:[...current.history,{id:crypto.randomUUID(),at,author:actor,side:'staff',status,text}]}
  changeInternal(actor,current.branchId??'unassigned','Menangani laporan bantuan',requestId,{supportRequests:state.supportRequests!.map(item=>item.id===requestId?next:item)})
  pushNotif({kind:'claim',title:status==='need_info'?'Kami perlu informasi tambahan':status==='resolved'?'Laporan bantuan selesai':'Tanggapan tim kami tersedia',body:text,orderId:current.orderId},current.customerId)
}
/** Opt-in additive examples: repeated loads never overwrite existing records or test progress. */
export function loadCaseDemoData(kind:CaseDemoKind,branchId:string) {
  if(!['support','claims'].includes(kind)||!branches.some(branch=>branch.id===branchId))throw new Error('Pilih satu cabang untuk memuat data demo.')
  requirePermission(kind==='support'?'support.update':'claims.investigate',branchId)
  const key=caseDemoKey(kind,branchId),loaded=state.caseDemoLoads??[]
  const includeGeneral=kind==='support'&&can('support.update','*')&&!loaded.includes(caseDemoGeneralKey)&&!state.supportRequests?.some(request=>request.id==='demo-report-general')
  if(loaded.includes(key)&&!includeGeneral)return
  const examples=createCaseDemoData(kind,branchId,Date.now(),includeGeneral)
  const orders=loaded.includes(key)?[]:examples.orders.filter(order=>!state.orders.some(existing=>existing.id===order.id||existing.code===order.code))
  const validOrders=new Set([...state.orders,...orders].map(order=>order.id))
  const requests=examples.requests.filter(request=>(!loaded.includes(key)||!request.orderId)&&(!request.orderId||validOrders.has(request.orderId))&&!state.supportRequests?.some(existing=>existing.id===request.id))
  changeInternal(activeStaff()!.name,branchId,`Memuat data demo ${kind==='support'?'bantuan & laporan':'klaim & refund'}`,key,{orders:[...state.orders,...orders],supportRequests:[...(state.supportRequests??[]),...requests],caseDemoLoads:[...new Set([...loaded,key,...(includeGeneral?[caseDemoGeneralKey]:[])])]})
}
let staffContext: { role?: Role; branchId: string; staffId?: string } | undefined
let accessRevision = 0
let accessContext: { userId?:string; branchId:string; revision:number } = { branchId:'',revision:0 }
function notifyListeners() {
  accessContext = { userId:staffContext?.staffId, branchId:staffContext?.branchId??'', revision:++accessRevision }
  listeners.forEach(listener => listener())
}
const subscribe = (listener:()=>void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
export function setStaffContext(context?: typeof staffContext) {
   const next = context ? { ...context } : undefined
  if (JSON.stringify(next) === JSON.stringify(staffContext)) return
  staffContext = next
  notifyListeners()
}
export function activeStaff() {
  const user = state.access.users.find(user => user.id === staffContext?.staffId && user.active)
  return user ? { role:'operator' as Role, branchId:staffContext?.branchId??'', ...state.staff.find(staff => staff.id === user.id), ...user } : undefined
}
export function canForUser(userId: string, permission: string, branchId: string): boolean {
  if (branchId !== '*' && !branches.some(branch => branch.id === branchId)) return false
  return accessCan(state.access,userId,permission,branchId)
}
export function can(permission: string, branchId = staffContext?.branchId ?? ''): boolean {
  return !!staffContext?.staffId && canForUser(staffContext.staffId,permission,branchId)
}
export function getAccessibleBranches(userId = staffContext?.staffId): string[] {
  return userId ? branches.filter(branch => effectivePermissions(state.access,userId,branch.id).length > 0).map(branch => branch.id) : []
}
export function getAccessState(): AccessState { return structuredClone(state.access) }
export function usePermission(permission: string, branchId?: string): boolean {
  return useSyncExternalStore(subscribe,()=>can(permission,branchId),()=>false)
}
export function useAccessContext() { return useSyncExternalStore(subscribe,()=>accessContext,()=>accessContext) }
function requirePermission(permission:string,branchId = staffContext?.branchId??'') {
  if (!can(permission,branchId)) throw new Error(`Izin ${permission} diperlukan pada cabang ${branchId}.`)
}
function changeInternal(actor: string, branchId: string, action: string, target: string, patch: Partial<State>) {
  if (!navigator.onLine) throw new Error('Koneksi terputus. Sambungkan internet sebelum mengonfirmasi perubahan.')
  commit({ ...state, ...patch, audit: [{ id: crypto.randomUUID(), at: new Date().toISOString(), actor, branchId, action, target }, ...state.audit] })
}
export function change(_actor: string, branchId: string, action: string, target: string, patch: Partial<State>) {
  const keys = Object.keys(patch)
  if (!keys.length || keys.some(key => !['slots','masters','incidents','checks'].includes(key))) throw new Error('Perubahan ini harus melalui perintah domain yang tervalidasi.')
  if (keys.every(key => JSON.stringify(patch[key as keyof State]) === JSON.stringify(state[key as keyof State]))) return
  if (patch.slots) {
    if (new Set(patch.slots.map(slot => slot.id)).size !== patch.slots.length) throw new Error('ID slot harus unik.')
    if (state.slots.some(slot => !patch.slots!.some(next => next.id === slot.id))) throw new Error('Arsipkan slot tanpa menghapus riwayat.')
    for (const slot of patch.slots) {
      const before = state.slots.find(item => item.id === slot.id)
      if (JSON.stringify(before) === JSON.stringify(slot)) continue
      if (before && before.branchId !== slot.branchId) throw new Error('Cabang slot tidak dapat diubah.')
      if (!branches.some(branch => branch.id === slot.branchId)) throw new Error('Cabang slot tidak dikenal.')
      requirePermission('scheduling.update',slot.branchId)
      if (!Number.isInteger(slot.maxStops) || slot.maxStops <= 0 || !Number.isInteger(slot.maxUnits) || slot.maxUnits <= 0) throw new Error('Kapasitas slot harus positif.')
    }
  }
  if (patch.masters) {
    if (new Set(patch.masters.map(master => master.id)).size !== patch.masters.length) throw new Error('ID data induk harus unik.')
    const modules:Record<string,string> = { 'Layanan & tarif':'services','Cabang & cakupan':'branches','Armada':'fleet','Checklist QC':'policies','Biaya':'pricing','Metode pembayaran':'pricing','Kategori klaim':'policies','Template notifikasi':'templates' }
    if (state.masters.some(master => !patch.masters!.some(next => next.id === master.id))) throw new Error('Arsipkan data induk tanpa menghapus riwayat.')
    for (const master of patch.masters) {
      const before = state.masters.find(item => item.id === master.id)
      if (JSON.stringify(before) === JSON.stringify(master)) continue
      const module = modules[master.group]
      if (!module || before && before.group !== master.group) throw new Error('Kategori data induk tidak valid.')
      const verb = !before ? 'create' : before.active !== master.active ? 'archive' : 'update'
       requirePermission(`${module}.${module === 'policies' ? 'update' : verb}`,'*')
       if (before && (before.name !== master.name || before.value !== master.value)) requirePermission(`${module}.update`,'*')
    }
  }
  if (patch.incidents) {
    if (new Set(patch.incidents.map(incident => incident.id)).size !== patch.incidents.length) throw new Error('ID insiden harus unik.')
    if (state.incidents.some(item => !patch.incidents!.some(next => next.id === item.id))) throw new Error('Riwayat insiden tidak dapat dihapus.')
    for (const incident of patch.incidents) {
      const before = state.incidents.find(item => item.id === incident.id)
      if (JSON.stringify(before) !== JSON.stringify(incident)) requirePermission(`incidents.${before ? 'update' : 'create'}`,'*')
    }
  }
  if (patch.checks) requirePermission('readiness.update','*')
  changeInternal(activeStaff()!.name,branchId,action,target,patch)
}
export const orderTotal = (o: Order) => o.invoice?.total ?? (lineTotal(o.final ?? o.estimate) - orderDiscount(o))
export function updateOrder(o: Order, actor = 'Pelanggan', action = 'Memperbarui pesanan') {
  return updateOrderInternal(o, actor, action)
}
function updateOrderInternal(o: Order, actor: string, action: string, commanded = false, notify = true, completedBatchId?: string) {
  const previous = state.orders.find((x) => x.id === o.id)
  if (!previous) throw new Error('Pesanan tidak ditemukan.')
  if (actor === 'Pelanggan' && (!customerId() || previous.customerId !== customerId())) throw new Error('Masuk ke akun pemilik pesanan untuk melanjutkan.')
  if (o.payment !== previous.payment || JSON.stringify(o.paidVia) !== JSON.stringify(previous.paidVia) || o.paidAt !== previous.paidAt || o.paymentSource !== previous.paymentSource || o.demoPaymentMethod !== previous.demoPaymentMethod || JSON.stringify(o.checkout) !== JSON.stringify(previous.checkout)) throw new Error('Status pembayaran hanya dapat diperbarui melalui API pembayaran.')
  if(JSON.stringify(o.reconciliationRecord)!==JSON.stringify(previous.reconciliationRecord))throw new Error('Gunakan perintah pencocokan untuk mencatat nominal sumber dan pelaksana rekonsiliasi.')
  if (previous.pricing === 'finalized' && (JSON.stringify(o.final) !== JSON.stringify(previous.final) || JSON.stringify(o.invoice) !== JSON.stringify(previous.invoice))) throw new Error('Invoice final tidak dapat diubah dari browser.')
  if (o.customerId !== previous.customerId) throw new Error('Pemilik pesanan tidak dapat diubah.')
  for (const key of ['id', 'code', 'branchId', 'createdAt', 'serviceIds'] as const) {
    if (JSON.stringify(o[key]) !== JSON.stringify(previous[key])) throw new Error('Identitas pesanan dan layanan tidak dapat diubah.')
  }
  for (const key of ['readyAt', 'deliveryPaymentDeadline', 'handedOverAt'] as const) {
    if (previous[key] && o[key] !== previous[key]) throw new Error('Riwayat waktu dan batas pembayaran tidak dapat diubah; muat ulang pesanan terbaru.')
    if (key !== 'handedOverAt' && !previous[key] && o[key] !== previous[key]) throw new Error('Waktu kesiapan dan batas pembayaran dicatat oleh sistem.')
  }
  if (o.deliveryEligibilityLost !== previous.deliveryEligibilityLost) throw new Error('Kelayakan pengantaran ditetapkan oleh kebijakan pembayaran.')
  if (!commanded) for (const key of ['custody', 'handoffs', 'containers', 'packageCount'] as const) {
    if (JSON.stringify(o[key]) !== JSON.stringify(previous[key])) throw new Error('Riwayat custody, identitas label, dan pengemasan hanya dicatat melalui perintah operasional; muat ulang pesanan terbaru.')
  }
  if (previous.cancelled && JSON.stringify(o.cancelled) !== JSON.stringify(previous.cancelled)) throw new Error('Pembatalan yang sudah tercatat tidak dapat diubah atau dibatalkan kembali.')
  if (previous.cancelled && actor === 'Pelanggan') {
    const changedFields = (Object.keys({ ...previous, ...o }) as (keyof Order)[]).some(key => JSON.stringify(o[key]) !== JSON.stringify(previous[key]))
    if (changedFields) throw new Error('Pesanan yang sudah dibatalkan tidak dapat diubah.')
    return
  }
  const cancelling = !!o.cancelled && !previous.cancelled
  let cancellation = o.cancelled
  if (cancelling) {
    if (typeof o.cancelled?.reason !== 'string' || !o.cancelled.reason.trim() || o.cancelled.reason.trim().length > 300) throw new Error('Isi alasan pembatalan, maksimal 300 karakter.')
    if (actor === 'Pelanggan') {
      const cancellationNow = Date.now()
      const eligibility = getCancellationEligibility(previous, state.slots, state.batches, cancellationNow)
      if (!eligibility.allowed) throw new Error(eligibility.reason)
      const changedFields = (Object.keys({ ...previous, ...o }) as (keyof Order)[]).some(key => key !== 'cancelled' && JSON.stringify(o[key]) !== JSON.stringify(previous[key]))
      if (changedFields) throw new Error('Detail pesanan tidak dapat diubah bersamaan dengan pembatalan.')
      cancellation = { reason:o.cancelled.reason.trim(), at:new Date(cancellationNow).toISOString(), by:'customer', pickupAt:eligibility.pickupAt, deadline:eligibility.deadline }
    } else cancellation = { reason:o.cancelled.reason.trim(), at:new Date(Date.now()).toISOString(), by:'staff' }
  }
  const isCustomer = actor === 'Pelanggan'
  const role: Role = isCustomer ? 'customer' : staffContext?.role ?? 'operator'
   const interruptedPickup = commanded && !isCustomer && previous.stage<=1 && o.stage===0 && !o.pickupFailure && !o.assignedCourier && previous.custody?.holder==='customer' && can('scheduling.pickup',previous.branchId)
   const retryPickup = !!previous.pickupFailure && previous.stage <= 1 && o.stage === 0 && !o.pickupFailure || interruptedPickup
  const changed = (key: keyof Order) => JSON.stringify(o[key]) !== JSON.stringify(previous[key])
  const finalizingInspection = [3,4].includes(previous.stage) && o.stage === 5 && previous.pricing === 'estimated' && o.pricing === 'finalized'
  const operational = (['stage', 'jobs', 'bags', 'bagDiscrepancy', 'pricing', 'final', 'invoice', 'pickupFailure', 'pickupProof', 'handoverProof', 'handedOverAt', 'proofName', 'assignedCourier', 'delivery'] as (keyof Order)[]).some(changed)
  const permitted = (permission:string) => !isCustomer && can(permission,previous.branchId??'')
  const require = (permission:string) => requirePermission(permission,previous.branchId??'')
  if (!isCustomer && !activeStaff()) throw new Error('Pilih pengguna internal aktif sebelum memperbarui pesanan.')
  if (!isCustomer) {
    const handled = new Set<keyof Order>(['stage','jobs','bags','bagDiscrepancy','pricing','final','invoice','pickupFailure','pickupProof','handoverProof','handedOverAt','proofName','assignedCourier','delivery','claim','pickupSlot','pickupAt','custody','handoffs','containers','packageCount','storageLocation','eta'])
    const finance = new Set<keyof Order>(['posReference','reconciliation','paymentRecordedBy','paymentReference','paymentAmount','paymentEvidence'])
    for (const key of Object.keys({...previous,...o}) as (keyof Order)[]) if (changed(key)) {
      if (key === 'cancelled') require('orders.cancel')
      else if (finalizingInspection && ['note','priceVersion'].includes(key)) require('inspection.finalize')
      else if (finance.has(key)) require('reconciliation.update')
      else if (!handled.has(key)) require('orders.update')
    }
    if (changed('pickupSlot') || retryPickup) require('scheduling.pickup')
    if (changed('storageLocation') && !commanded) {
      require('packing.update')
      if (previous.stage < 6 || previous.custody?.holder !== 'branch' || !o.storageLocation?.trim()) throw new Error('Lokasi penyimpanan memerlukan paket siap dalam custody cabang.')
    }
    if (changed('eta') && !changed('stage') && !changed('delivery')) require('orders.update')
  }
  if (previous.cancelled && operational) throw new Error('Pesanan yang sudah dibatalkan tidak dapat diproses.')
  if (retryPickup) {
    if (!isCustomer) require('scheduling.pickup')
    const allowed: (keyof Order)[] = ['pickupSlot', 'pickupAt', 'stage', 'pickupFailure', 'assignedCourier']
    if ((Object.keys({ ...previous, ...o }) as (keyof Order)[]).some(key => changed(key) && !allowed.includes(key))) throw new Error('Penjemputan ulang hanya dapat mengubah jadwal kunjungan gagal.')
  }
  if (changed('pricing') || changed('final') || changed('invoice')) {
    require('inspection.finalize')
    if (![3, 4].includes(previous.stage) || o.stage !== 5 || previous.custody?.holder !== 'branch') throw new Error('Inspeksi memerlukan penerimaan fisik cabang.')
  }
  if (changed('bags') && !(previous.bagDiscrepancy?.status === 'open' && o.bagDiscrepancy?.status === 'resolved' && permitted('intake.resolve'))) throw new Error('Jumlah kantong hanya dikoreksi melalui keputusan selisih.')
   const recallingDelivery = commanded && [7,8].includes(previous.stage) && o.stage === 6 && o.custody?.holder==='branch' && permitted('handover.return') && o.delivery?.status === 'failed'
  if (changed('assignedCourier') && !((retryPickup || recallingDelivery) && !o.assignedCourier)) throw new Error('Penugasan kurir mengikuti batch cabang.')
  if (changed('stage')) {
    if (isCustomer && o.stage === 7) throw new Error('Pengantaran dijadwalkan oleh petugas cabang dengan izin scheduling.delivery, bukan pelanggan.')
    if (isCustomer && o.stage === 9) throw new Error('Penyerahan diperbarui oleh petugas cabang.')
    const legal = retryPickup || previous.stage === 0 && o.stage === 1 && permitted('visits.execute')
      || previous.stage === 1 && o.stage === 2 && permitted('visits.execute')
      || previous.stage === 2 && o.stage === 3 && permitted('intake.receive')
      || [3, 4].includes(previous.stage) && o.stage === 5 && permitted('inspection.finalize')
      || previous.stage === 5 && o.stage === 6 && commanded && permitted('packing.confirm')
      || [6, 7].includes(previous.stage) && o.stage === 7 && permitted('scheduling.delivery')
      || previous.stage === 7 && o.stage === 8 && permitted('visits.execute')
      || recallingDelivery
      || previous.stage === 8 && o.stage === 6 && permitted('visits.fail') && o.delivery?.status === 'failed'
      || previous.stage === 8 && o.stage === 9 && permitted('visits.execute')
      || previous.stage === 6 && o.stage === 9 && permitted('handover.branch')
    if (!legal) throw new Error('Transisi tahap tidak diizinkan; periksa peran, tahap, dan QC pesanan.')
    if (!commanded && !retryPickup && !([3, 4].includes(previous.stage) && o.stage === 5) && o.stage !== 7) throw new Error('Gunakan perintah operasional dengan jumlah fisik dan bukti untuk perjalanan atau serah terima barang.')
  }
  if (changed('pickupFailure') && !retryPickup && (!permitted('visits.fail') || previous.stage > 1 || !o.pickupFailure?.trim())) throw new Error('Kegagalan jemput hanya dicatat pada kunjungan aktif dengan izin visits.fail.')
  if (previous.pickupFailure && changed('stage') && !retryPickup) throw new Error('Jadwalkan ulang kunjungan gagal sebelum melanjutkan penjemputan.')
  if (changed('pickupProof') && !(permitted('visits.execute') && previous.stage === 1 && o.stage === 2)) throw new Error('Bukti jemput hanya dicatat saat serah terima.')
  if ((changed('handoverProof') || changed('handedOverAt')) && (o.stage !== 9 || previous.stage === 9)) throw new Error('Bukti penyerahan hanya dicatat saat serah terima.')
  if (changed('proofName') && !(permitted('inspection.finalize') && [3, 4].includes(previous.stage) && o.stage === 5 || permitted('visits.execute') && (previous.stage === 1 && o.stage === 2 || previous.stage === 8 && o.stage === 9) || permitted('handover.branch') && previous.stage === 6 && o.stage === 9)) throw new Error('Identitas bukti hanya dicatat saat inspeksi atau serah terima.')
  if (changed('delivery') && !(recallingDelivery || permitted('scheduling.delivery') && o.stage === 7 && o.delivery?.status === 'scheduled' || permitted('visits.execute') && (previous.stage === 7 && o.stage === 8 && o.delivery?.status === 'on_the_way' || previous.stage === 8 && o.stage === 6 && permitted('visits.fail') && o.delivery?.status === 'failed' || previous.stage === 8 && o.stage === 9 && o.delivery?.status === 'delivered'))) throw new Error('Transisi pengantaran tidak diizinkan.')
  validateClaim(previous, o, role, isCustomer ? undefined : permitted)
  validateJobs(previous, o, commanded)
  validateBagDiscrepancy(previous, o, role, isCustomer ? undefined : permitted)
   const visitAction = !retryPickup && !recallingDelivery && (changed('pickupFailure') || changed('pickupProof') || changed('stage') && (previous.stage <= 1 || previous.stage === 7 && o.stage === 8 || previous.stage === 8))
  if (visitAction) requireCourierVisit(previous)
  let repeatSchedule = o.repeatSchedule
  let pickupAt = resolvePickupAt(previous, state.slots)
  if (o.pickupAt !== previous.pickupAt && o.pickupSlot === previous.pickupSlot) throw new Error('Waktu penjemputan mengikuti slot yang tersimpan.')
  if (o.pickupSlot !== previous.pickupSlot) {
     if (!interruptedPickup && (previous.stage > 0 && !previous.pickupFailure || state.batches.some((b) => b.locked && b.orderIds.includes(o.id) && !b.completedOrderIds?.includes(o.id)))) throw new Error('Pesanan sudah masuk jadwal pelaksanaan kurir. Hubungi cabang untuk mengubah jadwal.')
    const slot = state.slots.find((s) => s.branchId === o.branchId && sameSlotCaption(`${dayLabel(s.day)}, ${s.label}`, o.pickupSlot))
    if (!slot || !slotAvailable(slot, o.bags + o.serviceIds.filter((id) => id === 'bed').length, o.id)) throw new Error('Jadwal sudah penuh atau batas pemesanannya lewat. Pilih jadwal lain.')
    pickupAt = slotPickupAt(slot)
    if (o.repeat) repeatSchedule = { day: slot.day, start: slot.start, lastDay: slot.day }
  }
  if (retryPickup && o.pickupSlot === previous.pickupSlot) {
    const slot = state.slots.find(slot => slot.branchId === o.branchId && sameSlotCaption(`${dayLabel(slot.day)}, ${slot.label}`, o.pickupSlot))
    if (!slot || !slotAvailable(slot, o.bags + o.serviceIds.filter(id => id === 'bed').length, o.id)) throw new Error('Pilih jadwal jemput ulang yang masih tersedia.')
  }
  if (o.cancelled && !previous.cancelled && previous.stage >= 2 && o.disposition !== 'returned') throw new Error('Barang sudah diambil. Selesaikan pengembalian sebelum menutup pesanan.')
  if (o.stage >= 5 && o.stage < 9 && !o.rejectedPrice && (o.pricing !== 'finalized' || !o.invoice)) throw new Error('Terbitkan harga final dan invoice sebelum produksi.')
  const schedulingDelivery = o.stage === 7 && (previous.stage !== 7 || JSON.stringify(previous.delivery) !== JSON.stringify(o.delivery))
  if (schedulingDelivery) {
    require('scheduling.delivery')
    if (!canScheduleDelivery(previous) || !(previous.stage === 6 || previous.delivery?.status === 'failed' || previous.stage === 7)) throw new Error('Pengantaran memerlukan seluruh cucian siap, pembayaran lunas, dan layanan antar aktif.')
    if (previous.custody?.holder !== 'branch') throw new Error('Terima kembali paket di cabang sebelum menjadwalkan pengantaran ulang.')
    if (state.batches.some(batch => batch.orderIds.includes(o.id) && !batch.completedOrderIds?.includes(o.id))) throw new Error('Lepaskan pesanan dari rute aktif sebelum mengubah jadwal antar.')
    const slot = state.slots.find(slot => slot.branchId === o.branchId && sameSlotCaption(`${dayLabel(slot.day)}, ${slot.label}`, o.delivery?.slot))
    if (o.delivery?.status !== 'scheduled' || !slot || !slotAvailable(slot, loadUnits(o), o.id)) throw new Error('Jadwal antar tidak tersedia atau kapasitas sudah penuh.')
  }
  if (actor === 'Pelanggan' && (operational && !retryPickup || JSON.stringify(o.delivery) !== JSON.stringify(previous.delivery))) throw new Error('Pengantaran dan penyerahan diperbarui oleh petugas cabang.')
  if ([7, 8].includes(o.stage) && !canScheduleDelivery(o)) throw new Error('Pengantaran memerlukan pembayaran lunas dan layanan antar aktif.')
  if (o.stage >= 6 && previous.stage < 6 && !o.jobs?.every((j) => j.status === 'packed')) throw new Error('Seluruh layanan harus lolos QC dan dikemas.')
  if (o.stage === 9 && previous.stage !== 9 && (previous.stage < 6 || previous.stage === 6 && o.returnMethod === 'delivery' && !deliveryLost(previous) || previous.stage >= 7 && !canDispatchDelivery(previous))) throw new Error('Periksa metode penyerahan dan kelayakan pengiriman sebelum serah terima.')
  if (o.stage === 9 && previous.stage !== 9 && (o.payment !== 'paid' || !o.handoverProof?.trim())) throw new Error('Penyerahan memerlukan pembayaran terverifikasi dan bukti.')
  validateContainerCount(o.bags)
  const at = new Date().toISOString()
  if (previous.stage === 1 && o.stage === 2 && (!o.pickupProof?.trim() || !o.proofName?.trim())) throw new Error('Penjemputan memerlukan bukti dan nama penyerah.')
  if (previous.stage === 1 && o.stage === 2 && previous.custody?.holder !== 'customer') throw new Error('Penjemputan memerlukan custody pelanggan.')
  if (o.stage === 9 && previous.stage !== 9 && !o.proofName?.trim()) throw new Error('Penyerahan memerlukan nama penerima dan bukti.')
  if (o.stage === 9 && previous.stage !== 9) validateContainerCount(o.packageCount!)
  if (previous.stage === 7 && o.stage === 8 && previous.custody?.holder !== 'courier') throw new Error('Paket harus dilepas cabang kepada kurir sebelum pengantaran.')
  if (previous.stage === 8 && o.stage === 9 && o.delivery?.status !== 'delivered') throw new Error('Penyerahan kurir harus menutup status pengantaran.')
  if (previous.stage === 2 && o.stage === 3 && previous.custody?.holder !== 'courier') throw new Error('Penerimaan memerlukan barang yang dibawa kurir.')
  if (o.stage === 9 && previous.stage !== 9 && previous.custody?.holder !== (previous.stage === 8 ? 'courier' : 'branch')) throw new Error('Custody barang tidak sesuai untuk penyerahan.')
  if (isCustomer && !cancelling && !retryPickup) {
    const customerFields = new Set<keyof Order>(['note','addressId','addressSnapshot','returnAddressId','returnAddressSnapshot','returnMethod','pickupSlot','pickupAt','handover','handoverPhoto','pickupCode','repeat','repeatPaused','repeatSchedule','claim','eta'])
    if ((Object.keys({...previous,...o}) as (keyof Order)[]).some(key => changed(key) && !customerFields.has(key))) throw new Error('Pengantaran, produksi, keuangan, dan penyerahan diperbarui oleh petugas berwenang.')
  }
  const readyAt = previous.readyAt ?? (o.stage >= 6 && previous.stage < 6 ? new Date().toISOString() : o.readyAt)
  const deliveryPaymentDeadline = previous.deliveryPaymentDeadline ?? (readyAt ? new Date(Date.parse(readyAt) + DEADLINE_HOURS * 3600000).toISOString() : undefined)
  if (!isCustomer) actor = activeStaff()!.name
   let claim=o.claim ? appendRequestHistory(previous.claim,o.claim,actor,new Date().toISOString()) : undefined
   // A user with both permissions may decide the claim and approve its unchanged
   // amount together. Otherwise claim approval and financial approval stay separate.
   if(claim?.status==='approved'&&previous.claim?.status==='reviewing'&&claim.refund&&can('refunds.approve',previous.branchId))claim={...claim,refundApproved:{amount:claim.refund,at:new Date().toISOString(),by:actor}}
  let next: Order = { ...o, claim, cancelled:cancellation, pickupAt, readyAt, deliveryPaymentDeadline, repeatSchedule, deliveryEligibilityLost: previous.deliveryEligibilityLost || deliveryLost(previous) || o.deliveryEligibilityLost }
  if (changed('bags')) next = withContainerCount(next, 'bag', next.bags)
  if (previous.stage === 1 && o.stage === 2) next = handoff(next, 'pickup', 'courier', o.bagDiscrepancy?.status === 'open' ? o.bagDiscrepancy.actual : o.bags, actor, at, undefined, {batchId:completedBatchId,driverId:activeStaff()!.id})
  if (previous.stage === 2 && o.stage === 3 && (!commanded || JSON.stringify(o.handoffs) === JSON.stringify(previous.handoffs))) next = handoff(next, 'intake', 'branch', o.bagDiscrepancy?.status === 'open' ? o.bagDiscrepancy.actual : o.bags, actor, at)
  if (o.stage === 9 && previous.stage !== 9) next = { ...handoff(next, previous.stage === 8 ? 'delivery' : 'branch_handover', 'recipient', o.packageCount!, actor, at), handedOverAt: at }
  const rescheduling = retryPickup || o.pickupSlot !== previous.pickupSlot
  if (rescheduling) next.assignedCourier = undefined
  const batches = cancelling || rescheduling ? state.batches.flatMap(batch => {
    if (!batch.orderIds.includes(o.id)) return [batch]
    if (batch.completedOrderIds?.includes(o.id)) return [batch]
    const orderIds = batch.orderIds.filter(id => id !== o.id)
    return [{ ...batch, orderIds:batch.orderIds, completedOrderIds:[...new Set([...(batch.completedOrderIds??[]),o.id])], ...(orderIds.length ? {} : {cancelled:{at,by:actor,reason:cancelling ? 'Pesanan dibatalkan' : 'Jadwal diubah'}}) }]
  }) : state.batches.map((b) => !b.cancelled && b.orderIds.includes(o.id) && !b.completedOrderIds?.includes(o.id) && (!completedBatchId || b.id === completedBatchId) && ([2, 9].includes(o.stage) || !!o.pickupFailure || o.delivery?.status === 'failed') ? { ...b, completedOrderIds: [...(b.completedOrderIds ?? []), o.id], ...(previous.stage===1&&o.stage===2?{pickupLoads:[...routePickupLoads(state,b),{orderId:o.id,pickupHandoffId:latestPickup(next)!.id,count:latestPickup(next)!.count}]}:{}) } : b)
  if (actor !== 'Pelanggan' && activeStaff()) actor = activeStaff()!.name
  changeInternal(actor, o.branchId ?? 'sby1', cancelling ? 'Membatalkan pesanan' : action, o.code, { orders: state.orders.map((x) => x.id === o.id ? next : x), batches })
  if (cancelling) pushNotif({ kind:'status', title:`${next.code} dibatalkan`, body:actor === 'Pelanggan' ? 'Pesanan dibatalkan. Jadwal jemput sudah dilepas.' : 'Cabang sudah mencatat pembatalan pesananmu.', orderId:next.id }, next.customerId)
  else if (previous.pricing === 'estimated' && next.pricing === 'finalized') pushNotif({ kind: 'price', title: 'Tagihanmu sudah tersedia', body: `${next.code}: cek rincian tagihan. Kamu bisa membayar selama cucian dirawat; lunasi sebelum diserahkan.`, orderId: next.id }, next.customerId)
  else if (notify && actor !== 'Pelanggan') {
    const tracking = getOrderTrackingState(next)
    const claimUpdate = next.claim && JSON.stringify(next.claim) !== JSON.stringify(previous.claim) ? next.claim : undefined
    if (previous.readyAt && previous.stage === next.stage && !claimUpdate && JSON.stringify(getOrderTrackingState(previous)) === JSON.stringify(tracking)) return
    pushNotif({ kind: 'status', title: claimUpdate ? requestLabels[claimUpdate.status] : tracking.title, body: `${next.code}: ${claimUpdate ? claimUpdate.decision || 'Lihat perkembangannya di Permintaan bantuan.' : tracking.description}`, orderId: next.id }, next.customerId)
  }
}

function operationalOrder(orderId: string, permission: string): { order: Order; staff: InternalUser } {
  const order = state.orders.find(item => item.id === orderId)
  if (!order) throw new Error('Pesanan tidak ditemukan.')
  requirePermission(permission,order.branchId??'')
  const staff = activeStaff()
  if (!staff) throw new Error('Pilih staf aktif pada cabang ini.')
  if (order.cancelled || order.rejectedPrice) throw new Error('Pesanan ditutup atau tertahan dan tidak dapat diproses.')
  return { order, staff }
}

function requireCourierVisit(order: Order) {
  const staff = activeStaff()
  const batch=state.batches.find(batch => !batch.cancelled && batch.branchId === order.branchId && batch.courier === staff?.id && batch.locked && batch.departed && batch.orderIds.includes(order.id) && !batch.completedOrderIds?.includes(order.id))
  if (!staff || !can('visits.execute',order.branchId??'') || staff.id !== order.assignedCourier || !batch) throw new Error('Kunjungan harus ditugaskan kepada akun aktif dan batch terkunci sudah berangkat.')
  return batch
}

function handoff(order: Order, kind: NonNullable<Order['handoffs']>[number]['kind'], holder: NonNullable<Order['custody']>['holder'], count: number, by: string, at = new Date().toISOString(), note?: string, metadata?:Pick<NonNullable<Order['handoffs']>[number],'batchId'|'driverId'|'recipientName'|'routeHandoverId'>): Order {
  validateContainerCount(count)
  // The audit actor follows the active staff identity, never a presentation label.
  by = activeStaff()?.name ?? by
  return { ...order, custody: { holder, at, by }, handoffs: [...order.handoffs ?? [], { id: crypto.randomUUID(), kind, count, by, at, ...(note?.trim() ? { note: note.trim() } : {}), ...metadata }] }
}

export function receiveAtBranch(orderId: string, actualBags: number, note?: string) {
  const { order, staff } = operationalOrder(orderId, 'intake.receive')
  validateContainerCount(actualBags)
  if (order.stage !== 2 || order.custody?.holder !== 'courier') throw new Error('Penerimaan hanya untuk cucian yang sudah dijemput dan dibawa kurir.')
  updateOrderInternal(branchReceiptOrder(order,actualBags,staff.name,note), staff.name, `Menerima ${actualBags} kantong di cabang${note?.trim() ? `: ${note.trim()}` : ''}`, true)
}
function branchReceiptOrder(order:Order,actualBags:number,by:string,note?:string,at?:string,metadata?:Pick<NonNullable<Order['handoffs']>[number],'batchId'|'driverId'|'recipientName'|'routeHandoverId'>) {
  const pickupDiscrepancy = order.bagDiscrepancy?.status === 'open' ? order.bagDiscrepancy : undefined
  const discrepancy = actualBags !== order.bags || pickupDiscrepancy ? { expected: order.bags, actual: actualBags,
     reason: [pickupDiscrepancy ? `Penjemputan mencatat ${pickupDiscrepancy.actual} kantong; cabang menerima ${actualBags} kantong. ${pickupDiscrepancy.reason}` : 'Jumlah fisik saat penerimaan berbeda.', note?.trim()].filter(Boolean).join(' '),
     reporter: by, status: 'open' as const } : order.bagDiscrepancy
  return handoff({ ...order, stage: 3, bagDiscrepancy: discrepancy }, 'intake', 'branch', actualBags, by, at, note,metadata)
}

/** A completed pickup visit is not a branch receipt. Validate the entire route before one commit. */
export function handoverRouteAtBranch(batchId:string,draft:RouteBranchDraft):RouteBranchReceipt {
  const batch=state.batches.find(item=>item.id===batchId)
  if(!batch)throw new Error('Rute tidak ditemukan.')
  requirePermission('visits.execute',batch.branchId)
  const driver=activeStaff()
  if(!driver||driver.id!==batch.courier)throw new Error('Penyerahan hanya untuk driver yang ditugaskan pada rute ini.')
  if(batch.cancelled||!batch.locked||!batch.departed)throw new Error('Penyerahan memerlukan rute terkunci yang sudah berangkat.')
  if(batch.orderIds.some(id=>!batch.completedOrderIds?.includes(id)))throw new Error('Selesaikan atau catat kegagalan seluruh titik rute sebelum menyerahkan kantong.')
  if(!draft||typeof draft.recipientName!=='string'||!draft.recipientName.trim()||draft.recipientName.trim().length>120||typeof draft.proof!=='string'||!draft.proof.trim()||draft.proof.length>700000)throw new Error('Isi nama penerima cabang dan bukti penyerahan yang valid.')
  if(!Array.isArray(draft.items)||!draft.items.length||draft.items.length>8||new Set(draft.items.map(item=>item?.orderId)).size!==draft.items.length)throw new Error('Daftar penyerahan harus berisi pesanan unik dari rute ini.')
  const items=draft.items.map(item=>{
    if(!item||typeof item.orderId!=='string'||item.note!==undefined&&typeof item.note!=='string')throw new Error('Identitas pesanan dan catatan penyerahan tidak valid.')
    validateContainerCount(item.count)
    const note=item.note?.trim()
    if(note&&note.length>1000)throw new Error('Catatan penyerahan maksimal 1000 karakter.')
    return {orderId:item.orderId,count:item.count,...(note?{note}:{})}
  }).sort((a,b)=>a.orderId.localeCompare(b.orderId))
  const normalized={recipientName:draft.recipientName.trim(),proof:draft.proof.trim(),items}
  if(batch.branchHandover){
    const recorded={recipientName:batch.branchHandover.recipientName,proof:batch.branchHandover.proof,items:batch.branchHandover.items.map(({orderId,count,note})=>({orderId,count,...(note?{note}:{})})).sort((a,b)=>a.orderId.localeCompare(b.orderId))}
    if(JSON.stringify(recorded)!==JSON.stringify(normalized))throw new Error('Rute sudah diserahkan. Muat ulang riwayat; penerimaan tidak dapat ditimpa.')
    return structuredClone(batch.branchHandover)
  }
  const loads=pendingRoutePickups(state,batch)
  if(!loads.length||loads.length!==items.length||items.some(item=>!loads.some(load=>load.orderId===item.orderId)))throw new Error('Daftar harus sesuai seluruh kantong jemput yang masih dibawa dari rute ini. Muat ulang rute.')
  const at=new Date().toISOString(),id=crypto.randomUUID()
  const nextOrders=new Map<string,Order>()
  const receiptItems=items.map(item=>{
    const load=loads.find(load=>load.orderId===item.orderId)!,order=load.order,pickup=latestPickup(order)
    if(order.cancelled||order.rejectedPrice||order.assignedCourier!==driver.id||order.branchId!==batch.branchId||!pickup||pickup.id!==load.pickupHandoffId||pickup.batchId&&pickup.batchId!==batch.id||pickup.driverId&&pickup.driverId!==driver.id)throw new Error('Pesanan harus berhasil dijemput oleh driver dan rute ini, serta masih dibawa ke cabang.')
    if((item.count!==order.bags||item.count!==load.count)&&!item.note)throw new Error(`Isi catatan selisih untuk ${order.code}.`)
    const next=branchReceiptOrder(order,item.count,driver.name,item.note,at,{batchId:batch.id,driverId:driver.id,recipientName:normalized.recipientName,routeHandoverId:id})
    nextOrders.set(order.id,next)
    return {...item,pickupHandoffId:load.pickupHandoffId}
  })
  if(!navigator.onLine)throw new Error('Koneksi terputus. Sambungkan internet sebelum mengonfirmasi perubahan.')
  const branchHandover:RouteBranchReceipt={id,at,driverId:driver.id,driverName:driver.name,...normalized,items:receiptItems}
  const audit:Audit[]=[{id:crypto.randomUUID(),at,actor:driver.name,branchId:batch.branchId,action:`Menyerahkan ${items.length} pesanan jemput ke cabang kepada ${normalized.recipientName}`,target:batch.id},...loads.map(load=>({id:crypto.randomUUID(),at,actor:driver.name,branchId:batch.branchId,action:`Diterima cabang melalui penyerahan rute ${batch.id} · ${nextOrders.get(load.orderId)!.handoffs!.at(-1)!.count} kantong · Penerima ${normalized.recipientName}`,target:load.order.code}))]
  commit({...state,orders:state.orders.map(order=>nextOrders.get(order.id)??order),batches:state.batches.map(item=>item.id===batch.id?{...item,pickupLoads:routePickupLoads(state,batch),branchHandover}:item),audit:[...audit,...state.audit]})
  nextOrders.forEach(order=>pushNotif({kind:'status',title:'Diterima cabang',body:`${order.code}: kantong sudah diterima cabang.${order.bagDiscrepancy?.status==='open'?' Selisih jumlah sedang ditindaklanjuti.':' Selanjutnya pemeriksaan kondisi dan kuantitas.'}`,orderId:order.id},order.customerId))
  return structuredClone(branchHandover)
}

export type ProductionOptions = { qcPassed?: boolean; reason?: string; packageCount?: number; storageLocation?: string }
export function correctProductionJob(orderId: string, expected: Pick<NonNullable<Order['jobs']>[number], 'serviceId' | 'status' | 'updatedAt'>, reason: string) {
  const { order, staff } = operationalOrder(orderId, 'production.read')
  if (order.stage !== 5 || order.pricing !== 'finalized' || !order.invoice || order.custody?.holder !== 'branch' || order.bagDiscrepancy?.status === 'open') throw new Error('Status hanya bisa dikoreksi saat pesanan masih dalam perawatan di cabang.')
  const job = order.jobs?.find(item => item.serviceId === expected.serviceId)
  if (!job || job.status !== expected.status || job.updatedAt !== expected.updatedAt) throw new Error('Status layanan sudah berubah. Buka kembali kartu terbaru.')
  const correction = productionCorrection(job)
  if (!correction) throw new Error('Status ini tidak bisa dikoreksi. Hasil QC yang sudah dicatat tidak boleh dihapus.')
  requirePermission(correction.permission, order.branchId)
  if (job.status === 'qc') requirePermission('qc.read', order.branchId)
  const note = reason.trim()
  if (!note || note.length > 300) throw new Error('Isi alasan koreksi, maksimal 300 karakter.')
  const jobs = order.jobs!.map(item => item === job ? { ...job, status: correction.to, updatedAt: new Date().toISOString() } : item)
  updateOrderInternal({ ...order, jobs }, staff.name, `Koreksi status produksi ${job.serviceId}: ${productionLabels[job.status]} → ${productionLabels[correction.to]} · ${note}`, true, false)
}

export function moveProductionJob(orderId: string, serviceId: string, status: ProductionStatus, options: ProductionOptions = {}) {
  const wasQC = state.orders.find(order => order.id === orderId)?.jobs?.find(job => job.serviceId === serviceId)?.status === 'qc'
  const permission = status === 'working' ? 'production.start' : status === 'rework' ? 'qc.rework' : status === 'packed' ? 'packing.confirm' : wasQC ? 'qc.inspect' : 'production.complete'
  const { order, staff } = operationalOrder(orderId, permission)
  if (order.stage !== 5 || order.pricing !== 'finalized' || !order.invoice || order.custody?.holder !== 'branch' || order.bagDiscrepancy?.status === 'open') throw new Error('Produksi memerlukan inspeksi final dan barang diterima cabang tanpa selisih terbuka.')
  const current = order.jobs?.find(job => job.serviceId === serviceId)
  if (!current) throw new Error('Pekerjaan layanan tidak ditemukan.')
  const transitions: Record<ProductionStatus, ProductionStatus[]> = { queued: ['working'], working: ['qc'], qc: ['qc', 'rework', 'packed'], rework: ['working'], packed: [] }
  if (!transitions[current.status]?.includes(status)) throw new Error('Transisi pekerjaan tidak diizinkan.')
  const repeatedRework = current.status === 'qc' && status === 'rework' && current.reworks >= 1
  if (repeatedRework) requirePermission('qc.approve_rework',order.branchId)
  if (current.status === 'qc' && status === 'qc') requirePermission('qc.inspect',order.branchId)
   if (options.qcPassed != null) requirePermission('qc.inspect',order.branchId)
   if(status==='rework'&&current.qc?.passed!==false)requirePermission('qc.inspect',order.branchId)
  const reason = options.reason?.trim()
  if ((status === 'rework' || options.qcPassed === false) && !reason) throw new Error('Isi alasan kegagalan QC atau rework.')
  if (options.qcPassed != null && current.status !== 'qc') throw new Error('Hasil QC hanya dicatat pada tahap pemeriksaan QC.')
  if (status === 'packed' && (!(options.qcPassed === true || current.qc?.passed) || options.qcPassed === false)) throw new Error('Pengemasan memerlukan QC lulus pada percobaan ini.')
  if (status === 'qc' && current.status === 'qc' && options.qcPassed == null) throw new Error('Pilih hasil QC untuk dicatat.')
  if (status === 'rework' && options.qcPassed === true) throw new Error('Rework tidak dapat mencatat QC lulus.')
  const at = new Date().toISOString()
   const qc = status === 'working' ? undefined : status === 'rework' ? current.qc?.passed===false?current.qc:{ passed: false, at, by: staff.name, note: reason } : options.qcPassed != null ? { passed: options.qcPassed, at, by: staff.name, ...(reason ? { note: reason } : {}) } : current.qc
  const job = { ...current, status, reworks: current.reworks + (status === 'rework' ? 1 : 0), qc, assignedTo: current.assignedTo ?? staff.id, updatedAt: at }
  const jobs = order.jobs!.map(item => item.serviceId === serviceId ? job : item)
  const ready = jobs.every(item => item.status === 'packed')
  let next: Order = { ...order, jobs, stage: ready ? 6 : 5 }
  if (ready) {
    validateContainerCount(options.packageCount!)
    if (!options.storageLocation?.trim()) throw new Error('Isi lokasi penyimpanan paket akhir.')
    next = withContainerCount({ ...next, packageCount: options.packageCount, storageLocation: options.storageLocation.trim() }, 'package', options.packageCount!)
    if (next.returnMethod === 'delivery' && loadUnits(next) > 12) throw new Error('Muatan paket melebihi kapasitas antar 12 unit. Sesuaikan kemasan sebelum menyatakan pesanan siap; barang besar memakai tambahan unit.')
  }
  updateOrderInternal(next, staff.name, ready ? 'Seluruh layanan lolos QC & dikemas' : `Produksi ${serviceId}: ${status}${reason ? ` · ${reason}` : ''}`, true)
}

export function startCourierVisit(orderId: string) {
  const { order, staff } = operationalOrder(orderId, 'visits.execute')
  requireCourierVisit(order)
  if (!(order.stage === 0 && !order.pickupFailure || order.stage === 7 && order.delivery?.status === 'scheduled')) throw new Error('Kunjungan tidak berada pada tahap mulai perjalanan.')
  updateOrderInternal(order.stage === 0 ? { ...order, stage: 1 } : { ...order, stage: 8, delivery: { ...order.delivery!, status: 'on_the_way' } }, staff.name, 'Memulai kunjungan kurir', true)
}

export type CourierHandover = { bags: number; recipient: string; proof: string }
function validateCustomerHandover(details: CourierHandover) {
  validateContainerCount(details.bags)
  if (!details.recipient.trim() || !details.proof.trim()) throw new Error('Serah terima memerlukan nama penerima/penyerah dan bukti.')
}
export function completeCourierPickup(orderId: string, details: CourierHandover) {
  const { order, staff } = operationalOrder(orderId, 'visits.execute')
  const batch=requireCourierVisit(order)
  validateCustomerHandover(details)
  if (order.stage !== 1 || order.custody?.holder !== 'customer' || order.pickupFailure) throw new Error('Penjemputan harus dimulai sebelum serah terima pelanggan.')
  const bagDiscrepancy = details.bags === order.bags ? order.bagDiscrepancy : { expected: order.bags, actual: details.bags, reason: 'Jumlah fisik saat penjemputan berbeda.', reporter: staff.name, status: 'open' as const }
  updateOrderInternal({ ...order, stage: 2, pickupProof: details.proof.trim(), proofName: details.recipient.trim(), bagDiscrepancy }, staff.name, `Menerima ${details.bags} kantong dari ${details.recipient.trim()}`, true, true, batch.id)
}
export function completeCourierDelivery(orderId: string, details: CourierHandover) {
  const { order, staff } = operationalOrder(orderId, 'visits.execute')
  requireCourierVisit(order)
  validateCustomerHandover(details)
  if (order.stage !== 8 || order.delivery?.status !== 'on_the_way' || details.bags !== order.packageCount) throw new Error('Cocokkan jumlah paket dan tahap pengantaran sebelum penyerahan.')
  updateOrderInternal({ ...order, stage: 9, handoverProof: details.proof.trim(), proofName: details.recipient.trim(), delivery: { ...order.delivery, status: 'delivered' } }, staff.name, `Menyerahkan ${details.bags} paket kepada ${details.recipient.trim()}`, true)
}
export function completeBranchHandover(orderId: string, details: CourierHandover) {
  const { order, staff } = operationalOrder(orderId, 'handover.branch')
  validateCustomerHandover(details)
  if (order.stage !== 6 || order.custody?.holder !== 'branch' || details.bags !== order.packageCount) throw new Error('Penyerahan cabang memerlukan tahap siap, custody cabang, dan jumlah paket sesuai.')
  if (order.payment !== 'paid') throw new Error('Penyerahan cabang memerlukan pembayaran lunas.')
  if (order.returnMethod !== 'branch' && !deliveryLost(order)) throw new Error('Penyerahan cabang hanya untuk metode ambil di cabang atau layanan antar yang sudah tidak berlaku.')
  updateOrderInternal({ ...order, stage: 9, handoverProof: details.proof.trim(), proofName: details.recipient.trim() }, staff.name, `Menyerahkan ${details.bags} paket di cabang kepada ${details.recipient.trim()}`, true)
}
export function failCourierVisit(orderId: string, reason: string) {
  const { order, staff } = operationalOrder(orderId, 'visits.fail')
  requireCourierVisit(order)
  if (!reason.trim()) throw new Error('Isi alasan kunjungan gagal.')
  if (![0, 1, 8].includes(order.stage)) throw new Error('Kunjungan tidak dapat ditandai gagal pada tahap ini.')
  updateOrderInternal(order.stage <= 1 ? { ...order, pickupFailure: reason.trim() } : { ...order, stage: 6, delivery: { ...order.delivery!, status: 'failed', failReason: reason.trim() } }, staff.name, `Kunjungan gagal: ${reason.trim()}`, true)
}

export function releaseForDelivery(orderId: string, count: number) {
  const { order, staff } = operationalOrder(orderId, 'handover.release')
  validateContainerCount(count)
  const batch = state.batches.find(batch => !batch.cancelled && batch.branchId === order.branchId && batch.orderIds.includes(orderId) && !batch.completedOrderIds?.includes(orderId))
  if (order.stage !== 7 || order.delivery?.status !== 'scheduled' || !canDispatchDelivery(order) || order.custody?.holder !== 'branch' || count !== order.packageCount || !batch?.locked || batch.departed || batch.courier !== order.assignedCourier || !canForUser(batch.courier,'visits.execute',order.branchId??'')) throw new Error('Pelepasan memerlukan paket sesuai, lunas, custody cabang, dan kurir pada batch terkunci yang belum berangkat.')
  updateOrderInternal(handoff(order, 'dispatch', 'courier', count, staff.name, undefined, `Diserahkan kepada ${batch.courier}`,{batchId:batch.id,driverId:batch.courier}), staff.name, `Melepas ${count} paket kepada kurir ${batch.courier}`, true, false)
}
export function recallDeliveryRelease(orderId: string, count: number, reason: string) {
  const { order, staff } = operationalOrder(orderId, 'handover.return')
  validateContainerCount(count)
  if (!reason.trim()) throw new Error('Isi alasan penarikan kembali paket.')
  const batch = state.batches.find(batch => !batch.cancelled && batch.branchId === order.branchId && batch.courier === order.assignedCourier && batch.orderIds.includes(orderId) && !batch.completedOrderIds?.includes(orderId))
  if (order.stage !== 7 || order.delivery?.status !== 'scheduled' || order.custody?.holder !== 'courier' || count !== order.packageCount || !batch?.locked || batch.departed || !order.handoffs?.some(event => event.kind === 'dispatch')) throw new Error('Penarikan kembali memerlukan jumlah paket sesuai dan pelepasan pada rute terkunci yang belum berangkat.')
  const next = handoff({ ...order, stage: 6, assignedCourier: undefined, delivery: { ...order.delivery, status: 'failed', failReason: reason.trim() } }, 'failed_return', 'branch', count, staff.name, undefined, reason)
  updateOrderInternal(next, staff.name, `Menarik kembali ${count} paket sebelum rute berangkat: ${reason.trim()}`, true, true, batch.id)
}
export function acceptFailedDeliveryReturn(orderId: string, count: number, note?: string) {
  const { order, staff } = operationalOrder(orderId, 'handover.return')
  validateContainerCount(count)
  if (order.stage !== 6 || order.delivery?.status !== 'failed' || order.custody?.holder !== 'courier' || count !== order.packageCount) throw new Error('Penerimaan kembali memerlukan pengantaran gagal, custody kurir, dan jumlah paket sesuai.')
  updateOrderInternal(handoff(order, 'failed_return', 'branch', count, staff.name, undefined, note), staff.name, `Menerima kembali ${count} paket gagal antar${note?.trim() ? `: ${note.trim()}` : ''}`, true, false)
}

/** Physical receipt closes a running visit without pretending another driver delivered it. */
export function receiveUnconfirmedCourierReturn(orderId:string,count:number,reason:string) {
  const {order,staff}=operationalOrder(orderId,'handover.return')
  validateContainerCount(count)
  const batch=state.batches.find(b=>!b.cancelled&&b.departed&&b.locked&&b.courier===order.assignedCourier&&b.orderIds.includes(orderId)&&!b.completedOrderIds?.includes(orderId))
  if(![7,8].includes(order.stage)||order.custody?.holder!=='courier'||count!==order.packageCount||!batch||reason.trim().length<3)throw new Error('Penerimaan memerlukan seluruh paket dari rute berjalan, jumlah sesuai, dan alasan pengembalian.')
  const next=handoff({...order,stage:6,assignedCourier:undefined,delivery:{...order.delivery!,status:'failed',failReason:'Pengantaran tidak dapat dilanjutkan; paket sudah kembali ke cabang.'}},'failed_return','branch',count,staff.name,undefined,reason)
  updateOrderInternal(next,staff.name,`Menerima ${count} paket dari rute berjalan: ${reason.trim()}`,true,true,batch.id)
}

/** Administrative interruption is distinct from a courier's physical pickup confirmation. */
export function interruptPickupVisit(orderId:string,slotId:string,reason:string) {
  const {order,staff}=operationalOrder(orderId,'scheduling.pickup')
  const batch=state.batches.find(b=>!b.cancelled&&b.locked&&b.courier===order.assignedCourier&&b.orderIds.includes(orderId)&&!b.completedOrderIds?.includes(orderId))
  const slot=state.slots.find(s=>s.id===slotId&&s.branchId===order.branchId)
  if(order.stage>1||order.custody?.holder!=='customer'||!batch||!slot||reason.trim().length<3||!slotAvailable(slot,loadUnits(order),order.id))throw new Error('Jadwal ulang memerlukan kunjungan aktif yang belum mengambil barang, slot tersedia dan alasan.')
  updateOrderInternal({...order,stage:0,pickupFailure:undefined,assignedCourier:undefined,pickupSlot:`${dayLabel(slot.day)}, ${slot.label}`},staff.name,`Menghentikan kunjungan jemput dan menjadwalkan ulang: ${reason.trim()}`,true,false,batch.id)
  pushNotif({kind:'status',title:'Jadwal jemput diperbarui cabang',body:`${order.code}: cabang mengatur penjemputan ${dayLabel(slot.day)}, ${slot.label} WIB.`,orderId},order.customerId)
}
export function recordTicketPrint(orderId: string, kind: ContainerKind, containerIds: string[]) {
  const { order, staff } = operationalOrder(orderId, 'labels.print')
  if (!['bag', 'package'].includes(kind)) throw new Error('Jenis label tidak valid.')
  const containers = getOrderContainers(order, kind)
  if (!containerIds.length || new Set(containerIds).size !== containerIds.length || containerIds.some(id => !containers.some(container => container.id === id))) throw new Error('Pilih identitas label yang valid dan unik pada pesanan ini.')
  if (kind === 'package' && order.stage < 6) throw new Error('Label paket tersedia setelah pengemasan akhir.')
  const reprint = state.audit.some(event => event.target === order.code && event.action.startsWith('Permintaan cetak') && containerIds.some(id => event.action.includes(JSON.stringify(id))))
  if (reprint) requirePermission('labels.reprint',order.branchId)
  changeInternal(staff.name, order.branchId!, `Permintaan cetak${reprint ? ' ulang' : ''} ${kind}: ${JSON.stringify(containerIds)}`, order.code, {})
}

export function cancelCustomerOrder(orderId: string, reason: string): Order {
  const order = state.orders.find(item => item.id === orderId)
  if (!order || !customerId() || order.customerId !== customerId()) throw new Error('Masuk ke akun pemilik pesanan untuk membatalkan.')
  if (order.cancelled) return order // Retry never changes the recorded reason, timestamp, or audit.
  updateOrder({ ...order, cancelled:{ reason } }, 'Pelanggan', 'Membatalkan pesanan')
  return state.orders.find(item => item.id === orderId)!
}

export function syncOrderPayment(snapshot: PaymentSnapshot) {
  const previous = state.orders.find(order => order.id === snapshot.orderId)
  if (!previous) throw new Error('Pesanan tidak ditemukan.')
  const next = reconcilePayment(previous, snapshot)
  if (JSON.stringify(next) === JSON.stringify(previous)) return
  changeInternal('DOKU', previous.branchId ?? 'sby1', next.payment === 'paid' ? 'Pembayaran dikonfirmasi DOKU' : 'Memperbarui status pembayaran DOKU', previous.code, { orders: state.orders.map(order => order.id === next.id ? next : order) })
  if (next.payment === 'paid') pushNotif({ kind: 'payment', title: 'Pembayaran berhasil', body: `${next.code}: pembayaran lunas.`, orderId: next.id }, next.customerId)
}

function savePrototypePayment(orderId: string, update: (order: Order) => Order) {
  if (paymentsClient.configured) throw new Error('Simulasi dinonaktifkan saat API pembayaran terhubung.')
  const previous = state.orders.find(order => order.id === orderId)
  if (!previous) throw new Error('Pesanan tidak ditemukan.')
  if (!customerId() || previous.customerId !== customerId()) throw new Error('Masuk ke akun pemilik pesanan untuk membayar.')
  const next = update(previous)
  if (next === previous) return next
  const action = next.payment === 'paid' ? 'Simulasi pembayaran berhasil' : next.checkout?.status === 'pending' ? 'Memulai checkout prototype' : 'Simulasi pembayaran ' + (next.checkout?.status === 'expired' ? 'kedaluwarsa' : 'gagal')
  changeInternal('DOKU prototype', previous.branchId ?? 'sby1', action, previous.code, { orders: state.orders.map(order => order.id === orderId ? next : order) })
  if (next.payment === 'paid') pushNotif({ kind: 'payment', title: 'Pembayaran demo berhasil', body: `${next.code}: tagihan lunas melalui simulasi DOKU. Tidak ada uang yang ditransaksikan.`, orderId }, next.customerId)
  return next
}

export const startPrototypePayment = (orderId: string, total: number, method: DemoPaymentMethod) => savePrototypePayment(orderId, order => createDemoCheckout(order, total, method))
export const resolvePrototypePayment = (orderId: string, checkoutId: string, outcome: DemoPaymentOutcome) => savePrototypePayment(orderId, order => resolveDemoCheckout(order, checkoutId, outcome))
/** Accounting comparison only: never mutates payment, invoice, delivery eligibility or custody. */
export function recordOrderReconciliation(orderId:string,draft:{reference:string;amount:number;invoiceId:string;invoiceTotal:number}) {
  const {order,staff}=operationalOrder(orderId,'reconciliation.update')
  if(order.pricing!=='finalized'||!order.invoice||order.invoice.id!==draft.invoiceId||order.invoice.total!==draft.invoiceTotal)throw new Error('Invoice berubah atau belum final. Muat ulang rincian sebelum mencocokkan.')
  if(typeof draft.reference!=='string'||!draft.reference.trim()||draft.reference.trim().length>120)throw new Error('Isi referensi transaksi, maksimal 120 karakter.')
  if(!Number.isSafeInteger(draft.amount)||draft.amount<1)throw new Error('Nominal sumber harus berupa bilangan bulat positif.')
  const reference=draft.reference.trim()
  if(state.orders.some(other=>other.id!==order.id&&other.branchId===order.branchId&&other.posReference===reference))throw new Error('Referensi sudah dipakai oleh pesanan lain pada cabang ini.')
  const reconciliation=draft.amount===order.invoice.total?'matched':'discrepancy'
  if(order.posReference===reference&&order.reconciliation===reconciliation&&order.reconciliationRecord?.amount===draft.amount&&order.reconciliationRecord.invoiceId===draft.invoiceId&&order.reconciliationRecord.invoiceTotal===draft.invoiceTotal)return
  const at=new Date().toISOString(),reconciliationRecord={amount:draft.amount,invoiceId:draft.invoiceId,invoiceTotal:draft.invoiceTotal,at,by:staff.name,staffId:staff.id}
  changeInternal(staff.name,order.branchId!,`Mencatat hasil rekonsiliasi: ${reconciliation==='matched'?'Cocok':'Selisih'} · ${reference} · Sumber ${draft.amount} · Invoice ${draft.invoiceTotal}`,order.code,{orders:state.orders.map(item=>item.id===order.id?{...item,posReference:reference,reconciliation,reconciliationRecord}:item)})
}
export function scheduleBranchDelivery(orderId: string, slotId: string) {
  const order = state.orders.find(order => order.id === orderId)
  const slot = state.slots.find(slot => slot.id === slotId && slot.branchId === order?.branchId)
  if (!order || !slot) throw new Error('Pesanan atau jadwal antar tidak ditemukan pada cabang ini.')
  requirePermission('scheduling.delivery',order.branchId)
  if (!canScheduleDelivery(order) || !(order.stage === 6 || order.stage === 7 || order.delivery?.status === 'failed')) throw new Error('Pengantaran memerlukan seluruh cucian siap, pembayaran lunas, dan layanan antar aktif.')
  const label = `${dayLabel(slot.day)}, ${slot.label}`
  if (order.stage === 7 && order.delivery?.status === 'scheduled' && order.delivery.slot === label && canScheduleDelivery(order)) return
  updateOrder({ ...order, stage: 7, delivery: { slot: label, status: 'scheduled' }, eta: label }, 'Dina Safitri', 'Menjadwalkan pengantaran oleh cabang')
}
export function saveBatch(batch: Batch) {
  requirePermission('dispatch.create',batch.branchId)
  if (state.batches.some(item => item.id === batch.id) || batch.locked || batch.departed || batch.cancelled || batch.completedOrderIds?.length || batch.pickupLoads!==undefined || batch.branchHandover!==undefined) throw new Error('Batch baru harus berupa draft unik tanpa riwayat kunjungan atau penyerahan.')
  const slot = state.slots.find(slot => slot.id === batch.slotId)
  validateBatch(state, batch, slot ? `${dayLabel(slot.day)}, ${slot.label}` : '')
  changeInternal(activeStaff()!.name, batch.branchId, 'Membuat draft batch', batch.id, { batches: [...state.batches, batch], orders: state.orders.map(order => batch.orderIds.includes(order.id) ? { ...order, assignedCourier: batch.courier } : order) })
}
export function cancelBatch(batchId: string, reason: string) {
  const batch = state.batches.find(item => item.id === batchId)
  if (!batch) throw new Error('Batch tidak ditemukan.')
  requirePermission('dispatch.cancel',batch.branchId)
  if (!reason.trim()) throw new Error('Isi alasan pembatalan batch.')
  if (batch.cancelled || batch.departed) throw new Error('Batch yang dibatalkan atau sudah berangkat tidak dapat dibatalkan.')
  const currentAssignments = state.orders.filter(order => order.branchId === batch.branchId && order.assignedCourier === batch.courier && batch.orderIds.includes(order.id) && !batch.completedOrderIds?.includes(order.id)
    && !state.batches.some(other => other.id !== batch.id && !other.cancelled && other.orderIds.includes(order.id) && !other.completedOrderIds?.includes(order.id)))
  if (currentAssignments.some(order => order.stage >= 6 && order.custody?.holder === 'courier')) throw new Error('Terima kembali paket yang sudah dilepas kepada kurir sebelum membatalkan batch.')
  const cancelled = { at: new Date().toISOString(), by: activeStaff()!.name, reason: reason.trim() }
  changeInternal(cancelled.by, batch.branchId, `Membatalkan batch: ${cancelled.reason}`, batch.id, {
    batches: state.batches.map(item => item.id === batch.id ? { ...item, cancelled, completedOrderIds: [...new Set([...(item.completedOrderIds ?? []), ...item.orderIds])] } : item),
    orders: state.orders.map(order => currentAssignments.some(current => current.id === order.id) ? { ...order, assignedCourier: undefined } : order),
  })
}
export function lockBatch(batchId: string) {
  const batch = state.batches.find(item => item.id === batchId)
  if (!batch || batch.locked || batch.cancelled) throw new Error('Batch tidak dapat dikunci.')
  requirePermission('dispatch.lock',batch.branchId)
  const slot = state.slots.find(slot => slot.id === batch.slotId)
  validateBatch(state, batch, slot ? `${dayLabel(slot.day)}, ${slot.label}` : '')
  changeInternal(activeStaff()!.name, batch.branchId, 'Mengunci batch', batch.id, { batches: state.batches.map(item => item.id === batch.id ? { ...item, locked: true } : item) })
}
export function departBatch(batchId: string) {
  const batch = state.batches.find(item => item.id === batchId)
  if (!batch?.locked || batch.departed || batch.cancelled) throw new Error('Batch belum siap berangkat.')
  requirePermission('visits.execute',batch.branchId)
  if (activeStaff()?.id !== batch.courier) throw new Error('Batch ditugaskan kepada pengguna lain.')
  const slot = state.slots.find(slot => slot.id === batch.slotId)
  validateBatch(state, batch, slot ? `${dayLabel(slot.day)}, ${slot.label}` : '')
  if (batch.orderIds.filter(id => !batch.completedOrderIds?.includes(id)).some(id => {
    const order = state.orders.find(item => item.id === id)!
    return order.stage >= 6 && (order.custody?.holder !== 'courier' || !order.handoffs?.some(event => event.kind === 'dispatch') || order.assignedCourier !== batch.courier)
  })) throw new Error('Cabang harus melepas seluruh paket kepada kurir yang ditugaskan sebelum batch berangkat.')
  changeInternal(activeStaff()!.name, batch.branchId, 'Berangkat menjalankan batch', batch.id, { batches: state.batches.map(item => item.id === batch.id ? { ...item, departed: true } : item) })
}

export function reassignProductionJob(orderId:string,serviceId:string,userId:string) {
  const {order,staff} = operationalOrder(orderId,'production.assign')
  const job = order.jobs?.find(item => item.serviceId === serviceId)
  if (!job || job.status === 'packed') throw new Error('Pilih pekerjaan produksi yang belum dikemas.')
   const eligibility = job.status === 'qc' ? job.qc?.passed?'packing.confirm':'qc.inspect' : job.status === 'working' ? 'production.complete' : 'production.start'
  if (!canForUser(userId,eligibility,order.branchId??'')) throw new Error('Pengguna tujuan tidak memiliki izin pekerjaan pada cabang ini.')
  updateOrderInternal({...order,jobs:order.jobs!.map(item => item.serviceId === serviceId ? {...item,assignedTo:userId,updatedAt:new Date().toISOString()} : item)},staff.name,'Mengalihkan penanggung jawab produksi',true,false)
}
export function reassignBatch(batchId:string,courierId:string,reason:string) {
  const batch = state.batches.find(item => item.id === batchId)
  if (!batch) throw new Error('Batch tidak ditemukan.')
  requirePermission('dispatch.update',batch.branchId)
  if (batch.departed || batch.cancelled || !reason.trim()) throw new Error('Pengalihan memerlukan alasan dan rute yang belum berangkat atau dibatalkan.')
  const activeIds = batch.orderIds.filter(id => !batch.completedOrderIds?.includes(id))
  if (state.orders.some(order => activeIds.includes(order.id) && order.stage >= 6 && order.custody?.holder === 'courier')) throw new Error('Tarik kembali paket secara fisik sebelum mengalihkan rute.')
  const next = {...batch,courier:courierId}
  const slot = state.slots.find(item => item.id === batch.slotId)
  validateBatch(state,next,slot ? `${dayLabel(slot.day)}, ${slot.label}` : '')
  changeInternal(activeStaff()!.name,batch.branchId,`Mengalihkan rute: ${reason.trim()}`,batch.id,{
    batches:state.batches.map(item => item.id === batch.id ? next : item),
    orders:state.orders.map(order => activeIds.includes(order.id) ? {...order,assignedCourier:courierId} : order),
  })
}
export function reorderBatch(batchId:string,orderIds:string[]) {
  const batch = state.batches.find(item => item.id === batchId)
  if (!batch) throw new Error('Batch tidak ditemukan.')
  requirePermission('dispatch.update',batch.branchId)
  if (batch.locked || batch.departed || batch.cancelled) throw new Error('Urutan hanya dapat diubah pada draft rute.')
  if (orderIds.length !== batch.orderIds.length || new Set(orderIds).size !== orderIds.length || orderIds.some(id => !batch.orderIds.includes(id))) throw new Error('Urutan harus mempertahankan seluruh kunjungan unik.')
  const next = {...batch,orderIds:[...orderIds]}
  const slot = state.slots.find(item => item.id === batch.slotId)
  validateBatch(state,next,slot ? `${dayLabel(slot.day)}, ${slot.label}` : '')
  changeInternal(activeStaff()!.name,batch.branchId,'Mengurutkan rute',batch.id,{batches:state.batches.map(item => item.id === batch.id ? next : item)})
}

function validateScope(branchIds:string[]) {
  if (!Array.isArray(branchIds) || !branchIds.length || new Set(branchIds).size !== branchIds.length || branchIds.some(id => id !== '*' && !branches.some(branch => branch.id === id)) || branchIds.includes('*') && branchIds.length !== 1) throw new Error('Cakupan cabang harus valid, unik, dan eksplisit; all bukan grant.')
}
function requireGrantAuthority(grant:RoleAssignment,permission='access.assign') {
  validateScope(grant.branchIds)
  const role = state.access.roles.find(item => item.id === grant.roleId)
  if (!role) throw new Error('Role tidak ditemukan.')
  for (const branchId of grant.branchIds) {
    requirePermission(permission,branchId)
    for (const capability of permissionClosure(role.permissions)) requirePermission(capability,branchId)
  }
}
function saveAccess(next:AccessState,action:string,target:string,scope:string) {
  if (!next.users.some(user => user.active && accessCan(next,user.id,'access.assign','*'))) throw new Error('Admin akses global aktif terakhir tidak dapat dicabut.')
  changeInternal(activeStaff()!.name,scope,action,target,{access:structuredClone(next)})
}
export function saveAccessUser(user:InternalUser) {
  if (!user.id?.trim() || !user.name?.trim() || typeof user.active !== 'boolean') throw new Error('Identitas pengguna tidak valid.')
  const before = state.access.users.find(item => item.id === user.id)
  const verb = !before ? 'create' : before.active !== user.active ? 'archive' : 'update'
  const grants = state.access.assignments.filter(grant => grant.userId === user.id && grant.active)
   const scopes = grants.length ? [...new Set(grants.flatMap(grant => grant.branchIds))] : [can(`users.${verb}`,'*')?'*':staffContext?.branchId??'']
  scopes.forEach(scope => requirePermission(`users.${verb}`,scope))
  if (before && (before.name !== user.name || before.email !== user.email || before.phone !== user.phone)) scopes.forEach(scope => requirePermission('users.update',scope))
  // Identity changes require authority over every assigned scope, not the target's job permissions.
  const users = before ? state.access.users.map(item => item.id === user.id ? {...user,name:user.name.trim()} : item) : [...state.access.users,{...user,name:user.name.trim()}]
  saveAccess({...state.access,users},`Pengguna: ${verb}`,user.id,scopes[0])
}
export function saveAccessRole(role:AccessRole) {
  if (!role.id?.trim() || !role.name?.trim() || typeof role.active !== 'boolean' || !Array.isArray(role.permissions)) throw new Error('Definisi role tidak valid.')
  const permissions = permissionClosure(role.permissions)
  const before = state.access.roles.find(item => item.id === role.id)
  const verb = !before ? 'create' : before.active !== role.active ? 'archive' : 'update'
  requirePermission(`roles.${verb}`,'*')
  if (before && (before.name !== role.name || before.description !== role.description || JSON.stringify(before.permissions) !== JSON.stringify(permissions))) requirePermission('roles.update','*')
  for (const permission of permissions) requirePermission(permission,'*')
  const next = {...role,name:role.name.trim(),permissions}
  const roles = before ? state.access.roles.map(item => item.id === role.id ? next : item) : [...state.access.roles,next]
  saveAccess({...state.access,roles},`Role: ${verb}`,role.id,'*')
}
/** Matrix edits are validated together before one commit, including last-admin protection. */
export function saveRolePermissionChanges(changes:{expected:AccessRole;permissions:string[]}[]) {
  requirePermission('roles.update','*')
  if(!Array.isArray(changes)||!changes.length||new Set(changes.map(change=>change?.expected?.id)).size!==changes.length)throw new Error('Daftar perubahan role harus unik dan tidak kosong.')
  const updates=new Map<string,AccessRole>()
  for(const change of changes){
    if(!change?.expected?.id||!Array.isArray(change.permissions))throw new Error('Definisi perubahan role tidak valid.')
    const current=state.access.roles.find(role=>role.id===change.expected.id)
    if(!current||JSON.stringify(current)!==JSON.stringify(change.expected))throw new Error(`Role ${change.expected.name??change.expected.id} telah berubah. Muat ulang perubahan role ini sebelum menyimpan.`)
    const permissions=permissionClosure(change.permissions)
    permissions.forEach(permission=>requirePermission(permission,'*'))
    if(JSON.stringify([...permissions].sort())!==JSON.stringify([...permissionClosure(current.permissions)].sort()))updates.set(current.id,{...current,permissions})
  }
  if(!updates.size)return
  const roles=state.access.roles.map(role=>updates.get(role.id)??role)
  saveAccess({...state.access,roles},`Memperbarui permission ${updates.size} role: ${[...updates.values()].map(role=>role.name).join(', ')}`,[...updates.keys()].join(', '),'*')
}
export function saveRoleAssignment(grant:RoleAssignment) {
  if (!grant.id?.trim() || typeof grant.active !== 'boolean') throw new Error('Penugasan akses tidak valid.')
  const before = state.access.assignments.find(item => item.id === grant.id)
  if (before && (before.updatedAt !== grant.updatedAt || before.createdAt !== grant.createdAt)) throw new Error('Penugasan telah berubah; muat ulang sebelum menyimpan.')
  if (!state.access.users.some(user => user.id === grant.userId) || !state.access.roles.some(role => role.id === grant.roleId)) throw new Error('Pengguna atau role tidak ditemukan.')
  if (grant.active && (!state.access.users.some(user => user.id === grant.userId && user.active) || !state.access.roles.some(role => role.id === grant.roleId && role.active))) throw new Error('Pengguna dan role harus aktif untuk menerima grant.')
  if (before) requireGrantAuthority(before)
  requireGrantAuthority(grant)
  const at = new Date(Math.max(Date.now(), before ? (Date.parse(before.updatedAt) || 0) + 1 : 0)).toISOString()
  const next = {...grant,branchIds:[...grant.branchIds],createdAt:before?.createdAt??at,updatedAt:at}
  const assignments = before ? state.access.assignments.map(item => item.id === grant.id ? next : item) : [...state.access.assignments,next]
  saveAccess({...state.access,assignments},grant.active ? 'Menyimpan penugasan akses' : 'Mencabut penugasan akses',grant.id,grant.branchIds[0])
}
export function revokeRoleAssignment(id:string) {
  const grant = state.access.assignments.find(item => item.id === id)
  if (!grant) throw new Error('Penugasan tidak ditemukan.')
  saveRoleAssignment({...grant,active:false})
}
export function getUserWorkImpact(userId:string): {orderId:string;code:string;branchId:string;reason:string}[] {
  return state.orders.flatMap(order => {
    if (order.cancelled || order.stage === 9) return []
    const reasons:string[] = []
    if (order.jobs?.some(job => job.assignedTo === userId && job.status !== 'packed')) reasons.push('Penanggung jawab pekerjaan produksi belum selesai')
    if (order.assignedCourier === userId && state.batches.some(batch => !batch.cancelled && batch.courier === userId && batch.orderIds.includes(order.id) && !batch.completedOrderIds?.includes(order.id))) reasons.push('Kunjungan masih ditugaskan')
    if (order.assignedCourier === userId && order.custody?.holder === 'courier') reasons.push('Barang masih dalam custody kurir; perlu penerimaan fisik')
    return reasons.map(reason => ({orderId:order.id,code:order.code,branchId:order.branchId??'',reason}))
  })
}

export function approveClaimRefund(orderId:string,note:string) {
  const order=state.orders.find(o=>o.id===orderId)
  if(!order?.claim)throw new Error('Klaim tidak ditemukan.')
  requirePermission('refunds.approve',order.branchId)
  if(order.claim.status!=='approved'||order.claim.refundApproved||!order.claim.refund||!note.trim())throw new Error('Persetujuan memerlukan klaim disetujui, nominal usulan positif dan alasan.')
  updateOrderInternal({...order,claim:{...order.claim,decision:note.trim(),refundApproved:{amount:order.claim.refund,at:new Date().toISOString(),by:activeStaff()!.name}}},activeStaff()!.name,'Menyetujui nominal refund')
}

export function slotReservations(slot: Slot, excludeOrderId?: string) {
  return state.orders.filter((o) => o.id !== excludeOrderId && !o.cancelled && !o.pickupFailure && o.delivery?.status !== 'failed' && o.branchId === slot.branchId && (o.stage <= 1 && sameSlotCaption(o.pickupSlot, `${dayLabel(slot.day)}, ${slot.label}`) || [7, 8].includes(o.stage) && sameSlotCaption(o.delivery?.slot, `${dayLabel(slot.day)}, ${slot.label}`)))
}
export function slotUsage(slot: Slot, excludeOrderId?: string) {
  const orders = slotReservations(slot, excludeOrderId)
  return { stops: orders.length, units: orders.reduce((n, o) => n + loadUnits(o), 0) }
}
export function slotAvailable(slot: Slot, units = 1, excludeOrderId?: string) {
  const used = slotUsage(slot, excludeOrderId)
  const cutoff = new Date(`${slot.day}T${String(slot.start).padStart(2, '0')}:00:00+07:00`).getTime() - state.policies.cutoff * 60000
  return !slot.closed && Date.now() < cutoff && used.stops < slot.maxStops && used.units + units <= slot.maxUnits
}
export function createOrder(order: Order) {
  const ownerId = customerId()
  if (!ownerId) throw new Error('Masuk atau daftar sebelum mengonfirmasi pesanan.')
  if (state.orders.some((o) => o.id === order.id)) return
  if (!navigator.onLine) throw new Error('Sambungkan internet untuk konfirmasi. Isian tetap tersimpan sebagai draft.')
  validateContainerCount(order.bags)
  if (!order.serviceIds.length || new Set(order.serviceIds).size !== order.serviceIds.length || order.serviceIds.some(id => !services.some(service => service.id === id))) throw new Error('Pilih layanan yang valid dan unik.')
  const slot = state.slots.find((s) => s.branchId === order.branchId && sameSlotCaption(`${dayLabel(s.day)}, ${s.label}`, order.pickupSlot))
  if (!slot || slot.day < dateKey() || slot.day > dateKey(MAX_PICKUP_DAYS_AHEAD) || !slotAvailable(slot, order.bags + order.serviceIds.filter((id) => id === 'bed').length)) throw new Error('Slot tidak lagi tersedia. Pilih jadwal lain; isian tetap tersimpan.')
  if (order.promo) {
    const firstOrder = !state.orders.some(item => item.customerId === ownerId && !item.cancelled)
    const promo = resolvePromo(order.promo.code, lineTotal(order.estimate), firstOrder, estimateIncomplete(order))
    if (promo.error || promo.amount !== order.promo.amount) throw new Error(promo.error || 'Promo berubah. Periksa kembali rincian pesanan')
  }
  if (order.repeatParentId) {
    const parent = state.orders.find(item => item.id === order.repeatParentId && item.customerId === ownerId)
    if (!parent?.repeat || parent.repeatPaused || !order.repeat || state.orders.some(item => item.repeatParentId === parent.id && !item.cancelled)) throw new Error('Jadwal berulang sudah dijeda atau pesanan berikutnya sudah dibuat')
  }
  if (order.pricing !== 'estimated' || order.stage !== 0 || order.payment !== 'unpaid' || order.invoice || order.final || order.paidVia || order.paidAt || order.paymentSource || order.checkout || order.demoPaymentMethod || order.cancelled || order.rejectedPrice || order.disposition) throw new Error('Pesanan baru menggunakan estimasi dan belum dibayar.')
  const fresh: Order = { ...order, pickupAt:slotPickupAt(slot), customerId: ownerId, priceVersion: 1, jobs: order.serviceIds.map((serviceId) => ({ serviceId, status: 'queued', reworks: 0 })), assignedCourier: undefined, containers: undefined, custody: { holder: 'customer', at: new Date().toISOString(), by: 'Pelanggan' }, handoffs: [], packageCount: undefined, storageLocation: undefined, readyAt: undefined, deliveryPaymentDeadline: undefined, deliveryEligibilityLost: undefined, delivery: undefined, bagDiscrepancy: undefined, pickupFailure: undefined, pickupProof: undefined, proofName: undefined, handoverProof: undefined, handedOverAt: undefined }
  delete fresh.reconciliationRecord
  changeInternal('Pelanggan', order.branchId!, 'Membuat pesanan', order.code, { orders: [withContainerCount(fresh, 'bag', fresh.bags), ...state.orders.map(item => item.id === order.repeatParentId ? { ...item, repeatPaused: true } : item)] })
}
export function resetPrototype() {
  commit(seed())
  clearCourierPositions()
  resetCustomerData()
  resetAuth()
}
export function exportCsv(filename: string, rows: string[][], permission = 'reports.export') {
  const branchId = staffContext?.branchId
  if (branchId === 'all') {
    if (!getAccessibleBranches().some(branch => can(permission,branch))) throw new Error(`Izin ${permission} diperlukan.`)
  } else requirePermission(permission)
  const csv = '\uFEFF' + rows.map((row) => row.map((cell) => `"${String(cell).replace(/^[=+@-]/, "'$&").replaceAll('"', '""')}"`).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click(); URL.revokeObjectURL(url)
}
