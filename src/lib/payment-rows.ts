import type { Payment } from '@/types'

/** Montant tel qu'il est saisi, en euros. */
export const toInput = (cents: number | null) => (cents === null ? '' : String(cents / 100))
export const toCents = (euros: string) => Math.round(Number(euros) * 100)

/** Versement en cours de saisie. */
export type PaymentRow = { key: string; amount: string; paidOn: string }

export const toRow = ({ amountCents, paidOn }: Payment): PaymentRow => ({
  key: crypto.randomUUID(),
  amount: toInput(amountCents),
  paidOn,
})
