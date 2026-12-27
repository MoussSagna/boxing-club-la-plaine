import { useState, type FormEvent } from 'react'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { AppLink } from '@/components/ui/link'
import { SITE } from '@/data/site'
import { signIn } from '@/lib/admin-api'
import { CONTROL, Field } from '@/sections/admin/fields'

type AdminLoginProps = {
  /** Motif affiché à l'arrivée, ex. session expirée. */
  notice: string
  onSignedIn: () => void
}

export function AdminLogin({ notice, onSignedIn }: AdminLoginProps) {
  const [error, setError] = useState(notice)
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const password = String(new FormData(event.currentTarget).get('password') ?? '')
    setPending(true)
    setError('')
    try {
      await signIn(password)
      onSignedIn()
    } catch (cause) {
      setError((cause as Error).message)
      setPending(false)
    }
  }

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <div data-theme="dark" className="flex flex-col justify-between gap-10 px-(--gutter) py-10 lg:py-14">
        <AppLink href="/" className="self-start">
          <Logo className="size-20 lg:size-28" alt={`${SITE.name}, retour au site`} />
        </AppLink>
        <h1 className="display text-display-l">
          Espace
          <br />
          du bureau
        </h1>
      </div>

      <div data-theme="cream" className="flex flex-col justify-center px-(--gutter) py-12">
        <form onSubmit={submit} className="flex max-w-md flex-col gap-6">
          <h2 className="display text-heading">Connexion</h2>
          <Field label="Mot de passe du bureau">
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              aria-describedby="connexion-erreur"
              className={CONTROL}
            />
          </Field>
          <p id="connexion-erreur" role="alert" className="text-small font-semibold text-accent-text empty:hidden">
            {error}
          </p>
          <Button type="submit" disabled={pending} className="self-start">
            {pending ? 'Connexion…' : 'Se connecter'}
          </Button>
          <p className="text-small text-muted-foreground">Accès réservé aux membres du bureau.</p>
        </form>
      </div>
    </main>
  )
}
