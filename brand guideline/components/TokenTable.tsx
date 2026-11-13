import { useId } from 'react'
import { Copy } from 'lucide-react'
import type { Notify, TokenScope } from '../types'
import { scopeLabels, tokens } from '../tokens'
import { copyText } from '../lib'
import './tokens.css'

interface TokenTableProps {
  scope: TokenScope
  onScopeChange: (scope: TokenScope) => void
  notify: Notify
}

const scopes: TokenScope[] = ['customer', 'brand', 'home']

export default function TokenTable({ scope, onScopeChange, notify }: TokenTableProps) {
  const headingId = useId()
  const selectedTokens = tokens.filter(token => token.scope === scope)

  async function copyHex(name: string, value: string) {
    const copied = await copyText(value)
    notify(copied
      ? `${name} (${value}) berhasil disalin.`
      : `Belum dapat menyalin. Pilih dan salin kode ${value} secara manual.`)
  }

  return (
    <section className="token-section" aria-labelledby={headingId}>
      <div className="token-heading-row">
        <div className="token-heading-copy">
          <p className="token-eyebrow">Design tokens</p>
          <h2 className="token-heading" id={headingId}>Token warna</h2>
          <p className="token-description">Warna dan peran sesuai konteks pemakaian. Klik HEX untuk menyalin.</p>
        </div>
        <div className="token-selector" role="group" aria-label="Lingkup token warna">
          {scopes.map(item => (
            <button
              className="token-choice"
              type="button"
              key={item}
              aria-pressed={scope === item}
              onClick={() => onScopeChange(item)}
            >
              {scopeLabels[item]}
            </button>
          ))}
        </div>
      </div>

      <div className="token-table-scroll" role="region" aria-label={`Tabel token ${scopeLabels[scope]}`} tabIndex={0}>
        <table className="token-table">
          <caption className="token-sr-only">Token warna untuk {scopeLabels[scope]}</caption>
          <colgroup>
            <col className="token-column-name" />
            <col className="token-column-hex" />
            <col className="token-column-role" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col">HEX</th>
              <th scope="col">Peran</th>
            </tr>
          </thead>
          <tbody>
            {selectedTokens.map(token => (
              <tr key={`${token.scope}-${token.name}`}>
                <th scope="row">
                  <span className="token-name">
                    <span className="token-swatch" style={{ backgroundColor: token.value }} aria-hidden="true" />
                    <code>{token.name}</code>
                  </span>
                </th>
                <td>
                  <button
                    className="token-hex-button"
                    type="button"
                    aria-label={`Salin HEX ${token.name}: ${token.value}`}
                    title={`Salin ${token.value}`}
                    onClick={() => void copyHex(token.name, token.value)}
                  >
                    <code>{token.value}</code>
                    <Copy size={13} aria-hidden="true" />
                  </button>
                </td>
                <td className="token-role">{token.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="token-note">
        <strong>Perhatikan lingkup:</strong> Customer UI memakai <code>#D92D20</code> untuk aksi utama,
        sedangkan identitas brand memakai <code>#E60023</code>. Beranda memiliki override tersendiri;
        gunakan token sesuai lingkupnya.
      </p>
    </section>
  )
}
