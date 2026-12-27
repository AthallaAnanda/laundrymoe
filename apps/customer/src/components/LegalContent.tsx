import { useId, useState } from 'react'
import { ArrowUpRight, ChevronDown, CircleHelp, FileText, MapPin, ShieldCheck } from 'lucide-react'
import { privacyTerms, serviceTerms } from '@laundrymoe/domain/legalContent'
import type { SupportLink } from '@laundrymoe/domain/support'

export default function LegalContent({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: (target: SupportLink) => void }) {
  const [tab, setTab] = useState<'terms' | 'privacy'>('terms')
  const [open, setOpen] = useState<string | null>(null)
  const prefix = useId()
  const privacy = tab === 'privacy'
  const sections = privacy ? privacyTerms : serviceTerms
  return <div className={`legal-content ${compact ? 'legal-compact' : ''}`}>
    {!compact && <section className="legal-intro"><span className="info-eyebrow"><ShieldCheck size={15} /> TRANSPARANSI LAYANAN</span><h2>Nyaman memakai layanan.<br />Jelas memahami ketentuannya.</h2><p>Kenali cara layanan bekerja dan bagaimana data kamu digunakan.</p></section>}
    <div className="legal-tabs" role="tablist" aria-label="Dokumen layanan">
      {(['terms', 'privacy'] as const).map(value => <button key={value} type="button" role="tab" tabIndex={tab === value ? 0 : -1} id={`${prefix}-${value}-tab`} aria-selected={tab === value} aria-controls={`${prefix}-panel`} onKeyDown={event => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
        event.preventDefault()
        const next = event.key === 'Home' ? 'terms' : event.key === 'End' ? 'privacy' : value === 'terms' ? 'privacy' : 'terms'
        setTab(next); setOpen(null)
        document.getElementById(`${prefix}-${next}-tab`)?.focus()
      }} onClick={() => { setTab(value); setOpen(null) }}>{value === 'terms' ? <FileText size={17} /> : <ShieldCheck size={17} />}{value === 'terms' ? 'Ketentuan layanan' : 'Privasi'}</button>)}
    </div>
    <div role="tabpanel" id={`${prefix}-panel`} aria-labelledby={`${prefix}-${tab}-tab`}>
      <section className="legal-summary" aria-label={privacy ? 'Ringkasan privasi' : 'Ringkasan ketentuan'}><span className="legal-summary-icon">{privacy ? <ShieldCheck size={22} /> : <FileText size={22} />}</span><div><h3>{privacy ? 'Datamu, untuk layananmu' : 'Yang perlu kamu tahu'}</h3><p>{privacy ? 'Lokasi atas izinmu. Data demo disimpan di browser. Preferensi promo bisa kamu atur.' : 'Harga final setelah pemeriksaan. Lunas sebelum penyerahan. Klaim dalam 48 jam setelah serah terima.'}</p></div></section>
      <div className="legal-document-title"><h3>{privacy ? 'Privasi & penggunaan data' : 'Ketentuan layanan'}</h3><span>{sections.length} topik</span></div>
      <div className="terms-list">{sections.map((section, index) => {
        const expanded = open === section.id
        const id = `${prefix}-${section.id}`
        return <section key={section.id} className="terms-item" data-open={expanded}>
          <h4><button type="button" className="terms-button" id={`${id}-button`} aria-expanded={expanded} aria-controls={id} onClick={() => setOpen(expanded ? null : section.id)}><span className="legal-topic-number">{String(index + 1).padStart(2, '0')}</span><span>{section.title}</span><ChevronDown size={18} className={expanded ? 'is-open' : ''} /></button></h4>
          <div id={id} role="region" aria-labelledby={`${id}-button`} hidden={!expanded} className="terms-text">{section.paragraphs.map(text => <p key={text}>{text}</p>)}</div>
        </section>
      })}</div>
    </div>
    <p className="legal-draft"><span>Versi demo</span> Draft untuk prototype LaundryMoe; belum menjadi dokumen layanan produksi resmi.</p>
    {onNavigate && <nav className="legal-related" aria-label="Tautan terkait ketentuan"><button type="button" onClick={() => onNavigate('faq')}><CircleHelp size={20} /><span><strong>Ada yang ingin ditanyakan?</strong><small>Buka Pusat bantuan</small></span><ArrowUpRight size={18} /></button><button type="button" onClick={() => onNavigate('branches')}><MapPin size={20} /><span>Cabang LaundryMoe</span><ArrowUpRight size={18} /></button></nav>}
  </div>
}
