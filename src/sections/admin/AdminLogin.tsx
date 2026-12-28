import { Eye, EyeOff } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { AppLink } from '@/components/ui/link'
import { SITE } from '@/data/site'
import { useTheme } from '@/hooks/useTheme'
import { signIn } from '@/lib/admin-api'
import { cn } from '@/lib/utils'
import { CONTROL } from '@/sections/admin/fields'

type AdminLoginProps = {
  /** Motif affiché à l'arrivée, ex. session expirée. */
  notice: string
  onSignedIn: () => void
}

export function AdminLogin({ notice, onSignedIn }: AdminLoginProps) {
  const [theme] = useTheme()
  const [error, setError] = useState(notice)
  const [visible, setVisible] = useState(false)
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
    <main data-theme={theme} className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col justify-between gap-10 px-(--gutter) py-10 lg:py-14">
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
          {/* Le bouton reste hors du label pour ne pas s'ajouter au nom du champ. */}
          <div className="flex flex-col gap-2">
            <label htmlFor="mot-de-passe" className="text-small font-semibold">
              Mot de passe du bureau
            </label>
            <div className="relative">
              <input
                id="mot-de-passe"
                name="password"
                type={visible ? 'text' : 'password'}
                autoComplete="current-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                aria-describedby="connexion-erreur"
                className={cn(CONTROL, 'pr-14 [&::-ms-reveal]:hidden')}
              />
              <IconButton
                variant="ghost"
                aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                onClick={() => setVisible(!visible)}
                className="absolute inset-y-0 right-1 my-auto"
              >
                {visible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
              </IconButton>
            </div>
          </div>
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
