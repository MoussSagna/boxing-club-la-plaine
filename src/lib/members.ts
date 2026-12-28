import type { Formula, Member } from '@/types'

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

/** Actif : licence validée et virement reçu pour la saison. */
export function getMemberStatus(member: Member, season: string): MemberStatus {
  const registration = getRegistration(member, season)
  if (!registration) return 'unregistered'
  return registration.licenceValidated && registration.paidOn ? 'complete' : 'waiting'
}
