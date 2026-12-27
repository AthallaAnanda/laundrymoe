import type { ReactNode } from 'react'

export default function EmptyState({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return <div className="empty-state">
    <svg className="empty-state-art" viewBox="0 0 140 120" fill="none" aria-hidden="true">
      <ellipse cx="70" cy="105" rx="48" ry="6" fill="#F2F2F7" />
      <circle cx="70" cy="54" r="46" fill="#FFF1ED" />
      <path d="M38 50L49 27L62 32L70 26L86 34L94 55" fill="white" stroke="#D7D7DF" strokeWidth="2" strokeLinejoin="round" />
      <path d="M32 57H108L99 96H41L32 57Z" fill="white" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <path d="M29 57H111M49 69L53 84M70 69V84M91 69L87 84" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M112 24V34M107 29H117" stroke="#FF9B52" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="23" cy="43" r="3" fill="#FFB66C" />
    </svg>
    <h3>{title}</h3><p>{description}</p>
    {children && <div className="mt-5">{children}</div>}
  </div>
}
