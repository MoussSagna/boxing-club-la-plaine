import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto'
import type { Account } from '../../src/types/index.js'
import { getPool, hasDatabase, transaction } from './db.js'
import { HttpError } from './http.js'

/*
 * Comptes des adhérents : e-mail et mot de passe, connexions gardées dans la base.
 * Le compte est créé par le club ; la personne choisit son mot de passe avec un lien à usage unique.
 */

const COOKIE = 'bcp-compte'
const SESSION_DAYS = 30
const LINK_DAYS = 14
const MAX_ATTEMPTS = 10
const ATTEMPTS_WINDOW = '15 minutes'
const MIN_PASSWORD = 10
const MAX_PASSWORD = 200

const digest = (value: string) => createHash('sha256').update(value).digest('hex')
const createToken = () => randomBytes(32).toString('base64url')

const SCRYPT: ScryptOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, 32, SCRYPT, (error, key) => (error ? reject(error) : resolve(key)))
  })

async function hashPassword(password: string) {
  const salt = randomBytes(16)
  return `${salt.toString('base64url')}.${(await derive(password, salt)).toString('base64url')}`
}

/** Sans mot de passe enregistré, le calcul a lieu quand même : la durée ne dit pas si le compte existe. */
async function checkPassword(password: string, stored: string | null | undefined) {
  const [salt = '', hash = ''] = stored?.split('.') ?? []
  const expected = Buffer.from(hash, 'base64url')
  const actual = await derive(password, Buffer.from(salt, 'base64url'))
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

export function requireDatabase() {
  if (!hasDatabase()) {
    throw new HttpError(503, 'Les comptes ne sont pas configurés : définissez DATABASE_URL dans Vercel.')
  }
}

function cookie(value: string, maxAge: number) {
  // Sans HTTPS (développement local), certains navigateurs refusent un cookie `Secure`.
  const secure = process.env.VERCEL ? '; Secure' : ''
  return `${COOKIE}=${value}; Path=/api; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${secure}`
}

function readToken(request: Request) {
  return (request.headers.get('cookie') ?? '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1)
}

/** Renvoie le cookie de la nouvelle connexion. */
async function openSession(db: Pick<ReturnType<typeof getPool>, 'query'>, accountId: string) {
  const token = createToken()
  await db.query('delete from sessions where expires_at < now()')
  await db.query(
    'insert into sessions (token_hash, account_id, expires_at) values ($1, $2, now() + make_interval(days => $3))',
    [digest(token), accountId, SESSION_DAYS],
  )
  return cookie(token, SESSION_DAYS * 24 * 60 * 60)
}

/** Compte le nouvel essai avant de vérifier le mot de passe : des essais simultanés comptent tous. */
async function countAttempt(emailHash: string) {
  await getPool().query(`delete from login_attempts where started_at < now() - interval '${ATTEMPTS_WINDOW}'`)
  const { rows } = await getPool().query<{ attempts: number }>(
    `insert into login_attempts (email_hash) values ($1)
     on conflict (email_hash) do update set attempts = login_attempts.attempts + 1
     returning attempts`,
    [emailHash],
  )
  if ((rows[0]?.attempts ?? 0) > MAX_ATTEMPTS) {
    throw new HttpError(429, 'Trop d’essais. Réessayez dans un quart d’heure.')
  }
}

export async function signIn(email: unknown, password: unknown): Promise<{ account: Account; cookie: string }> {
  requireDatabase()
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    throw new HttpError(400, 'Indiquez votre adresse e-mail et votre mot de passe.')
  }
  const address = email.trim().toLowerCase()
  const emailHash = digest(address)
  await countAttempt(emailHash)

  const { rows } = await getPool().query<{ id: string; email: string; password_hash: string | null }>(
    'select id, email, password_hash from accounts where email = $1',
    [address],
  )
  const found = rows[0]
  const valid = password.length <= MAX_PASSWORD && (await checkPassword(password, found?.password_hash))
  if (!found || !valid) throw new HttpError(401, 'Adresse e-mail ou mot de passe incorrect.')

  await getPool().query('delete from login_attempts where email_hash = $1', [emailHash])
  return { account: { email: found.email }, cookie: await openSession(getPool(), found.id) }
}

type StoredAccount = Account & { id: string }

export async function findAccount(request: Request): Promise<StoredAccount | null> {
  const token = readToken(request)
  if (!token || !hasDatabase()) return null
  const { rows } = await getPool().query<StoredAccount>(
    `select accounts.id, accounts.email from sessions join accounts on accounts.id = sessions.account_id
     where sessions.token_hash = $1 and sessions.expires_at > now()`,
    [digest(token)],
  )
  return rows[0] ?? null
}

export async function requireAccount(request: Request): Promise<StoredAccount> {
  const account = await findAccount(request)
  if (!account) throw new HttpError(401, 'Votre session a expiré. Reconnectez-vous.')
  return account
}

/** Ferme la connexion dans la base, et renvoie le cookie vide. */
export async function signOut(request: Request) {
  const token = readToken(request)
  if (token && hasDatabase()) {
    await getPool().query('delete from sessions where token_hash = $1', [digest(token)])
  }
  return cookie('', 0)
}

/** Crée le lien à usage unique d'un compte, à la place du précédent, et renvoie son jeton. */
export async function createAccessLink(db: Pick<ReturnType<typeof getPool>, 'query'>, accountId: string) {
  const token = createToken()
  await db.query(
    `insert into access_links (account_id, token_hash, expires_at)
     values ($1, $2, now() + make_interval(days => $3))
     on conflict (account_id) do update set token_hash = excluded.token_hash, expires_at = excluded.expires_at`,
    [accountId, digest(token), LINK_DAYS],
  )
  return token
}

/** Enregistre le mot de passe choisi avec le lien reçu, déconnecte les autres appareils et connecte celui-ci. */
export async function choosePassword(token: unknown, password: unknown): Promise<{ account: Account; cookie: string }> {
  requireDatabase()
  if (typeof token !== 'string' || typeof password !== 'string') throw new HttpError(400, 'Requête invalide.')
  if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
    throw new HttpError(400, `Choisissez un mot de passe de ${MIN_PASSWORD} caractères minimum.`)
  }
  return transaction(async (db) => {
    const { rows } = await db.query<{ account_id: string }>(
      'delete from access_links where token_hash = $1 and expires_at > now() returning account_id',
      [digest(token)],
    )
    const accountId = rows[0]?.account_id
    if (!accountId) {
      throw new HttpError(410, 'Ce lien a expiré ou a déjà servi. Demandez-en un nouveau au club.')
    }
    const updated = await db.query<Account>(
      'update accounts set password_hash = $2 where id = $1 returning email',
      [accountId, await hashPassword(password)],
    )
    const { email } = updated.rows[0]!
    await db.query('delete from sessions where account_id = $1', [accountId])
    await db.query('delete from login_attempts where email_hash = $1', [digest(email)])
    return { account: { email }, cookie: await openSession(db, accountId) }
  })
}
