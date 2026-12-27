import type { ReactNode } from 'react'
import { AppLink } from '@/components/ui/link'
import { ROUTES } from '@/data/navigation'
import { FORMULAS, formatDay } from '@/lib/calendar'
import { cn } from '@/lib/utils'
import type { Member, Registration } from '@/types'

function Badge({ done, children }: { done: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-block rounded-control px-2.5 py-1 text-sm font-semibold',
        done ? 'bg-ok text-ok-text' : 'bg-wait text-wait-text',
      )}
    >
      {children}
    </span>
  )
}

function Card({ label, value, children }: { label: string; value: string; children: ReactNode }) {
  return (
    <div data-theme="cream" className="flex flex-col items-start gap-2 rounded-card p-5">
      <h3 className="text-sm font-semibold text-muted-foreground">{label}</h3>
      <p className="text-xl font-semibold break-words">{value}</p>
      {children}
    </div>
  )
}

const formatAmount = (cents: number) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100)

type RegistrationCardsProps = {
  member: Member
  registration: Registration | undefined
  season: string
}

/** Inscription d'une personne pour la saison en cours. */
export function RegistrationCards({ member, registration, season }: RegistrationCardsProps) {
  const id = `inscription-${member.id}`

  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div>
        <h2 id={id} className="display text-2xl leading-[1.3]">
          {member.firstName} {member.lastName}
        </h2>
        <p className="text-sm text-muted-foreground">Saison {season}</p>
      </div>
      {registration ? (
        <div className="grid gap-3.5 md:grid-cols-3">
          <Card label="Formule" value={FORMULAS[registration.formula]}>
            <p className="text-sm">Pour en changer, contactez le club.</p>
          </Card>
          <Card
            label="Licence FFB"
            value={registration.licenceNumber ? `N° ${registration.licenceNumber}` : 'Numéro à venir'}
          >
            <Badge done={registration.licenceValidated}>
              {registration.licenceValidated ? 'Validée' : 'En attente'}
            </Badge>
          </Card>
          <Card
            label="Règlement"
            value={registration.amountCents === null ? 'Montant à venir' : formatAmount(registration.amountCents)}
          >
            <Badge done={registration.paidOn !== null}>{registration.paidOn ? 'Reçu' : 'En attente'}</Badge>
            <p className="text-sm">
              {registration.paidOn ? (
                `Virement reçu le ${formatDay(registration.paidOn, { day: 'numeric', month: 'long', year: 'numeric' })}.`
              ) : (
                <>
                  Par virement.{' '}
                  <AppLink href={`${ROUTES.inscription}#etape-reglement`} variant="inline">
                    Trouver le RIB
                  </AppLink>
                </>
              )}
            </p>
          </Card>
        </div>
      ) : (
        <p className="rounded-card border border-border p-5">
          Pas encore d’inscription pour cette saison.{' '}
          <AppLink href={ROUTES.inscription} variant="inline">
            Voir comment s’inscrire
          </AppLink>
        </p>
      )}
    </section>
  )
}
