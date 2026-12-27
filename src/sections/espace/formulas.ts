import { getCurrentSeason } from '@/lib/documents'
import type { Formula, Member } from '@/types'

/** Inscription de cette personne pour la saison en cours. */
export const getRegistration = (member: Member, season = getCurrentSeason()) =>
  member.registrations.find((item) => item.season === season)

/** Formules suivies cette saison par les personnes du compte. */
export const getFormulas = (members: Member[]): Formula[] =>
  members.flatMap((member) => getRegistration(member)?.formula ?? [])
