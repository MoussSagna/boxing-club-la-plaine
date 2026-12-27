import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { SpaceButton } from '@/components/SpaceButton'
import { ROUTES } from '@/data/navigation'
import { usePageMeta } from '@/hooks/usePageMeta'
import { getSpace } from '@/lib/account-api'
import { ApiError } from '@/lib/api'
import { MemberHome } from '@/sections/espace/MemberHome'
import { SpaceShell } from '@/sections/espace/SpaceShell'
import type { MemberSpace } from '@/types'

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

  return (
    <SpaceShell email={space?.account.email} onSignedOut={() => void navigate(ROUTES.connexion, { replace: true })}>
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
