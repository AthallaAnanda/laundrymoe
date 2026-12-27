import type { SupportLink } from '@laundrymoe/domain/support'
import Branches from './Branches'
import Help from './Help'
import InstallGuide from './InstallGuide'
import LegalContent from '../components/LegalContent'
import { TopBar } from '@laundrymoe/ui/ui'
import '../info.css'

export type InfoPage = 'branches' | 'faq' | 'terms' | 'install'

export default function Info({ page, onBack, onNavigate }: { page: InfoPage; onBack: () => void; onNavigate?: (target: SupportLink) => void }) {
  if (page === 'branches') return <Branches onBack={onBack} onNavigate={onNavigate} />
  if (page === 'faq') return <Help onBack={onBack} onNavigate={onNavigate} />
  return <div className={`customer-page support-page info-page ${page === 'install' ? 'install-page' : 'legal-page'}`}>
    <TopBar title={page === 'install' ? 'Pasang LaundryMoe' : 'Ketentuan & privasi'} onBack={onBack} />
    <div className="page-body page-narrow">{page === 'install' ? <InstallGuide /> : <LegalContent onNavigate={onNavigate} />}</div>
  </div>
}

export function TermsContent() {
  return <LegalContent compact />
}
