import type { DesignToken, ExportFormat, TokenScope } from './types'

const customerSource = 'src/customer.css'
export const tokens: DesignToken[] = [
  { name: 'brand', value: '#E60023', role: 'Identitas, logo, kampanye', scope: 'brand', source: 'src/index.css' },
  { name: 'brand-dark', value: '#BF001D', role: 'Hover global / dock jemput', scope: 'brand', source: 'src/index.css' },
  { name: 'sun', value: '#FFD21A', role: 'Sorotan dan aksen', scope: 'brand', source: 'src/index.css' },
  { name: 'tangerine', value: '#FF7900', role: 'Ilustrasi dan aksen promo', scope: 'brand', source: 'src/index.css' },
  { name: 'brand', value: '#D92D20', role: 'Aksi utama customer', scope: 'customer', source: customerSource },
  { name: 'brand-dark', value: '#B42318', role: 'Hover aksi utama', scope: 'customer', source: customerSource },
  { name: 'brand-soft', value: '#FFF0E6', role: 'Tombol soft dan peach', scope: 'customer', source: customerSource },
  { name: 'ink', value: '#242424', role: 'Teks utama', scope: 'customer', source: customerSource },
  { name: 'secondary', value: '#707070', role: 'Teks sekunder', scope: 'customer', source: customerSource },
  { name: 'canvas', value: '#F7F7F5', role: 'Latar customer', scope: 'customer', source: customerSource },
  { name: 'surface', value: '#FFFFFF', role: 'Kartu dan form', scope: 'customer', source: customerSource },
  { name: 'separator', value: '#ECECEC', role: 'Garis pemisah', scope: 'customer', source: customerSource },
  { name: 'tile', value: '#F8F7F4', role: 'Permukaan ilustrasi', scope: 'customer', source: customerSource },
  { name: 'sun-soft', value: '#FFF8DF', role: 'Kuning lembut', scope: 'customer', source: customerSource },
  { name: 'sky', value: '#16756B', role: 'Teal pendukung', scope: 'customer', source: customerSource },
  { name: 'sky-soft', value: '#EDF7F2', role: 'Teal lembut', scope: 'customer', source: customerSource },
  { name: 'grape', value: '#69558A', role: 'Ungu pendukung', scope: 'customer', source: customerSource },
  { name: 'grape-soft', value: '#F4EFFA', role: 'Ungu lembut', scope: 'customer', source: customerSource },
  { name: 'mint', value: '#18794E', role: 'Mint pendukung', scope: 'customer', source: customerSource },
  { name: 'brand', value: '#E60023', role: 'Header dan CTA beranda', scope: 'home', source: 'src/home.css' },
  { name: 'brand-dark', value: '#A9001A', role: 'Hover khusus beranda', scope: 'home', source: 'src/home.css' },
  { name: 'tile', value: '#F8F6F2', role: 'Kategori beranda', scope: 'home', source: 'src/home.css' },
]

export const scopeLabels: Record<TokenScope, string> = { customer: 'Customer UI', brand: 'Brand / global', home: 'Beranda' }

const cssNames: Record<string, string> = { secondary: '--customer-secondary', separator: '--customer-separator', tile: '--customer-tile', surface: '--lm-surface' }

export function exportTokens(scope: TokenScope, format: ExportFormat): { filename: string; content: string; mime: string } {
  const selected = tokens.filter(token => token.scope === scope)
  if (format === 'json') return {
    filename: `laundrymoe-${scope}.tokens.json`, mime: 'application/json;charset=utf-8',
    content: JSON.stringify({ name: 'LaundryMoe', scope, source: [...new Set(selected.map(token => token.source))], colors: Object.fromEntries(selected.map(token => [token.name, { value: token.value, role: token.role }])) }, null, 2) + '\n',
  }
  if (format === 'tailwind') return {
    filename: `laundrymoe-${scope}.tailwind.css`, mime: 'text/css;charset=utf-8',
    content: `/* LaundryMoe · ${scopeLabels[scope]} · Tailwind v4 theme */\n@theme {\n${selected.map(token => `  --color-${token.name}: ${token.value};`).join('\n')}\n}\n`,
  }
  const selector = scope === 'customer' ? '.customer-app' : scope === 'home' ? '.customer-app .home-page' : ':root'
  return {
    filename: `laundrymoe-${scope}.css`, mime: 'text/css;charset=utf-8',
    content: `/* LaundryMoe · ${scopeLabels[scope]} · ${[...new Set(selected.map(token => token.source))].join(', ')} */\n${selector} {\n${selected.map(token => `  ${cssNames[token.name] ?? `--color-${token.name}`}: ${token.value};`).join('\n')}\n}\n`,
  }
}
