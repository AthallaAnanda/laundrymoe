import { useState, type ReactNode } from 'react'
import { Archive, ArrowDownAZ, ArrowUpRight, Banknote, Bell, Check, CheckCheck, ChevronDown, ChevronRight, CircleHelp, Clock3, Database, Info, List, MapPin, Navigation, Pencil, Plus, Search, Settings2, ShieldCheck, Shirt, Store, Truck, Wallet, X, type LucideIcon } from 'lucide-react'
import { branches, type Branch } from '@laundrymoe/domain/store'
import { can, change, usePrototype, type Master } from '@laundrymoe/domain/prototype'
import { inScope } from './accessPolicy'
import { Action, Empty, Field, inputClass, Modal, ModalPresence } from '@laundrymoe/ui/kit'
import WorkspacePageHeader from './WorkspacePageHeader'
import type { Run } from './Workspace'
import './settings-workspace.css'

function SettingTabs({ items, value, onChange, label }: { items: { id: string; label: string; icon: LucideIcon; count?: number }[]; value: string; onChange: (id: string) => void; label: string }) {
  return <div className="settings-tabs" role="group" aria-label={label}>{items.map(({ id, label, icon: Icon, count }) => <button key={id} aria-pressed={value === id} onClick={() => onChange(id)}><Icon size={15}/>{label}{count !== undefined && <span>{count}</span>}</button>)}</div>
}

function SettingSearch({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="settings-search"><Search size={15}/><input aria-label={placeholder} placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)}/>{value && <button type="button" aria-label="Hapus pencarian" onClick={() => onChange('')}><X size={14}/></button>}</label>
}

function SettingNote({ children, icon: Icon = Info }: { children: ReactNode; icon?: LucideIcon }) {
  return <div className="settings-note"><Icon size={16}/><div>{children}</div></div>
}

function Status({ active = true }: { active?: boolean }) {
  return <span className="settings-status" data-active={active}><i/>{active ? 'Aktif' : 'Arsip'}</span>
}

function BranchIdentity({ branch }: { branch: Branch }) {
  return <span className="settings-identity"><span className="settings-item-icon"><Store size={18}/></span><span><strong>{branch.name.replace('LaundryMoe ', '')}</strong><small>Kode cabang {branch.code}</small></span></span>
}

export function BranchSettings({ branchId }: { branchId: string }) {
  const [view, setView] = useState('list'), [query, setQuery] = useState(''), [city, setCity] = useState('all'), [selectedId, setSelectedId] = useState<string>()
  const scope = branches.filter(branch => inScope(branchId, branch.id) && can('branches.read', branch.id))
  const rows = scope.filter(branch => (city === 'all' || (city === 'sby' ? branch.id.startsWith('sby') : branch.id.startsWith('sda'))) && `${branch.name} ${branch.code} ${branch.address} ${branch.services.join(' ')}`.toLocaleLowerCase('id-ID').includes(query.trim().toLocaleLowerCase('id-ID')))
  const selected = scope.find(branch => branch.id === selectedId)
  return <section className="ws-workspace settings-workspace">
    <WorkspacePageHeader title="Cabang & cakupan" subtitle="Jaringan outlet dan area layanan jemput–antar LaundryMoe" icon={Store}/>
    <SettingTabs label="Tampilan cabang" value={view} onChange={setView} items={[{ id: 'list', label: 'Daftar cabang', icon: List, count: scope.length }, { id: 'coverage', label: 'Cakupan layanan', icon: Navigation }]}/>
    <div className="settings-toolbar"><div className="settings-quick" role="group" aria-label="Filter wilayah cabang">{[['all', 'Semua wilayah'], ['sby', 'Surabaya'], ['sda', 'Sidoarjo']].map(([id, label]) => <button key={id} aria-pressed={city === id} onClick={() => setCity(id)}>{label}</button>)}</div><SettingSearch value={query} onChange={setQuery} placeholder="Cari nama, kode, atau area cabang…"/></div>
    <div className="settings-summary"><div><span>Cabang dalam cakupan</span><strong>{scope.length}<small> outlet</small></strong></div><div><span>Wilayah layanan</span><strong>{new Set(scope.map(branch => branch.id.startsWith('sby') ? 'Surabaya' : 'Sidoarjo')).size}<small> kota / kabupaten</small></strong></div><div><span>Jemput & antar</span><strong>{scope.length ? `${Math.min(...scope.map(b => b.radiusKm))}${new Set(scope.map(b => b.radiusKm)).size > 1 ? `–${Math.max(...scope.map(b => b.radiusKm))}` : ''}` : '—'}<small> km dari outlet</small></strong></div><div className="settings-summary-note"><span className="settings-item-icon"><MapPin size={19}/></span><p>Cabang dipilih berdasarkan pin alamat dan radius layanan.</p></div></div>
    <div className="settings-section-heading"><h2>{view === 'list' ? 'Direktori cabang' : 'Area jemput & antar'}<span>{rows.length}</span></h2><span>Data lokasi demo, waktu dalam WIB</span></div>
    {!rows.length ? <Empty title="Tidak ada cabang yang cocok" detail="Coba nama atau kode lain, atau pilih semua wilayah."/> : view === 'list' ? <div className="settings-table-scroll" role="region" aria-label="Direktori cabang" tabIndex={0}><table className="settings-table settings-branch-table"><thead><tr><th scope="col">Nama cabang</th><th scope="col">Lokasi outlet</th><th scope="col">Jam operasional</th><th scope="col">Radius layanan</th><th scope="col">Layanan</th><th scope="col"><span className="sr-only">Detail</span></th></tr></thead><tbody>{rows.map(branch => <tr key={branch.id}><td><button className="settings-identity-button" onClick={() => setSelectedId(branch.id)}><BranchIdentity branch={branch}/></button></td><td><span className="settings-location"><MapPin size={14}/>{branch.address.replace(' · lokasi demo', '')}</span></td><td><span className="settings-inline"><Clock3 size={14}/>{branch.hours}</span></td><td><span className="settings-radius">{branch.radiusKm} km</span></td><td><span className="settings-service-count"><Shirt size={14}/>{branch.services.length} jenis layanan</span></td><td><button className="settings-row-link" aria-label={`Lihat detail ${branch.name}`} onClick={() => setSelectedId(branch.id)}>Detail<ArrowUpRight size={14}/></button></td></tr>)}</tbody></table></div> : <div className="settings-coverage-grid">{rows.map(branch => <button className="settings-coverage-card" key={branch.id} onClick={() => setSelectedId(branch.id)}><div className="settings-coverage-art" aria-hidden="true"><span className="settings-radius-ring"/><span className="settings-radius-ring inner"/><span className="settings-map-store"><Store size={23}/></span><span className="settings-map-distance">{branch.radiusKm} km</span></div><div className="settings-coverage-copy"><BranchIdentity branch={branch}/><p>{branch.address.replace(' · lokasi demo', '')}</p><span>{branch.services.join(', ')}</span><div>Lihat cakupan cabang<ArrowUpRight size={15}/></div></div></button>)}</div>}
    <SettingNote><strong>Cakupan mengikuti lokasi pelanggan.</strong> Pin alamat harus berada dalam radius salah satu outlet. Jika area beririsan, sistem mempertimbangkan jarak dan prioritas cabang.{view === 'coverage' && <span> Diagram radius merupakan ilustrasi, bukan peta batas geografis.</span>}</SettingNote>
    <footer className="settings-footer"><span>{rows.length} dari {scope.length} cabang ditampilkan</span><span>Cakupan sesuai izin cabang Anda</span></footer>
    <ModalPresence>{selected && <Modal title="Detail cabang" onClose={() => setSelectedId(undefined)}><div className="settings-detail"><BranchIdentity branch={selected}/><dl><dt>Kode cabang</dt><dd>{selected.code}</dd><dt>Alamat outlet</dt><dd>{selected.address}</dd><dt>Operasional</dt><dd>{selected.hours}</dd><dt>Radius jemput–antar</dt><dd>{selected.radiusKm} km dari pin outlet</dd><dt>Koordinat outlet</dt><dd>{selected.lat}, {selected.lng}</dd><dt>Prioritas pemilihan</dt><dd>{selected.priority}</dd><dt>Layanan tersedia</dt><dd><div className="settings-tags">{selected.services.map(service => <span key={service}>{service}</span>)}</div></dd></dl><SettingNote>Perubahan record cabang di Data Induk masih berupa sandbox dan belum mengubah cakupan layanan ini.</SettingNote></div></Modal>}</ModalPresence>
  </section>
}

const masterGroups: { name: string; module: string; icon: LucideIcon; description: string; valueLabel: string; example: string }[] = [
  { name: 'Layanan & tarif', module: 'services', icon: Shirt, description: 'Katalog layanan laundry dan tarif per satuan.', valueLabel: 'Tarif / satuan', example: 'Contoh: 10000/kg' },
  { name: 'Cabang & cakupan', module: 'branches', icon: Store, description: 'Referensi outlet, jam operasional, dan radius layanan.', valueLabel: 'Cakupan / jam', example: 'Contoh: radius 5 km, pukul 08.00–20.00 WIB' },
  { name: 'Armada', module: 'fleet', icon: Truck, description: 'Kendaraan dan kapasitas muatan jemput–antar.', valueLabel: 'Kapasitas', example: 'Contoh: 12 unit kantong' },
  { name: 'Checklist QC', module: 'policies', icon: CheckCheck, description: 'Daftar pemeriksaan kualitas sebelum pengemasan.', valueLabel: 'Ketentuan', example: 'Contoh: Wajib sebelum dikemas' },
  { name: 'Biaya', module: 'pricing', icon: Banknote, description: 'Referensi komponen biaya tambahan layanan.', valueLabel: 'Nominal / nilai', example: 'Contoh: 5000' },
  { name: 'Metode pembayaran', module: 'pricing', icon: Wallet, description: 'Referensi metode dan kesiapan kanal pembayaran.', valueLabel: 'Keterangan', example: 'Contoh: Belum terhubung' },
  { name: 'Kategori klaim', module: 'policies', icon: ShieldCheck, description: 'Kategori pengajuan dan kebutuhan investigasi klaim.', valueLabel: 'Ketentuan', example: 'Contoh: Perlu bukti dan investigasi' },
  { name: 'Template notifikasi', module: 'templates', icon: Bell, description: 'Referensi pesan pada setiap tahapan layanan.', valueLabel: 'Isi pesan', example: 'Tulis pesan untuk pelanggan' },
]

export function MasterSettings({ run, branchId }: { run: Run; branchId: string }) {
  const state = usePrototype(value => value)
  const [group, setGroup] = useState(''), [query, setQuery] = useState(''), [status, setStatus] = useState('all'), [sort, setSort] = useState(false), [editing, setEditing] = useState<Master | null>(null)
  const visible = masterGroups.filter(group => branches.some(branch => inScope(branchId, branch.id) && can(`${group.module}.read`, branch.id)))
  const current = visible.find(item => item.name === group) ?? visible[0]
  if (!current) return <Empty title="Tidak ada data induk yang dapat dilihat"/>
  const { name, module, icon: Icon } = current
  const allowed = (action: string) => can(`${module}.${module === 'policies' ? 'update' : action}`, '*')
  const records = state.masters.filter(record => record.group === name)
  const rows = records.filter(record => (status === 'all' || record.active === (status === 'active')) && `${record.name} ${record.value}`.toLocaleLowerCase('id-ID').includes(query.trim().toLocaleLowerCase('id-ID'))).sort((a, b) => sort ? a.name.localeCompare(b.name, 'id-ID', { numeric: true }) : 0)
  const isExisting = !!editing && state.masters.some(record => record.id === editing.id)
  const selectGroup = (name: string) => { setGroup(name); setQuery(''); setStatus('all'); setEditing(null) }
  function save() {
    if (!editing || !editing.name.trim() || !editing.value.trim()) return
    const record = { ...editing, name: editing.name.trim(), value: editing.value.trim() }
    run(() => {
      change('Staf', '*', 'Menyimpan data induk', record.id, { masters: state.masters.some(item => item.id === record.id) ? state.masters.map(item => item.id === record.id ? record : item) : [...state.masters, record] })
      setEditing(null)
    }, 'Record data induk tersimpan di sandbox.')
  }
  return <section className="ws-workspace settings-workspace">
    <WorkspacePageHeader title="Data induk" subtitle="Satu tempat untuk referensi layanan dan konfigurasi organisasi" icon={Database}/>
    <div className="settings-tabs"><span className="settings-static-tab"><Database size={15}/>Katalog organisasi<span>{visible.length} kategori</span></span><span className="settings-environment"><i/>Sandbox</span></div>
    <div className="settings-master-layout"><aside className="settings-category-nav" aria-label="Kategori data induk"><p>DATA ORGANISASI</p>{visible.map(({ name: label, icon: CategoryIcon }) => <button key={label} aria-current={name === label ? 'page' : undefined} onClick={() => selectGroup(label)}><CategoryIcon size={16}/><span>{label}</span><small>{state.masters.filter(record => record.group === label).length}</small></button>)}<div className="settings-category-foot"><ShieldCheck size={17}/><p>Perubahan record global mengikuti izin organisasi.</p></div></aside>
      <div className="settings-master-content"><header className="settings-catalog-heading"><div><span className="settings-overline">KATALOG / {String(visible.findIndex(item => item.name === name) + 1).padStart(2, '0')}</span><h2><Icon size={20}/>{name}</h2><p>{current.description}</p></div>{allowed('create') && <Action onClick={() => setEditing({ id: crypto.randomUUID(), group: name, name: '', value: '', active: true })}><Plus size={15}/>Tambah record</Action>}</header>
        <SettingNote><strong>Mode sandbox.</strong> Perubahan disimpan sebagai referensi; katalog booking, tarif, dan aturan operasional aktif belum ikut berubah. Snapshot pesanan lama tetap tersimpan.</SettingNote>
        <div className="settings-toolbar settings-master-toolbar"><div className="settings-quick" role="group" aria-label="Status data induk">{[['all', 'Semua', records.length], ['active', 'Aktif', records.filter(record => record.active).length], ['archived', 'Arsip', records.filter(record => !record.active).length]].map(([id, label, count]) => <button key={id} aria-pressed={status === id} onClick={() => setStatus(String(id))}>{label}<span>{count}</span></button>)}</div><div className="settings-tools"><SettingSearch value={query} onChange={setQuery} placeholder="Cari nama atau nilai…"/><button className="settings-sort" aria-label="Urutkan nama A–Z" aria-pressed={sort} onClick={() => setSort(!sort)}><ArrowDownAZ size={16}/><span>Urutkan</span></button></div></div>
        {rows.length ? <div className="settings-table-scroll" role="region" aria-label={`Data induk ${name}`} tabIndex={0}><table className="settings-table settings-master-table"><thead><tr><th scope="col">Nama record</th><th scope="col">{current.valueLabel}</th><th scope="col">Status</th><th scope="col">Tindakan</th></tr></thead><tbody>{rows.map(record => <tr key={record.id}><td><span className="settings-record-name"><Icon size={16}/><strong>{record.name}</strong></span></td><td><span className="settings-record-value">{record.value}</span></td><td><Status active={record.active}/></td><td><div className="settings-row-actions">{allowed('update') && <button aria-label={`Ubah ${record.name}`} onClick={() => setEditing({ ...record })}><Pencil size={14}/>Ubah</button>}{allowed('archive') && <button aria-label={`${record.active ? 'Arsipkan' : 'Aktifkan'} ${record.name}`} onClick={() => run(() => change('Staf', '*', 'Mengubah status data induk', record.id, { masters: state.masters.map(item => item.id === record.id ? { ...item, active: !item.active } : item) }), record.active ? 'Record dipindahkan ke arsip sandbox.' : 'Record diaktifkan kembali di sandbox.')} title={record.active ? 'Arsipkan record' : 'Aktifkan kembali'}>{record.active ? <Archive size={14}/> : <Check size={14}/>}<span>{record.active ? 'Arsipkan' : 'Aktifkan'}</span></button>}{!allowed('update') && !allowed('archive') && <span className="settings-muted">Hanya baca</span>}</div></td></tr>)}</tbody></table></div> : <Empty title={records.length ? 'Tidak ada record yang cocok' : 'Belum ada record di kategori ini'} detail={records.length ? 'Sesuaikan pencarian atau pilih status Semua.' : 'Tambahkan record pertama untuk melengkapi referensi organisasi.'}/>}
        <footer className="settings-footer"><span>{rows.length} dari {records.length} record pada {name.toLocaleLowerCase('id-ID')}</span><span>Lingkup organisasi</span></footer>
      </div></div>
    <ModalPresence>{editing && <Modal title={isExisting ? 'Ubah record data induk' : 'Tambah record data induk'} onClose={() => setEditing(null)} footer={<><Action secondary onClick={() => setEditing(null)}>Batal</Action><Action disabled={!editing.name.trim() || !editing.value.trim()} disabledReason="Isi nama dan nilai record terlebih dahulu." onClick={save}>Simpan record</Action></>}><form id="settings-master-form" className="settings-record-form" onSubmit={event => { event.preventDefault(); save() }}><div className="settings-form-category"><Icon size={19}/><span>{name}</span><span>Sandbox</span></div><Field label="Nama record"><input autoFocus className={inputClass} value={editing.name} onChange={event => setEditing({ ...editing, name: event.target.value })} placeholder="Masukkan nama record"/></Field><Field label={current.valueLabel} hint={current.example}><textarea rows={module === 'templates' ? 4 : 2} className={inputClass} value={editing.value} onChange={event => setEditing({ ...editing, value: event.target.value })}/></Field><button type="submit" className="sr-only" tabIndex={-1}>Simpan record</button><SettingNote>Record ini berlaku sebagai referensi sandbox organisasi.</SettingNote></form></Modal>}</ModalPresence>
  </section>
}

export function PolicySettings() {
  const { policies } = usePrototype(value => value)
  const [tab, setTab] = useState('operations'), [query, setQuery] = useState('')
  const groups = [
    { id: 'operations', label: 'Operasional', icon: Settings2, description: 'Standar dari pemesanan hingga cucian siap dikirim.', rows: [
      { id: 'cutoff', title: 'Batas waktu pemesanan', description: 'Waktu minimum sebelum slot penjemputan dimulai.', value: `${policies.cutoff} menit`, tag: 'Sebelum slot', detail: `Pelanggan hanya dapat memilih slot yang belum ditutup dan masih berjarak lebih dari ${policies.cutoff} menit. Ketersediaan tetap mengikuti kapasitas slot.` },
      { id: 'capacity', title: 'Kapasitas penjemputan', description: 'Kapasitas awal per slot untuk titik dan muatan.', value: '8 titik / 12 unit', tag: 'Baseline slot', detail: 'Angka ini adalah kapasitas awal demo, bukan batas universal setiap kendaraan. Kapasitas aktual dan penutupan slot mengikuti pengaturan Jadwal & kapasitas.' },
      { id: 'production', title: 'Produksi & pembayaran', description: 'Perawatan dimulai setelah inspeksi dan harga final.', value: 'Berjalan paralel', tag: 'Alur pesanan', detail: 'Invoice diterbitkan setelah inspeksi. Produksi dapat dilanjutkan tanpa menunggu pelunasan. Layanan antar tetap memerlukan pembayaran dan kelayakan pengantaran.' },
      { id: 'qc', title: 'Pemeriksaan kualitas', description: 'Pemeriksaan dilakukan sebelum cucian dikemas.', value: 'Izin QC wajib', tag: 'Kontrol kualitas', detail: 'Pelaksana produksi boleh melakukan QC jika memiliki izin QC pada cabang terkait. Izin produksi saja tidak memberikan kewenangan QC atau pengemasan.' },
    ] },
    { id: 'service', label: 'Layanan pelanggan', icon: Truck, description: 'Ketentuan pengantaran dan pengajuan klaim pelanggan.', rows: [
      { id: 'delivery', title: 'Batas pelunasan layanan antar', description: 'Dihitung sejak seluruh layanan selesai dikemas.', value: `${policies.deliveryHours} jam`, tag: 'Sejak siap', detail: `Pelanggan memiliki ${policies.deliveryHours} jam sejak cucian siap untuk melunasi agar tetap mendapat layanan antar. Jika melewati batas, pelanggan dapat melunasi dan mengambil di cabang; pembayaran terlambat tidak memulihkan layanan antar.` },
      { id: 'claims', title: 'Batas pengajuan klaim', description: 'Waktu pengajuan setelah serah terima pesanan.', value: `${policies.claimHours} jam`, tag: 'Baseline demo', detail: 'Pengajuan membutuhkan bukti dan investigasi. Persetujuan nominal refund dan pelaksanaan pengembalian dana merupakan tindakan terpisah dengan izin masing-masing.' },
    ] },
    { id: 'governance', label: 'Akses & konfigurasi', icon: ShieldCheck, description: 'Batas kewenangan dan penerapan perubahan konfigurasi.', rows: [
      { id: 'permissions', title: 'Kewenangan per cabang', description: 'Tindakan mengikuti permission dan penugasan aktif.', value: 'Sesuai izin', tag: 'RBAC', detail: 'Izin mengelola kebijakan tidak memberikan hak untuk melewati tahapan proses. Akses baca dan tindakan bisnis mengikuti role serta cakupan cabang yang diberikan.' },
      { id: 'sandbox', title: 'Penerapan data induk', description: 'Editor konfigurasi organisasi masih berupa sandbox.', value: 'Referensi saja', tag: 'Sandbox', detail: 'Perubahan record Data Induk belum mengubah katalog booking, cakupan outlet, tarif, atau aturan operasional aktif. Snapshot pesanan lama dipertahankan.' },
    ] },
  ]
  const current = groups.find(group => group.id === tab) ?? groups[0]
  const rows = current.rows.filter(row => `${row.title} ${row.description} ${row.value} ${row.detail}`.toLocaleLowerCase('id-ID').includes(query.trim().toLocaleLowerCase('id-ID')))
  return <section className="ws-workspace settings-workspace">
    <WorkspacePageHeader title="Kebijakan" subtitle="Standar layanan dan aturan kerja LaundryMoe dalam satu referensi" icon={ShieldCheck}/>
    <SettingTabs label="Kategori kebijakan" value={tab} onChange={value => { setTab(value); setQuery('') }} items={groups.map(group => ({ ...group, count: group.rows.length }))}/>
    <div className="settings-toolbar"><span className="settings-policy-caption"><ShieldCheck size={15}/>Standar operasional prototype</span><SettingSearch value={query} onChange={setQuery} placeholder="Cari kebijakan di kategori ini…"/></div>
    <div className="settings-policy-layout"><div className="settings-policy-main"><header className="settings-policy-heading"><span className="settings-overline">PANDUAN KERJA</span><h2>{current.label}</h2><p>{current.description}</p></header><div className="settings-policy-list-heading"><span>Kebijakan & ketentuan</span><span>Nilai / penerapan</span></div>{rows.length ? rows.map(row => <details key={row.id} className="settings-policy-row"><summary><span className="settings-policy-check"><Check size={14}/></span><span className="settings-policy-copy"><strong>{row.title}</strong><small>{row.description}</small></span><span className="settings-policy-value"><strong>{row.value}</strong><small>{row.tag}</small></span><ChevronDown size={16}/></summary><div className="settings-policy-explanation"><span>Penerapan</span><p>{row.detail}</p></div></details>) : <Empty title="Kebijakan tidak ditemukan" detail="Coba kata kunci lain di kategori ini."/>}<p className="settings-expand-hint"><CircleHelp size={14}/>Klik kebijakan untuk membaca detail penerapannya.</p></div>
      <aside className="settings-policy-aside"><div className="settings-aside-symbol"><ShieldCheck size={25}/></div><h3>Konsisten di setiap langkah.</h3><p>Standar yang sama membantu tim merawat cucian dan melayani pelanggan dengan lebih pasti.</p><div className="settings-aside-rule"><Clock3 size={17}/><div><strong>Waktu operasional</strong><span>Asia/Jakarta (WIB)</span></div></div><div className="settings-aside-rule"><Store size={17}/><div><strong>Cakupan penerapan</strong><span>Sesuai izin cabang</span></div></div><div className="settings-aside-foot"><Info size={15}/><p>Angka dan ketentuan di sini mengikuti baseline prototype LaundryMoe.</p></div></aside>
    </div><footer className="settings-footer"><span>{rows.length} kebijakan dalam kategori {current.label.toLocaleLowerCase('id-ID')}</span><span><ChevronRight size={13}/>Detail tersedia pada setiap kebijakan</span></footer>
  </section>
}
