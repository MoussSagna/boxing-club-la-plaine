// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { act, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LIGHT_QUERY, setTheme, syncDocumentTheme, THEME_KEY } from '@/lib/theme'
import { api, openPage, setCookie } from '../support/browser'
import { setMedia } from '../support/media'
import { createConnectedMember } from '../support/members'
import { openAdminSession } from '../support/request'

let admin: string
beforeEach(async () => {
  admin = await openAdminSession()
})

async function openSpace() {
  setCookie((await createConnectedMember(admin)).cookie)
  const page = openPage('/espace')
  await screen.findByText('Bonjour Camille,')
  return page
}

const getTheme = () => screen.getByRole('banner').parentElement!.dataset.theme
const choice = (name: string) => within(screen.getByRole('group', { name: 'Thème' })).getByRole('button', { name })
const isPressed = (name: string) => choice(name).getAttribute('aria-pressed') === 'true'

describe('thème des espaces', () => {
  it('suit le réglage de l’appareil tant que rien n’est choisi', async () => {
    await openSpace()
    expect(getTheme()).toBe('dark')
    act(() => setMedia(LIGHT_QUERY, true))
    expect(getTheme()).toBe('light')
    expect(isPressed('Clair')).toBe(true)
    expect(localStorage.getItem(THEME_KEY)).toBeNull()
  })

  it('garde le choix de la personne, quel que soit l’appareil', async () => {
    const { user } = await openSpace()
    await user.click(choice('Clair'))
    expect([getTheme(), isPressed('Clair'), isPressed('Sombre')]).toEqual(['light', true, false])
    await user.click(choice('Sombre'))
    act(() => setMedia(LIGHT_QUERY, true))
    expect(getTheme()).toBe('dark')
    expect(localStorage.getItem(THEME_KEY)).toBe('dark')
  })

  it('change de thème avec le bouton du téléphone', async () => {
    const { user } = await openSpace()
    await user.click(screen.getByRole('button', { name: 'Passer au thème clair' }))
    expect(getTheme()).toBe('light')
    await user.click(screen.getByRole('button', { name: 'Passer au thème sombre' }))
    expect(getTheme()).toBe('dark')
  })

  it('retrouve le choix dans l’espace du bureau, dès le chargement', async () => {
    localStorage.setItem(THEME_KEY, 'light')
    setCookie(admin)
    let answer = () => {}
    const real = api.getMockImplementation()!
    api.mockImplementationOnce(async (...args) => {
      await new Promise<void>((resolve) => (answer = resolve))
      return real(...args)
    })
    openPage('/admin')
    expect(screen.getByRole('status').dataset.theme).toBe('light')
    await waitFor(() => expect(api).toHaveBeenCalled())
    answer()
    await screen.findByRole('group', { name: 'Thème' })
    expect(getTheme()).toBe('light')
  })

  it('suit un choix fait dans un autre onglet, et ignore une valeur inconnue', async () => {
    await openSpace()
    const change = (value: string) =>
      act(() => {
        localStorage.setItem(THEME_KEY, value)
        window.dispatchEvent(new Event('storage'))
      })
    change('light')
    expect(getTheme()).toBe('light')
    change('violet')
    expect(getTheme()).toBe('dark')
  })

  it('fonctionne quand le navigateur refuse d’enregistrer le choix', async () => {
    const refuse = () => {
      throw new DOMException('refusé', 'SecurityError')
    }
    const spies = (['getItem', 'setItem'] as const).map((name) => vi.spyOn(Storage.prototype, name).mockImplementation(refuse))
    const { user } = await openSpace()
    await user.click(choice('Clair'))
    expect(getTheme()).toBe('light')
    for (const spy of spies) spy.mockRestore()
    // Un choix enregistré remplace celui de la visite.
    await user.click(choice('Sombre'))
    expect(getTheme()).toBe('dark')
  })
})

describe('thème de la connexion', () => {
  it.each([
    ['/connexion', 'Mot de passe', 'cream'],
    ['/admin', 'Mot de passe du bureau', 'light'],
  ])('garde le choix sur %s', async (path, field, expected) => {
    localStorage.setItem(THEME_KEY, 'light')
    openPage(path)
    await screen.findByLabelText(field)
    expect(screen.getByRole('main').dataset.theme).toBe(expected)
  })
})

describe('thème du document', () => {
  const root = document.documentElement
  const bar = () => document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content
  const html = readFileSync('index.html', 'utf8')
  let stop = () => {}

  beforeEach(() => {
    delete root.dataset.mode
    document.head.innerHTML = /<meta name="theme-color"[^>]*>/.exec(html)![0]
  })
  afterEach(() => {
    stop()
    document.head.innerHTML = ''
    delete root.dataset.mode
  })

  it('met la page et la barre du navigateur au thème choisi', () => {
    stop = syncDocumentTheme()
    expect([root.dataset.mode, bar()]).toEqual(['dark', '#0A0A0A'])
    setMedia(LIGHT_QUERY, true)
    expect([root.dataset.mode, bar()]).toEqual(['light', '#F1EDE3'])
    setTheme('dark')
    expect([root.dataset.mode, bar()]).toEqual(['dark', '#0A0A0A'])
  })

  // Le script d'index.html recopie la règle de `theme.ts` : les deux doivent toujours s'accorder.
  it.each([
    { saved: null, light: false },
    { saved: null, light: true },
    { saved: 'light', light: false },
    { saved: 'dark', light: true },
    { saved: 'violet', light: true },
    { saved: 'refusé', light: true },
  ])('le script d’index.html donne le même thème ($saved, appareil clair : $light)', ({ saved, light }) => {
    setMedia(LIGHT_QUERY, light)
    if (saved) localStorage.setItem(THEME_KEY, saved)
    const spy = vi.spyOn(Storage.prototype, 'getItem')
    if (saved === 'refusé') {
      spy.mockImplementation(() => {
        throw new DOMException('refusé', 'SecurityError')
      })
    }
    new Function(/<script>([\s\S]*?)<\/script>/.exec(html)![1]!)()
    const first = [root.dataset.mode, bar()]
    stop = syncDocumentTheme()
    expect(first).toEqual([root.dataset.mode, bar()])
    spy.mockRestore()
  })
})
