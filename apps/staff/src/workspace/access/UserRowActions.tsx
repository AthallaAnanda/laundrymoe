import { useRef, useState } from 'react'
import { Eye, MoreHorizontal, Pencil, ShieldPlus, UserRoundCheck, UserRoundX } from 'lucide-react'
import type { InternalUser } from '@laundrymoe/domain/access/types'
import WorkspacePopover from '../WorkspacePopover'

export default function UserRowActions({user,editable,archivable,assignable,onDetail,onEdit,onStatus,onAssign}:{user:InternalUser;editable:boolean;archivable:boolean;assignable:boolean;onDetail:()=>void;onEdit:()=>void;onStatus:()=>void;onAssign:()=>void}){
  const anchor=useRef<HTMLButtonElement>(null),[open,setOpen]=useState(false)
  const action=(callback:()=>void)=>{setOpen(false);callback()}
  return <><button ref={anchor} className="users-menu-button" aria-label={`Tindakan ${user.name}`} aria-haspopup="menu" aria-expanded={open} onClick={()=>setOpen(!open)}><MoreHorizontal size={18}/></button><WorkspacePopover open={open} onClose={()=>setOpen(false)} anchor={anchor} title={`Tindakan ${user.name}`} width={250} role="menu"><div className="ws-popover-caption">{user.name}</div><div className="ws-sort-options"><button className="ws-sort-option" role="menuitem" onClick={()=>action(onDetail)}><Eye size={15}/>Lihat detail</button>{editable&&<button className="ws-sort-option" role="menuitem" onClick={()=>action(onEdit)}><Pencil size={15}/>Ubah identitas</button>}{assignable&&<button className="ws-sort-option" role="menuitem" onClick={()=>action(onAssign)}><ShieldPlus size={15}/>Berikan role</button>}{archivable&&<><div className="ws-popover-rule"/><button className={`ws-sort-option ${user.active?'users-destructive':''}`} role="menuitem" onClick={()=>action(onStatus)}>{user.active?<UserRoundX size={15}/>:<UserRoundCheck size={15}/>} {user.active?'Nonaktifkan pengguna':'Aktifkan pengguna'}</button></>}</div></WorkspacePopover></>
}
