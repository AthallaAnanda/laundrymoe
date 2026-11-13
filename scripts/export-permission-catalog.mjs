import {mkdir,writeFile} from 'node:fs/promises'
import {build} from 'vite'
const directory='docs/research/asana-rbac'
await mkdir(directory,{recursive:true})
const result=await build({configFile:false,publicDir:false,logLevel:'silent',build:{write:false,minify:false,lib:{entry:'src/access/catalog.ts',formats:['es']}}})
const output=Array.isArray(result)?result[0]:result
const module=await import('data:text/javascript;base64,'+Buffer.from(output.output.find(item=>item.type==='chunk').code).toString('base64'))
const catalog=module.moduleCatalog
await writeFile(`${directory}/permission-catalog.json`,JSON.stringify(catalog,null,2))
const markdown=['# Katalog modul dan permission implementasi','',`Sumber: src/access/catalog.ts. ${catalog.length} modul, ${module.permissionCatalog.length} permission, ${module.permissionGroups.length} kelompok, ${new Set(catalog.map(m=>m.domain)).size} domain arsitektur.`, '',
  'Katalog hak akses mencakup tindakan yang sudah ada dan permission yang disiapkan untuk pengembangan berikutnya. Permission tidak menciptakan fitur backend yang belum tersedia. Data induk/kebijakan/infrastruktur masih mengikuti scope prototype.',
  ...catalog.flatMap(m=>['',`## ${m.name} (${m.id})`,`Kelompok: ${m.group} · Domain: ${m.domain}`,m.description,'','| Permission | Label | Prasyarat | Cakupan khusus |','|---|---|---|---|',...m.permissions.map(p=>`| ${p.id} | ${p.label} | ${(p.requires??[]).join(', ')||'—'} | ${p.global?'Organisasi eksplisit (*)':'Cabang / grant eksplisit'} |`)])]
await writeFile(`${directory}/MODULE_CATALOG.md`,markdown.join('\n')+'\n')
console.log(`${catalog.length} modules / ${module.permissionCatalog.length} permissions exported from the authoritative source.`)
