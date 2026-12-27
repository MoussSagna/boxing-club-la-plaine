import { readDocuments } from '../_lib/documents.js'
import { handle } from '../_lib/http.js'
import { pdfResponse } from '../_lib/pdf.js'
import { requireSession } from '../_lib/session.js'

/** N'importe quel fichier déposé, internes et masqués compris : connexion obligatoire. */
export const GET = handle(async (request) => {
  requireSession(request)
  const id = new URL(request.url).searchParams.get('id')
  const documents = await readDocuments({ fresh: true })
  return pdfResponse(
    documents.find((item) => item.id === id),
    'private, no-store',
  )
})
