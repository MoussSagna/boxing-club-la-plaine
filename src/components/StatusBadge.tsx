import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** État d'un dossier : vert quand c'est fait, jaune quand il manque quelque chose. */
export function StatusBadge({ done, children }: { done: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-block rounded-control px-2.5 py-1 text-sm font-semibold',
        done ? 'bg-ok text-ok-text' : 'bg-wait text-wait-text',
      )}
    >
      {children}
    </span>
  )
}
