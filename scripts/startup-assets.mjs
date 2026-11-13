import { readFileSync, writeFileSync } from 'node:fs'

// Embed the approved vector and critical styles so cold startup needs no asset request.
const root = new URL('../', import.meta.url)
const logo = readFileSync(new URL('src/assets/brand/logo-horizontal-inverse.svg', root), 'utf8').replace(/^<\?xml[^>]*>\s*/, '')
const css = readFileSync(new URL('src/startup.css', root), 'utf8')
const path = new URL('index.html', root)
const html = readFileSync(path, 'utf8')
writeFileSync(path, html
  .replace(/<!-- startup-style:start -->[\s\S]*?<!-- startup-style:end -->/, `<!-- startup-style:start --><style>${css}</style><!-- startup-style:end -->`)
  .replace(/<!-- startup-splash:start -->[\s\S]*?<!-- startup-splash:end -->/, `<!-- startup-splash:start --><div id="startup-splash" role="status" aria-label="Memuat LaundryMoe"><div class="startup-logo">${logo}</div><div class="startup-dots" aria-hidden="true"><i></i><i></i><i></i></div></div><!-- startup-splash:end -->`))
console.log('Startup: embedded brand vector and critical animation styles.')
