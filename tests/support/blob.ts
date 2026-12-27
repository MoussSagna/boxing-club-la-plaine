/** Contenu de l'espace Blob, par chemin. */
export const files = new Map<string, Uint8Array<ArrayBuffer>>()

export class BlobPreconditionFailedError extends Error {}

export async function put(pathname: string, content: string | Blob) {
  files.set(pathname, new Uint8Array(await new Blob([content]).arrayBuffer()))
  return { pathname }
}

export async function get(pathname: string) {
  const content = files.get(pathname)
  return content ? { statusCode: 200, stream: new Blob([content]).stream(), blob: { etag: 'etag' } } : null
}

export async function del(pathname: string) {
  files.delete(pathname)
}
