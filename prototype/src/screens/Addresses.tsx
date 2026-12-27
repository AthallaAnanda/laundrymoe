import { displayText } from '../displayText'
import { useState } from "react"
import { Building2, CheckCircle2, ChevronRight, Home, MapPin, Plus } from "lucide-react"
import { coverage, useStore } from "../store"
import { TopBar } from "../ui"
import AddressForm from "./AddressForm"

export default function Addresses({ onBack }: { onBack: () => void }) {
  const addresses = useStore((s) => s.addresses)
  const [edit, setEdit] = useState<string | null>(null)

  if (edit !== null)
    return <AddressForm id={edit || undefined} onBack={() => setEdit(null)} />

  return (
    <div className="customer-page saved-addresses-page">
      <TopBar title="Alamat tersimpan" onBack={onBack} />
      <div className="page-body saved-addresses-body animate-fade-up">
        <div className="saved-addresses-content">
          <p className="saved-addresses-intro">Kelola alamat penjemputan dan pengantaran cucianmu.</p>
          {addresses.length > 0 ? (
            <section className="saved-addresses-group" aria-label="Daftar alamat tersimpan">
              <div className="saved-addresses-list">
                {addresses.map((a) => {
                  const hasPin = a.lat != null && a.lng != null
                  const cov = hasPin ? coverage(a.lat!, a.lng!) : null
                  const Icon = /rumah|home/i.test(a.label) ? Home : /kantor|office/i.test(a.label) ? Building2 : MapPin
                  return (
                    <button
                      key={a.id}
                      type="button"
                      aria-label={`Ubah alamat ${displayText(a.label)}`}
                      onClick={() => setEdit(a.id)}
                      className="saved-address-card"
                    >
                      <span className="saved-address-icon"><Icon size={19} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /></span>
                      <span className="saved-address-copy">
                        <strong className="saved-address-label">{displayText(a.label)}</strong>
                        <span className="saved-address-line">{displayText(a.line)}</span>
                        {(a.unit || a.floor) && (
                          <span className="saved-address-detail">
                            {[a.unit && `Unit ${a.unit}`, a.floor && `Lantai ${a.floor}`].filter(Boolean).join(', ')}
                          </span>
                        )}
                        <span className="saved-address-coverage" data-covered={!!cov}>
                          {cov ? <CheckCircle2 size={13} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /> : <MapPin size={13} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />}
                          {cov ? `Dilayani ${cov.b.name.replace(/^LaundryMoe\s*/, '')}` : !hasPin ? "Lokasi belum ditentukan" : "Di luar area layanan"}
                        </span>
                      </span>
                      <ChevronRight className="saved-address-chevron" size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                    </button>
                  )
                })}
              </div>
            </section>
          ) : (
            <div className="saved-addresses-empty">
              <span><MapPin size={28} strokeWidth={1.8} absoluteStrokeWidth aria-hidden="true" /></span>
              <h2>Belum ada alamat</h2>
              <p>Simpan alamat agar lebih mudah dipilih saat memesan.</p>
            </div>
          )}
        </div>
        <div className="saved-addresses-footer">
          <button
            type="button"
            onClick={() => setEdit("")}
            className="saved-address-add"
          >
            <Plus size={18} strokeWidth={2.2} absoluteStrokeWidth aria-hidden="true" />
            Tambah alamat
          </button>
        </div>
      </div>
    </div>
  )
}
