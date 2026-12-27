import { randomUUID } from 'node:crypto'
import { BASE_DOCUMENTS, mergeDocuments } from '../../src/data/documents.js'
import type { ClubDocument, DocumentSpace } from '../../src/types/index.js'
import { readDocuments, updateDocuments } from '../_lib/documents.js'
import { assertSameOrigin, handle, HttpError, json } from '../_lib/http.js'
import { readPdf } from '../_lib/pdf.js'
import { requireSession } from '../_lib/session.js'
import { deleteFile, saveFile } from '../_lib/storage.js'

/** Catégories ouvertes à l'ajout. L'essai et le RIB ont un emplacement unique, déjà créé. */
const CATEGORIES: Record<DocumentSpace, ClubDocument['category'][]> = {
  site: ['bea-ba', 'bea', 'ba'],
  club: ['vie-associative', 'factures', 'assurance', 'autre'],
}

const list = (stored: ClubDocument[]) => json(mergeDocuments(stored))

function find(stored: ClubDocument[], id: unknown): ClubDocument {
  const document = mergeDocuments(stored).find((item) => item.id === id)
  if (!document) throw new HttpError(404, 'Ce document n’existe plus. Rechargez la page.')
  return document
}

const replace = (stored: ClubDocument[], document: ClubDocument) =>
  stored.some(({ id }) => id === document.id)
    ? stored.map((item) => (item.id === document.id ? document : item))
    : [...stored, document]

function readSeason(value: unknown): string | null {
  if (value === '' || value === null) return null
  const match = typeof value === 'string' ? /^(\d{4})-(\d{4})$/.exec(value) : null
  if (!match || Number(match[2]) !== Number(match[1]) + 1) throw new HttpError(400, 'Saison invalide.')
  return match[0]
}

/** Nouveau document : rien n'est encore stocké, le fichier sera ajouté ensuite. */
function createDocument(form: FormData): ClubDocument {
  const title = String(form.get('title') ?? '').trim()
  if (!title || title.length > 80) throw new HttpError(400, 'Donnez un nom au document (80 caractères maximum).')
  const space: DocumentSpace = form.get('space') === 'club' ? 'club' : 'site'
  const category = CATEGORIES[space].find((item) => item === form.get('category'))
  if (!category) throw new HttpError(400, 'Catégorie invalide.')
  const slug = title
    .normalize('NFD')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  const id = `${slug || 'document'}-${randomUUID().slice(0, 8)}`
  return { id, title, space, category, season: null, href: null, file: null, hidden: false }
}

export const GET = handle(async (request) => {
  requireSession(request)
  return list(await readDocuments({ fresh: true }))
})

/** Dépose un PDF : nouvelle version d'un document (`id`), ou nouveau document. */
export const POST = handle(async (request) => {
  assertSameOrigin(request)
  requireSession(request)
  const form = await request.formData().catch(() => {
    throw new HttpError(400, 'Envoi incomplet. Réessayez.')
  })
  const file = form.get('file')
  if (!(file instanceof File) || file.size === 0) throw new HttpError(400, 'Choisissez un fichier PDF.')

  const season = readSeason(form.get('season'))
  const content = await readPdf(file)
  const id = form.get('id')
  const created = id === null ? createDocument(form) : null
  const target = created ?? find(await readDocuments({ fresh: true }), id)

  const pathname = await saveFile(target.id, content)
  let previous: string | undefined
  let stored: ClubDocument[]
  try {
    stored = await updateDocuments((documents) => {
      const current = created ?? find(documents, target.id)
      previous = current.file?.pathname
      return replace(documents, {
        ...current,
        season,
        legacy: false,
        file: {
          pathname,
          name: file.name.slice(0, 200),
          size: file.size,
          uploadedAt: new Date().toISOString(),
        },
      })
    })
  } catch (error) {
    await deleteFile(pathname)
    throw error
  }
  if (previous) await deleteFile(previous)
  return list(stored)
})

/** Masque un document du site, ou le publie de nouveau. */
export const PATCH = handle(async (request) => {
  assertSameOrigin(request)
  requireSession(request)
  const body = (await request.json().catch(() => null)) as { id?: unknown; hidden?: unknown } | null
  const hidden = body?.hidden
  if (typeof hidden !== 'boolean') throw new HttpError(400, 'Requête invalide.')
  return list(
    await updateDocuments((documents) => {
      const document = find(documents, body?.id)
      if (document.space !== 'site') throw new HttpError(400, 'Ce document n’est pas sur le site.')
      return replace(documents, { ...document, hidden })
    }),
  )
})

/** Supprime un document ajouté par le bureau. Ceux de la liste de départ peuvent être masqués. */
export const DELETE = handle(async (request) => {
  assertSameOrigin(request)
  requireSession(request)
  const id = new URL(request.url).searchParams.get('id')
  if (BASE_DOCUMENTS.some((item) => item.id === id)) {
    throw new HttpError(400, 'Ce document fait partie du site : masquez-le plutôt.')
  }
  let pathname: string | undefined
  const stored = await updateDocuments((documents) => {
    pathname = find(documents, id).file?.pathname
    return documents.filter((item) => item.id !== id)
  })
  if (pathname) await deleteFile(pathname)
  return list(stored)
})
