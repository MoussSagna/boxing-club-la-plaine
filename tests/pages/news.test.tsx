// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toJpeg } from '@/lib/photo'
import { files } from '../support/blob'
import { api, chooseFile, cookies, openPage, setCookie, setToday } from '../support/browser'
import { sql } from '../support/postgres'
import { openAdminSession } from '../support/request'
import { visit } from '../support/site'

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const field = (name: string | RegExp) => screen.getByLabelText<HTMLInputElement>(name)
const publish = (title: string, body: string, publishedAt: string) =>
  sql(`insert into posts (title, body, published, published_at) values ($1, $2, true, $3)`, [title, body, publishedAt])

/** jsdom ne dessine pas : la photo lue a cette taille, et le JPEG obtenu ce contenu. */
function stubDrawing(width: number, height: number) {
  const drawn: number[][] = []
  vi.stubGlobal('createImageBitmap', async (file: File) => {
    if (file.size === 0 || (await file.text()) === 'illisible') throw new Error('format inconnu')
    return { width, height, close() {} }
  })
  HTMLCanvasElement.prototype.getContext = (() => ({
    fillRect() {},
    drawImage: (_: unknown, ...box: number[]) => drawn.push(box),
  })) as never
  HTMLCanvasElement.prototype.toBlob = (done, type) => done(new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type }))
  return drawn
}

describe('page Actualités du bureau', () => {
  beforeEach(async () => {
    setToday('2026-12-28T12:00:00Z')
    setCookie(await openAdminSession())
  })

  async function openPosts() {
    const page = openPage('/admin/actualites')
    await screen.findByRole('button', { name: /^Publiées/ })
    return page
  }

  it('écrit un brouillon avec une photo, le publie, le retire puis le supprime', async () => {
    const drawn = stubDrawing(4000, 3000)
    const { user } = await openPosts()
    screen.getByText('Aucune actualité publiée pour le moment.')
    await user.click(button('Nouvelle actualité'))
    expect(document.activeElement).toBe(field('Titre'))
    // Entrée dans le titre ne publie rien.
    await user.type(field('Titre'), 'Gala de printemps{Enter}')
    await chooseFile(user, field('Photo (facultatif)'), 'photo')
    // jsdom ignore `formnovalidate`, porté par ce bouton.
    expect(button('Garder en brouillon').hasAttribute('formnovalidate')).toBe(true)
    field('Titre').form!.noValidate = true
    await user.click(button('Garder en brouillon'))

    await screen.findByText('« Gala de printemps » : gardée en brouillon.')
    expect(drawn).toEqual([[0, 0, 1600, 1200]])
    expect(files.size).toBe(1)
    expect(button('Brouillons (1)').getAttribute('aria-pressed')).toBe('true')
    const item = within(screen.getByRole('main'))
    expect(item.getByRole('presentation').getAttribute('src')).toMatch(/^\/api\/admin\/posts\?photo=/)

    // Sans texte, la publication est refusée.
    await user.click(button(/^Publier ?: Gala/))
    await screen.findByText('Écrivez le texte avant de publier.')

    await user.click(button(/^Modifier ?: Gala/))
    expect(button(/^Modifier ?: Gala/).hasAttribute('disabled')).toBe(true)
    await user.type(field('Texte'), 'Rendez-vous samedi.')
    await user.click(button('Publier sur le site'))
    await screen.findByText('« Gala de printemps » : en ligne sur la page Actualités.')
    screen.getByText('Publiée le 28 décembre 2026')
    expect(button('Publiées (1)').getAttribute('aria-pressed')).toBe('true')

    await user.click(button(/^Retirer du site/))
    await screen.findByText('« Gala de printemps » : retirée du site, gardée en brouillon.')
    await user.click(button('Brouillons (1)'))
    await user.click(button(/^Publier ?: Gala/))
    await screen.findByText('Aucun brouillon.')
    await user.click(button('Publiées (1)'))

    await user.click(button(/^Modifier/))
    expect(screen.queryByRole('button', { name: 'Garder en brouillon' })).toBeNull()
    await user.click(field('Retirer la photo'))
    await user.click(button('Enregistrer'))
    await waitFor(() => expect(files.size).toBe(0))

    await user.click(await screen.findByRole('button', { name: /^Modifier/ }))
    await user.click(button('Supprimer'))
    screen.getByText(/seront effacés, sans retour possible/)
    await user.click(button('Confirmer la suppression'))
    await screen.findByText('« Gala de printemps » : supprimée.')
  })

  it('garde le texte écrit quand la photo est illisible, et ferme à la demande', async () => {
    stubDrawing(10, 10)
    const { user } = await openPosts()
    await user.click(button('Nouvelle actualité'))
    await user.type(field('Titre'), 'Gala')
    await user.type(field('Texte'), 'Samedi.')
    await chooseFile(user, field('Photo (facultatif)'), 'illisible')
    await user.click(button('Publier sur le site'))
    await screen.findByText(/Cette photo ne peut pas être lue/)
    expect(field('Texte').value).toBe('Samedi.')
    await user.click(button('Fermer'))
    expect(screen.queryByLabelText('Titre')).toBeNull()
  })

  it('se rétablit après une panne, et revient à la connexion si la session expire', async () => {
    await publish('Gala', 'Samedi.', '2026-12-01')
    api.mockImplementationOnce(api.getMockImplementation()!).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const { user } = openPage('/admin/actualites')
    await user.click(await screen.findByRole('button', { name: 'Réessayer' }))
    await screen.findByText('Gala')
    cookies.clear()
    await user.click(button(/^Retirer du site/))
    await screen.findByLabelText('Mot de passe du bureau')
  })
})

describe('préparation d’une photo', () => {
  it('n’agrandit pas une petite photo', async () => {
    const drawn = stubDrawing(800, 600)
    expect((await toJpeg(new File(['photo'], 'a.png'))).type).toBe('image/jpeg')
    expect(drawn).toEqual([[0, 0, 800, 600]])
  })

  it('explique un échec', async () => {
    stubDrawing(10, 10)
    HTMLCanvasElement.prototype.toBlob = (done) => done(null)
    await expect(toJpeg(new File(['photo'], 'a.png'))).rejects.toThrow('ne peut pas être préparée')
  })
})

describe('page Actualités du site', () => {
  it('affiche les articles, du plus récent au plus ancien', async () => {
    await publish('Premier article', 'Un.\n\nDeux.', '2026-11-01T12:00:00Z')
    await publish('Second article', '<b>Texte</b>', '2026-12-05T12:00:00Z')
    await sql(`update posts set photo_pathname = 'posts/x/v1.jpg' where title = 'Second article'`)
    await visit('/actualites')
    const articles = await screen.findAllByRole('article')
    expect(articles.map(({ textContent }) => textContent)).toEqual([
      '5 décembre 2026Second article<b>Texte</b>',
      '1er novembre 2026Premier articleUn.\n\nDeux.',
    ])
    expect(articles.map((article) => article.querySelector('img')?.getAttribute('src'))).toEqual([
      expect.stringMatching(/^\/api\/posts\?photo=.*&v=v1$/),
      undefined,
    ])
    expect(document.title).toMatch(/^Actualités/)
  })

  it('le dit quand il n’y a rien', async () => {
    await visit('/actualites')
    await screen.findByText('Aucune actualité pour le moment.')
  })

  it('propose de réessayer après une panne', async () => {
    api.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await visit('/actualites')
    fireEvent.click(await screen.findByRole('button', { name: 'Réessayer' }))
    await screen.findByText('Aucune actualité pour le moment.')
  })
})
