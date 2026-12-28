// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SITE } from '@/data/site'
import { REDUCED_MOTION_QUERY } from '@/lib/motion'
import { THEME_KEY } from '@/lib/theme'
import { getPath, router, setMedia, visit, watchErrors } from '../support/site'

const SITEMAP = [...readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url!)
const PAGES = SITEMAP.map((url) => new URL(url).pathname)
/** Pages qui existent sans être annoncées aux moteurs de recherche. */
const HIDDEN = ['/connexion', '/espace', '/admin', '/design-system']

const getMeta = (selector: string) => document.head.querySelector(selector)?.getAttribute('content')
const isInPublic = (path: string) => existsSync(join('public', decodeURIComponent(path)))

afterEach(() => vi.restoreAllMocks())

describe.each(PAGES)('page %s', (path) => {
  it('s’affiche sans erreur, avec un seul titre principal', async () => {
    const errors = watchErrors()
    await visit(path)
    expect(screen.getAllByRole('heading', { level: 1, hidden: true })).toHaveLength(1)
    expect(screen.queryByText('Page introuvable')).toBeNull()
    expect(errors).not.toHaveBeenCalled()
  })

  it('donne son titre, sa description et son adresse aux moteurs de recherche', async () => {
    await visit(path)
    expect(document.title).toContain(SITE.name)
    expect(getMeta('meta[property="og:title"]')).toBe(document.title)
    expect(getMeta('meta[name="description"]')).toBeTruthy()
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(SITE.url + path)
    expect(getMeta('meta[name="robots"]')).toBeUndefined()
  })

  it('n’a ni lien mort, ni image manquante, ni identifiant en double', async () => {
    await visit(path)
    for (const link of document.querySelectorAll('a')) {
      const href = link.getAttribute('href') ?? ''
      expect(link.textContent || link.getAttribute('aria-label') || link.querySelector('img')?.alt).toBeTruthy()
      if (href.startsWith('#')) expect(document.getElementById(href.slice(1)), href).not.toBeNull()
      else if (/^\/(assets|documents)\//.test(href)) expect(isInPublic(href), href).toBe(true)
      else if (href.startsWith('/')) expect([...PAGES, ...HIDDEN]).toContain(href.split('#')[0])
      else expect(href).toMatch(/^(https:\/\/|mailto:|tel:\+33)/)
    }
    const images = [...document.querySelectorAll('img, source')].flatMap((image) => [
      image.getAttribute('src'),
      ...(image.getAttribute('srcset')?.split(',').map((item) => item.trim().split(' ')[0]) ?? []),
    ])
    expect(images.filter((src) => src && !isInPublic(src))).toEqual([])
    expect([...document.querySelectorAll('img:not([alt])')]).toEqual([])

    const ids = [...document.querySelectorAll('[id]')].map(({ id }) => id)
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([])
  })

  it('reste complète sans animations', async () => {
    const errors = watchErrors()
    setMedia(REDUCED_MOTION_QUERY, true)
    await visit(path)
    // Les actualités viennent de la base, vide ici : la page n'a que son titre et un message.
    expect(document.querySelector('main')?.textContent.length).toBeGreaterThan(path === '/actualites' ? 50 : 100)
    expect(errors).not.toHaveBeenCalled()
  })
})

it('chaque page du site est dans le plan du site, ou volontairement absente', () => {
  const paths = router.routes.flatMap((route) => [route, ...(route.children ?? [])]).flatMap(({ path }) => path ?? [])
  const pages = paths.filter((path) => path !== '*').map((path) => path.replace('/:section?', ''))
  expect(pages.sort()).toEqual([...PAGES, ...HIDDEN].sort())
})

it('a un titre différent sur chaque page', async () => {
  const titles = new Set<string>()
  for (const path of PAGES) {
    await visit(path)
    titles.add(document.title)
    document.body.replaceChildren()
  }
  expect(titles.size).toBe(PAGES.length)
})

describe('pages non indexées', () => {
  it.each(['/connexion', '/admin', '/design-system', '/une-page-inconnue'])('%s le demande aux moteurs', async (path) => {
    await visit(path)
    expect(getMeta('meta[name="robots"]')).toBe('noindex, nofollow')
  })

  it('l’accueil est proposé sur une adresse inconnue', async () => {
    await visit('/une-page-inconnue')
    screen.getByRole('heading', { name: 'Page introuvable' })
    await userEvent.click(screen.getByRole('link', { name: 'Retour à l’accueil' }))
    await waitFor(() => expect(getPath()).toBe('/'))
  })

  it('l’espace adhérent renvoie vers la connexion', async () => {
    await visit('/espace')
    await screen.findByLabelText('Adresse e-mail')
    expect(getPath()).toBe('/connexion')
  })
})

it('le design system s’affiche, et rejoue ses animations', async () => {
  const errors = watchErrors()
  await visit('/design-system')
  for (const button of screen.getAllByRole('button', { name: /^Rejouer/ })) fireEvent.click(button)
  expect(errors).not.toHaveBeenCalled()
})

describe('navigation', () => {
  const nav = () => within(screen.getByRole('navigation', { name: 'Navigation principale' }))

  it.each([false, true])('change de page et place le focus sur le contenu (animations réduites : %s)', async (reduced) => {
    setMedia(REDUCED_MOTION_QUERY, reduced)
    await visit('/')
    await userEvent.click(nav().getByRole('link', { name: 'Coachs' }))
    await waitFor(() => expect(getPath()).toBe('/coachs'))
    await waitFor(() => expect(document.activeElement?.id).toBe('contenu'))
    expect(nav().getByRole('link', { name: 'Coachs' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getAllByRole('status').map(({ textContent }) => textContent)).toContain(document.title)
  })

  it('le bouton Précédent revient tout de suite à la page d’avant', async () => {
    await visit('/')
    await act(() => router.navigate('/club'))
    await act(() => router.navigate(-1))
    await waitFor(() => expect(getPath()).toBe('/'))
    await waitFor(() => expect(document.querySelector<HTMLElement>('[data-page-curtain]')!.style.visibility).toBe('hidden'))
  })

  it('laisse le navigateur ouvrir un nouvel onglet', async () => {
    await visit('/')
    fireEvent.click(nav().getByRole('link', { name: 'Coachs' }), { ctrlKey: true })
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(getPath()).toBe('/')
  })

  it('un second clic pendant la transition est ignoré', async () => {
    await visit('/')
    fireEvent.click(nav().getByRole('link', { name: 'Coachs' }))
    fireEvent.click(nav().getByRole('link', { name: 'Cours' }))
    await waitFor(() => expect(getPath()).toBe('/coachs'))
  })

  it('le menu du téléphone s’ouvre, se ferme et mène aux pages', async () => {
    await visit('/')
    const open = screen.getByRole('button', { name: 'Menu' })
    const menu = document.querySelector('dialog')!
    await userEvent.click(open)
    expect([menu.open, open.getAttribute('aria-expanded')]).toEqual([true, 'true'])

    // Échap
    fireEvent(menu, new Event('cancel', { cancelable: true }))
    await waitFor(() => expect(menu.open).toBe(false))
    expect(open.getAttribute('aria-expanded')).toBe('false')

    await userEvent.click(open)
    await userEvent.click(within(menu).getByRole('button', { name: 'Fermer' }))
    await userEvent.click(open)
    expect(menu.open).toBe(true)
    await userEvent.click(within(menu).getByRole('link', { name: 'Planning' }))
    expect(menu.open).toBe(false)
    await waitFor(() => expect(getPath()).toBe('/planning'))
  })

  it('le menu fermé aussitôt ouvert ne bloque pas la page', async () => {
    await visit('/')
    const menu = document.querySelector('dialog')!
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }))
    expect(menu.open).toBe(true)
    fireEvent(menu, new Event('cancel', { cancelable: true }))
    await waitFor(() => expect(menu.open).toBe(false))
  })

  it('le menu du téléphone se ferme quand la fenêtre s’agrandit', async () => {
    await visit('/')
    await userEvent.click(screen.getByRole('button', { name: 'Menu' }))
    act(() => setMedia('(min-width: 64rem)', true))
    await waitFor(() => expect(document.querySelector('dialog')!.open).toBe(false))
  })

  it('l’en-tête est transparent sur la photo de l’accueil, puis plein', async () => {
    await visit('/')
    const header = document.querySelector('header')!
    const rect = (top: number, bottom: number) => ({ top, bottom }) as DOMRect
    header.getBoundingClientRect = () => rect(0, 80)
    // En haut de l'accueil : transparent, sur la photo.
    fireEvent.scroll(window)
    await waitFor(() => expect([header.dataset.theme, header.dataset.transparent]).toEqual(['dark', 'true']))
    const sections = [...document.querySelectorAll<HTMLElement>('main section[data-theme]')]
    const next = sections.find(({ dataset }) => !dataset.header)!
    next.getBoundingClientRect = () => rect(-10, 500)
    fireEvent.scroll(window)
    await waitFor(() => expect([header.dataset.theme, header.dataset.transparent]).toEqual(['dark', 'false']))
  })
})

describe('thème clair et sombre', () => {
  const header = () => document.querySelector<HTMLElement>('header')!
  const sectionThemes = () => [
    ...new Set([...document.querySelectorAll<HTMLElement>('main section[data-theme]')].map(({ dataset }) => dataset.theme)),
  ]
  const isTransparent = () => header().dataset.transparent

  it('change toute la page avec le bouton de l’en-tête, sauf le pied de page', async () => {
    await visit('/')
    header().getBoundingClientRect = () => ({ top: 0, bottom: 80 }) as DOMRect
    fireEvent.scroll(window)
    await waitFor(() => expect(isTransparent()).toBe('true'))
    expect([header().dataset.theme, sectionThemes()]).toEqual(['dark', ['dark']])

    await userEvent.click(within(header()).getByRole('button', { name: 'Passer au thème clair' }))
    expect([header().dataset.theme, sectionThemes(), isTransparent()]).toEqual(['cream', ['cream'], 'false'])
    expect(document.querySelector('dialog')!.dataset.theme).toBe('cream')
    expect(screen.getByRole('contentinfo').dataset.theme).toBe('dark')

    await userEvent.click(within(header()).getByRole('button', { name: 'Passer au thème sombre' }))
    expect([header().dataset.theme, sectionThemes(), isTransparent()]).toEqual(['dark', ['dark'], 'true'])
  })

  it.each(['/club', '/cours', '/coachs', '/planning', '/inscription', '/confidentialite'])(
    'garde le choix sur %s',
    async (path) => {
      localStorage.setItem(THEME_KEY, 'light')
      await visit(path)
      expect([header().dataset.theme, sectionThemes()]).toEqual(['cream', ['cream']])
    },
  )
})

it('le site démarre dans la page d’index.html', async () => {
  document.body.innerHTML = /<body>([\s\S]*)<\/body>/.exec(readFileSync('index.html', 'utf8'))![1]!
  await router.navigate('/')
  await act(() => import('@/main'))
  await screen.findByRole('heading', { level: 1, hidden: true })
})
