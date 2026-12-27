import { choosePassword } from './_lib/accounts.js'
import { assertSameOrigin, handle, json } from './_lib/http.js'

/** Choix du mot de passe avec le lien à usage unique fourni par le club. */
export const POST = handle(async (request) => {
  assertSameOrigin(request)
  const body = (await request.json().catch(() => null)) as { token?: unknown; password?: unknown } | null
  const { account, cookie } = await choosePassword(body?.token, body?.password)
  return json({ account }, { headers: { 'Set-Cookie': cookie } })
})
