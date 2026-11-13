import { mkdir, writeFile } from 'node:fs/promises'

const folder = new URL('../docs/design-references/talabat-home/', import.meta.url)
const screens = [
  ['8925472d-1fb8-4a57-8038-6ec792abfa27', 'uQZuOqQV'],
  ['c8a5a8d3-64c1-4485-be71-ca3de3367fc8', 'gLPASsgi'],
  ['cd49f831-a62c-49c0-9205-04f558b27e68', 'kzHDMcfb'],
  ['82ee1273-1991-4306-8f27-49c484c5f6b4', 'razMZr8O'],
  ['ad1052dc-acc3-4968-a0fb-bd2cc848beb9', 'fjq3L6E4'],
  ['416bf125-ca0b-484c-b4b6-dbb69a9756b4', 'EbQ7n3nd'],
  ['a53b4e55-e28e-4cd6-a51c-4c2ce62d19e1', 'TCbUE2Rl'],
  ['5da77b11-9d7c-40d0-879d-5eae0818811a', 'StMnvSBo'],
]
await mkdir(folder, { recursive: true })
for (let start = 0; start < screens.length; start += 4) {
  await Promise.all(screens.slice(start, start + 4).map(async ([id, short], offset) => {
    const response = await fetch(`https://mobbin.com/api/mcp/short/${short}`)
    if (!response.ok) throw new Error(`${id}: HTTP ${response.status}`)
    const file = `${String(start + offset + 1).padStart(2, '0')}-${id}.webp`
    await writeFile(new URL(file, folder), Buffer.from(await response.arrayBuffer()))
    console.log(`Downloaded ${file}`)
  }))
}
