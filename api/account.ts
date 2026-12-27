import { findAccount, signIn, signOut } from './_lib/accounts.js'
import { assertSameOrigin, handle, json } from './_lib/http.js'

/** Compte connecté, ou `null`. */
export const GET = handle(async (request) => {
  const account = await findAccount(request)
  return json({ account: account && { email: account.email } })
})

export const POST = handle(async (request) => {
  assertSameOrigin(request)
  const body = (await request.json().catch(() => null)) as { email?: unknown; password?: unknown } | null
  const { account, cookie } = await signIn(body?.email, body?.password)
  return json({ account }, { headers: { 'Set-Cookie': cookie } })
})

export const DELETE = handle(async (request) => {
  assertSameOrigin(request)
  return json({ account: null }, { headers: { 'Set-Cookie': await signOut(request) } })
})
