import { useRef, type CSSProperties } from 'react'
import type { MediaRatio } from '@/components/MediaFrame'
import { ParallaxImage } from '@/components/ParallaxImage'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { gsap, revealTrigger, useGSAP } from '@/lib/gsap'
import { DURATION, EASE } from '@/lib/motion'
import type { ClubFrame } from '@/types'

type ClubSpaceFrameProps = {
  frame: ClubFrame
  ratio: MediaRatio
  /** Largeur d'affichage, pour le choix du fichier. */
  sizes: string
  /** Amplitude du déplacement au scroll, en %. Les détails bougent un peu plus que les grandes vues. */
  parallax?: number
  className?: string
}

/**
 * Une image de la séquence « La salle » : photographie seule, décrite par son texte alternatif.
 * Reveal au scroll, joué une fois : rideau vertical sur l'image.
 * Puis un léger déplacement de l'image au scroll (`ParallaxImage`).
 * Reduced motion : simple fondu, image fixe.
 */
export function ClubSpaceFrame({
  frame,
  ratio,
  sizes,
  parallax = 3,
  className,
}: ClubSpaceFrameProps) {
  const ref = useRef<HTMLElement>(null)
  const reducedMotion = useReducedMotion()
  const { photo } = frame
  const focal = photo.focalPoint ?? { x: 50, y: 50 }

  useGSAP(
    () => {
      const figure = ref.current
      if (!figure) return
      const scrollTrigger = revealTrigger(figure)

      if (reducedMotion) {
        gsap.from(gsap.utils.toArray('[data-frame-media]', figure), {
          opacity: 0,
          duration: DURATION.fast,
          ease: EASE.outSoft,
          scrollTrigger,
        })
        return
      }

      gsap
        .timeline({ defaults: { ease: EASE.out }, scrollTrigger })
        .fromTo(
          '[data-frame-media]',
          { clipPath: 'inset(100% 0% 0% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: DURATION.slower,
            ease: EASE.outStrong,
            clearProps: 'clipPath',
          },
        )
    },
    { scope: ref, dependencies: [reducedMotion], revertOnUpdate: true },
  )

  return (
    <figure ref={ref} className={className}>
      <div data-frame-media>
        <ParallaxImage
          {...photo}
          sizes={sizes}
          ratio={ratio}
          amount={parallax}
          style={{ '--focal': `${focal.x}% ${focal.y}%` } as CSSProperties}
          imageClassName="object-(--focal)"
        />
      </div>
    </figure>
  )
}
