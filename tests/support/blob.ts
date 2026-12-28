type Options = { ifMatch?: string; allowOverwrite?: boolean }

/** Contenu de l'espace Blob, par chemin. */
export const files = new Map<string, Uint8Array<ArrayBuffer>>()

// Chaque écriture change le contenu, donc sa marque.
const getTag = (pathname: string) => {
  const content = files.get(pathname)
  return content && Buffer.from(content).toString('base64')
}

export class BlobPreconditionFailedError extends Error {}

export async function put(pathname: string, content: string | Blob, { ifMatch, allowOverwrite }: Options = {}) {
  // `Response` lit aussi bien un texte qu'un Blob de Node. Ensuite, vérifier et écrire se font d'un trait.
  const bytes = new Uint8Array(await new Response(content).arrayBuffer())
  if (ifMatch && ifMatch !== getTag(pathname)) throw new BlobPreconditionFailedError('modifié entre-temps')
  if (allowOverwrite === false && files.has(pathname)) throw new Error('existe déjà')
  files.set(pathname, bytes)
  return { pathname }
}

export async function get(pathname: string) {
  const content = files.get(pathname)
  return content ? { statusCode: 200, stream: new Response(content).body, blob: { etag: getTag(pathname) } } : null
}

export async function del(pathname: string) {
  files.delete(pathname)
}
