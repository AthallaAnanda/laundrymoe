import { useId, useState } from 'react'
import { ChevronDown, ChevronRight, CircleHelp, FileText, MapPin, ShieldCheck } from 'lucide-react'
import { privacyTerms, serviceTerms } from '../legalContent'
import type { SupportLink } from '../support'

export default function LegalContent({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: (target: SupportLink) => void }) {
  const [tab, setTab] = useState<'terms' | 'privacy'>('terms')
  const [open, setOpen] = useState<string | null>(null)
  const prefix = useId()
  const privacy = tab === 'privacy'
  const sections = privacy ? privacyTerms : serviceTerms

  return (
    <div className={`legal-content ${compact ? 'legal-compact' : ''}`}>
      <div className="legal-tabs" role="tablist" aria-label="Dokumen layanan">
        {(['terms', 'privacy'] as const).map(value => (
          <button
            key={value}
            type="button"
            role="tab"
            tabIndex={tab === value ? 0 : -1}
            id={`${prefix}-${value}-tab`}
            aria-selected={tab === value}
            aria-controls={`${prefix}-panel`}
            onKeyDown={event => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
              event.preventDefault()
              const next = event.key === 'Home' ? 'terms' : event.key === 'End' ? 'privacy' : value === 'terms' ? 'privacy' : 'terms'
              setTab(next)
              setOpen(null)
              document.getElementById(`${prefix}-${next}-tab`)?.focus()
            }}
            onClick={() => { setTab(value); setOpen(null) }}
          >
            {value === 'terms' ? 'Ketentuan layanan' : 'Privasi'}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`${prefix}-panel`} aria-labelledby={`${prefix}-${tab}-tab`} className="legal-panel">
        <section className="legal-summary" aria-label={privacy ? 'Ringkasan privasi' : 'Ringkasan ketentuan'}>
          <span className="legal-summary-icon" aria-hidden="true">
            {privacy ? <ShieldCheck size={17} strokeWidth={2} absoluteStrokeWidth /> : <FileText size={17} strokeWidth={2} absoluteStrokeWidth />}
          </span>
          <div>
            <h3>{privacy ? 'Datamu, untuk layananmu' : 'Yang perlu kamu tahu'}</h3>
            <p>{privacy ? 'Lokasi atas izinmu. Data demo disimpan di browser. Preferensi promo bisa kamu atur.' : 'Harga final setelah pemeriksaan. Lunas sebelum penyerahan. Klaim dalam 48 jam setelah serah terima.'}</p>
          </div>
        </section>

        <div className="terms-list">
          {sections.map(section => {
            const expanded = open === section.id
            const id = `${prefix}-${section.id}`
            return (
              <section key={section.id} className="terms-item" data-open={expanded}>
                <h4>
                  <button
                    type="button"
                    className="terms-button"
                    id={`${id}-button`}
                    aria-expanded={expanded}
                    aria-controls={id}
                    onClick={() => setOpen(expanded ? null : section.id)}
                  >
                    <span>{section.title}</span>
                    <ChevronDown size={18} strokeWidth={2} absoluteStrokeWidth className={expanded ? 'is-open' : ''} aria-hidden="true" />
                  </button>
                </h4>
                <div id={id} role="region" aria-labelledby={`${id}-button`} hidden={!expanded} className="terms-text">
                  {section.paragraphs.map(text => <p key={text}>{text}</p>)}
                </div>
              </section>
            )
          })}
        </div>
      </div>

      <p className="legal-draft">Versi demo. Belum menjadi dokumen layanan produksi resmi.</p>

      {onNavigate && (
        <nav className="legal-related" aria-label="Tautan terkait ketentuan">
          <button type="button" onClick={() => onNavigate('faq')}>
            <span className="legal-related-icon" aria-hidden="true"><CircleHelp size={17} strokeWidth={2} absoluteStrokeWidth /></span>
            <span>
              <strong>Ada yang ingin ditanyakan?</strong>
              <small>Buka Pusat bantuan</small>
            </span>
            <ChevronRight size={17} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
          </button>
          <button type="button" onClick={() => onNavigate('branches')}>
            <span className="legal-related-icon" aria-hidden="true"><MapPin size={17} strokeWidth={2} absoluteStrokeWidth /></span>
            <span>
              <strong>Cabang LaundryMoe</strong>
              <small>Lihat lokasi & jangkauan</small>
            </span>
            <ChevronRight size={17} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  )
}
