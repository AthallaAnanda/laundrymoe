import { addresses, type Claim, type Order, type RequestEvent, type SupportRequest } from './data'
import { issueDemoInvoice } from './orderBilling'
import { getOrderContainers } from './operations'
import { branches } from './store'
import foldedIllustration from '../../ui/src/assets/art/folded.webp?inline'

export type CaseDemoKind='support'|'claims'
export const CASE_DEMO_VERSION=1
export const caseDemoKey=(kind:CaseDemoKind,branchId:string)=>`${kind}:${branchId}:v${CASE_DEMO_VERSION}`
export const caseDemoGeneralKey=`support:general:v${CASE_DEMO_VERSION}`
const hour=3600000

/** Explicitly loaded examples, independent from journey seeds and real customer records. */
export function createCaseDemoData(kind:CaseDemoKind,branchId:string,now=Date.now(),includeGeneral=false):{orders:Order[];requests:SupportRequest[]} {
  const iso=(hoursAgo:number)=>new Date(now-hoursAgo*hour).toISOString()
  const branch=branches.find(branch=>branch.id===branchId)!
  const photo={name:'Ilustrasi cucian · data demo.webp',dataUrl:foldedIllustration}
  const event=(id:string,index:number,hoursAgo:number,side:'customer'|'staff',status:RequestEvent['status'],text:string,author=side==='customer'?'Kamu':'Dina Safitri'):RequestEvent=>({id:`${id}:history:${index}`,at:iso(hoursAgo),author,side,status,text})
  function makeOrder(index:number,completed:boolean):Order {
    const id=`demo-case-${kind}-${branchId}-${index}`,code=`LM-DEMO-${branchId.toUpperCase()}-${kind==='claims'?'K':'L'}${String(index).padStart(2,'0')}`
    const order:Order={id,code,branchId,customerId:'demo-rina',customerName:'Rina Pratiwi',createdAt:iso(80),serviceIds:['cks'],addressId:'home',addressSnapshot:{...addresses[0],lat:branch.lat,lng:branch.lng},pickupSlot:'Jadwal historis · data demo',bags:2,returnMethod:'branch',stage:completed?9:3,pricing:completed?'finalized':'estimated',payment:completed?'paid':'unpaid',estimate:[{label:'Cuci Kering Setrika',qty:5,unit:'kg',price:10000},{label:'Biaya jemput',qty:1,unit:'',price:5000}],eta:completed?'Sudah diserahkan · data demo':'Menunggu inspeksi · data demo',note:'Data demo bantuan/klaim. Ilustrasi adalah contoh, bukan bukti transaksi nyata.',handover:'direct',jobs:[{serviceId:'cks',status:completed?'packed':'queued',reworks:0,...(completed?{qc:{passed:true,at:iso(22),by:'Petugas demo'}}:{})}],custody:{holder:completed?'recipient':'branch',at:iso(completed?18:12),by:completed?'Pelanggan demo':'Petugas demo'},handoffs:[]}
    if(completed){
      order.final=order.estimate.map(line=>({...line}));order.priceVersion=2;order.invoice=issueDemoInvoice(order,order.final,iso(60));order.paymentSource='demo';order.demoPaymentMethod='qris';order.paidAt=iso(30);order.paidVia={method:'QRIS (simulasi demo)',at:iso(30),amount:order.invoice.total,receiptNo:`DEMO-CASE-RCP-${branchId}-${index}`};order.readyAt=iso(24);order.deliveryPaymentDeadline=iso(0);order.packageCount=2;order.storageLocation='Rak demo';order.handedOverAt=iso(18);order.handoverProof='Penyerahan historis · data demo';order.proofName='Pelanggan demo';order.handoffs=[{id:`${id}:handover`,at:iso(18),by:'Petugas demo',kind:'branch_handover',count:2}]
    }
    order.containers=[...getOrderContainers(order,'bag'),...getOrderContainers(order,'package')]
    return order
  }
  if(kind==='support'){
    const definitions=[
      {type:'Status pesanan tidak sesuai',note:'Contoh demo: cucian masih di rumah, tetapi aplikasi menampilkan sudah diterima cabang.',status:'submitted' as const},
      {type:'Proses cucian terlalu lama',note:'Contoh demo: mohon informasi perkembangan perawatan dan estimasi penyelesaian.',status:'reviewing' as const},
      {type:'Pembayaran bermasalah',note:'Contoh demo: saya memerlukan bantuan untuk memahami rincian tagihan.',status:'need_info' as const},
      {type:'Barang atau jumlah cucian tidak sesuai',note:'Contoh demo: mohon periksa jumlah kantong pada catatan pesanan.',status:'resolved' as const},
    ]
    const orders=definitions.map((_,index)=>makeOrder(index+1,false))
    const requests=definitions.map((definition,index):SupportRequest=>{
      const order=orders[index],id=`d${branchId}${String(index+1).padStart(3,'0')}-demo-report`,history=[event(id,0,12-index,'customer','submitted',definition.note)]
      if(definition.status==='reviewing')history.push(event(id,1,4,'staff','reviewing','Contoh demo: kami sedang memeriksa perkembangan perawatan cucian.'))
      if(definition.status==='need_info')history.push(event(id,1,3,'staff','need_info','Contoh demo: mohon jelaskan bagian tagihan yang ingin ditanyakan.'))
      if(definition.status==='resolved')history.push(event(id,1,2,'staff','resolved','Contoh demo: jumlah kantong telah diperiksa bersama pelanggan dan dinyatakan sesuai.'))
      return{id,customerId:'demo-rina',orderId:order.id,orderCode:order.code,branchId,stageSnapshot:order.stage,type:definition.type,note:definition.note,status:definition.status,createdAt:history[0].at!,updatedAt:history.at(-1)!.at!,history,...(history.length>1?{decision:history.at(-1)!.text}:{}),...(index===0?{evidence:[photo]}:{})}
    })
    if(includeGeneral){const id='demo-report-general',note='Contoh demo tanpa pesanan: perubahan alamat belum terlihat di aplikasi.';requests.push({id,customerId:'demo-rina',type:'Masalah akun atau aplikasi',note,status:'submitted',createdAt:iso(1),updatedAt:iso(1),history:[event(id,0,1,'customer','submitted',note)]})}
    return{orders,requests}
  }
  const definitions:{type:string;note:string;status:Claim['status'];escalation?:boolean;refund?:number;approved?:boolean}[]=[
    {type:'Barang rusak',note:'Contoh demo klaim baru: kancing pakaian lepas setelah cucian diterima.',status:'submitted'},
    {type:'Kurang bersih',note:'Contoh demo investigasi: noda ringan masih terlihat pada pakaian.',status:'reviewing',refund:10000},
    {type:'Barang hilang',note:'Contoh demo menunggu pelanggan: jumlah pakaian perlu dicocokkan.',status:'need_info'},
    {type:'Terlambat',note:'Contoh demo eskalasi: pelanggan meminta peninjauan keterlambatan.',status:'reviewing',escalation:true,refund:15000},
    {type:'Barang rusak',note:'Contoh demo: klaim disetujui, nominal refund belum disahkan keuangan.',status:'approved',escalation:true,refund:20000},
    {type:'Kurang bersih',note:'Contoh demo: refund sudah disetujui dan siap dicatat pelaksanaannya.',status:'approved',escalation:true,refund:10000,approved:true},
    {type:'Salah harga',note:'Contoh demo riwayat: rincian invoice telah diperiksa dan klaim ditolak.',status:'rejected',escalation:true},
    {type:'Barang rusak',note:'Contoh demo riwayat: pengembalian dana simulasi telah dicatat.',status:'refunded',escalation:true,refund:25000,approved:true},
  ]
  const orders=definitions.map((definition,index)=>{
    const order=makeOrder(index+1,true),id=order.id,history=[event(id,0,16,'customer','submitted',definition.note)]
    if(definition.status!=='submitted')history.push(event(id,1,12,'staff','reviewing','Contoh demo: pengajuan telah diterima untuk investigasi.'))
    if(definition.status==='need_info')history.push(event(id,2,8,'staff','need_info','Contoh demo: mohon rincian jenis dan jumlah pakaian yang belum sesuai.'))
    if(definition.escalation)history.push(event(id,2,10,'staff','reviewing','Contoh demo: hasil investigasi dieskalasikan untuk keputusan.'))
    if(['approved','refunded'].includes(definition.status))history.push(event(id,3,8,'staff','approved','Contoh demo: klaim disetujui berdasarkan hasil investigasi.','Nadia Rahma'))
    if(definition.status==='rejected')history.push(event(id,3,8,'staff','rejected','Contoh demo: rincian harga sesuai invoice sehingga klaim ditolak.','Nadia Rahma'))
    if(definition.approved)history.push(event(id,4,6,'staff','approved','Contoh demo: nominal refund sesuai usulan dan telah disahkan.','Nadia Rahma'))
    if(definition.status==='refunded')history.push(event(id,5,2,'staff','refunded','Contoh demo: pelaksanaan pengembalian dana dicatat dengan referensi DEMO-REFUND-SELESAI.','Nadia Rahma'))
    order.claim={type:definition.type,note:definition.note,status:definition.status,affectedServices:['cks'],history,...(index===0||index===5?{evidence:[photo]}:{}),...(definition.escalation?{escalation:true}:{}),...(definition.refund?{refund:definition.refund}:{}),...(history.length>1?{decision:history.at(-1)!.text}:{}),...(definition.approved?{refundApproved:{amount:definition.refund!,at:iso(6),by:'Nadia Rahma'}}:{}),...(definition.status==='refunded'?{refundProof:'DEMO-REFUND-SELESAI',extra:['Bukti refund: DEMO-REFUND-SELESAI']}: {})}
    return order
  })
  return{orders,requests:[]}
}
