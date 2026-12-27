import type { ClubDocument } from '@/types'

export class AdminError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/admin/${path}`, init).catch(() => {
    throw new AdminError(0, 'Connexion impossible. Vérifiez votre réseau puis réessayez.')
  })
  const body = (await response.json().catch(() => null)) as (T & { error?: string }) | null
  if (!response.ok || body === null) {
    const fallback =
      response.status === 413
        ? 'Ce PDF dépasse 4 Mo. Réduisez-le puis réessayez.'
        : 'Le service ne répond pas. Réessayez dans un instant.'
    throw new AdminError(response.status, body?.error ?? fallback)
  }
  return body
}

const sendJson = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export const getSession = () => request<{ connected: boolean }>('session')
export const signIn = (password: string) => request('session', sendJson('POST', { password }))
export const signOut = () => request('session', { method: 'DELETE' })

export const getDocuments = () => request<ClubDocument[]>('documents')
export const uploadDocument = (form: FormData) =>
  request<ClubDocument[]>('documents', { method: 'POST', body: form })
export const setHidden = (id: string, hidden: boolean) =>
  request<ClubDocument[]>('documents', sendJson('PATCH', { id, hidden }))
export const deleteDocument = (id: string) =>
  request<ClubDocument[]>(`documents?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
