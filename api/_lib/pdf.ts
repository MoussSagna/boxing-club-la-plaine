import type { ClubDocument } from '../../src/types/index.js'
import { HttpError } from './http.js'
import { openFile } from './storage.js'

/** Limite d'une requête sur Vercel : 4,5 Mo, formulaire compris. */
const MAX_SIZE = 4 * 1024 * 1024

export async function readPdf(file: File): Promise<Uint8Array<ArrayBuffer>> {
  if (file.size > MAX_SIZE) throw new HttpError(413, 'Ce PDF dépasse 4 Mo. Réduisez-le puis réessayez.')
  const content = new Uint8Array(await file.arrayBuffer())
  if (new TextDecoder('latin1').decode(content.subarray(0, 5)) !== '%PDF-') {
    throw new HttpError(400, 'Ce fichier n’est pas un PDF.')
  }
  return content
}

export async function pdfResponse(document: ClubDocument | undefined, cacheControl: string) {
  const body = document?.file && (await openFile(document.file.pathname))
  if (!document || !body) throw new HttpError(404, 'Document introuvable.')
  return new Response(body, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${document.id}.pdf"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': cacheControl,
    },
  })
}
