import { useCallback, useState } from 'react'
import { ApiError } from '@/lib/api'

export type Message = { kind: 'success' | 'error'; text: string }

/** Attente et résultat des actions du bureau. Une session expirée renvoie à la connexion. */
export function useAdminAction(onExpired: (notice: string) => void) {
  // Les pages chargent leurs données dès l'ouverture.
  const [pending, setPending] = useState(true)
  const [message, setMessage] = useState<Message | null>(null)

  /** Attend la réponse et annonce le résultat. Renvoie `null` en cas d'échec. */
  const settle = useCallback(
    async <T>(request: Promise<T>, success?: string): Promise<T | null> => {
      try {
        const result = await request
        if (success) setMessage({ kind: 'success', text: success })
        return result
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) onExpired(error.message)
        else setMessage({ kind: 'error', text: (error as Error).message })
        return null
      } finally {
        setPending(false)
      }
    },
    [onExpired],
  )

  const execute = <T>(action: () => Promise<T>, success?: string) => {
    setPending(true)
    setMessage(null)
    return settle(action(), success)
  }

  return { pending, message, setMessage, settle, execute }
}
