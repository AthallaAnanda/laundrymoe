import designMarkdown from './content/design.md?raw'
import brandMarkdown from './content/brandguideline.md?raw'
import { parseSections } from './lib'
import type { DocumentId, ReferenceDocument } from './types'

export const documents: Record<DocumentId, ReferenceDocument> = {
  design: {
    id: 'design', filename: 'design.md', title: 'Design system',
    subtitle: 'Aturan yang membuat setiap layar terasa LaundryMoe.',
    description: 'Dari token hingga interaksi. Referensi implementasi untuk merancang dan membangun dengan komponen yang sudah digunakan aplikasi.',
    raw: designMarkdown, sections: parseSections(designMarkdown),
  },
  brandguideline: {
    id: 'brandguideline', filename: 'brandguideline.md', title: 'Brand guideline',
    subtitle: 'Satu identitas. Dekat di setiap interaksi.',
    description: 'Panduan logo, warna, tipografi, dan suara merek. Agar cara LaundryMoe tampil dan berbicara selalu terasa konsisten.',
    raw: brandMarkdown, sections: parseSections(brandMarkdown),
  },
}

export function documentFromURL(): DocumentId {
  return new URLSearchParams(window.location.search).get('doc') === 'brandguideline' ? 'brandguideline' : 'design'
}
