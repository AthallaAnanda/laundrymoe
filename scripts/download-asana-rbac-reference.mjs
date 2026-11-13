import { mkdir, writeFile } from 'node:fs/promises'
const output = 'docs/design-references/mobbin-asana-rbac'
const research = 'docs/research/asana-rbac'
await Promise.all([mkdir(output,{recursive:true}),mkdir(research,{recursive:true})])
const assets = [
  ['asana-board','0a9f2bf5-409a-4af8-9493-531dd6868124','https://mobbin.com/api/mcp/short/qiHPNCCU'],
  ['asana-board-empty','32c6fe71-a422-4fa1-94cd-55a25c6c8b4a','https://mobbin.com/api/mcp/short/9tADLyR1'],
  ['asana-filter','bfa6e37a-38e5-4e38-8f75-10e324783805','https://mobbin.com/api/mcp/short/Ws8BUXVj'],
  ['asana-search','bacdee3b-07e1-4353-8bf5-96e56fb78265','https://mobbin.com/api/mcp/short/e1AmVDIw'],
  ['asana-detail','92d6d454-08dc-4927-8b9c-5199533f04b3','https://mobbin.com/api/mcp/short/22oIBy2s'],
  ['eventbrite-role','eef32c11-226a-493d-805b-21ba3a490777','https://mobbin.com/api/mcp/short/9rebA1JA'],
  ['7shifts-users','cb568c62-f992-4825-a2f4-fe650d13949f','https://mobbin.com/api/mcp/short/ypBLUeh5'],
  ['7shifts-assignment','90833d31-183a-4359-8bcf-b0cc23221b68','https://mobbin.com/api/mcp/short/Bikcqg8a'],
  ['tailscale-users','1ba0db76-fcab-4024-9adf-0f4f1809b02d','https://mobbin.com/api/mcp/short/nudVrWls'],
  ['okta-assignment','840636b7-6313-454d-acb0-0fa25a15b1a7','https://mobbin.com/api/mcp/short/fwfU1xGj'],
]
const manifest=[]
for(let i=0;i<assets.length;i+=4) await Promise.all(assets.slice(i,i+4).map(async([name,id,url])=>{
  const response=await fetch(url)
  if(!response.ok) throw new Error(`${name}: ${response.status}`)
  const type=response.headers.get('content-type')??''
  if(!type.startsWith('image/')) throw new Error(`${name}: expected image, got ${type}`)
  const ext=type.includes('png')?'png':type.includes('webp')?'webp':'jpg'
  const path=`${output}/${name}.${ext}`
  await writeFile(path,Buffer.from(await response.arrayBuffer()))
  manifest.push({name,id,path,mobbin_url:`https://mobbin.com/screens/${id}`,contentType:type})
}))
await writeFile(`${research}/references.json`,JSON.stringify(manifest,null,2))
console.log(`${manifest.length} high-resolution Mobbin references saved.`)
