import { Section } from '@/components/Section'
import { ClubSpaceFrame } from '@/sections/club/ClubSpaceFrame'
import type { ClubFrame } from '@/types'

/** Clôture de l'accueil : deux photographies décalées, sans texte. */
export function RingPhotos({ frames }: { frames: ClubFrame[] }) {
  return (
    <Section spacing="large" aria-label="Le club sur le ring">
      <div className="grid-site gap-y-10">
        {frames.map((frame, index) => (
          <ClubSpaceFrame
            key={frame.id}
            frame={frame}
            ratio="4/5"
            sizes="(min-width: 64rem) 42vw, (min-width: 48rem) 50vw, 100vw"
            className={
              index % 2 === 0
                ? 'col-span-4 lg:col-span-6'
                : 'col-span-4 md:mt-24 lg:col-span-5 lg:col-start-8 lg:mt-40'
            }
          />
        ))}
      </div>
    </Section>
  )
}
