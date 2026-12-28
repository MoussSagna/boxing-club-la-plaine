import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as admin from '../../api/admin/posts'
import { GET as readSite } from '../../api/posts'
import { files } from '../support/blob'
import { sql } from '../support/postgres'
import { call, openAdminSession } from '../support/request'

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 1])
const OTHER_JPEG = new Uint8Array([0xff, 0xd8, 0xff, 2])
const UNKNOWN = '00000000-0000-4000-8000-000000000000'

type Fields = Record<string, string | Uint8Array<ArrayBuffer>>
type Listed = { id: string; title: string; published: boolean; day: string | null; photo: string | null }

let cookie: string
beforeEach(async () => {
  cookie = await openAdminSession()
})

function save(fields: Fields) {
  const body = new FormData()
  for (const [name, value] of Object.entries({ title: 'Gala', body: 'Samedi.', published: 'true', ...fields })) {
    if (typeof value === 'string') body.set(name, value)
    else body.set(name, new File([value], 'photo.jpg'))
  }
  return call(admin.POST, 'admin/posts', { method: 'POST', cookie, body })
}
const publish = (id: unknown, published: unknown) =>
  call(admin.PATCH, 'admin/posts', { method: 'PATCH', cookie, body: { id, published } })
const remove = (id: string) => call(admin.DELETE, `admin/posts?id=${id}`, { method: 'DELETE', cookie })
const getSite = async () => (await call(readSite, 'posts')).data as Listed[]
const getPhoto = (url: string) => call(readSite, url.replace('/api/', '').replace('admin/', ''))

async function create(fields: Fields = {}) {
  const { status, data } = await save(fields)
  expect(status).toBe(200)
  return (data as Listed[]).find(({ title }) => title === (fields.title ?? 'Gala'))!
}

describe('publication', () => {
  it('montre au public les actualités publiées seulement, la plus récente d’abord', async () => {
    const old = await create({ title: 'Ancienne' })
    await sql(`update posts set published_at = '2026-01-01T23:30:00Z' where id = $1`, [old.id])
    await create({ title: 'Récente' })
    await create({ title: 'Brouillon', published: 'false' })

    const posts = await getSite()
    expect(posts.map(({ title }) => title)).toEqual(['Récente', 'Ancienne'])
    // 23 h 30 à Londres, déjà le lendemain à Paris.
    expect(posts[1]!.day).toBe('2026-01-02')
    expect((await call(admin.GET, 'admin/posts', { cookie })).data).toHaveLength(3)
  })

  it('retire une actualité, puis la remet en ligne avec sa première date', async () => {
    const { id } = await create()
    await sql(`update posts set published_at = '2026-01-05T12:00:00Z'`)
    expect((await publish(id, false)).data[0]).toMatchObject({ published: false })
    expect(await getSite()).toEqual([])
    await publish(id, true)
    expect((await getSite())[0]!.day).toBe('2026-01-05')
  })

  it('garde un brouillon sans texte, mais ne le publie pas', async () => {
    const { id, day } = await create({ body: '', published: 'false' })
    expect(day).toBeNull()
    for (const { status, data } of [await publish(id, true), await save({ id, body: '  ' })]) {
      expect([status, data.error]).toEqual([400, 'Écrivez le texte avant de publier.'])
    }
    expect(await getSite()).toEqual([])
  })

  it('modifie une actualité sans en créer une autre, et garde ses paragraphes', async () => {
    const { id } = await create()
    await save({ id, title: 'Gala reporté', body: 'Un.\r\n\r\nDeux.' })
    expect(await getSite()).toMatchObject([{ id, title: 'Gala reporté', body: 'Un.\n\nDeux.' }])
  })

  it.each([
    [{ title: ' ' }, 400],
    [{ title: 'x'.repeat(121) }, 400],
    [{ body: 'x'.repeat(10_001) }, 400],
    [{ id: 'x' }, 400],
    [{ id: UNKNOWN }, 404],
    [{ photo: new Uint8Array([1, 2, 3]) }, 400],
    [{ photo: new Uint8Array(4 * 1024 * 1024 + 1) }, 413],
  ] as [Fields, number][])('refuse un envoi invalide (%#)', async (fields, expected) => {
    expect((await save(fields)).status).toBe(expected)
    expect(await sql('select 1 from posts')).toEqual([])
    expect(files.size).toBe(0)
  })

  it('refuse les autres demandes invalides', async () => {
    const { id } = await create()
    expect((await publish('x', true)).status).toBe(400)
    expect((await publish(id, 'oui')).status).toBe(400)
    expect((await publish(UNKNOWN, true)).status).toBe(404)
    expect((await remove('x')).status).toBe(400)
    expect((await call(admin.PATCH, 'admin/posts', { method: 'PATCH', cookie })).status).toBe(400)
    expect((await call(admin.POST, 'admin/posts', { method: 'POST', cookie, body: {} })).status).toBe(400)
  })
})

describe('photo', () => {
  it('n’est visible du public que si l’actualité est publiée', async () => {
    const { id, photo } = await create({ photo: JPEG, published: 'false' })
    expect(photo).toMatch(/^\/api\/admin\/posts\?photo=/)
    expect((await getPhoto(photo!)).status).toBe(404)
    const preview = await call(admin.GET, photo!.replace('/api/', ''), { cookie })
    expect([preview.status, preview.headers.get('cache-control')]).toEqual([200, 'private, no-store'])

    await publish(id, true)
    const [post] = await getSite()
    expect(post!.photo).toMatch(/^\/api\/posts\?photo=/)
    const { status, headers } = await getPhoto(post!.photo!)
    expect([status, headers.get('content-type'), headers.get('x-content-type-options')]).toEqual([
      200,
      'image/jpeg',
      'nosniff',
    ])
  })

  it('reste quand le texte change, et l’ancienne disparaît quand elle est remplacée ou retirée', async () => {
    const first = await create({ photo: JPEG })
    expect((await create({ id: first.id })).photo).toBe(first.photo)

    const second = await create({ id: first.id, photo: OTHER_JPEG })
    expect(second.photo).not.toBe(first.photo)
    expect([...files.values()]).toEqual([OTHER_JPEG])

    expect((await create({ id: first.id, removePhoto: 'true' })).photo).toBeNull()
    expect(files.size).toBe(0)
  })

  it('est effacée avec l’actualité', async () => {
    const { id } = await create({ photo: JPEG })
    expect((await remove(id)).data).toEqual([])
    expect(files.size).toBe(0)
    expect((await remove(id)).status).toBe(200)
  })

  it('n’est pas gardée si l’actualité a disparu entre-temps', async () => {
    expect((await save({ id: UNKNOWN, photo: JPEG })).status).toBe(404)
    expect(files.size).toBe(0)
  })

  it('refuse un identifiant invalide', async () => {
    expect((await call(readSite, 'posts?photo=x')).status).toBe(400)
  })
})

it('la page publique reste vide tant que la base n’est pas configurée', async () => {
  vi.stubEnv('DATABASE_URL', '')
  expect(await getSite()).toEqual([])
  vi.unstubAllEnvs()
})
