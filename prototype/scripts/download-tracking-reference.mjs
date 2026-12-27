import { mkdir, writeFile } from 'node:fs/promises'
const folder = new URL('../docs/design-references/talabat-tracking/', import.meta.url)
const screens = [
  ['01-preparing', '0eb2fefe-f270-43a1-a94c-1fdde2701e65', 'NbiM2o2m'],
  ['02-placed', '16d8feef-1ce6-41cd-8e5e-5b3f7e1650fa', 'S8oIWT8n'],
  ['03-live-map', '4418e499-c89b-49ff-8205-9d37c0c6af8a', '9LpuL2Vr'],
  ['04-journey', '06aced2d-ab5a-4169-b943-823630279351', 'qVGLsrqu'],
  ['05-complete', '81773dd9-acfd-4b8c-a5d8-2b19beff92f4', '8IK2mz8I'],
]
await mkdir(folder, { recursive: true })
for (const [name, id, short] of screens) {
  const response = await fetch(`https://mobbin.com/api/mcp/short/${short}`)
  if (!response.ok) throw new Error(`${name}: ${response.status}`)
  await writeFile(new URL(`${name}.webp`, folder), Buffer.from(await response.arrayBuffer()))
  console.log(`Downloaded ${name}`)
}
await writeFile(new URL('sources.json', folder), JSON.stringify(screens.map(([name, id]) => ({ file: `${name}.webp`, source: `https://mobbin.com/screens/${id}` })), null, 2))
