import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { BlobPreconditionFailedError, del, get, put } from '@vercel/blob'
import type { ClubDocument } from '../../src/types/index.js'
import { HttpError } from './http.js'

/*
 * Stockage des fichiers : un espace Vercel Blob PRIVÉ.
 *   index.json              → la liste des documents, tant qu'aucune base n'est configurée (voir documents.ts) ;
 *   documents/<id>/<x>.pdf  → les fichiers, sous un nom unique à chaque dépôt ;
 *   posts/<id>/<x>.jpg      → les photos des actualités ;
 *   dev/…                   → les fichiers déposés depuis un aperçu Vercel.
 * Rien n'est lisible sans passer par les fonctions de `api/`.
 *
 * En développement (`npm run dev`), les mêmes données vont dans le dossier local `.data/`.
 */

const INDEX = 'index.json'
const LOCAL = join(process.cwd(), '.data')
const ATTEMPTS = 4

/**
 * L'espace Blob est commun à la production et aux aperçus Vercel. Un aperçu range ses fichiers dans
 * `dev/`, et ne modifie jamais ceux de la production : sans base à lui, il ne peut rien enregistrer.
 */
const isPreview = () => Boolean(process.env.VERCEL) && process.env.VERCEL_ENV !== 'production'

const isLocal = () => process.env.BCP_LOCAL_STORAGE === '1' && !process.env.VERCEL

/**
 * Identifiants de l'espace Blob. Le préfixe `BCLP` a été choisi en reliant l'espace au projet dans
 * Vercel ; `BLOB` est le préfixe par défaut.
 */
function getStore(): { storeId: string } | { token: string } {
  const storeId = process.env.BCLP_STORE_ID || process.env.BLOB_STORE_ID
  if (storeId) return { storeId }
  const token = process.env.BCLP_READ_WRITE_TOKEN || process.env.BLOB_READ_WRITE_TOKEN
  if (token) return { token }
  throw new HttpError(
    503,
    'Le stockage n’est pas configuré : créez un espace Blob privé dans Vercel et reliez-le au projet.',
  )
}

type Index = { documents: ClubDocument[]; etag?: string }

async function readLocal(pathname: string) {
  try {
    return await readFile(join(LOCAL, pathname))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
}

async function writeLocal(pathname: string, content: string | Uint8Array) {
  const path = join(LOCAL, pathname)
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, content)
}

/** `fresh` : lit la dernière version enregistrée, sans passer par le cache. */
export async function readIndex({ fresh }: { fresh: boolean }): Promise<Index> {
  if (isLocal()) {
    const content = await readLocal(INDEX)
    return { documents: content ? JSON.parse(content.toString()) : [] }
  }
  const result = await get(INDEX, { ...getStore(), access: 'private', useCache: !fresh })
  if (result?.statusCode !== 200) return { documents: [] }
  const documents = (await new Response(result.stream).json()) as ClubDocument[]
  return { documents, etag: result.blob.etag }
}

/**
 * Modifie la liste. Si une autre personne a enregistré entre-temps, l'écriture est refusée par
 * le stockage : on relit la liste et on rejoue la modification, pour ne rien écraser.
 */
export async function updateIndex(change: (documents: ClubDocument[]) => ClubDocument[]) {
  if (isPreview()) {
    throw new HttpError(503, 'Cet aperçu n’a pas de base de données : définissez DATABASE_URL dans Vercel (Preview).')
  }
  for (let attempt = 1; ; attempt++) {
    const { documents, etag } = await readIndex({ fresh: true })
    const next = change(documents)
    const content = JSON.stringify(next)
    if (isLocal()) {
      await writeLocal(INDEX, content)
      return next
    }
    try {
      await put(INDEX, content, {
        ...getStore(),
        access: 'private',
        contentType: 'application/json',
        cacheControlMaxAge: 60,
        ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
      })
      return next
    } catch (error) {
      const retry = !etag || error instanceof BlobPreconditionFailedError
      if (!retry || attempt === ATTEMPTS) throw error
    }
  }
}

const KINDS = {
  document: { folder: 'documents', extension: 'pdf', contentType: 'application/pdf' },
  photo: { folder: 'posts', extension: 'jpg', contentType: 'image/jpeg' },
}

export async function saveFile(
  id: string,
  content: Uint8Array<ArrayBuffer>,
  kind: keyof typeof KINDS = 'document',
): Promise<string> {
  const { folder, extension, contentType } = KINDS[kind]
  const pathname = `${isPreview() ? 'dev/' : ''}${folder}/${id}/${randomUUID()}.${extension}`
  if (isLocal()) {
    await writeLocal(pathname, content)
  } else {
    await put(pathname, new Blob([content]), {
      ...getStore(),
      access: 'private',
      contentType,
    })
  }
  return pathname
}

export async function openFile(pathname: string): Promise<BodyInit | null> {
  if (isLocal()) {
    const content = await readLocal(pathname)
    return content && new Uint8Array(content)
  }
  const result = await get(pathname, { ...getStore(), access: 'private' })
  return result?.statusCode === 200 ? result.stream : null
}

/** Le document pointe déjà ailleurs : un échec ici laisse un fichier orphelin, sans autre effet. */
export async function deleteFile(pathname: string) {
  if (isPreview() && !pathname.startsWith('dev/')) return
  try {
    if (isLocal()) await rm(join(LOCAL, pathname), { force: true })
    else await del(pathname, getStore())
  } catch (error) {
    console.error('Fichier non supprimé :', pathname, error)
  }
}
