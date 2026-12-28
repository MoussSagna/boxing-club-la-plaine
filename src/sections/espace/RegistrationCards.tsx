import type { ReactNode } from 'react'
import { StatusBadge } from '@/components/StatusBadge'
import { AppLink } from '@/components/ui/link'
import { ROUTES } from '@/data/navigation'
import { FORMULAS, formatDay } from '@/lib/calendar'
import { formatAmount, getBalance } from '@/lib/members'
import type { Member, Registration } from '@/types'

function Card({ label, value, children }: { label: string; value: string; children: ReactNode }) {
  return (
    <div data-theme="cream" className="flex flex-col items-start gap-2 rounded-card p-5">
      <h3 className="text-sm font-semibold text-muted-foreground">{label}</h3>
      <p className="text-xl font-semibold break-words">{value}</p>
      {children}
    </div>
  )
}

function PaymentCard({ registration }: { registration: Registration }) {
  const { amountCents, payments } = registration
  const { paid, remaining, settled } = getBalance(registration)
  return (
    <Card label="Règlement" value={amountCents === null ? 'Montant à venir' : formatAmount(amountCents)}>
      <StatusBadge done={settled}>
        {settled ? 'Reçu' : paid > 0 && remaining !== null ? `Reste ${formatAmount(remaining)}` : 'En attente'}
      </StatusBadge>
      {payments.length > 0 && (
        <ul aria-label="Versements reçus" className="text-sm">
          {payments.map((payment, index) => (
            <li key={index}>
              {formatAmount(payment.amountCents)} reçus le{' '}
              {formatDay(payment.paidOn, { day: 'numeric', month: 'long', year: 'numeric' })}
            </li>
          ))}
        </ul>
      )}
      {!settled && (
        <p className="text-sm">
          Par virement.{' '}
          <AppLink href={`${ROUTES.inscription}#etape-reglement`} variant="inline">
            Trouver le RIB
          </AppLink>
        </p>
      )}
    </Card>
  )
}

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
            <StatusBadge done={registration.licenceValidated}>
              {registration.licenceValidated ? 'Validée' : 'En attente'}
            </StatusBadge>
          </Card>
          <PaymentCard registration={registration} />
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
