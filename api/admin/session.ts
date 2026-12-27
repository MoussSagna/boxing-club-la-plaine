import { assertSameOrigin, handle, json } from '../_lib/http.js'
import { closeSession, hasSession, openSession } from '../_lib/session.js'

export const GET = handle(async (request) => json({ connected: hasSession(request) }))

export const POST = handle(async (request) => {
  assertSameOrigin(request)
  const body = (await request.json().catch(() => null)) as { password?: unknown } | null
  const cookie = await openSession(body?.password)
  return json({ connected: true }, { headers: { 'Set-Cookie': cookie } })
})

export const DELETE = handle(async (request) => {
  assertSameOrigin(request)
  return json({ connected: false }, { headers: { 'Set-Cookie': closeSession() } })
})
