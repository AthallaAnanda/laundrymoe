export const normalizeWorkSearch = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('id-ID').trim()
export function matchesWorkSearch(query: string, values: (string | undefined)[]) {
  const haystack = normalizeWorkSearch(values.filter(Boolean).join(' '))
  return normalizeWorkSearch(query).split(/\s+/).filter(Boolean).every(word => haystack.includes(word))
}
