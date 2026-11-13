import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { Notify, ReferenceDocument } from '../types'
import MarkdownActions from './MarkdownActions'
import './documents.css'

interface DocumentViewerProps {
  document: ReferenceDocument
  mode: 'read' | 'raw'
  onModeChange: (mode: 'read' | 'raw') => void
  notify: Notify
  onSectionNavigate?: (id: string) => void
}

export default function DocumentViewer({ document, mode, onModeChange, notify, onSectionNavigate }: DocumentViewerProps) {
  return <article className="document-viewer" aria-label={document.title}>
    <header className="document-viewer__header">
      <div className="document-viewer__heading">
        <p className="document-viewer__eyebrow">DOKUMENTASI <span>{document.filename}</span></p>
        <h2 className="document-viewer__title">{document.title}</h2>
        {document.subtitle && <p className="document-viewer__subtitle">{document.subtitle}</p>}
        {document.description && <p className="document-viewer__description">{document.description}</p>}
      </div>
      <div className="document-viewer__toolbar">
        <div className="document-viewer__modes" role="group" aria-label="Mode dokumen">
          <button type="button" aria-pressed={mode === 'read'} onClick={() => onModeChange('read')}>Baca</button>
          <button type="button" aria-pressed={mode === 'raw'} onClick={() => onModeChange('raw')}>Markdown</button>
        </div>
        <MarkdownActions document={document} notify={notify} compact />
      </div>
    </header>

    {mode === 'raw'
      ? <div className="document-viewer__raw">
        <pre className="document-viewer__raw-code" tabIndex={0} aria-label={`Isi Markdown ${document.filename}`}><code>{document.raw}</code></pre>
      </div>
      : <div className="document-viewer__sections">
        {document.sections.map(section => <section key={section.id} id={section.id} data-doc-section className="document-section">
          <div className="markdown-body">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              skipHtml
              components={{
                a: ({ node: _node, href, children, ...props }) => <a
                  {...props}
                  href={href}
                  onClick={event => {
                    if (!onSectionNavigate || !href?.startsWith('#') || href.length < 2 || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                    let id = href.slice(1)
                    try { id = decodeURIComponent(id) } catch { /* Keep literal malformed hashes. */ }
                    event.preventDefault()
                    onSectionNavigate(id)
                  }}
                >{children}</a>,
                table: ({ node: _node, children, ...props }) => <div className="markdown-body__table-scroll" role="region" aria-label="Tabel dokumentasi" tabIndex={0}><table {...props}>{children}</table></div>,
                pre: ({ node: _node, children, ...props }) => <pre {...props} tabIndex={0}>{children}</pre>,
              }}
            >{section.markdown}</ReactMarkdown>
          </div>
        </section>)}
      </div>}
  </article>
}
