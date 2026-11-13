import {mkdir,writeFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const directory='docs/research/asana-rbac'
await mkdir(directory,{recursive:true})
const browser=await chromium.launch({headless:true,args:['--no-sandbox']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
try {
  const response=await page.goto('https://mobbin.com/screens/0a9f2bf5-409a-4af8-9493-531dd6868124',{waitUntil:'domcontentloaded'})
  const evidence=await page.evaluate(()=>({
    title:document.title,text:document.body.innerText,
    images:[...document.images].map(image=>({src:image.currentSrc||image.src,alt:image.alt,naturalWidth:image.naturalWidth,naturalHeight:image.naturalHeight,parent:image.parentElement?.tagName})),
    frames:[...document.querySelectorAll('iframe')].map(frame=>({src:frame.src,title:frame.title})),
    scripts:[...document.scripts].map(script=>script.src).filter(Boolean),
    boundary:'This is the Mobbin screenshot viewer, not the live Asana application. Its CSS/JS belong to Mobbin and cannot be labeled Asana source.',
  }))
  await writeFile(`${directory}/mobbin-viewer-dom.html.txt`,await page.content())
  await writeFile(`${directory}/mobbin-viewer-evidence.json`,JSON.stringify({status:response.status(),...evidence},null,2))
  console.log('Mobbin viewer inspected with Playwright; screenshot/application DOM boundary documented.')
} finally {await browser.close()}
