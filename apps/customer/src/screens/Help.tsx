import { useEffect, useId, useState } from 'react'
import { ChevronDown, ChevronRight, KeyRound, MessageSquareWarning, ReceiptText, Search, Store, Truck, Wallet, X } from 'lucide-react'
import { helpAnswers, helpTopics, searchHelp, type HelpAnswer, type HelpTopic } from '@laundrymoe/domain/helpContent'
import { type SupportLink } from '@laundrymoe/domain/support'
import { Sheet, TopBar } from '@laundrymoe/ui/ui'
import { useCustomerSession } from '@laundrymoe/domain/auth'
import { usePrototype } from '@laundrymoe/domain/prototype'
import { claimExpired, services, statusOf, type Order } from '@laundrymoe/domain/data'
import RequestTracking from './RequestTracking'
import ReportIssue from './ReportIssue'
import EmptyState from '../components/EmptyState'
import { Button } from '@laundrymoe/ui/ui'
import '../help.css'
import '../report.css'

const topicIcons = { pickup: Truck, payment: Wallet, claim: MessageSquareWarning, account: KeyRound }

export default function Help({ onBack, onNavigate, initialView='home', initialOrderId, onOpenOrder, onRequireAuth }: { onBack: () => void; onNavigate?: (target: SupportLink) => void; initialView?:'home'|'orders'|'requests'|'general'; initialOrderId?:string; onOpenOrder?:(id:string)=>void; onRequireAuth?:(entry:'orders'|'requests'|'general')=>void }) {
  const session=useCustomerSession()
  const allOrders=usePrototype(state=>state.orders)
  const allRequests=usePrototype(state=>state.supportRequests)
  const supportRequests=session?(allRequests??[]).filter(request=>request.customerId===session.customerId):[]
  const orders=session?allOrders.filter(order=>order.customerId===session.customerId):[]
  const [screen,setScreen]=useState<'home'|'orders'|'order'|'report'|'requests'>(initialOrderId?'order':initialView==='general'?'report':initialView)
  const [selectedId,setSelectedId]=useState(initialOrderId)
  const [reportMode,setReportMode]=useState<'support'|'claim'>('support')
  const [orderTab,setOrderTab]=useState<'active'|'past'>('active')
  const selected=orders.find(order=>order.id===selectedId)
  useEffect(()=>{document.querySelector('.customer-scroller')?.scrollTo({top:0})},[screen,selectedId])
  const goHome=()=>{setScreen('home');setQuery('');setTopicId(null)}
  const privateScreen=(entry:'orders'|'requests')=>{if(!session){onRequireAuth?.(entry);return}setScreen(entry)}
  const [query, setQuery] = useState('')
  const [topicId, setTopicId] = useState<HelpTopic | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const searching = !!query.trim()
  const results = searchHelp(query)
  const topic = helpTopics.find(item => item.id === topicId)
  const navigate = (target: SupportLink) => { setTopicId(null); if(target==='claims'){privateScreen('requests');return} if(target==='orders'){privateScreen('orders');return} onNavigate?.(target) }
  if(screen==='requests'&&session) return <RequestTracking orders={orders} supportRequests={supportRequests} onBack={goHome} onOpenOrder={id=>onOpenOrder?.(id)} onBrowseOrders={()=>setScreen('orders')} />
  if(screen==='report'&&session) return <ReportIssue key={`${selected?.id??'general'}:${reportMode}`} order={selected} mode={reportMode} onBack={()=>setScreen(selected?'order':'home')} onHome={goHome} onRequests={()=>setScreen('requests')}/>
  if(screen==='orders'&&session) {
    const visible=orders.filter(order=>orderTab==='past'?order.stage===9||!!order.cancelled:order.stage<9&&!order.cancelled)
    return <div className="customer-page support-page help-page"><TopBar title="Pilih pesanan" onBack={goHome}/><div className="page-body"><div className="report-tabs" role="group" aria-label="Kelompok pesanan">{(['active','past'] as const).map(tab=><button key={tab} aria-pressed={orderTab===tab} onClick={()=>setOrderTab(tab)}>{tab==='active'?'Aktif':'Riwayat'}</button>)}</div><p className="report-intro">Pilih pesanan yang ingin kamu laporkan atau tanyakan.</p>{!visible.length&&<EmptyState title="Belum ada pesanan" description="Pesananmu akan muncul di sini setelah kamu memesan."/>}{visible.map(order=><button className="report-order" key={order.id} onClick={()=>{setSelectedId(order.id);setScreen('order')}}><span><strong>{order.code}</strong><span>{order.serviceIds.map(id=>services.find(s=>s.id===id)?.name??id).join(' · ')}</span><small>{order.createdAt}</small></span><span>{statusOf(order).label}<ChevronRight size={18}/></span></button>)}</div></div>
  }
  if(screen==='order'&&session) return <div className="customer-page support-page help-page"><TopBar title="Bantuan pesanan" onBack={()=>setScreen('orders')}/><div className="page-body">{selected?<><div className="report-context"><strong>{selected.code}</strong><span>{statusOf(selected).label} · {selected.eta}</span></div><button className="report-reason" onClick={()=>{setReportMode('support');setScreen('report')}}><span>Laporkan masalah</span><ChevronRight size={18}/></button>{(selected.claim||supportRequests.some(request=>request.orderId===selected.id))&&<button className="report-reason" onClick={()=>setScreen('requests')}><span>Lihat permintaan bantuan</span><ChevronRight size={18}/></button>}{!selected.claim&&selected.stage===9&&!selected.cancelled&&!selected.rejectedPrice&&<button className="report-reason" onClick={()=>{setReportMode('claim');setScreen('report')}}><span>{claimExpired(selected)?'Ajukan peninjauan lanjutan':'Ajukan klaim'}</span><ChevronRight size={18}/></button>}<button className="report-reason" onClick={()=>onOpenOrder?.(selected.id)}><span>Lihat rincian pesanan</span><ChevronRight size={18}/></button><p className="report-caption">Kamu bisa melaporkan kendala pada semua tahap pesanan. Tim kami akan meninjaunya. Mengirim laporan tidak otomatis mengubah status pesanan.</p></>:<EmptyState title="Pesanan tidak tersedia" description="Pilih pesanan lain dari akunmu."/>}</div></div>
  return <div className="customer-page support-page help-page">
    <TopBar title="Pusat bantuan" onBack={onBack} />
    <div className="page-body">
      <h2 className="help-heading">Ada yang bisa kami bantu?</h2>
      <div className="search-field help-search"><Search size={20} aria-hidden="true" /><input type="search" aria-label="Cari topik bantuan" placeholder="Cari topik, misalnya pembayaran" value={query} onChange={event => { setQuery(event.target.value); setOpenId(null) }} />{query && <button className="icon-button" aria-label="Hapus pencarian" onClick={() => { setQuery(''); setOpenId(null) }}><X size={18} /></button>}</div>
      {searching ? <section className="help-results" aria-label="Hasil pencarian bantuan">
        <p className="help-result-count" role="status">{results.length ? `${results.length} jawaban ditemukan` : 'Belum ada jawaban yang cocok'}</p>
        {results.map(item => <Answer key={item.id} item={item} expanded={openId === item.id} onToggle={() => setOpenId(openId === item.id ? null : item.id)} onNavigate={navigate} showTopic />)}
        {!results.length && <div className="help-empty"><p>Coba kata lain, seperti “jadwal”, “bayar”, atau “klaim”. Kamu juga bisa melihat semua topik bantuan.</p><button className="text-action" onClick={() => setQuery('')}>Lihat semua topik <ChevronRight size={16} /></button></div>}
      </section> : <>
        <nav className="help-shortcuts" aria-label="Bantuan pesanan"><button onClick={() => navigate('orders')}><ReceiptText size={20} /><span>Laporkan masalah pesanan</span><ChevronRight size={18} /></button><button onClick={() => navigate('claims')}><MessageSquareWarning size={20} /><span>Permintaan bantuan</span><ChevronRight size={18} /></button></nav>
        <button className="report-reason" onClick={()=>{if(!session){onRequireAuth?.('general');return}setSelectedId(undefined);setReportMode('support');setScreen('report')}}><span>Laporkan kendala tanpa pesanan</span><ChevronRight size={18}/></button>
        <section className="help-topics" aria-label="Topik bantuan"><h2>Pilih topik bantuan</h2>{helpTopics.map(item => {
          const Icon = topicIcons[item.id]
          return <button key={item.id} className="help-topic-row" aria-haspopup="dialog" onClick={() => { setTopicId(item.id); setOpenId(null) }}><Icon size={20} /><span><strong>{item.title}</strong><span>{item.description}</span></span><ChevronRight size={18} /></button>
        })}</section>
      </>}
      <div className="help-contact"><button className="help-contact-link" onClick={() => navigate('branches')}><Store size={20} /><span><strong>Bantuan dari cabang</strong><span>Lihat lokasi dan kontak cabang</span></span><ChevronRight size={18} /></button><p>Nomor kontak cabang belum tersedia pada demo ini.</p></div>
    </div>
    <Sheet open={!!topic} onClose={() => setTopicId(null)} title={topic?.title ?? 'Topik bantuan'}>
      {topic && <div className="help-topic-answers">{helpAnswers.filter(item => item.topic === topic.id).map(item => <Answer key={item.id} item={item} expanded={openId === item.id} onToggle={() => setOpenId(openId === item.id ? null : item.id)} onNavigate={navigate} />)}</div>}
    </Sheet>
  </div>
}

function Answer({ item, expanded, onToggle, onNavigate, showTopic = false }: { item: HelpAnswer; expanded: boolean; onToggle: () => void; onNavigate: (target: SupportLink) => void; showTopic?: boolean }) {
  const id = useId()
  return <div className="help-answer">
    <button className="help-question" aria-expanded={expanded} aria-controls={id} onClick={onToggle}><span>{showTopic && <span className="help-answer-topic">{helpTopics.find(topic => topic.id === item.topic)?.title}</span>}<strong>{item.question}</strong></span><ChevronDown size={18} className={expanded ? 'is-open' : ''} aria-hidden="true" /></button>
    <div id={id} hidden={!expanded} className="help-answer-body"><p>{item.answer}</p><button className="text-action" onClick={() => onNavigate(item.action.target)}>{item.action.label}<ChevronRight size={16} /></button></div>
  </div>
}
