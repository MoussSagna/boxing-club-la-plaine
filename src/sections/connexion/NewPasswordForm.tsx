import { useState, type FormEvent } from 'react'
import { choosePassword } from '@/lib/account-api'
import { FormError, PasswordField, SpaceButton } from '@/sections/connexion/fields'
import type { Account } from '@/types'

type NewPasswordFormProps = {
  /** Jeton du lien à usage unique. */
  token: string
  onDone: (account: Account) => void
}

export function NewPasswordForm({ token, onDone }: NewPasswordFormProps) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const password = String(new FormData(event.currentTarget).get('password'))
    setPending(true)
    setError('')
    try {
      onDone((await choosePassword(token, password)).account)
    } catch (cause) {
      setError((cause as Error).message)
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <p>Choisissez le mot de passe de votre espace adhérent.</p>
      <PasswordField
        label="Nouveau mot de passe"
        hint="10 caractères minimum."
        name="password"
        autoComplete="new-password"
        minLength={10}
      />
      <FormError>{error}</FormError>
      <SpaceButton type="submit" disabled={pending}>
        {pending ? 'Enregistrement…' : 'Enregistrer et me connecter'}
      </SpaceButton>
    </form>
  )
}
