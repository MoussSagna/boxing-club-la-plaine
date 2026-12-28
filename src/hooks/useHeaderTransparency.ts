import { useLayoutEffect, useState, type RefObject } from 'react'
import { useLocation } from 'react-router'
import { useTheme } from '@/hooks/useTheme'

const SECTIONS = 'main section[data-theme]'

/**
 * `true` quand la section sous le header demande qu'il soit transparent (`data-header="transparent"`) :
 * l'image passe alors derrière lui. Uniquement en haut de la section : dès que la page défile,
 * le header reprend un fond plein pour que le contenu ne passe pas dessous à nu.
 * En haut de page (aucune section sous le header), c'est la première section qui décide.
 * Une seule lecture de layout par frame, uniquement pendant le scroll : rien ne tourne en permanence.
 */
export function useHeaderTransparency(headerRef: RefObject<HTMLElement | null>) {
  const [transparent, setTransparent] = useState(false)
  const { pathname } = useLocation()
  // Le hero ne demande la transparence qu'en thème sombre : à relire quand le thème change.
  const [theme] = useTheme()

  useLayoutEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      const header = headerRef.current
      if (!header) return

      const sections = [...document.querySelectorAll(SECTIONS)]
      const { bottom } = header.getBoundingClientRect()
      // Ligne de bascule : le milieu du header.
      const probe = bottom / 2
      const under =
        sections.find((section) => {
          const rect = section.getBoundingClientRect()
          return rect.top <= probe && rect.bottom > probe
        }) ?? sections[0]

      setTransparent(
        under?.getAttribute('data-header') === 'transparent' && under.getBoundingClientRect().top > -bottom / 2,
      )
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    // Première mesure avant l'affichage : pas de flash de fond plein sur le hero.
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [headerRef, pathname, theme])

  return transparent
}
