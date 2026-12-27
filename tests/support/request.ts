import { POST as signInAdmin } from '../../api/admin/session'

const SITE = 'https://club.test'

type Handler = (request: Request) => Promise<Response>
type Options = {
  method?: string
  cookie?: string
  /** Objet envoyé en JSON, ou formulaire. */
  body?: unknown
  /** Page d'où part la requête. Par défaut, le site lui-même. */
  origin?: string
}

/** Appelle une fonction de `api/` comme le ferait le navigateur. */
export async function call(
  handler: Handler,
  path: string,
  { method = 'GET', cookie, body, origin = SITE }: Options = {},
) {
  const isForm = body instanceof FormData
  const response = await handler(
    new Request(`${SITE}/api/${path}`, {
      method,
      headers: {
        host: new URL(SITE).host,
        ...(method !== 'GET' && { origin }),
        ...(cookie && { cookie }),
        ...(body !== undefined && !isForm && { 'content-type': 'application/json' }),
      },
      body: isForm ? body : body === undefined ? undefined : JSON.stringify(body),
    }),
  )
  const isJson = response.headers.get('content-type')?.includes('json')
  return {
    status: response.status,
    headers: response.headers,
    /** Cookie à renvoyer ensuite, comme le navigateur. */
    cookie: response.headers.get('set-cookie')?.split(';')[0] ?? '',
    // Chaque test vérifie lui-même ce qu'il lit.
    // oxlint-disable-next-line typescript/no-explicit-any
    data: (isJson ? await response.json() : await response.text()) as any,
  }
}

export async function openAdminSession() {
  const { cookie } = await call(signInAdmin, 'admin/session', {
    method: 'POST',
    body: { password: process.env.ADMIN_PASSWORD },
  })
  return cookie
}
