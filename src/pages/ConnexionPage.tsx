import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { ROUTES } from '@/data/navigation'
import { usePageMeta } from '@/hooks/usePageMeta'
import { getAccount } from '@/lib/account-api'
import { ConnexionLayout } from '@/sections/connexion/ConnexionLayout'
import { NewPasswordForm } from '@/sections/connexion/NewPasswordForm'
import { SignInForm } from '@/sections/connexion/SignInForm'

/** Le lien du club porte son jeton après `#` : il n'est ainsi jamais envoyé avec l'adresse de la page. */
const LINK_PREFIX = '#acces='

/** Connexion des adhérents, et choix du mot de passe avec le lien envoyé par le club. */
export function ConnexionPage() {
  usePageMeta({ title: 'Connexion', path: ROUTES.connexion, noindex: true })
  const { hash } = useLocation()
  const navigate = useNavigate()
  const token = hash.startsWith(LINK_PREFIX) ? hash.slice(LINK_PREFIX.length) : ''
  const [status, setStatus] = useState<'checking' | 'connected' | 'signed-out'>('checking')

  useEffect(() => {
    getAccount().then(
      ({ account }) => setStatus(account ? 'connected' : 'signed-out'),
      // Le formulaire reste utilisable : l'envoi affichera l'erreur si elle persiste.
      () => setStatus('signed-out'),
    )
  }, [])

  // `replace` : un lien qui a servi disparaît aussi de l'historique.
  const enter = () => void navigate(ROUTES.espace, { replace: true })

  if (token) {
    return (
      <ConnexionLayout title="Bienvenue" subtitle="Votre mot de passe">
        <NewPasswordForm token={token} onDone={enter} />
      </ConnexionLayout>
    )
  }
  if (status === 'connected') return <Navigate to={ROUTES.espace} replace />
  return (
    <ConnexionLayout title="Connexion" subtitle="Espace adhérent">
      {status === 'checking' ? <p role="status">Chargement…</p> : <SignInForm onSignedIn={enter} />}
    </ConnexionLayout>
  )
}
