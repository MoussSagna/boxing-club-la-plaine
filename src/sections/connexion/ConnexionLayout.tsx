import type { ReactNode } from 'react'
import { Logo } from '@/components/Logo'
import { AppLink } from '@/components/ui/link'
import { ROUTES } from '@/data/navigation'
import { SITE } from '@/data/site'
import { useSectionTheme } from '@/hooks/useTheme'

const PHOTO = '/assets/images/club/salle-sacs'

type ConnexionLayoutProps = {
  title: string
  subtitle: string
  children: ReactNode
}

/** Photo de la salle en fond, fondue dans la page du côté du formulaire. */
export function ConnexionLayout({ title, subtitle, children }: ConnexionLayoutProps) {
  return (
    <main data-theme={useSectionTheme()} className="relative flex min-h-dvh overflow-hidden">
      <picture>
        <source type="image/avif" srcSet={`${PHOTO}-720.avif 720w, ${PHOTO}-1086.avif 1086w`} sizes="100vw" />
        <img
          src={`${PHOTO}-1086.jpg`}
          alt=""
          className="absolute inset-0 size-full object-cover object-[100%_40%]"
        />
      </picture>
      <div
        aria-hidden
        className="absolute inset-0 bg-background/85 md:bg-transparent md:bg-linear-to-r md:from-background md:from-30% md:via-background/85 md:via-60% md:to-background/30"
      />

      <div className="relative flex w-full max-w-lg flex-col justify-center gap-7 px-(--gutter) py-9">
        <AppLink href={ROUTES.home} className="flex items-center gap-3 self-start">
          <Logo alt={`${SITE.name}, retour au site`} />
          <span aria-hidden className="display text-xl leading-tight">
            Boxing Club
            <br />
            de la Plaine
          </span>
        </AppLink>
        <h1 className="display text-display-m leading-[1.15]">
          {title}
          <span className="block text-heading leading-[1.3]">{subtitle}</span>
        </h1>
        {children}
      </div>
    </main>
  )
}
