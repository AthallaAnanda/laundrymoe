import type { ReferenceDocument } from '../types'
import './documents.css'

interface DocumentNavigationProps {
  document: ReferenceDocument
  activeSection: string
  onNavigate: (id: string) => void
}

export default function DocumentNavigation({ document, activeSection, onNavigate }: DocumentNavigationProps) {
  return <nav className="doc-toc" aria-label="Daftar isi">
    <p className="doc-toc__eyebrow">DAFTAR ISI</p>
    <ol className="doc-toc__list">
      {document.sections.map((section, index) => <li key={section.id}>
        <a
          className="doc-toc__link"
          href={`#${section.id}`}
          aria-current={activeSection === section.id ? 'location' : undefined}
          onClick={event => { event.preventDefault(); onNavigate(section.id) }}
        >
          <span className="doc-toc__number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <span>{section.title}</span>
        </a>
      </li>)}
    </ol>
  </nav>
}
