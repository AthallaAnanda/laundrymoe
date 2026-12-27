import { Package, type LucideIcon } from 'lucide-react'
import { displayText } from '@laundrymoe/domain/displayText'

export default function WorkspacePageHeader({title,icon:Icon=Package}:{title:string;subtitle?:string;icon?:LucideIcon}) {
  return <header className="ws-project-header"><span className="ws-project-symbol"><Icon size={20}/></span><div className="ws-project-heading"><h1>{displayText(title)}</h1></div></header>
}
