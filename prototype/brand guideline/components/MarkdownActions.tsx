import { useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { copyText, downloadText } from '../lib'
import type { Notify, ReferenceDocument } from '../types'
import './documents.css'

interface MarkdownActionsProps {
  document: ReferenceDocument
  notify: Notify
  compact?: boolean
}

export default function MarkdownActions({ document, notify, compact = false }: MarkdownActionsProps) {
  const [copying, setCopying] = useState(false)

  const handleCopy = async () => {
    if (copying) return
    setCopying(true)
    try {
      const copied = await copyText(document.raw)
      notify(copied
        ? `${document.filename} berhasil disalin.`
        : 'Markdown belum tersalin. Buka mode Markdown dan salin teks secara manual.')
    } catch {
      notify('Markdown belum tersalin. Buka mode Markdown dan salin teks secara manual.')
    } finally {
      setCopying(false)
    }
  }

  const handleDownload = () => {
    try {
      downloadText(document.raw, document.filename)
      notify(`Unduhan ${document.filename} dimulai.`)
    } catch {
      notify('Unduhan belum berhasil. Silakan coba lagi.')
    }
  }

  return <div className={`markdown-actions${compact ? ' markdown-actions--compact' : ''}`}>
    <button type="button" className="markdown-actions__button markdown-actions__copy" onClick={handleCopy} disabled={copying} aria-busy={copying}>
      <Copy size={15} aria-hidden="true" />
      <span>Salin Markdown</span>
    </button>
    <button type="button" className="markdown-actions__button markdown-actions__download" onClick={handleDownload}>
      <Download size={15} aria-hidden="true" />
      <span>Unduh .md</span>
    </button>
  </div>
}
