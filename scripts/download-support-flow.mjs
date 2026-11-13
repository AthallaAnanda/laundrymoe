import { mkdir, writeFile } from 'node:fs/promises'
const folder = '/tmp/opencode/talabat-reporting-issue'
const refs = ['RPxVbu0k','L0J1kv2N','rmMkZoDW','VK0gwP8A','IsZvS5lK','wOcmnHWI','YxCyXGt9','1atVgYdA','MBSiYxvV','5vQm7ozc','bJ4OgsFo','OCLpTxAa']
await mkdir(folder,{recursive:true})
await Promise.all(refs.map(async (ref,index) => {
  const response = await fetch(`https://mobbin.com/api/mcp/short/${ref}`)
  if (!response.ok) throw new Error(`Screen ${index+1}: ${response.status}`)
  await writeFile(`${folder}/${String(index+1).padStart(2,'0')}.webp`,Buffer.from(await response.arrayBuffer()))
}))
console.log('Downloaded all 12 Talabat reporting-issue screens')
const tracking = '/tmp/opencode/talabat-support-request'
await mkdir(tracking,{recursive:true})
await Promise.all(['TI2YDNfv','HwkYX9GG','OgjBzHwb','7WUsTJTG','UInrxH2H','CL7DBBYm','MYlISkfD'].map(async(ref,index)=>{
  const response=await fetch(`https://mobbin.com/api/mcp/short/${ref}`)
  if(!response.ok)throw new Error(`Tracking ${index+1}: ${response.status}`)
  await writeFile(`${tracking}/${String(index+1).padStart(2,'0')}.webp`,Buffer.from(await response.arrayBuffer()))
}))
console.log('Downloaded all 7 Talabat support-request screens')
