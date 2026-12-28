import { readDocuments } from './_lib/documents.js'
import { handle } from './_lib/http.js'
import { pdfResponse } from './_lib/pdf.js'

/**
 * PDF public, servi sous /documents/<id>.pdf (voir vercel.json).
 * Un document interne ou masqué répond 404, même à une personne connectée.
 */
export const GET = handle(async (request) => {
  const url = new URL(request.url)
  // Selon la réécriture, l'identifiant arrive en paramètre ou reste dans le chemin.
  const id = url.searchParams.get('id') ?? /^\/documents\/([^/]+)\.pdf$/.exec(url.pathname)?.[1]
  const documents = await readDocuments({ fresh: false })
  const document = documents.find((item) => item.id === id && item.space === 'site' && !item.hidden)
  return pdfResponse(document, 'public, max-age=0, s-maxage=60')
})
