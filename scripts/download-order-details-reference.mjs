import { mkdir, writeFile } from 'node:fs/promises'
const folder = new URL('../docs/design-references/talabat-order-details/', import.meta.url)
await mkdir(folder, { recursive:true })
for (const [name, id, short] of [
  ['01-details', 'bd832419-3e23-472d-a705-7ef3fbf64ad0', 'GHcb39Qp'],
  ['02-summary-support', '6fc0be6a-5b8b-4ea4-ab7e-a0bb3997a982', '18eAkPog'],
]) {
  const response = await fetch(`https://mobbin.com/api/mcp/short/${short}`)
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`)
  await writeFile(new URL(`${name}.webp`, folder), Buffer.from(await response.arrayBuffer()))
  console.log(`Downloaded ${name}: https://mobbin.com/screens/${id}`)
}
