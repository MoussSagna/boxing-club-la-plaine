import { useEffect, useState } from 'react'
import { useAdminAction } from '@/hooks/useAdminAction'
import { getMembers } from '@/lib/admin-api'
import type { AdminMember, MembersUpdate } from '@/types'

/** Liste des adhérents pour le bureau, et exécution des actions qui la modifient. */
export function useMembers(onExpired: (notice: string) => void) {
  // `null` : pas encore chargée.
  const [members, setMembers] = useState<AdminMember[] | null>(null)
  const { pending, message, setMessage, settle, execute } = useAdminAction(onExpired)

  function keep(update: MembersUpdate | null) {
    if (update) setMembers(update.members)
    return update
  }

  // Chargement initial uniquement.
  useEffect(() => {
    void settle(getMembers()).then(keep)
    // oxlint-disable-next-line react/exhaustive-deps
  }, [])

  return {
    members,
    pending,
    message,
    setMessage,
    execute: async (action: () => Promise<MembersUpdate>, success?: string) => keep(await execute(action, success)),
    load: async () => keep(await execute(getMembers)),
  }
}
