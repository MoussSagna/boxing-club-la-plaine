import { hasDatabase } from './_lib/db.js'
import { handle, json } from './_lib/http.js'
import { photoResponse, readPosts } from './_lib/posts.js'

/** Actualités publiées, ou la photo de l'une d'elles (`?photo=<id>`). Mises en cache une minute par le CDN. */
export const GET = handle(async (request) => {
  const photo = new URL(request.url).searchParams.get('photo')
  if (photo !== null) return photoResponse(photo, { drafts: false })
  const posts = hasDatabase() ? await readPosts('posts', { drafts: false }) : []
  return json(posts, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60' } })
})
