import {mkdir,writeFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const root='docs/design-references/asana-fidelity'
const research='docs/research/asana-fidelity'
await Promise.all([mkdir(root,{recursive:true}),mkdir(research,{recursive:true})])
const references=[
  {name:'board',id:'0a9f2bf5-409a-4af8-9493-531dd6868124',url:'https://mobbin.com/api/mcp/short/QZmq6OHm'},
  {name:'my-tasks',id:'6804b13f-6773-4f15-9985-61cad5650a20',url:'https://mobbin.com/api/mcp/short/DUOEFOij'},
  {name:'home',id:'d751277c-aac3-49ba-9c41-4d95d12a63df',url:'https://mobbin.com/api/mcp/short/FseJEqDK'},
  {name:'list-detail',id:'95628ff8-7999-4c30-9820-5924b8fd9c59',url:'https://mobbin.com/api/mcp/short/7taouGZU'},
]
const browser=await chromium.launch({headless:true,args:['--no-sandbox']})
const page=await browser.newPage()
const manifest=[]
try{
  for(const ref of references){
    const response=await fetch(ref.url)
    if(!response.ok)throw new Error(`${ref.name}: ${response.status}`)
    const mime=response.headers.get('content-type')
    if(!mime?.startsWith('image/'))throw new Error('Expected full-resolution image')
    const bytes=Buffer.from(await response.arrayBuffer()),ext=mime.includes('webp')?'webp':mime.includes('png')?'png':'jpg'
    const file=`${root}/${ref.name}.${ext}`
    await writeFile(file,bytes)
    const data=`data:${mime};base64,${bytes.toString('base64')}`
    const raster=await page.evaluate(async src=>{
      const image=new Image();image.src=src;await image.decode()
      const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight
      const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0)
      const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data,palette=new Map()
      // Exclude the Mobbin attribution strip at the bottom of the capture.
      for(let y=0;y<canvas.height*.9;y+=6)for(let x=0;x<canvas.width;x+=6){const i=(y*canvas.width+x)*4;const rgb=[rgba[i],rgba[i+1],rgba[i+2]].map(n=>n.toString(16).padStart(2,'0')).join('');palette.set(rgb,(palette.get(rgb)||0)+1)}
      const sample=(x,y)=>{const pixel=ctx.getImageData(Math.round(x*canvas.width),Math.round(y*canvas.height),1,1).data;return `#${[...pixel].slice(0,3).map(n=>n.toString(16).padStart(2,'0')).join('')}`}
      return {width:canvas.width,height:canvas.height,dominantColors:[...palette].sort((a,b)=>b[1]-a[1]).slice(0,12),samples:{globalBar:sample(.1,.01),sidebar:sample(.04,.4),main:sample(.9,.65)},boundary:'Raster samples and proportions only; not original application computed CSS or source code.'}
    },data)
    manifest.push({name:ref.name,mobbin_url:`https://mobbin.com/screens/${ref.id}`,file,raster})
  }
  await writeFile(`${research}/references-and-raster.json`,JSON.stringify(manifest,null,2))
  console.log('Four full-resolution Asana screens saved and raster palette sampled.')
}finally{await browser.close()}
