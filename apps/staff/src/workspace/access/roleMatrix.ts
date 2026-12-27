import { moduleCatalog, permissionCatalog, withRequiredPermissions } from '@laundrymoe/domain/access/catalog'
import type { AccessRole, ModuleDefinition, PermissionDefinition } from '@laundrymoe/domain/access/types'

export type RolePermissionDraft={expected:AccessRole;permissions:string[]}
export const samePermissions=(a:string[],b:string[])=>JSON.stringify([...withRequiredPermissions(a)].sort())===JSON.stringify([...withRequiredPermissions(b)].sort())
export const permissionModule=(id:string)=>moduleCatalog.find(module=>module.permissions.some(permission=>permission.id===id))!
const labels:Record<string,string>={
  'orders.read':'Melihat pesanan','orders.create':'Membuat pesanan internal','orders.update':'Mengubah detail pesanan','orders.cancel':'Membatalkan pesanan',
  'visits.read':'Melihat kunjungan sendiri','visits.read_all':'Melihat semua kunjungan','visits.execute':'Menjalankan kunjungan & penyerahan jemputan','visits.fail':'Mencatat kunjungan gagal',
  'roles.read':'Melihat role & permission','roles.create':'Membuat / menduplikasi role','roles.update':'Mengubah nama & permission role','roles.archive':'Mengaktifkan / menonaktifkan role',
  'intake.receive':'Mencatat penerimaan administratif',
}
export function matrixPermissionLabel(permission:PermissionDefinition,module=permissionModule(permission.id)){
  if(labels[permission.id])return labels[permission.id]
  if(permission.label==='Lihat')return `Melihat ${module.name.toLocaleLowerCase('id-ID')}`
  if(permission.label==='Buat')return 'Membuat data'
  if(permission.label==='Ubah')return 'Mengubah data'
  if(permission.label==='Arsipkan / aktifkan')return 'Mengarsipkan / mengaktifkan data'
  return permission.label
}
export function matrixPermissionHelp(permission:PermissionDefinition,module:ModuleDefinition){
  const description=permission.id==='intake.receive'?'Mencatat penerimaan administratif atau pemulihan data. Pada alur normal, penyerahan akhir rute oleh driver langsung menjadi penerimaan cabang.':permission.kind==='read'?`Mengizinkan pengguna melihat data ${module.name.toLocaleLowerCase('id-ID')}. ${module.description}.`:`Mengizinkan tindakan “${matrixPermissionLabel(permission,module)}” pada modul ${module.name}. ${module.description}.`
  const prerequisites=(permission.requires??[]).map(id=>`${permissionModule(id).name}: ${matrixPermissionLabel(permissionCatalog.find(item=>item.id===id)!)}`)
  return{title:matrixPermissionLabel(permission,module),description,details:[...(prerequisites.length?[`Memerlukan: ${prerequisites.join('; ')}.`]:[]),...(permission.global?['Tindakan ini memerlukan penugasan global yang eksplisit.']:[])],code:permission.id}
}
export function matrixDependents(id:string,permissions:string[]){return permissionCatalog.filter(permission=>permission.id!==id&&permissions.includes(permission.id)&&withRequiredPermissions(permission.requires??[]).includes(id))}
