import { mkdir, writeFile } from 'node:fs/promises'
const root = 'docs/design-references/asana-operations'
await mkdir(root, { recursive: true })
const references = [
  { name: 'asana-project-board', image: 'https://mobbin.com/api/mcp/short/t67QjgRq', source: 'https://mobbin.com/screens/0a9f2bf5-409a-4af8-9493-531dd6868124' },
  { name: 'asana-project-list', image: 'https://mobbin.com/api/mcp/short/0wcjgdqi', source: 'https://mobbin.com/screens/88702db9-a6d3-4515-a42b-86c0d615ee03' },
  { name: 'asana-project-list-grouping', image: 'https://mobbin.com/api/mcp/short/TO8xy3G1', source: 'https://mobbin.com/screens/c91d267c-031b-4238-a070-e2dbb5e737c4' },
]
for (const reference of references) {
  const response = await fetch(reference.image)
  if (!response.ok) throw new Error(`${response.status}: ${reference.name}`)
  const extension = response.headers.get('content-type')?.includes('png') ? 'png' : response.headers.get('content-type')?.includes('webp') ? 'webp' : 'jpg'
  reference.file = `${root}/${reference.name}.${extension}`
  await writeFile(reference.file, Buffer.from(await response.arrayBuffer()))
  console.log(reference.file)
}
await writeFile(`${root}/sources.json`, JSON.stringify(references.map(({ image, ...reference }) => reference), null, 2))
