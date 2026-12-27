import type { ClubDocument, PublicDocument, SiteCategory } from '../types/index.js'

/*
 * Documents du club — liste de départ, partagée par le site et par les fonctions `api/`.
 *
 * Imports relatifs avec extension, sans alias `@/` : ce fichier est aussi exécuté par Vercel,
 * hors de Vite.
 *
 * Les fichiers de `public/assets/documents/` servent de secours : ils s'affichent tant que le
 * bureau n'a pas déposé de nouvelle version depuis /admin, ou si le stockage ne répond pas.
 */

const FILES = '/assets/documents'

const siteDocument = (
  document: Pick<ClubDocument, 'id' | 'title' | 'season' | 'href' | 'legacy'> & {
    category: SiteCategory
  },
): ClubDocument => ({ space: 'site', file: null, hidden: false, ...document })

/** Emplacements uniques de la page Inscription (un bouton chacun, pas une liste). */
export const TRIAL_FORM_ID = 'demande-cours-essai'
export const RIB_ID = 'rib'

export const BASE_DOCUMENTS: ClubDocument[] = [
  siteDocument({
    id: 'reglement-interieur',
    title: 'Règlement intérieur',
    category: 'bea-ba',
    // Le fichier fourni par le club est celui de la saison 2025-2026.
    season: '2025-2026',
    href: `${FILES}/reglement-interieur.pdf`,
  }),
  siteDocument({
    id: 'charte-ethique',
    title: 'Charte éthique',
    category: 'bea-ba',
    season: null,
    href: `${FILES}/charte-ethique-et-deontologique.pdf`,
  }),
  siteDocument({
    id: 'demande-de-licence',
    title: 'Demande de licence',
    category: 'bea-ba',
    season: null,
    href: `${FILES}/demande-de-licence-bea-ba.pdf`,
  }),
  siteDocument({
    id: 'certificat-medical-bea',
    title: 'Certificat médical',
    category: 'bea',
    season: '2026-2027',
    href: `${FILES}/certificat-medical-bea-2026-2027.pdf`,
  }),
  siteDocument({
    id: 'certificat-medical-ba',
    title: 'Certificat médical',
    category: 'ba',
    season: '2026-2027',
    href: `${FILES}/certificat-medical-ba-2026-2027.pdf`,
  }),
  siteDocument({
    id: 'certificat-ophtalmologique-ba',
    title: 'Certificat ophtalmologique',
    category: 'ba',
    season: '2026-2027',
    href: `${FILES}/certificat-ophtalmologique-ba-2026-2027.pdf`,
  }),
  siteDocument({
    // Le fichier fourni cite des encadrants qui ne sont plus à jour : il n'est pas publié.
    id: 'engagement-amateur',
    title: 'Engagement amateur',
    category: 'ba',
    season: null,
    href: null,
  }),
  siteDocument({
    id: TRIAL_FORM_ID,
    title: 'Demande de cours d’essai',
    category: 'essai',
    season: null,
    href: `${FILES}/demande-cours-essai.pdf`,
  }),
  siteDocument({
    // PDF officiel hébergé sur le site actuel du club : à déposer depuis /admin.
    id: RIB_ID,
    title: 'RIB du club',
    category: 'reglement',
    season: null,
    href: 'https://www.boxingclubdelaplaine.com/_files/ugd/87ea0d_756db576521546bfa2bec29253fa37a0.pdf',
    legacy: true,
  }),
]

/** Liste de départ, avec les documents modifiés à leur place et les ajouts à la suite. */
export function mergeDocuments(stored: ClubDocument[]): ClubDocument[] {
  const byId = new Map(stored.map((document) => [document.id, document]))
  const base = BASE_DOCUMENTS.map((document) => byId.get(document.id) ?? document)
  const baseIds = new Set(BASE_DOCUMENTS.map(({ id }) => id))
  return [...base, ...stored.filter(({ id }) => !baseIds.has(id))]
}

/** Vue publique : ni documents internes, ni documents masqués, ni chemins de stockage. */
export function toPublicDocuments(documents: ClubDocument[]): PublicDocument[] {
  return documents
    .filter(({ space, hidden }) => space === 'site' && !hidden)
    .map(({ id, title, category, href, file }) => ({
      id,
      title,
      category: category as SiteCategory,
      href: file ? `/documents/${id}.pdf` : href,
    }))
}
