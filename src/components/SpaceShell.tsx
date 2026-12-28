import { LogOut, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { NavLink } from 'react-router'
import { Logo } from '@/components/Logo'
import { ThemeSwitch } from '@/components/ThemeSwitch'
import { AppLink } from '@/components/ui/link'
import { ROUTES } from '@/data/navigation'
import { SITE } from '@/data/site'
import { useTheme } from '@/hooks/useTheme'

type SpaceShellProps = {
  /** Nom de l'espace, pour les lecteurs d'écran. */
  label: string
  menu: { label: string; href: string; Icon: LucideIcon }[]
  /** Qui est connecté. */
  identity?: string
  onSignOut: () => Promise<void>
  children: ReactNode
}

/** Cadre des espaces adhérent et bureau : menu à gauche sur ordinateur, en bas de l'écran sur téléphone. */
export function SpaceShell({ label, menu, identity, onSignOut, children }: SpaceShellProps) {
  const [error, setError] = useState('')
  const [theme] = useTheme()

  const leave = () => onSignOut().catch((cause: Error) => setError(cause.message))

  return (
    <div data-theme={theme} className="min-h-dvh text-base lg:flex">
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
          aria-label={label}
          className="fixed inset-x-0 bottom-0 z-10 flex justify-between px-1 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:static lg:flex-col lg:justify-start lg:gap-1.5 lg:border-0 lg:p-0"
        >
          {menu.map(({ href, Icon, label: name }) => (
            <NavLink
              key={href}
              to={href}
              end
              className="flex min-h-16 grow flex-col items-center justify-center gap-1 border-t-3 border-transparent text-[0.6875rem] font-medium max-[22rem]:text-[0.625rem] max-[22rem]:tracking-tight aria-[current=page]:border-primary lg:min-h-12 lg:grow-0 lg:flex-row lg:justify-start lg:gap-3.5 lg:rounded-control lg:border-0 lg:px-3.5 lg:text-sm lg:aria-[current=page]:bg-primary lg:aria-[current=page]:text-primary-foreground"
            >
              <Icon aria-hidden className="size-5.5" />
              {name}
            </NavLink>
          ))}
        </nav>
        <div className="flex flex-wrap items-center justify-end gap-x-2 lg:mt-auto lg:flex-col lg:items-stretch lg:gap-0">
          <ThemeSwitch />
          <p className="hidden border-t border-border px-3.5 pt-4 text-sm break-words text-muted-foreground lg:mt-4 lg:block">{identity}</p>
          <button
            type="button"
            onClick={() => void leave()}
            className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-3.5 text-sm lg:justify-start lg:px-3.5"
          >
            <LogOut aria-hidden className="size-5" />
            <span className="sr-only lg:not-sr-only">Se déconnecter</span>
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
