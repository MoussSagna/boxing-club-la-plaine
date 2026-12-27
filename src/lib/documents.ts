import type { ClubCategory, ClubDocument, SiteCategory } from '@/types'

export const SITE_CATEGORIES: Record<SiteCategory, string> = {
  'bea-ba': 'BEA et BA',
  bea: 'BEA',
  ba: 'BA',
  essai: 'Cours d’essai',
  reglement: 'Règlement',
}

export const CLUB_CATEGORIES: Record<ClubCategory, string> = {
  'vie-associative': 'Vie associative',
  factures: 'Factures',
  assurance: 'Assurance',
  autre: 'Autre',
}

export const getCategoryLabel = ({ category }: ClubDocument) =>
  ({ ...SITE_CATEGORIES, ...CLUB_CATEGORIES })[category]

const toSeason = (year: number) => `${year}-${year + 1}`

/** Une saison commence en juillet : les dossiers se préparent pendant l'été. */
export function getSeasonYear(date = new Date()) {
  return date.getMonth() >= 6 ? date.getFullYear() : date.getFullYear() - 1
}

/** Saisons proposées, de la suivante aux plus anciennes. */
export function getSeasons(past: number, year = getSeasonYear()) {
  return Array.from({ length: past + 2 }, (_, index) => toSeason(year + 1 - index))
}

export const getCurrentSeason = () => toSeason(getSeasonYear())

/**
 * missing : aucun fichier — late : à renouveler — current : à jour pour la saison
 * undated : sans saison — filed : document interne daté, qui n'est pas à renouveler (PV, facture)
 */
export type DocumentStatus = 'missing' | 'late' | 'current' | 'undated' | 'filed'

export function getStatus(document: ClubDocument, season: string): DocumentStatus {
  if (!document.file && !document.href) return 'missing'
  if (document.legacy) return 'late'
  if (!document.season) return 'undated'
  if (document.space === 'club' && document.category !== 'assurance') return 'filed'
  return document.season < season ? 'late' : 'current'
}

export const needsAction = (document: ClubDocument, season: string) =>
  ['missing', 'late'].includes(getStatus(document, season))

/** Comparaison de recherche : sans accents ni majuscules. */
export const normalize = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
