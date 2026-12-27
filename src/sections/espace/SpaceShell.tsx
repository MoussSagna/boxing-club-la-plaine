import { CalendarDays, House, LogOut } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { NavLink } from 'react-router'
import { Logo } from '@/components/Logo'
import { AppLink } from '@/components/ui/link'
import { ROUTES } from '@/data/navigation'
import { SITE } from '@/data/site'
import { signOut } from '@/lib/account-api'

/** Une entrée par page déjà construite. « Planning » ouvre celui du site en attendant celui de l'espace. */
const MENU = [
  { label: 'Accueil', href: ROUTES.espace, Icon: House },
  { label: 'Planning', href: ROUTES.planning, Icon: CalendarDays },
]

type SpaceShellProps = {
  email?: string
  onSignedOut: () => void
  children: ReactNode
}

/** Cadre de l'espace adhérent : menu à gauche sur ordinateur, en bas de l'écran sur téléphone. */
export function SpaceShell({ email, onSignedOut, children }: SpaceShellProps) {
  const [error, setError] = useState('')

  const leave = () =>
    signOut().then(onSignedOut, (cause: Error) => setError(cause.message))

  return (
    <div data-theme="dark" className="min-h-dvh text-base lg:flex">
      <header className="flex items-center justify-between gap-6 border-border px-(--gutter) py-4 lg:sticky lg:top-0 lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:items-stretch lg:justify-start lg:border-r lg:px-4.5 lg:py-6">
        <AppLink href={ROUTES.home} className="flex items-center gap-3">
          <Logo className="size-13" alt={`${SITE.name}, retour au site`} />
          <span aria-hidden className="display text-lg leading-tight">
            Boxing Club
            <br />
            de la Plaine
          </span>
        </AppLink>
        <nav
          aria-label="Espace adhérent"
          className="fixed inset-x-0 bottom-0 z-10 grid auto-cols-fr grid-flow-col border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:static lg:flex lg:flex-col lg:gap-1.5 lg:border-0 lg:p-0"
        >
          {MENU.map(({ label, href, Icon }) => (
            <NavLink
              key={href}
              to={href}
              className="flex min-h-16 flex-col items-center justify-center gap-1 border-t-3 border-transparent text-xs font-medium aria-[current=page]:border-primary lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3.5 lg:rounded-control lg:border-0 lg:px-3.5 lg:text-sm lg:aria-[current=page]:bg-primary lg:aria-[current=page]:text-primary-foreground"
            >
              <Icon aria-hidden className="size-5.5" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="lg:mt-auto lg:border-t lg:border-border lg:pt-4">
          <p className="hidden px-3.5 text-sm break-words text-muted-foreground lg:block">{email}</p>
          <button
            type="button"
            onClick={() => void leave()}
            className="flex min-h-11 cursor-pointer items-center gap-3.5 text-sm lg:px-3.5"
          >
            <LogOut aria-hidden className="size-5" />
            Se déconnecter
          </button>
          <p role="alert" className="text-sm font-semibold empty:hidden lg:px-3.5">
            {error}
          </p>
        </div>
      </header>
      <main className="min-w-0 flex-1 px-(--gutter) pt-2 pb-28 lg:px-7 lg:pt-7 lg:pb-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  )
}
