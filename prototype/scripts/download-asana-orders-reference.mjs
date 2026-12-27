import { mkdir, writeFile } from 'node:fs/promises'
const root='docs/design-references/asana-orders'
await mkdir(root,{recursive:true})
const references=[
  {name:'asana-task-register',image:'https://mobbin.com/api/mcp/short/yVDY38PP',source:'https://mobbin.com/screens/51306f13-9292-4de9-bed2-b5720e39d0a0'},
  {name:'asana-grouped-list',image:'https://mobbin.com/api/mcp/short/YrlCmCSK',source:'https://mobbin.com/screens/c91d267c-031b-4238-a070-e2dbb5e737c4'},
]
for(const reference of references){
  const response=await fetch(reference.image)
  if(!response.ok)throw new Error(`${response.status}: ${reference.name}`)
  const type=response.headers.get('content-type')??''
  reference.file=`${root}/${reference.name}.${type.includes('webp')?'webp':type.includes('png')?'png':'jpg'}`
  await writeFile(reference.file,Buffer.from(await response.arrayBuffer()))
  console.log(reference.file)
}
await writeFile(`${root}/sources.json`,JSON.stringify(references.map(({image,...reference})=>reference),null,2))
