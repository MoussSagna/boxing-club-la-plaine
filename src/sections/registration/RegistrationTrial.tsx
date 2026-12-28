import { Section } from '@/components/Section'
import { SectionEyebrow } from '@/components/SectionEyebrow'
import { SectionTitle } from '@/components/SectionTitle'
import { Button } from '@/components/ui/button'
import { AppLink } from '@/components/ui/link'
import { TRIAL_FORM_ID } from '@/data/documents'
import { BOXE_PHOTOS } from '@/data/photos'
import { REGISTRATION } from '@/data/registration'
import { useRowReveal } from '@/hooks/useRowReveal'
import { ClubSpaceFrame } from '@/sections/club/ClubSpaceFrame'
import { MaskedLine } from '@/sections/courses/MaskedLines'
import { BigEmail, WRAPPING_BUTTON } from '@/sections/registration/shared'
import type { PublicDocument } from '@/types'

const TITLE_ID = 'essai-titre'
const TRIAL_FRAME = { id: 'boxeuse', photo: BOXE_PHOTOS.boxer }

/**
 * Cours d'essai, séparé de l'inscription : formulaire à télécharger, e-mail au club, puis une
 * date et un horaire définis avec le club. Pas de réservation en ligne, pas de créneau à choisir.
 */
export function RegistrationTrial({ documents }: { documents: PublicDocument[] }) {
  const ref = useRowReveal<HTMLDivElement>()
  const { trial, email } = REGISTRATION
  const formHref = documents.find(({ id }) => id === TRIAL_FORM_ID)?.href

  return (
    <Section id="essai" spacing="large" aria-labelledby={TITLE_ID} className="scroll-mt-(--header-height)">
      <div ref={ref} className="grid-site gap-y-10">
        <div className="col-span-4 flex flex-col gap-6 md:col-span-8 lg:col-span-6 lg:gap-8">
          <SectionEyebrow data-row-fade>{trial.eyebrow}</SectionEyebrow>
          <SectionTitle id={TITLE_ID} size="l">
            <MaskedLine>{trial.title}</MaskedLine>
          </SectionTitle>
          <ol data-row-fade className="mt-2 flex flex-col">
            {trial.steps.map((step, index) => (
              <li key={step} className="flex items-baseline gap-4 border-b border-border py-3 first:border-t">
                <span aria-hidden="true" className="display text-heading text-primary">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <ClubSpaceFrame
            frame={TRIAL_FRAME}
            ratio="4/5"
            sizes="(min-width: 64rem) 36vw, (min-width: 48rem) 60vw, 75vw"
            className="mt-6 w-3/4"
          />
        </div>

        <div className="col-span-4 flex flex-col gap-8 md:col-span-7 md:col-start-2 lg:col-span-5 lg:col-start-8 lg:pt-14">
          <span aria-hidden="true" data-row-rule className="h-px origin-left bg-foreground" />
          {trial.paragraphs.map((paragraph, index) => (
            <p key={paragraph} data-row-fade className={index === 0 ? 'font-medium' : undefined}>
              {paragraph}
            </p>
          ))}
          <p data-row-fade>
            <BigEmail email={email} />
          </p>
          <div data-row-fade className="flex flex-col items-start gap-4">
            {formHref && (
              <Button asChild size="lg" className={WRAPPING_BUTTON}>
                <AppLink href={formHref} arrow>
                  {trial.downloadLabel}
                </AppLink>
              </Button>
            )}
            <Button asChild variant="text">
              <AppLink href={`mailto:${email}`} arrow>
                {trial.emailLabel}
              </AppLink>
            </Button>
          </div>
        </div>
      </div>
    </Section>
  )
}
