import { useEffect, useRef, useState, type FormEvent } from 'react'
import { SpaceButton } from '@/components/SpaceButton'
import type { RegistrationInput } from '@/lib/admin-api'
import { FORMULAS } from '@/lib/calendar'
import { toCents, toInput, toRow } from '@/lib/payment-rows'
import { cn } from '@/lib/utils'
import { Field } from '@/sections/admin/fields'
import { PaymentsField } from '@/sections/admin/registrations/PaymentsField'
import { CONTROL } from '@/sections/connexion/fields'
import type { AdminMember, Registration } from '@/types'

const INPUT = cn(CONTROL, 'border-black/50')
const CHECK = 'inline-flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold'
const BOX = 'size-5.5 scheme-light accent-primary'

type RegistrationFormProps = {
  member: AdminMember
  registration: Registration
  pending: boolean
  onSubmit: (input: RegistrationInput) => void
  onCancel: () => void
}

export function RegistrationForm({ member, registration, pending, onSubmit, onCancel }: RegistrationFormProps) {
  const ref = useRef<HTMLFormElement>(null)
  const [amount, setAmount] = useState(() => toInput(registration.amountCents))
  const [payments, setPayments] = useState(() => registration.payments.map(toRow))

  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest' })
    ref.current?.querySelector('input')?.focus({ preventScroll: true })
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    onSubmit({
      season: registration.season,
      licenceNumber: String(form.get('licenceNumber') ?? ''),
      licenceValidated: form.has('licenceValidated'),
      amountCents: amount === '' ? null : toCents(amount),
      payments: payments.map((payment) => ({ amountCents: toCents(payment.amount), paidOn: payment.paidOn })),
    })
  }

  return (
    <form
      ref={ref}
      onSubmit={submit}
      aria-labelledby="dossier-adherent"
      data-theme="cream"
      className="flex scroll-mt-4 flex-col gap-4 rounded-card p-5 xl:w-80 xl:shrink-0"
    >
      <div>
        <h2 id="dossier-adherent" className="display text-2xl leading-[1.3] break-words">
          {member.firstName} {member.lastName}
        </h2>
        <p className="text-sm text-muted-foreground">
          {FORMULAS[registration.formula]}, saison {registration.season}
        </p>
      </div>
      <Field label="Numéro de licence FFB">
        <input
          name="licenceNumber"
          maxLength={40}
          placeholder="Pas encore reçu"
          defaultValue={registration.licenceNumber ?? ''}
          className={INPUT}
        />
      </Field>
      <label className={CHECK}>
        <input
          type="checkbox"
          name="licenceValidated"
          defaultChecked={registration.licenceValidated}
          className={BOX}
        />
        Licence validée
      </label>
      <Field label="Montant de la cotisation (€)">
        <input
          type="number"
          min={0}
          max={10_000}
          step={0.01}
          inputMode="decimal"
          placeholder="À préciser"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          className={INPUT}
        />
      </Field>
      <PaymentsField amountCents={amount === '' ? null : toCents(amount)} rows={payments} onChange={setPayments} />
      <p className="text-sm text-muted-foreground">L’adhérent voit ces informations dans son espace.</p>
      <div className="flex flex-wrap gap-3">
        <SpaceButton type="submit" disabled={pending}>
          Enregistrer
        </SpaceButton>
        <SpaceButton variant="secondary" disabled={pending} onClick={onCancel}>
          Fermer
        </SpaceButton>
      </div>
    </form>
  )
}
