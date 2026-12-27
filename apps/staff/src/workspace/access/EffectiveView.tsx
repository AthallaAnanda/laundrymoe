import { useState } from 'react'
import { Eye } from 'lucide-react'
import { Card, Empty, Field, inputClass } from '@laundrymoe/ui/kit'
import { branchName, EffectivePermissions, Header, NoRead, useAccessView, visibleAccessUsers, type ViewProps } from './shared'

export function EffectiveView({ branchId }: ViewProps) {
  const { access, readableBranches } = useAccessView(branchId, 'access.read')
  const [userId, setUserId] = useState('')
  const [selectedBranch, setSelectedBranch] = useState('')
  const users=visibleAccessUsers(access,readableBranches.map(b=>b.id))
  const user = users.find(u => u.id === userId)
  const branch = readableBranches.find(b => b.id === selectedBranch)
  return <>
    <Header title="Izin efektif" description="Lihat kemampuan per pengguna dan cabang beserta sumber role dan grant-nya." />
    {!readableBranches.length ? <NoRead /> : <Card className="am-effective-card">
      <div className="am-notice"><Eye size={17} /><p>Tampilan hanya-baca. Memilih pengguna tidak mengganti akun atau kewenangan Anda.</p></div>
      <div className="am-form-pair"><Field label="Pengguna"><select aria-label="Pengguna" className={inputClass} value={userId} onChange={e => setUserId(e.target.value)}><option value="">Pilih pengguna</option>{users.map(u => <option key={u.id} value={u.id}>{u.name}{!u.active ? ' (nonaktif)' : ''}</option>)}</select></Field><Field label="Cabang"><select aria-label="Cabang" className={inputClass} value={selectedBranch} onChange={e => setSelectedBranch(e.target.value)}><option value="">Pilih cabang</option>{readableBranches.map(b => <option key={b.id} value={b.id}>{branchName(b.id)}</option>)}</select></Field></div>
      {user && branch ? <><div className="am-effective-user"><h3>{user.name}</h3><p className="am-muted">{user.email || user.phone || 'Kontak belum diisi'}</p><p className="am-muted">{branchName(branch.id)}</p></div><EffectivePermissions access={access} userId={user.id} branchId={branch.id} /></> : <Empty title="Pilih pengguna dan cabang" detail={selectedBranch && !branch ? 'Cakupan Anda berubah. Pilih kembali cabang yang dapat dibaca.' : 'Izin efektif merupakan gabungan penugasan aktif pada cabang yang dipilih.'} />}
    </Card>}
  </>
}
