import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DELETE, GET, PATCH, POST } from '../../api/admin/documents'
import { GET as getFile } from '../../api/admin/file'
import { GET as getDocument } from '../../api/document'
import { GET as getDocuments } from '../../api/documents'
import type { ClubDocument, PublicDocument } from '@/types'
import * as blob from '../support/blob'
import { sql } from '../support/postgres'
import { call, openAdminSession } from '../support/request'

const { files } = blob
const PDF = '%PDF-1.7 exemple'

let admin: string
beforeEach(async () => {
  admin = await openAdminSession()
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

function upload(fields: Record<string, string>, content = PDF) {
  const body = new FormData()
  for (const [name, value] of Object.entries(fields)) body.set(name, value)
  body.set('file', new File([content], 'document.pdf'))
  return call(POST, 'admin/documents', { method: 'POST', cookie: admin, body })
}

async function add(title: string, space: 'site' | 'club') {
  const { status, data } = await upload({ title, space, category: space === 'site' ? 'bea' : 'factures' })
  expect(status).toBe(200)
  return (data as ClubDocument[]).find((item) => item.title === title)!.id
}

const setHidden = (id: string, hidden: unknown) =>
  call(PATCH, 'admin/documents', { method: 'PATCH', cookie: admin, body: { id, hidden } })
const remove = (id: string) => call(DELETE, `admin/documents?id=${id}`, { method: 'DELETE', cookie: admin })
const readAll = async () => (await call(GET, 'admin/documents', { cookie: admin })).data as ClubDocument[]
const readPublic = (id: string) => call(getDocument, `document?id=${id}`)
const readPublicList = async () => ((await call(getDocuments, 'documents')).data as PublicDocument[]).map(({ id }) => id)

it('publie un document du site', async () => {
  const id = await add('Dossier BEA', 'site')
  expect(await readPublicList()).toContain(id)
  expect((await readPublic(id)).data).toBe(PDF)
})

it('garde un document interne pour le bureau', async () => {
  const id = await add('Facture', 'club')
  expect(await readPublicList()).not.toContain(id)
  expect((await readPublic(id)).status).toBe(404)
  expect((await call(getFile, `admin/file?id=${id}`, { cookie: admin })).data).toBe(PDF)
})

it('retire du site un document masqué', async () => {
  const id = await add('Dossier BEA', 'site')
  await setHidden(id, true)
  expect(await readPublicList()).not.toContain(id)
  expect((await readPublic(id)).status).toBe(404)
})

it('supprime l’ancien fichier quand il est remplacé ou effacé', async () => {
  const id = await add('Facture', 'club')
  await upload({ id }, `${PDF} 2`)
  expect(files.size).toBe(1)
  await remove(id)
  expect(files.size).toBe(0)
})

it('refuse un fichier qui n’est pas un PDF', async () => {
  expect((await upload({ title: 'Page', space: 'site', category: 'bea' }, '<html>')).status).toBe(400)
  expect(files.size).toBe(0)
})

it('ne touche pas aux fichiers de la production depuis un aperçu', async () => {
  const id = await add('Facture', 'club')
  const [production] = files.keys()
  vi.stubEnv('VERCEL', '1')
  vi.stubEnv('VERCEL_ENV', 'preview')
  await upload({ id }, `${PDF} 2`)
  expect([...files.keys()]).toEqual([production, expect.stringMatching(/^dev\//)])
})

it('remplace un document de départ à sa place dans la liste', async () => {
  const before = (await readAll()).map(({ id }) => id)
  await upload({ id: 'rib', season: '2026-2027' })
  const after = await readAll()
  expect(after.map(({ id }) => id)).toEqual(before)
  expect(after.find(({ id }) => id === 'rib')).toMatchObject({ season: '2026-2027', legacy: false, file: { size: PDF.length } })
  expect((await call(getDocuments, 'documents')).data).toContainEqual(
    expect.objectContaining({ id: 'rib', href: '/documents/rib.pdf' }),
  )
  expect((await readPublic('rib')).headers.get('content-type')).toBe('application/pdf')
})

it('ne révèle pas le chemin des fichiers au public', async () => {
  await upload({ id: 'rib' })
  expect(JSON.stringify((await call(getDocuments, 'documents')).data)).not.toContain([...files.keys()][0])
})

describe('refus', () => {
  it.each([
    [{ title: ' ', space: 'site', category: 'bea' }, 400],
    [{ title: 'x'.repeat(81), space: 'site', category: 'bea' }, 400],
    // L'essai et le RIB ont un seul emplacement ; une facture ne va pas sur le site.
    [{ title: 'RIB', space: 'site', category: 'reglement' }, 400],
    [{ title: 'Facture', space: 'site', category: 'factures' }, 400],
    [{ title: 'Dossier', space: 'site', category: 'bea', season: '2026' }, 400],
    [{ id: 'inconnu' }, 404],
  ])('%j', async (fields, status) => {
    expect((await upload(fields as Record<string, string>)).status).toBe(status)
    expect(files.size).toBe(0)
  })

  it('d’un fichier de plus de 4 Mo, ou d’un envoi sans fichier', async () => {
    expect((await upload({ id: 'rib' }, PDF + ' '.repeat(4 * 1024 * 1024))).status).toBe(413)
    expect((await upload({ id: 'rib' }, '')).status).toBe(400)
    expect((await call(POST, 'admin/documents', { method: 'POST', cookie: admin, body: {} })).status).toBe(400)
  })

  it('de supprimer un document de départ, ou de masquer un document interne', async () => {
    expect((await remove('rib')).status).toBe(400)
    expect((await setHidden(await add('Facture', 'club'), true)).status).toBe(400)
    expect((await setHidden('rib', 'oui')).status).toBe(400)
  })
})

it('efface le fichier déposé si l’enregistrement échoue', async () => {
  await sql('alter table documents rename to absente')
  vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    const { status } = await upload({ title: 'Dossier', space: 'site', category: 'bea' })
    expect([status, files.size]).toEqual([500, 0])
  } finally {
    await sql('alter table absente rename to documents')
  }
})

it('enregistre quand même si l’ancien fichier ne peut pas être effacé', async () => {
  const id = await add('Facture', 'club')
  vi.spyOn(files, 'delete').mockImplementation(() => {
    throw new Error('panne')
  })
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  expect((await upload({ id }, `${PDF} 2`)).status).toBe(200)
  expect(log).toHaveBeenCalledOnce()
})

describe('sans base de données', () => {
  beforeEach(() => vi.stubEnv('DATABASE_URL', ''))

  it('garde la liste dans le stockage, reprise en entier au passage à la base', async () => {
    const first = await add('Dossier BEA', 'site')
    await add('Facture', 'club')
    expect(files.has('index.json')).toBe(true)
    expect(await sql('select * from documents')).toEqual([])

    vi.stubEnv('DATABASE_URL', 'postgres://tests.invalid/tests')
    expect(await readPublicList()).toContain(first)
    const last = await add('Dossier BA', 'site')
    expect((await sql<{ title: string }>('select title from documents order by position')).map(({ title }) => title)).toEqual([
      'Dossier BEA',
      'Facture',
      'Dossier BA',
    ])
    expect(await readPublicList()).toEqual(expect.arrayContaining([first, last]))
  })

  it('ne perd aucun ajout quand deux personnes enregistrent en même temps', async () => {
    await add('Premier', 'site')
    await Promise.all([add('Deuxième', 'site'), add('Troisième', 'site')])
    const titles = (await readAll()).map(({ title }) => title)
    expect(titles).toEqual(expect.arrayContaining(['Premier', 'Deuxième', 'Troisième']))
  })

  it('abandonne si le stockage refuse sans cesse', async () => {
    await add('Premier', 'site')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(files, 'set').mockImplementation(() => {
      throw new Error('panne')
    })
    expect((await setHidden('rib', true)).status).toBe(500)
  })

  it('n’enregistre rien depuis un aperçu, qui partage le stockage de la production', async () => {
    vi.stubEnv('VERCEL', '1')
    vi.stubEnv('VERCEL_ENV', 'preview')
    const { status, data } = await setHidden('rib', true)
    expect([status, data.error]).toEqual([503, expect.stringContaining('DATABASE_URL')])
    expect(files.size).toBe(0)
  })
})

it('explique quoi faire quand le stockage n’est pas relié', async () => {
  vi.stubEnv('BLOB_STORE_ID', '')
  const { status, data } = await upload({ id: 'rib' })
  expect([status, data.error]).toEqual([503, expect.stringContaining('Blob')])
  vi.stubEnv('BLOB_READ_WRITE_TOKEN', 'jeton')
  expect((await upload({ id: 'rib' })).status).toBe(200)
})

it('range les fichiers dans un dossier local pendant le développement', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'bcp-'))
  // Le dossier est choisi au chargement du module.
  vi.spyOn(process, 'cwd').mockReturnValue(folder)
  vi.stubEnv('BCP_LOCAL_STORAGE', '1')
  vi.stubEnv('DATABASE_URL', '')
  vi.resetModules()
  try {
    const { deleteFile, openFile, readIndex, saveFile, updateIndex } = await import('../../api/_lib/storage')
    expect(await readIndex({ fresh: true })).toEqual({ documents: [] })
    const [document] = await readAll()
    await updateIndex(() => [document!])
    expect((await readIndex({ fresh: true })).documents).toEqual([document])

    const pathname = await saveFile('rib', new Uint8Array([1, 2]))
    expect(await openFile(pathname)).toEqual(new Uint8Array([1, 2]))
    await deleteFile(pathname)
    expect(await openFile(pathname)).toBeNull()
    expect(await readdir(folder)).toEqual(['.data'])
    expect(files.size).toBe(0)
  } finally {
    await rm(folder, { recursive: true })
  }
})
