import { Section } from '@/components/Section'
import { SectionEyebrow } from '@/components/SectionEyebrow'
import { Accent, SectionTitle } from '@/components/SectionTitle'
import { useRowReveal } from '@/hooks/useRowReveal'
import { ClubSpaceFrame } from '@/sections/club/ClubSpaceFrame'
import { MaskedLine } from '@/sections/courses/MaskedLines'
import type { CoursesPageContent } from '@/types'

const TITLE_ID = 'cours-introduction'

/** « Pas une seule façon de boxer » : titre à gauche, texte en retrait à droite, puis la pratique en photographies. */
export function CoursesIntro({ content }: { content: CoursesPageContent['intro'] }) {
  const ref = useRowReveal<HTMLDivElement>()

  return (
    <Section spacing="large" aria-labelledby={TITLE_ID}>
      <div ref={ref} className="grid-site gap-y-10">
        <div className="col-span-4 flex flex-col gap-6 md:col-span-8 lg:col-span-9 lg:gap-8">
          <SectionEyebrow data-row-fade>{content.eyebrow}</SectionEyebrow>
          <SectionTitle id={TITLE_ID} size="l">
            {content.title.lines.map((line) => (
              <MaskedLine key={line}>{line}</MaskedLine>
            ))}
            <MaskedLine>
              <Accent>{content.title.accent}</Accent>
            </MaskedLine>
          </SectionTitle>
        </div>
        <div className="col-span-4 flex flex-col gap-4 border-t border-foreground pt-5 md:col-span-6 md:col-start-3 lg:col-span-5 lg:col-start-8">
          {content.text.map((paragraph, index) => (
            <p
              key={paragraph}
              data-row-fade
              className={index === 0 ? 'font-medium' : 'text-muted-foreground'}
            >
              {paragraph}
            </p>
          ))}
        </div>

        {/* Deux photographies décalées : la technique à gauche, l'assaut à droite, plus bas. */}
        {content.photos?.map((frame, index) => (
          <ClubSpaceFrame
            key={frame.id}
            frame={frame}
            ratio={index % 2 === 0 ? '3/4' : '4/5'}
            sizes="(min-width: 64rem) 42vw, (min-width: 48rem) 50vw, 100vw"
            className={
              index % 2 === 0
                ? 'col-span-4 mt-6 md:col-span-4 lg:col-span-5 lg:mt-12'
                : 'col-span-4 md:col-span-4 md:mt-24 lg:col-span-6 lg:col-start-7 lg:mt-40'
            }
          />
        ))}
      </div>
    </Section>
  )
}
