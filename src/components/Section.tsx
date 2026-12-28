import type { ComponentProps } from 'react'
import { useSectionTheme } from '@/hooks/useTheme'
import { cn } from '@/lib/utils'

const SPACING = {
  none: '',
  small: 'py-12 lg:py-16',
  medium: 'py-16 lg:py-24',
  large: 'py-20 lg:py-32 2xl:py-40',
} as const

type SectionProps = ComponentProps<'section'> & {
  /** Par défaut, le thème choisi par la personne. `dark` ou `cream` l'impose (aperçus de /design-system). */
  theme?: 'dark' | 'cream'
  /** Respiration verticale. */
  spacing?: keyof typeof SPACING
  /** `false` pour un contenu pleine largeur (image bord à bord). */
  contained?: boolean
}

/**
 * Bloc de page, séparé du précédent par un filet. Pose le thème (tous les tokens sémantiques en découlent),
 * l'espacement vertical et le container.
 */
export function Section({
  theme,
  spacing = 'medium',
  contained = true,
  className,
  children,
  ...props
}: SectionProps) {
  const chosen = useSectionTheme()

  return (
    <section data-theme={theme ?? chosen} className={cn('border-border [section+&]:border-t', SPACING[spacing], className)} {...props}>
      {contained ? <div className="container-site">{children}</div> : children}
    </section>
  )
}
