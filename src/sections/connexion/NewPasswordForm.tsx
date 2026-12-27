import { useState, type FormEvent } from 'react'
import { SpaceButton } from '@/components/SpaceButton'
import { choosePassword } from '@/lib/account-api'
import { FormError, PasswordField } from '@/sections/connexion/fields'

type NewPasswordFormProps = {
  /** Jeton du lien à usage unique. */
  token: string
  onDone: () => void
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
      await choosePassword(token, password)
      onDone()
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
