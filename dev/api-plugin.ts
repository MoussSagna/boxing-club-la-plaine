import { Readable } from 'node:stream'
import type { ReadableStream as NodeReadableStream } from 'node:stream/web'
import { loadEnv, type Plugin } from 'vite'

type Handler = (request: Request) => Promise<Response>

const ROUTES = [
  '/api/documents',
  '/api/document',
  '/api/account',
  '/api/password',
  '/api/space',
  '/api/posts',
  '/api/admin/session',
  '/api/admin/documents',
  '/api/admin/file',
  '/api/admin/members',
  '/api/admin/planning',
  '/api/admin/posts',
]

/**
 * Développement seulement : sert les fonctions de `api/` avec `npm run dev`, comme Vercel en
 * production. Les fichiers déposés vont dans `.data/` (ignoré par Git).
 * Avec DATABASE_URL dans `.env.local`, la liste des documents va dans cette base.
 * Mot de passe local : `ADMIN_PASSWORD` s'il est défini, sinon `boxe-en-local`.
 */
export function devApi(): Plugin {
  return {
    name: 'bcp-dev-api',
    apply: 'serve',
    configureServer(server) {
      process.env.BCP_LOCAL_STORAGE = '1'
      for (const [name, value] of Object.entries(loadEnv(server.config.mode, server.config.envDir || process.cwd(), ['DATABASE_URL', 'ADMIN_PASSWORD']))) {
        process.env[name] ??= value
      }
      process.env.ADMIN_PASSWORD ??= 'boxe-en-local'

      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', `http://${req.headers.host}`)
        const pdf = /^\/documents\/([^/]+)\.pdf$/.exec(url.pathname)
        if (pdf) {
          url.pathname = '/api/document'
          url.searchParams.set('id', pdf[1])
        }
        if (!ROUTES.includes(url.pathname)) return next()

        try {
          const module = await server.ssrLoadModule(`${url.pathname}.ts`)
          const handler = module[req.method ?? 'GET'] as Handler | undefined
          const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
          const response = handler
            ? await handler(
                new Request(url, {
                  method: req.method,
                  headers: Object.entries(req.headers).map(([key, value]) => [key, String(value)]),
                  ...(hasBody && { body: Readable.toWeb(req) as ReadableStream, duplex: 'half' }),
                } as RequestInit),
              )
            : new Response(null, { status: 405 })
          res.writeHead(response.status, Object.fromEntries(response.headers))
          if (response.body) Readable.fromWeb(response.body as NodeReadableStream).pipe(res)
          else res.end()
        } catch (error) {
          next(error)
        }
      })
    },
  }
}
