import { CalendarDays, House } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { SpaceButton } from '@/components/SpaceButton'
import { SpaceShell } from '@/components/SpaceShell'
import { ROUTES } from '@/data/navigation'
import { usePageMeta } from '@/hooks/usePageMeta'
import { getSpace, signOut } from '@/lib/account-api'
import { ApiError } from '@/lib/api'
import { MemberHome } from '@/sections/espace/MemberHome'
import { MemberPlanning } from '@/sections/espace/MemberPlanning'
import type { MemberSpace } from '@/types'

/** Une entrée par page déjà construite. */
const MENU = [
  { label: 'Accueil', href: ROUTES.espace, Icon: House },
  { label: 'Planning', href: ROUTES.espacePlanning, Icon: CalendarDays },
]

/** Espace adhérent. Sans connexion valable, renvoie vers la page de connexion. */
export function EspacePage() {
  const { section } = useParams()
  const page = MENU.find(({ href }) => href === (section ? `${ROUTES.espace}/${section}` : ROUTES.espace))
  usePageMeta({ title: section && page ? `${page.label}, espace adhérent` : 'Espace adhérent', path: ROUTES.espace, noindex: true })
  const navigate = useNavigate()
  const [space, setSpace] = useState<MemberSpace | null>(null)
  const [error, setError] = useState('')

  /** Session expirée : retour à la connexion. Sinon, message à afficher. */
  const handleError = useCallback(
    (cause: Error) => {
      if (cause instanceof ApiError && cause.status === 401) {
        void navigate(ROUTES.connexion, { replace: true })
        return ''
      }
      return cause.message
    },
    [navigate],
  )

  const load = useCallback(() => {
    getSpace().then(setSpace, (cause: Error) => setError(handleError(cause)))
  }, [handleError])

  useEffect(load, [load])

  async function leave() {
    await signOut()
    await navigate(ROUTES.connexion, { replace: true })
  }

  if (!page) return <Navigate to={ROUTES.espace} replace />
  return (
    <SpaceShell label="Espace adhérent" menu={MENU} identity={space?.account.email} onSignOut={leave}>
      {space ? (
        section ? (
          <MemberPlanning space={space} onError={handleError} />
        ) : (
          <MemberHome space={space} />
        )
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
