import { displayText } from '@laundrymoe/domain/displayText'
import { useState } from "react"
import { Building2, CheckCircle2, ChevronRight, Home, MapPin, Plus } from "lucide-react"
import { coverage, useStore } from "@laundrymoe/domain/store"
import { TopBar } from "@laundrymoe/ui/ui"
import AddressForm from "./AddressForm"
import { saveLiveCustomerAddress } from "../features/live/sync"

export default function Addresses({ onBack, liveMode = false }: { onBack: () => void; liveMode?: boolean }) {
  const addresses = useStore((s) => s.addresses)
  const [edit, setEdit] = useState<string | null>(null)

  if (edit !== null)
    return (
      <AddressForm
        id={edit || undefined}
        onBack={() => setEdit(null)}
        onSaveAddress={liveMode ? (next) => { void saveLiveCustomerAddress(next).finally(() => setEdit(null)) } : undefined}
      />
    )

  return (
    <div className="customer-page saved-addresses-page">
      <TopBar title="Alamat tersimpan" sub={`${addresses.length} alamat`} onBack={onBack} />
      <div className="page-body saved-addresses-body animate-fade-up">
        <p className="saved-addresses-intro">Kelola alamat penjemputan dan pengantaran cucianmu.</p>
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
              <span className="saved-address-icon"><Icon size={21} aria-hidden="true" /></span>
              <span className="saved-address-copy">
                <span className="saved-address-heading"><strong>{displayText(a.label)}</strong><span className="saved-address-edit">Ubah<ChevronRight size={15} strokeWidth={1.5} absoluteStrokeWidth aria-hidden="true" /></span></span>
                <span className="saved-address-line">{displayText(a.line)}</span>
                {(a.unit || a.floor) && <span className="saved-address-detail">{[a.unit && `Unit ${a.unit}`, a.floor && `Lantai ${a.floor}`].filter(Boolean).join(' · ')}</span>}
                <span className="saved-address-coverage" data-covered={!!cov}>
                  {cov ? <CheckCircle2 size={14} aria-hidden="true" /> : <MapPin size={14} aria-hidden="true" />}
                  {cov ? `Dilayani ${cov.b.name.replace(/^LaundryMoe\s*/, '')}` : !hasPin ? "Lokasi belum ditentukan" : "Di luar area layanan"}
                </span>
              </span>
            </button>
          )
        })}
        </div>
        {!addresses.length && <div className="saved-addresses-empty"><span><MapPin size={30} aria-hidden="true" /></span><h2>Belum ada alamat</h2><p>Simpan alamat agar lebih mudah dipilih saat memesan.</p></div>}
        <button
          type="button"
          onClick={() => setEdit("")}
          className="saved-address-add"
        >
          <Plus size={19} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /> Tambah alamat
        </button>
      </div>
    </div>
  )
}
