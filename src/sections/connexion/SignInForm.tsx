import { Users } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { AppLink } from '@/components/ui/link'
import { CONTACT, EMAIL_HREF } from '@/data/contact'
import { ROUTES } from '@/data/navigation'
import { signIn } from '@/lib/account-api'
import { EmailField, FormError, PasswordField, SpaceButton } from '@/sections/connexion/fields'
import type { Account } from '@/types'

export function SignInForm({ onSignedIn }: { onSignedIn: (account: Account) => void }) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [forgotten, setForgotten] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setPending(true)
    setError('')
    try {
      onSignedIn((await signIn(String(form.get('email')), String(form.get('password')))).account)
    } catch (cause) {
      setError((cause as Error).message)
      setPending(false)
    }
  }

  return (
    <>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <EmailField />
        <PasswordField label="Mot de passe" name="password" autoComplete="current-password" />
        <FormError>{error}</FormError>
        <SpaceButton type="submit" disabled={pending}>
          {pending ? 'Connexion…' : 'Se connecter'}
        </SpaceButton>
        <button
          type="button"
          aria-expanded={forgotten}
          aria-controls="mot-de-passe-oublie"
          onClick={() => setForgotten(!forgotten)}
          className="min-h-11 cursor-pointer self-center text-sm font-semibold underline underline-offset-4"
        >
          Mot de passe oublié ?
        </button>
        <p id="mot-de-passe-oublie" hidden={!forgotten} className="text-sm">
          Écrivez au club à{' '}
          <AppLink href={EMAIL_HREF} variant="inline">
            {CONTACT.email}
          </AppLink>{' '}
          : le bureau vous enverra un lien pour en choisir un nouveau.
        </p>
      </form>

      <div className="flex items-center gap-4 rounded-card border border-grey/50 bg-black px-4.5 py-4 text-sm">
        <Users aria-hidden className="size-7 shrink-0" />
        <p>
          <span className="font-semibold">Pas encore de compte ?</span>
          <br />
          Demandez la création de votre accès auprès du club.
        </p>
      </div>
      <p className="text-sm">
        Vous êtes du bureau ?{' '}
        <AppLink href={ROUTES.admin} variant="inline">
          Ouvrir l’espace admin
        </AppLink>
      </p>
    </>
  )
}
