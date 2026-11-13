import { useState } from 'react'
import { ArrowDownToLine, Check, Copy, Grid2X2 } from 'lucide-react'
import logo from '../assets/logo-reference.svg?no-inline'
import defaultIcon from '../../src/assets/brand/icon-default.svg?no-inline'
import darkIcon from '../../src/assets/brand/icon-dark.svg?no-inline'
import tintedIcon from '../../src/assets/brand/icon-tinted.svg?no-inline'
import { copyText } from '../lib'
import type { Notify } from '../types'

export default function IdentityPlayground({ notify }: { notify: Notify }) {
  const [variant, setVariant] = useState<'horizontal' | 'default' | 'dark' | 'tinted'>('horizontal')
  const [clearspace, setClearspace] = useState(false)
  const artwork = { horizontal: logo, default: defaultIcon, dark: darkIcon, tinted: tintedIcon }[variant]
  const variants = [['horizontal', 'Horizontal'], ['default', 'Default'], ['dark', 'Dark'], ['tinted', 'Tinted']] as const
  return <section className="identity-playground" aria-label="Preview identitas LaundryMoe">
    <div className="block-heading"><div><span className="eyebrow">VISUAL IDENTITY</span><h2>Kenal dari pandangan pertama.</h2><p>Jelajahi logo dan varian penerapannya.</p></div><span className="reference-badge">Aset logo terbaru</span></div>
    <div className="identity-toolbar"><div role="group" aria-label="Varian logo">{variants.map(([value, label]) => <button type="button" key={value} aria-pressed={variant === value} onClick={() => setVariant(value)}>{label}</button>)}</div><button className="clearspace-toggle" type="button" aria-pressed={clearspace} onClick={() => setClearspace(!clearspace)}><Grid2X2 size={13} /><span>Ruang aman</span></button></div>
    <div className={`identity-canvas identity-${variant} ${clearspace ? 'has-clearspace' : ''}`}><div className="identity-artwork">{variant === 'horizontal' ? <img src={artwork} width="1299" height="397" alt="Logo utama LaundryMoe" /> : <div className="identity-icon"><img src={artwork} width="1024" height="1024" alt={`Ikon LaundryMoe ${variant}`} /></div>}{clearspace && <span className="clearspace-measure">1x</span>}</div><span className="identity-canvas-label">{variant === 'horizontal' ? 'LOGO HORIZONTAL' : `APP ICON / ${variant.toUpperCase()}`}</span><span className="identity-canvas-size">PROPORSI TETAP ↗</span></div>
    <div className="identity-caption"><p><Check size={13} /> Simbol + wordmark. Beri ruang untuk dikenali.</p><a href={artwork} download={variant === 'horizontal' ? 'Laundrymoe_Logo_Utama.svg' : `Laundrymoe_Icon_${variant[0].toUpperCase()}${variant.slice(1)}.svg`}><ArrowDownToLine size={13} /> Unduh SVG</a></div>
    <div className="brand-color-row">{[['Merah', '#E60023'], ['Hitam', '#242424'], ['Putih', '#FFFFFF'], ['Oranye', '#FF7900'], ['Kuning', '#FFD21A']].map(([name, hex]) => <button type="button" key={name} aria-label={`Salin ${name} ${hex}`} onClick={async () => notify(await copyText(hex) ? `${hex} berhasil disalin.` : 'Belum bisa menyalin. Salin kode warna secara manual.')}><span style={{ background: hex }} /><strong>{name}</strong><code>{hex}</code><Copy size={12} /></button>)}</div>
    <p className="asset-provenance">Logo dan ketiga varian ikon disinkronkan dari SVG asli di folder logo LaundryMoe. Unduhan mengikuti varian yang dipilih.</p>
  </section>
}
