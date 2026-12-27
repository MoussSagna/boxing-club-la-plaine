import { useState } from 'react'
import { AppLink } from '@/components/ui/link'
import { ROUTES } from '@/data/navigation'
import { signOut } from '@/lib/account-api'
import { FormError, SpaceButton } from '@/sections/connexion/fields'
import type { Account } from '@/types'

/** Provisoire : remplacé par l'accueil de l'espace adhérent, prochaine page à construire. */
export function ConnectedPanel({ account, onSignedOut }: { account: Account; onSignedOut: () => void }) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function leave() {
    setPending(true)
    setError('')
    try {
      await signOut()
      onSignedOut()
    } catch (cause) {
      setError((cause as Error).message)
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <p role="status">
        Vous êtes connecté avec <span className="font-semibold break-all">{account.email}</span>.
      </p>
      <p>Votre espace adhérent arrive bientôt.</p>
      <FormError>{error}</FormError>
      <div className="flex flex-wrap gap-3">
        <SpaceButton asChild>
          <AppLink href={ROUTES.planning}>Voir le planning</AppLink>
        </SpaceButton>
        <SpaceButton variant="secondary" disabled={pending} onClick={() => void leave()}>
          Se déconnecter
        </SpaceButton>
      </div>
    </div>
  )
}
