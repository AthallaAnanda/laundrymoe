import { useState } from 'react'
import { ChevronDown, Copy, Download } from 'lucide-react'
import type { ExportFormat, Notify, TokenScope } from '../types'
import { exportTokens, scopeLabels } from '../tokens'
import { copyText, downloadText } from '../lib'
import './tokens.css'

interface TokenExporterProps {
  scope: TokenScope
  notify: Notify
}

const formats: { value: ExportFormat; label: string }[] = [
  { value: 'css', label: 'CSS' },
  { value: 'tailwind', label: 'Tailwind' },
  { value: 'json', label: 'JSON' },
]

export default function TokenExporter({ scope, notify }: TokenExporterProps) {
  const [format, setFormat] = useState<ExportFormat>('css')
  const exported = exportTokens(scope, format)

  async function copyExport() {
    const copied = await copyText(exported.content)
    notify(copied
      ? `${exported.filename} berhasil disalin.`
      : 'Belum dapat menyalin. Pilih kode di bawah dan salin secara manual, atau gunakan Unduh.')
  }

  return (
    <details className="token-exporter">
      <summary className="token-export-summary">
        <span className="token-summary-copy">
          <span className="token-eyebrow">Ekspor token</span>
          <span className="token-description">Salin atau unduh token {scopeLabels[scope]} untuk implementasi.</span>
        </span>
        <span className="token-summary-action">
          <span className="token-summary-show">Tampilkan</span>
          <span className="token-summary-hide">Sembunyikan</span>
          <ChevronDown className="token-summary-chevron" size={16} aria-hidden="true" />
        </span>
      </summary>
      <div className="token-export-body">
        <div className="token-export-toolbar">
          <div className="token-selector" role="group" aria-label="Format ekspor token">
            {formats.map(item => (
              <button
                className="token-choice"
                type="button"
                key={item.value}
                aria-pressed={format === item.value}
                onClick={() => setFormat(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="token-export-actions">
            <button
              className="token-action-button"
              type="button"
              onClick={() => downloadText(exported.content, exported.filename, exported.mime)}
            >
              <Download size={14} aria-hidden="true" />
              Unduh
            </button>
            <button className="token-action-button" type="button" onClick={() => void copyExport()}>
              <Copy size={14} aria-hidden="true" />
              Salin
            </button>
          </div>
        </div>
        <p className="token-export-filename"><code>{exported.filename}</code></p>
        <pre className="token-export-code" tabIndex={0} aria-label={`Pratinjau ${exported.filename}`}>
          <code>{exported.content}</code>
        </pre>
      </div>
    </details>
  )
}
