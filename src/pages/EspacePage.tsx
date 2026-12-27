import { CalendarDays, House } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { SpaceButton } from '@/components/SpaceButton'
import { SpaceShell } from '@/components/SpaceShell'
import { ROUTES } from '@/data/navigation'
import { usePageMeta } from '@/hooks/usePageMeta'
import { getSpace, signOut } from '@/lib/account-api'
import { ApiError } from '@/lib/api'
import { MemberHome } from '@/sections/espace/MemberHome'
import type { MemberSpace } from '@/types'

/** Une entrée par page déjà construite. « Planning » ouvre celui du site en attendant celui de l'espace. */
const MENU = [
  { label: 'Accueil', href: ROUTES.espace, Icon: House },
  { label: 'Planning', href: ROUTES.planning, Icon: CalendarDays },
]

/** Espace adhérent. Sans connexion valable, renvoie vers la page de connexion. */
export function EspacePage() {
  usePageMeta({ title: 'Espace adhérent', path: ROUTES.espace, noindex: true })
  const navigate = useNavigate()
  const [space, setSpace] = useState<MemberSpace | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    getSpace().then(setSpace, (cause: Error) => {
      if (cause instanceof ApiError && cause.status === 401) {
        void navigate(ROUTES.connexion, { replace: true })
      } else {
        setError(cause.message)
      }
    })
  }, [navigate])

  useEffect(load, [load])

  async function leave() {
    await signOut()
    await navigate(ROUTES.connexion, { replace: true })
  }

  return (
    <SpaceShell label="Espace adhérent" menu={MENU} identity={space?.account.email} onSignOut={leave}>
      {space ? (
        <MemberHome space={space} />
      ) : error ? (
        <div role="alert" className="flex flex-col items-start gap-4">
          <p>{error}</p>
          <SpaceButton
            onClick={() => {
              setError('')
              load()
            }}
          >
            Réessayer
          </SpaceButton>
        </div>
      ) : (
        <p role="status">Chargement…</p>
      )}
    </SpaceShell>
  )
}
