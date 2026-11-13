import type { DocumentSection } from './types'

export function slugify(value: string): string {
  return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

/** Split only level-two headings outside fenced blocks; preserve the original download verbatim. */
export function parseSections(markdown: string): DocumentSection[] {
  const sections: DocumentSection[] = []
  let current: DocumentSection | undefined
  let fence = ''
  const used = new Map<string, number>()
  for (const line of markdown.split('\n')) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1]
    if (marker) {
      if (!fence) fence = marker
      else if (marker[0] === fence[0] && marker.length >= fence.length) fence = ''
    }
    const heading = !fence && /^## (.+)$/.exec(line)
    if (heading) {
      const title = heading[1].trim()
      const slug = slugify(title)
      const count = used.get(slug) ?? 0
      used.set(slug, count + 1)
      current = { id: count ? `${slug}-${count + 1}` : slug, title, markdown: line + '\n' }
      sections.push(current)
    } else if (current) current.markdown += line + '\n'
  }
  return sections
}

export async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try { await navigator.clipboard.writeText(text); return true } catch { /* Fall back to selection-based clipboard. */ }
  }
  const active = document.activeElement as HTMLElement | null
  const field = document.createElement('textarea')
  field.value = text
  field.style.cssText = 'position:fixed;inset:0;opacity:0;pointer-events:none'
  document.body.append(field)
  field.select()
  try { return document.execCommand('copy') } catch { return false }
  finally { field.remove(); active?.focus({ preventScroll: true }) }
}

export function downloadText(text: string, filename: string, mime = 'text/markdown;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
