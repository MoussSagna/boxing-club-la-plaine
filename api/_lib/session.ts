import { createHmac, scryptSync, timingSafeEqual } from 'node:crypto'
import { HttpError } from './http.js'

/*
 * Connexion du bureau : un mot de passe partagé (variable d'environnement ADMIN_PASSWORD)
 * et un cookie signé. La clé de signature est dérivée du mot de passe : le changer
 * déconnecte tout le monde.
 */

const COOKIE = 'bcp-admin'
const DURATION = 60 * 60 * 24 * 7
const MIN_LENGTH = 12

const derive = (password: string, salt: string) => scryptSync(password, `bcp-${salt}`, 32)

let cached: { password: string; signing: Buffer; login: Buffer } | undefined

function getKeys() {
  const password = process.env.ADMIN_PASSWORD ?? ''
  if (password.length < MIN_LENGTH) {
    throw new HttpError(
      503,
      `L’espace admin n’est pas configuré : définissez ADMIN_PASSWORD (${MIN_LENGTH} caractères minimum) dans Vercel.`,
    )
  }
  if (cached?.password !== password) {
    cached = { password, signing: derive(password, 'signing'), login: derive(password, 'login') }
  }
  return cached
}

const sign = (value: string) =>
  createHmac('sha256', getKeys().signing).update(value).digest('base64url')

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

function cookie(value: string, maxAge: number) {
  // Sans HTTPS (développement local), certains navigateurs refusent un cookie `Secure`.
  const secure = process.env.VERCEL ? '; Secure' : ''
  return `${COOKIE}=${value}; Path=/api/admin; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${secure}`
}

export async function openSession(password: unknown): Promise<string> {
  const { login } = getKeys()
  const valid =
    typeof password === 'string' &&
    password.length <= 200 &&
    timingSafeEqual(derive(password, 'login'), login)

  if (!valid) {
    // Ralentit les essais successifs.
    await new Promise((resolve) => setTimeout(resolve, 1000))
    throw new HttpError(401, 'Mot de passe incorrect.')
  }
  const expires = String(Math.floor(Date.now() / 1000) + DURATION)
  return cookie(`${expires}.${sign(expires)}`, DURATION)
}

export const closeSession = () => cookie('', 0)

export function hasSession(request: Request): boolean {
  const value = (request.headers.get('cookie') ?? '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1)
  const [expires = '', signature = ''] = value?.split('.') ?? []
  return safeEqual(signature, sign(expires)) && Number(expires) > Date.now() / 1000
}

export function requireSession(request: Request) {
  if (!hasSession(request)) throw new HttpError(401, 'Votre session a expiré. Reconnectez-vous.')
}
