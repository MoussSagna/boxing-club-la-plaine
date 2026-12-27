/** Erreur dont le message est destiné à la personne qui utilise l'espace admin. */
export class HttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export const NO_STORE = { 'Cache-Control': 'private, no-store' }

export function json(body: unknown, init: ResponseInit = {}): Response {
  return Response.json(body, { ...init, headers: { ...NO_STORE, ...init.headers } })
}

type Handler = (request: Request) => Promise<Response>

/** Transforme les erreurs en réponses JSON, sans divulguer les détails techniques. */
export function handle(handler: Handler): Handler {
  return async (request) => {
    try {
      return await handler(request)
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, { status: error.status })
      console.error(error)
      return json({ error: 'Le service ne répond pas. Réessayez dans un instant.' }, { status: 500 })
    }
  }
}

/** Refuse une modification envoyée depuis un autre site (en plus du cookie SameSite=Strict). */
export function assertSameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) {
    throw new HttpError(403, 'Requête refusée.')
  }
}
