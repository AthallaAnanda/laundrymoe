export type DocumentId = 'design' | 'brandguideline'
export type TokenScope = 'customer' | 'brand' | 'home'
export type ExportFormat = 'css' | 'tailwind' | 'json'

export interface DesignToken {
  name: string
  value: string
  role: string
  scope: TokenScope
  source: string
}

export interface DocumentSection {
  id: string
  title: string
  markdown: string
}

export interface ReferenceDocument {
  id: DocumentId
  filename: 'design.md' | 'brandguideline.md'
  title: string
  subtitle: string
  description: string
  raw: string
  sections: DocumentSection[]
}

export type Notify = (message: string) => void
