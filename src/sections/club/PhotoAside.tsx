import type { ReactNode } from 'react'
import { ClubSpaceFrame } from '@/sections/club/ClubSpaceFrame'
import type { ClubFrame } from '@/types'

/** Un bloc de texte et une photographie verticale : à droite (desktop, tablet), dessous en mobile. */
export function PhotoAside({ frame, children }: { frame: ClubFrame; children: ReactNode }) {
  return (
    <div className="grid-site items-center gap-y-12">
      <div className="col-span-4 min-w-0 md:col-span-5 lg:col-span-8">{children}</div>
      <ClubSpaceFrame
        frame={frame}
        ratio="4/5"
        sizes="(min-width: 64rem) 30vw, (min-width: 48rem) 36vw, 75vw"
        className="col-span-3 lg:col-span-4"
      />
    </div>
  )
}
