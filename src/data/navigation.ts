import type { NavItem } from '@/types'

export const ROUTES = {
  home: '/',
  club: '/club',
  cours: '/cours',
  planning: '/planning',
  coachs: '/coachs',
  actualites: '/actualites',
  inscription: '/inscription',
  contact: '/contact',
  mentionsLegales: '/mentions-legales',
  confidentialite: '/politique-de-confidentialite',
  /** Page interne (développement), absente de la navigation et du sitemap. */
  designSystem: '/design-system',
  /** Connexion des adhérents, non indexée. */
  connexion: '/connexion',
  /** Espace adhérent, sur connexion, non indexé. */
  espace: '/espace',
  espacePlanning: '/espace/planning',
  /** Espace réservé au bureau, absent de la navigation et du sitemap. */
  admin: '/admin',
  adminAdherents: '/admin/adherents',
  adminInscriptions: '/admin/inscriptions',
  adminPlanning: '/admin/planning',
  adminActualites: '/admin/actualites',
  adminDocuments: '/admin/documents',
} as const

/** Navigation principale (header desktop + menu mobile). */
export const MAIN_NAV: NavItem[] = [
  { label: 'Club', href: ROUTES.club },
  { label: 'Cours', href: ROUTES.cours },
  { label: 'Planning', href: ROUTES.planning },
  { label: 'Coachs', href: ROUTES.coachs },
  // « Actualités » est retiré de la navigation pour le moment (demande du client).
  // La route /actualites existe toujours : il suffit de remettre l'entrée ici.
]

/** Liens secondaires (menu mobile + footer). */
export const SECONDARY_NAV: NavItem[] = [{ label: 'Contact', href: ROUTES.contact }]

export const CTA_NAV: NavItem = { label: 'Inscription', href: ROUTES.inscription }

/** Pages juridiques (bas du pied de page). */
export const LEGAL_NAV: NavItem[] = [
  { label: 'Mentions légales', href: ROUTES.mentionsLegales },
  { label: 'Politique de confidentialité', href: ROUTES.confidentialite },
]
