import { mergeDocuments, toPublicDocuments } from '../src/data/documents.js'
import { readDocuments } from './_lib/documents.js'
import { handle, json } from './_lib/http.js'

/** Liste publique des documents de la page Inscription. Mise en cache une minute par le CDN. */
export const GET = handle(async () => {
  const documents = await readDocuments({ fresh: false })
  return json(toPublicDocuments(mergeDocuments(documents)), {
    headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60' },
  })
})
