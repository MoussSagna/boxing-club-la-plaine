import { useCallback, useEffect, useState } from 'react'
import { getMembers } from '@/lib/admin-api'
import { ApiError } from '@/lib/api'
import type { AdminMember, MembersUpdate } from '@/types'

export type Message = { kind: 'success' | 'error'; text: string }

/** Liste des adhérents pour le bureau, et exécution des actions qui la modifient. */
export function useMembers(onExpired: (notice: string) => void) {
  // `null` : pas encore chargée.
  const [members, setMembers] = useState<AdminMember[] | null>(null)
  const [pending, setPending] = useState(true)
  const [message, setMessage] = useState<Message | null>(null)

  const settle = useCallback(
    async (request: Promise<MembersUpdate>, success?: string) => {
      try {
        const update = await request
        setMembers(update.members)
        if (success) setMessage({ kind: 'success', text: success })
        return update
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

  /** Met la liste à jour et annonce le résultat. Renvoie `null` en cas d'échec. */
  function execute(action: () => Promise<MembersUpdate>, success?: string) {
    setPending(true)
    setMessage(null)
    return settle(action(), success)
  }

  // Chargement initial uniquement.
  useEffect(() => {
    void settle(getMembers())
    // oxlint-disable-next-line react/exhaustive-deps
  }, [])

  return { members, pending, message, setMessage, execute, load: () => execute(getMembers) }
}
