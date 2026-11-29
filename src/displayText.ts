/** Normalize presentation copy without rewriting stored business data. */
export function displayText(value: string | null | undefined): string {
  if (!value) return ''
  if (/^\s*\u2014\s*$/.test(value)) return 'Belum tersedia'
  return value
    .replace(/(\d[.:]\d{2})\s*[\u2013\u2014]\s*(\d[.:]\d{2})/g, '$1-$2')
    .replace(/\s*[\u00b7\u2022\u2014]\s*/g, ', ')
    .replace(/\s*\u2013\s*/g, ' sampai ')
    .replace(/\s*[\u2190-\u2199\u21a0-\u21ff]\s*/g, ' ke ')
    .replace(/\u2026/g, '')
}
