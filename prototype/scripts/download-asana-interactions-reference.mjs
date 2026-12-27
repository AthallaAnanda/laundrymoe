import { mkdir, writeFile } from 'node:fs/promises'
const root = 'docs/design-references/asana-interactions'
await mkdir(root, { recursive: true })
const references = [
  { name: 'detail-panel', image: 'https://mobbin.com/api/mcp/short/NoezBcZR', source: 'https://mobbin.com/screens/9961fa58-cb22-40cc-9e41-2630481683c9' },
  { name: 'search-dropdown', image: 'https://mobbin.com/api/mcp/short/xWvahhSb', source: 'https://mobbin.com/screens/c5378cb7-107c-4ff5-82fd-b4724ac229d4' },
  { name: 'sort-menu', image: 'https://mobbin.com/api/mcp/short/sKxzBFP9', source: 'https://mobbin.com/screens/339334ed-2162-457b-84be-c28d6140d45a' },
  { name: 'filter-popover', image: 'https://mobbin.com/api/mcp/short/pzQsQogk', source: 'https://mobbin.com/screens/bfa6e37a-38e5-4e38-8f75-10e324783805' },
  { name: 'center-dialog', image: 'https://mobbin.com/api/mcp/short/LTxCeifs', source: 'https://mobbin.com/screens/a29c2ad3-521d-4e29-90db-f25097770a14' },
]
for (const reference of references) {
  const response = await fetch(reference.image)
  if (!response.ok) throw new Error(`${response.status}: ${reference.name}`)
  const type = response.headers.get('content-type') ?? ''
  const extension = type.includes('webp') ? 'webp' : type.includes('png') ? 'png' : 'jpg'
  reference.file = `${root}/${reference.name}.${extension}`
  await writeFile(reference.file, Buffer.from(await response.arrayBuffer()))
  console.log(reference.file)
}
await writeFile(`${root}/sources.json`, JSON.stringify(references.map(({ image, ...reference }) => reference), null, 2))
