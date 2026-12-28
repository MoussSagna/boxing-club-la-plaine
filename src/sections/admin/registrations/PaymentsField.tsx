import { useRef } from 'react'
import { SpaceButton } from '@/components/SpaceButton'
import { getClubNow } from '@/lib/calendar'
import { formatAmount, getBalance } from '@/lib/members'
import { toCents, toInput, type PaymentRow } from '@/lib/payment-rows'
import { cn } from '@/lib/utils'
import { Field } from '@/sections/admin/fields'
import { CONTROL } from '@/sections/connexion/fields'

const INPUT = cn(CONTROL, 'border-black/50')

type PaymentsFieldProps = {
  /** `null` : cotisation pas encore indiquée. */
  amountCents: number | null
  rows: PaymentRow[]
  onChange: (rows: PaymentRow[]) => void
}

/** Versements reçus, déduits de la cotisation au fil de la saisie. */
export function PaymentsField({ amountCents, rows, onChange }: PaymentsFieldProps) {
  const ref = useRef<HTMLFieldSetElement>(null)
  const { day: today } = getClubNow()
  const { paid, remaining } = getBalance({
    amountCents,
    payments: rows.map(({ amount, paidOn }) => ({ amountCents: toCents(amount), paidOn })),
  })

  const edit = (key: string, change: Partial<PaymentRow>) =>
    onChange(rows.map((row) => (row.key === key ? { ...row, ...change } : row)))

  function add() {
    // Le reste à payer est proposé : il suffit de le corriger pour un versement partiel.
    const amount = remaining !== null && remaining > 0 ? toInput(remaining) : ''
    onChange([...rows, { key: crypto.randomUUID(), amount, paidOn: today }])
  }

  function remove(key: string) {
    onChange(rows.filter((row) => row.key !== key))
    ref.current?.focus()
  }

  return (
    <fieldset ref={ref} tabIndex={-1} className="flex min-w-0 flex-col gap-3 outline-none">
      <legend className="mb-2 text-base font-semibold">Versements reçus</legend>
      {rows.map(({ key, amount, paidOn }, index) => (
        <div
          key={key}
          role="group"
          aria-label={`Versement ${index + 1}`}
          className="flex flex-col gap-2 border-b border-border pb-3"
        >
          <div className="grid grid-cols-[2fr_3fr] gap-2">
            <Field label="Versé (€)">
              <input
                type="number"
                required
                min={0.01}
                max={10_000}
                step={0.01}
                inputMode="decimal"
                value={amount}
                onChange={(event) => edit(key, { amount: event.target.value })}
                className={INPUT}
              />
            </Field>
            <Field label="Reçu le">
              <input
                type="date"
                required
                max={today}
                value={paidOn}
                onChange={(event) => edit(key, { paidOn: event.target.value })}
                className={INPUT}
              />
            </Field>
          </div>
          <button
            type="button"
            onClick={() => remove(key)}
            className="min-h-11 cursor-pointer self-start text-sm font-semibold underline underline-offset-4"
          >
            Retirer <span className="sr-only">le versement {index + 1}</span>
          </button>
        </div>
      ))}
      <SpaceButton variant="secondary" onClick={add} className="self-start">
        Ajouter un versement
      </SpaceButton>
      <p role="status" className="font-semibold">
        {remaining === null
          ? `Déjà versé : ${formatAmount(paid)}. Indiquez la cotisation pour calculer le reste.`
          : remaining < 0
            ? `Les versements dépassent la cotisation de ${formatAmount(-remaining)}.`
            : `Déjà versé : ${formatAmount(paid)}. Reste à payer : ${formatAmount(remaining)}.`}
      </p>
    </fieldset>
  )
}
