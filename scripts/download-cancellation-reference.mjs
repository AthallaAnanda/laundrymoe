import { mkdir, writeFile } from 'node:fs/promises'
const folder = new URL('../docs/design-references/talabat-cancellation/', import.meta.url)
const screens = [
  ['01-tracking', '0eb2fefe-f270-43a1-a94c-1fdde2701e65', 'DXsSXajN'],
  ['02-order-summary', '76af8b32-c54d-4f7c-9512-c6214020e907', 'pETm8LLs'],
  ['03-confirm', '6fecc1f9-bba1-48f2-b759-37b478f98467', 'eqiTwmDy'],
  ['04-cancelled', 'a02eeba5-8d85-4d80-866f-0050e2fb63c3', 'WYJ34DWc'],
  ['05-cancelled-support', 'ef31bfa6-a0e4-4469-9ed9-bd0a7df3c426', '6thMYX9o'],
]
await mkdir(folder, { recursive:true })
await Promise.all(screens.map(async ([name, id, short]) => {
  const response = await fetch(`https://mobbin.com/api/mcp/short/${short}`)
  if (!response.ok) throw new Error(`${id}: HTTP ${response.status}`)
  await writeFile(new URL(`${name}.webp`, folder), Buffer.from(await response.arrayBuffer()))
  console.log(`Downloaded ${name}`)
}))
await writeFile(new URL('sources.json', folder), JSON.stringify(screens.map(([name, id]) => ({ file:`${name}.webp`, source:`https://mobbin.com/screens/${id}` })), null, 2))
