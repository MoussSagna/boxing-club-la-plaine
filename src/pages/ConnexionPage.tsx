import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ROUTES } from '@/data/navigation'
import { usePageMeta } from '@/hooks/usePageMeta'
import { getAccount } from '@/lib/account-api'
import { ConnectedPanel } from '@/sections/connexion/ConnectedPanel'
import { ConnexionLayout } from '@/sections/connexion/ConnexionLayout'
import { NewPasswordForm } from '@/sections/connexion/NewPasswordForm'
import { SignInForm } from '@/sections/connexion/SignInForm'
import type { Account } from '@/types'

/** Le lien du club porte son jeton après `#` : il n'est ainsi jamais envoyé avec l'adresse de la page. */
const LINK_PREFIX = '#acces='

/** Connexion des adhérents, et choix du mot de passe avec le lien envoyé par le club. */
export function ConnexionPage() {
  usePageMeta({ title: 'Connexion', path: ROUTES.connexion, noindex: true })
  const { hash } = useLocation()
  const navigate = useNavigate()
  const token = hash.startsWith(LINK_PREFIX) ? hash.slice(LINK_PREFIX.length) : ''
  // `undefined` : vérification en cours.
  const [account, setAccount] = useState<Account | null>()

  useEffect(() => {
    getAccount().then(
      (response) => setAccount(response.account),
      // Le formulaire reste utilisable : l'envoi affichera l'erreur si elle persiste.
      () => setAccount(null),
    )
  }, [])

  function connect(next: Account) {
    setAccount(next)
    // Le lien a servi : il disparaît de l'adresse et de l'historique.
    if (token) void navigate(ROUTES.connexion, { replace: true })
  }

  if (token) {
    return (
      <ConnexionLayout title="Bienvenue" subtitle="Votre mot de passe">
        <NewPasswordForm token={token} onDone={connect} />
      </ConnexionLayout>
    )
  }
  if (account) {
    return (
      <ConnexionLayout title="Connecté" subtitle="Espace adhérent">
        <ConnectedPanel account={account} onSignedOut={() => setAccount(null)} />
      </ConnexionLayout>
    )
  }
  return (
    <ConnexionLayout title="Connexion" subtitle="Espace adhérent">
      {account === undefined ? <p role="status">Chargement…</p> : <SignInForm onSignedIn={connect} />}
    </ConnexionLayout>
  )
}
