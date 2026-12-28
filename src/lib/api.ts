export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/${path}`, init).catch(() => {
    throw new ApiError(0, 'Connexion impossible. Vérifiez votre réseau puis réessayez.')
  })
  const body = (await response.json().catch(() => null)) as (T & { error?: string }) | null
  if (!response.ok || body === null) {
    const fallback =
      response.status === 413
        ? 'Ce fichier dépasse 4 Mo. Réduisez-le puis réessayez.'
        : 'Le service ne répond pas. Réessayez dans un instant.'
    throw new ApiError(response.status, body?.error ?? fallback)
  }
  return body
}

export const sendJson = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})
