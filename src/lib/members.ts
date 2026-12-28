import type { Formula, Member, Registration } from '@/types'

export type MemberStatus = 'complete' | 'waiting' | 'unregistered'

export const MEMBER_STATUS: Record<MemberStatus, string> = {
  complete: 'Actif',
  waiting: 'En attente',
  unregistered: 'Non inscrit',
}

export const getRegistration = (member: Member, season: string) =>
  member.registrations.find((registration) => registration.season === season)

/** Formules suivies cette saison par ces personnes. */
export const getFormulas = (members: Member[], season: string): Formula[] =>
  members.flatMap((member) => getRegistration(member, season)?.formula ?? [])

/** Montant en euros, sans centimes quand il est rond. */
export const formatAmount = (cents: number) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100)

/** Total versé, et reste à payer (`null` tant que le montant de la cotisation est inconnu). */
export function getBalance({ amountCents, payments }: Pick<Registration, 'amountCents' | 'payments'>) {
  const paid = payments.reduce((sum, payment) => sum + payment.amountCents, 0)
  const remaining = amountCents === null ? null : amountCents - paid
  return { paid, remaining, settled: remaining !== null && remaining <= 0 }
}

/** Actif : licence validée et cotisation entièrement réglée pour la saison. */
export function getMemberStatus(member: Member, season: string): MemberStatus {
  const registration = getRegistration(member, season)
  if (!registration) return 'unregistered'
  return registration.licenceValidated && getBalance(registration).settled ? 'complete' : 'waiting'
}
