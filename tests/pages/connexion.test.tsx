// @vitest-environment jsdom
import { screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { api, cookies, openPage, setCookie } from '../support/browser'
import { createConnectedMember, createMember, PASSWORD, PERSON } from '../support/members'
import { sql } from '../support/postgres'
import { openAdminSession } from '../support/request'

const NETWORK_ERROR = 'Connexion impossible. Vérifiez votre réseau puis réessayez.'

const getAlert = () => screen.getByRole('alert').textContent
const waitForAlert = (text: string) => waitFor(() => expect(getAlert()).toBe(text))

let admin: string
beforeEach(async () => {
  admin = await openAdminSession()
})

describe('connexion d’un adhérent', () => {
  async function signIn(password = PASSWORD) {
    const page = openPage('/connexion')
    await page.user.type(await screen.findByLabelText('Adresse e-mail'), PERSON.email)
    await page.user.type(screen.getByLabelText('Mot de passe'), password)
    await page.user.click(screen.getByRole('button', { name: 'Se connecter' }))
    return page
  }

  it('ouvre l’espace adhérent', async () => {
    await createConnectedMember(admin)
    const { getPath } = await signIn()
    await screen.findByText('Bonjour Camille,')
    expect(getPath()).toBe('/espace')
  })

  it('affiche l’erreur et laisse réessayer', async () => {
    await createConnectedMember(admin)
    const { user, getPath } = await signIn('mauvais mot de passe')
    await waitForAlert('Adresse e-mail ou mot de passe incorrect.')
    expect(getPath()).toBe('/connexion')

    const field = screen.getByLabelText('Mot de passe')
    await user.clear(field)
    await user.type(field, PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Se connecter' }))
    await screen.findByText('Bonjour Camille,')
  })

  it('reste utilisable quand le réseau est coupé', async () => {
    api.mockRejectedValue(new TypeError('Failed to fetch'))
    await signIn()
    await waitForAlert(NETWORK_ERROR)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Se connecter' }).disabled).toBe(false)
  })

  it('affiche ou masque le mot de passe, et explique quoi faire en cas d’oubli', async () => {
    const { user } = openPage('/connexion')
    const field = await screen.findByLabelText<HTMLInputElement>('Mot de passe')
    await user.click(screen.getByRole('button', { name: 'Afficher le mot de passe' }))
    expect(field.type).toBe('text')
    await user.click(screen.getByRole('button', { name: 'Masquer le mot de passe' }))
    expect(field.type).toBe('password')

    const help = document.getElementById('mot-de-passe-oublie')!
    expect(help.hidden).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Mot de passe oublié ?' }))
    expect(help.hidden).toBe(false)
  })
})

describe('session d’un adhérent', () => {
  it('évite de se reconnecter, puis se ferme avec « Se déconnecter »', async () => {
    setCookie((await createConnectedMember(admin)).cookie)
    const { user, getPath } = openPage('/connexion')
    await screen.findByText('Bonjour Camille,')

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }))
    await screen.findByLabelText('Adresse e-mail')
    expect(getPath()).toBe('/connexion')
    expect(await sql('select * from sessions')).toEqual([])
  })

  it.each(['/espace', '/espace/planning'])('est demandée pour ouvrir %s', async (path) => {
    const { getPath } = openPage(path)
    await screen.findByLabelText('Adresse e-mail')
    expect(getPath()).toBe('/connexion')
  })
})

describe('panne de l’espace adhérent', () => {
  it.each([
    ['un message du service', Response.json({ error: 'Le service est en maintenance.' }, { status: 503 }), 'Le service est en maintenance.'],
    ['une réponse illisible', new Response('<html>', { status: 502 }), 'Le service ne répond pas. Réessayez dans un instant.'],
  ])('affiche %s, puis se rétablit avec « Réessayer »', async (_, response, text) => {
    setCookie((await createConnectedMember(admin)).cookie)
    api.mockResolvedValueOnce(response)
    const { user } = openPage('/espace')
    await screen.findByText(text)
    await user.click(screen.getByRole('button', { name: 'Réessayer' }))
    await screen.findByText('Bonjour Camille,')
  })
})

describe('lien d’accès', () => {
  async function choose(token: string | null) {
    const page = openPage(`/connexion#acces=${token}`)
    await page.user.type(screen.getByLabelText('Nouveau mot de passe'), PASSWORD)
    await page.user.click(screen.getByRole('button', { name: 'Enregistrer et me connecter' }))
    return page
  }

  it('enregistre le mot de passe, connecte, et disparaît de l’adresse', async () => {
    const { getPath } = await choose((await createMember(admin)).token)
    await screen.findByText('Bonjour Camille,')
    expect(getPath()).toBe('/espace')
  })

  it('explique quoi faire s’il a déjà servi', async () => {
    await choose('ancien')
    await waitForAlert('Ce lien a expiré ou a déjà servi. Demandez-en un nouveau au club.')
  })
})

describe('espace du bureau', () => {
  async function signIn(password: string) {
    const page = openPage('/admin')
    await page.user.type(await screen.findByLabelText('Mot de passe du bureau'), password)
    await page.user.click(screen.getByRole('button', { name: 'Se connecter' }))
    return page
  }

  it('s’ouvre sur le tableau de bord, puis se referme', async () => {
    const { user, getPath } = await signIn(process.env.ADMIN_PASSWORD!)
    await screen.findByRole('heading', { name: 'Tableau de bord' })
    expect(getPath()).toBe('/admin')

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }))
    await screen.findByLabelText('Mot de passe du bureau')
    expect(cookies.get('bcp-admin')).toBe('')
  })

  it('refuse un mauvais mot de passe', async () => {
    await signIn('mauvais')
    await waitFor(() => expect(getAlert()).toBe('Mot de passe incorrect.'), { timeout: 3000 })
  })

  it('ne s’ouvre pas à un adhérent connecté', async () => {
    setCookie((await createConnectedMember(admin)).cookie)
    openPage('/admin/adherents')
    await screen.findByLabelText('Mot de passe du bureau')
  })

  it('affiche ou masque le mot de passe', async () => {
    const { user } = openPage('/admin')
    const field = await screen.findByLabelText<HTMLInputElement>('Mot de passe du bureau')
    await user.click(screen.getByRole('button', { name: 'Afficher le mot de passe' }))
    expect(field.type).toBe('text')
  })

  it('prévient quand le service ne répond pas', async () => {
    api.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    openPage('/admin')
    await waitForAlert(NETWORK_ERROR)
  })
})
