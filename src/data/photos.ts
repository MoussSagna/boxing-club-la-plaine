import type { ClubPhoto } from '@/types'

/**
 * Déclare une photographie servie en AVIF + JPEG à plusieurs largeurs :
 * `${dir}/${name}-${largeur}.{avif,jpg}`. `height` est celle de la plus grande largeur.
 */
export function responsivePhoto(
  dir: string,
  name: string,
  widths: number[],
  height: number,
  alt: string,
  focalPoint?: ClubPhoto['focalPoint'],
): ClubPhoto {
  const largest = widths.at(-1) ?? 0
  const list = (ext: string) => widths.map((w) => `${dir}/${name}-${w}.${ext} ${w}w`).join(', ')
  return {
    src: `${dir}/${name}-${largest}.jpg`,
    srcSet: list('jpg'),
    sources: [{ type: 'image/avif', srcSet: list('avif') }],
    width: largest,
    height,
    alt,
    focalPoint,
  }
}

const BOXE = '/assets/images/boxe'

/*
 * Photographies de boxe fournies par le club (dossier « photo-de-boxe », originaux dans
 * `sources/photo-de-boxe/`) : boxeurs du club en assaut, en maillot « BC La Plaine ».
 * Utilisées telles quelles ; seuls le format et les dimensions changent.
 * Les personnes ne sont pas nommées : aucune identité n'est confirmée par le club.
 * Crédit visible sur certaines images : « M7S Production ».
 */
export const BOXE_PHOTOS = {
  /** photo 01 — montée sur le ring. */
  ring: responsivePhoto(
    BOXE,
    'boxe-ring',
    [600, 900, 1306],
    2048,
    'Un boxeur du club, maillot et ceinture « BC La Plaine », s’avance vers le ring, entouré de son équipe.',
    { x: 50, y: 45 },
  ),
  /** photo 03 — travail technique aux pattes d'ours. */
  technique: responsivePhoto(
    BOXE,
    'boxe-technique',
    [600, 900, 1268],
    2046,
    'Travail technique aux pattes d’ours : un entraîneur pare les coups d’un boxeur.',
    { x: 50, y: 40 },
  ),
  /** photo 07 — échange en assaut. */
  assaut: responsivePhoto(
    BOXE,
    'boxe-assaut',
    [600, 900, 1366],
    2048,
    'Assaut : deux boxeurs casqués au contact, gants rouge et bleu, devant le public.',
    { x: 50, y: 45 },
  ),
  /** photo 10 — au bord du ring, l'entraîneur et le boxeur. */
  corner: responsivePhoto(
    BOXE,
    'boxe-coin',
    [600, 900, 1366],
    2048,
    'Au bord du ring, un entraîneur se tient près d’un boxeur du club casqué, entouré d’autres boxeurs.',
    { x: 50, y: 40 },
  ),
  /** photo 02 — accolade entre deux boxeurs casqués. */
  hug: responsivePhoto(
    BOXE,
    'boxe-accolade',
    [600, 900, 990],
    2048,
    'Deux boxeurs casqués se donnent l’accolade sur le ring.',
    { x: 50, y: 35 },
  ),
  /** photo 04 — boxeuse en tenue du club, mains bandées. */
  boxer: responsivePhoto(
    BOXE,
    'boxe-boxeuse',
    [600, 900, 1601],
    2048,
    'Une boxeuse en tenue « BC La Plaine », tresses et bandes orange aux mains, vue de dos.',
    { x: 50, y: 40 },
  ),
  /** photo 05 — maillot du club, de dos. */
  jersey: responsivePhoto(
    BOXE,
    'boxe-maillot',
    [600, 900, 1292],
    2048,
    'Un boxeur casqué vu de dos, maillot « De la Plaine » noir et rouge.',
    { x: 50, y: 40 },
  ),
  /** photo 06 — esquive au corps à corps. */
  dodge: responsivePhoto(
    BOXE,
    'boxe-esquive',
    [600, 900, 1366],
    2048,
    'Assaut sur le ring bleu : un boxeur se baisse sous la garde de son adversaire.',
    { x: 50, y: 50 },
  ),
  /** photo 08 — conseil au bord du ring. */
  advice: responsivePhoto(
    BOXE,
    'boxe-conseil',
    [600, 900, 1366],
    2048,
    'Au bord du ring, un homme parle à un boxeur casqué en maillot « BC La Plaine ».',
    { x: 50, y: 45 },
  ),
  /** photo 09 — garde haute en assaut. */
  guard: responsivePhoto(
    BOXE,
    'boxe-garde',
    [600, 900, 1366],
    2048,
    'Assaut : un boxeur en tenue « BC La Plaine » face à la garde haute de son adversaire.',
    { x: 50, y: 35 },
  ),
}
