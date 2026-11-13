import { mkdir, writeFile } from 'node:fs/promises'
const root='docs/design-references/asana-intake'
await mkdir(root,{recursive:true})
const references=[
  {name:'asana-work-list',image:'https://mobbin.com/api/mcp/short/m81hAEuZ',source:'https://mobbin.com/screens/51306f13-9292-4de9-bed2-b5720e39d0a0'},
  {name:'asana-task-fields',image:'https://mobbin.com/api/mcp/short/kwVosOiU',source:'https://mobbin.com/screens/d291d24c-dc7b-4b87-874b-5f6cb1907158'},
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
