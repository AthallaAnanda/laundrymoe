import { useEffect, useId, useState } from 'react'
import { ChevronDown, ChevronRight, CircleHelp, KeyRound, MessageSquareWarning, ReceiptText, Search, Store, Truck, Wallet, X } from 'lucide-react'
import { helpAnswers, helpTopics, searchHelp, type HelpAnswer, type HelpTopic } from '../helpContent'
import { type SupportLink } from '../support'
import { Sheet, TopBar } from '../ui'
import { useCustomerSession } from '../auth'
import { usePrototype } from '../prototype'
import { claimExpired, services, statusOf } from '../data'
import RequestTracking from './RequestTracking'
import ReportIssue from './ReportIssue'
import EmptyState from '../components/EmptyState'
import '../help.css'
import '../report.css'

const topicIcons = { pickup: Truck, payment: Wallet, claim: MessageSquareWarning, account: KeyRound }

export default function Help({ onBack, onNavigate, initialView = 'home', initialOrderId, onOpenOrder, onRequireAuth }: { onBack: () => void; onNavigate?: (target: SupportLink) => void; initialView?: 'home' | 'orders' | 'requests' | 'general'; initialOrderId?: string; onOpenOrder?: (id: string) => void; onRequireAuth?: (entry: 'orders' | 'requests' | 'general') => void }) {
  const session = useCustomerSession()
  const allOrders = usePrototype(state => state.orders)
  const allRequests = usePrototype(state => state.supportRequests)
  const supportRequests = session ? (allRequests ?? []).filter(request => request.customerId === session.customerId) : []
  const orders = session ? allOrders.filter(order => order.customerId === session.customerId) : []
  const [screen, setScreen] = useState<'home' | 'orders' | 'order' | 'report' | 'requests'>(initialOrderId ? 'order' : initialView === 'general' ? 'report' : initialView)
  const [selectedId, setSelectedId] = useState(initialOrderId)
  const [reportMode, setReportMode] = useState<'support' | 'claim'>('support')
  const [orderTab, setOrderTab] = useState<'active' | 'past'>('active')
  const selected = orders.find(order => order.id === selectedId)

  useEffect(() => {
    document.querySelector('.customer-scroller')?.scrollTo({ top: 0 })
  }, [screen, selectedId])

  const goHome = () => { setScreen('home'); setQuery(''); setTopicId(null) }
  const privateScreen = (entry: 'orders' | 'requests') => {
    if (!session) { onRequireAuth?.(entry); return }
    setScreen(entry)
  }

  const [query, setQuery] = useState('')
  const [topicId, setTopicId] = useState<HelpTopic | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const searching = !!query.trim()
  const results = searchHelp(query)
  const topic = helpTopics.find(item => item.id === topicId)
  const activeRequestCount = supportRequests.filter(request => request.status !== 'resolved').length

  const navigate = (target: SupportLink) => {
    setTopicId(null)
    if (target === 'claims') { privateScreen('requests'); return }
    if (target === 'orders') { privateScreen('orders'); return }
    onNavigate?.(target)
  }

  if (screen === 'requests' && session) {
    return <RequestTracking orders={orders} supportRequests={supportRequests} onBack={goHome} onOpenOrder={id => onOpenOrder?.(id)} onBrowseOrders={() => setScreen('orders')} />
  }
  if (screen === 'report' && session) {
    return <ReportIssue key={`${selected?.id ?? 'general'}:${reportMode}`} order={selected} mode={reportMode} onBack={() => setScreen(selected ? 'order' : 'home')} onHome={goHome} onRequests={() => setScreen('requests')} />
  }

  if (screen === 'orders' && session) {
    const visible = orders.filter(order => orderTab === 'past' ? order.stage === 9 || !!order.cancelled : order.stage < 9 && !order.cancelled)
    return (
      <div className="customer-page support-page help-page">
        <TopBar title="Pilih pesanan" onBack={goHome} />
        <div className="page-body help-body">
          <div className="report-tabs help-order-tabs" role="group" aria-label="Kelompok pesanan">
            {(['active', 'past'] as const).map(tab => (
              <button key={tab} type="button" aria-pressed={orderTab === tab} onClick={() => setOrderTab(tab)}>
                {tab === 'active' ? 'Aktif' : 'Riwayat'}
              </button>
            ))}
          </div>
          <p className="help-subcopy">Pilih pesanan yang ingin kamu laporkan atau tanyakan.</p>
          {!visible.length && <EmptyState title="Belum ada pesanan" description="Pesananmu akan muncul di sini setelah kamu memesan." />}
          {!!visible.length && (
            <div className="help-card">
              {visible.map(order => (
                <button
                  type="button"
                  className="help-row"
                  key={order.id}
                  onClick={() => { setSelectedId(order.id); setScreen('order') }}
                >
                  <span className="help-row-copy">
                    <strong>{order.code}</strong>
                    <span>{order.serviceIds.map(id => services.find(s => s.id === id)?.name ?? id).join(', ')}</span>
                    <small>{order.createdAt}</small>
                  </span>
                  <span className="help-row-trailing">
                    <span className="help-order-status">{statusOf(order).label}</span>
                    <ChevronRight size={17} aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  if (screen === 'order' && session) {
    return (
      <div className="customer-page support-page help-page">
        <TopBar title="Bantuan pesanan" onBack={() => setScreen('orders')} />
        <div className="page-body help-body">
          {selected ? (
            <>
              <div className="help-order-banner">
                <strong>{selected.code}</strong>
                <span>{statusOf(selected).label}, {selected.eta}</span>
              </div>
              <div className="help-card">
                <button type="button" className="help-row" onClick={() => { setReportMode('support'); setScreen('report') }}>
                  <span className="help-row-copy"><strong>Laporkan masalah</strong></span>
                  <ChevronRight size={17} className="help-chevron" aria-hidden="true" />
                </button>
                {(selected.claim || supportRequests.some(request => request.orderId === selected.id)) && (
                  <button type="button" className="help-row" onClick={() => setScreen('requests')}>
                    <span className="help-row-copy"><strong>Lihat permintaan bantuan</strong></span>
                    <ChevronRight size={17} className="help-chevron" aria-hidden="true" />
                  </button>
                )}
                {!selected.claim && selected.stage === 9 && !selected.cancelled && !selected.rejectedPrice && (
                  <button type="button" className="help-row" onClick={() => { setReportMode('claim'); setScreen('report') }}>
                    <span className="help-row-copy"><strong>{claimExpired(selected) ? 'Ajukan peninjauan lanjutan' : 'Ajukan klaim'}</strong></span>
                    <ChevronRight size={17} className="help-chevron" aria-hidden="true" />
                  </button>
                )}
                <button type="button" className="help-row" onClick={() => onOpenOrder?.(selected.id)}>
                  <span className="help-row-copy"><strong>Lihat rincian pesanan</strong></span>
                  <ChevronRight size={17} className="help-chevron" aria-hidden="true" />
                </button>
              </div>
              <p className="help-footnote">Kamu bisa melaporkan kendala di semua tahap pesanan. Mengirim laporan tidak otomatis mengubah status pesanan.</p>
            </>
          ) : (
            <EmptyState title="Pesanan tidak tersedia" description="Pilih pesanan lain dari akunmu." />
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="customer-page support-page help-page">
      <TopBar title="Pusat bantuan" onBack={onBack} />
      <div className="page-body help-body">
        <header className="help-hero">
          <h2 className="help-heading">Ada yang bisa kami bantu?</h2>
          <div className="help-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              aria-label="Cari topik bantuan"
              placeholder="Cari topik, misalnya pembayaran"
              value={query}
              onChange={event => { setQuery(event.target.value); setOpenId(null) }}
              enterKeyHint="search"
              autoComplete="off"
            />
            {query && (
              <button
                type="button"
                className="help-search-clear"
                aria-label="Hapus pencarian"
                onClick={() => { setQuery(''); setOpenId(null) }}
              >
                <X size={16} />
              </button>
            )}
          </div>
        </header>

        {searching ? (
          <section className="help-results" aria-label="Hasil pencarian bantuan">
            <p className="help-result-count" role="status">
              {results.length ? `${results.length} jawaban ditemukan` : 'Belum ada jawaban yang cocok'}
            </p>
            {results.length ? (
              <div className="help-card">
                {results.map(item => (
                  <Answer
                    key={item.id}
                    item={item}
                    expanded={openId === item.id}
                    onToggle={() => setOpenId(openId === item.id ? null : item.id)}
                    onNavigate={navigate}
                    showTopic
                  />
                ))}
              </div>
            ) : (
              <div className="help-empty">
                <p>Coba kata lain, seperti “jadwal”, “bayar”, atau “klaim”.</p>
                <button type="button" className="text-action" onClick={() => setQuery('')}>
                  Lihat semua topik <ChevronRight size={16} />
                </button>
              </div>
            )}
          </section>
        ) : (
          <>
            <nav className="help-section" aria-label="Bantuan pesanan">
              <div className="help-card">
                <button type="button" className="help-row" onClick={() => navigate('orders')}>
                  <span className="help-icon" aria-hidden="true"><ReceiptText size={18} strokeWidth={1.9} /></span>
                  <span className="help-row-copy">
                    <strong>Laporkan masalah pesanan</strong>
                  </span>
                  <ChevronRight size={17} className="help-chevron" aria-hidden="true" />
                </button>
                <button type="button" className="help-row" onClick={() => navigate('claims')}>
                  <span className="help-icon" aria-hidden="true"><MessageSquareWarning size={18} strokeWidth={1.9} /></span>
                  <span className="help-row-copy">
                    <strong>Permintaan bantuan</strong>
                  </span>
                  <span className="help-row-trailing">
                    {activeRequestCount > 0 && <span className="help-badge">{activeRequestCount} aktif</span>}
                    <ChevronRight size={17} aria-hidden="true" />
                  </span>
                </button>
                <button
                  type="button"
                  className="help-row"
                  onClick={() => {
                    if (!session) { onRequireAuth?.('general'); return }
                    setSelectedId(undefined)
                    setReportMode('support')
                    setScreen('report')
                  }}
                >
                  <span className="help-icon" aria-hidden="true"><CircleHelp size={18} strokeWidth={1.9} /></span>
                  <span className="help-row-copy">
                    <strong>Laporkan kendala tanpa pesanan</strong>
                  </span>
                  <ChevronRight size={17} className="help-chevron" aria-hidden="true" />
                </button>
              </div>
            </nav>

            <section className="help-section" aria-label="Topik bantuan">
              <h2 className="help-section-label">Pilih topik bantuan</h2>
              <div className="help-card">
                {helpTopics.map(item => {
                  const Icon = topicIcons[item.id]
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="help-row"
                      aria-haspopup="dialog"
                      onClick={() => { setTopicId(item.id); setOpenId(null) }}
                    >
                      <span className="help-icon" aria-hidden="true"><Icon size={18} strokeWidth={1.9} /></span>
                      <span className="help-row-copy">
                        <strong>{item.title}</strong>
                        <span>{item.description}</span>
                      </span>
                      <ChevronRight size={17} className="help-chevron" aria-hidden="true" />
                    </button>
                  )
                })}
              </div>
            </section>
          </>
        )}

        <section className="help-section" aria-label="Bantuan dari cabang">
          <div className="help-card">
            <button type="button" className="help-row" onClick={() => navigate('branches')}>
              <span className="help-icon" aria-hidden="true"><Store size={18} strokeWidth={1.9} /></span>
              <span className="help-row-copy">
                <strong>Bantuan dari cabang</strong>
                <span>Lihat lokasi dan kontak cabang</span>
              </span>
              <ChevronRight size={17} className="help-chevron" aria-hidden="true" />
            </button>
          </div>
          <p className="help-footnote">Nomor kontak cabang belum tersedia pada demo ini.</p>
        </section>
      </div>

      <Sheet open={!!topic} onClose={() => setTopicId(null)} title={topic?.title ?? 'Topik bantuan'}>
        {topic && (
          <div className="help-topic-answers">
            {helpAnswers.filter(item => item.topic === topic.id).map(item => (
              <Answer
                key={item.id}
                item={item}
                expanded={openId === item.id}
                onToggle={() => setOpenId(openId === item.id ? null : item.id)}
                onNavigate={navigate}
              />
            ))}
          </div>
        )}
      </Sheet>
    </div>
  )
}

function Answer({ item, expanded, onToggle, onNavigate, showTopic = false }: { item: HelpAnswer; expanded: boolean; onToggle: () => void; onNavigate: (target: SupportLink) => void; showTopic?: boolean }) {
  const id = useId()
  return (
    <div className="help-answer">
      <button type="button" className="help-question" aria-expanded={expanded} aria-controls={id} onClick={onToggle}>
        <span>
          {showTopic && <span className="help-answer-topic">{helpTopics.find(topic => topic.id === item.topic)?.title}</span>}
          <strong>{item.question}</strong>
        </span>
        <ChevronDown size={17} className={expanded ? 'is-open' : ''} aria-hidden="true" />
      </button>
      <div id={id} hidden={!expanded} className="help-answer-body">
        <p>{item.answer}</p>
        <button type="button" className="text-action" onClick={() => onNavigate(item.action.target)}>
          {item.action.label}
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}
