import type { Message } from '@/hooks/useAdminAction'
import { cn } from '@/lib/utils'

/** Résultat de la dernière action. La zone reste présente pour que son contenu soit annoncé. */
export function ActionMessage({ message }: { message: Message | null }) {
  return (
    <div aria-live="polite" className="mb-3 min-h-6">
      {message && (
        <p className={cn('font-semibold', message.kind === 'error' && 'rounded-control border border-primary px-4 py-3')}>
          {message.text}
        </p>
      )}
    </div>
  )
}
