import { build } from 'vite'
import { resolve } from 'node:path'

const allApps = ['landing', 'customer', 'staff']
const appArg = process.argv.find((arg) => arg.startsWith('--app='))?.split('=')[1]
const targets = appArg ? [appArg] : allApps

for (const name of targets) {
  if (!allApps.includes(name)) {
    throw new Error(`Unknown app "${name}". Expected one of: ${allApps.join(', ')}`)
  }
  const configFile = resolve('apps', name, 'vite.config.ts')
  console.log(`\n==> Building apps/${name} -> dist/${name}`)
  await build({ configFile })
}
