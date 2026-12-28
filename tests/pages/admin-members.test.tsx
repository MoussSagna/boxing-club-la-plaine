// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { api, cookies, openPage, setCookie, setToday } from '../support/browser'
import { createConnectedMember, createMember, PERSON, SEASON } from '../support/members'
import { sql } from '../support/postgres'
import { openAdminSession } from '../support/request'

let admin: string
beforeEach(async () => {
  setToday('2026-12-27T12:00:00Z')
  admin = await openAdminSession()
  setCookie(admin)
})

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const waitForMessage = (text: string) => screen.findByText(text)
/** Lignes du tableau, sans l'en-tête. */
const getRows = () => screen.queryAllByRole('row').slice(1).map((row) => row.textContent)
const getRow = (name: string) => screen.getByRole('row', { name: new RegExp(name) })

describe('page Adhérents', () => {
  async function openMembers() {
    const page = openPage('/admin/adherents')
    await screen.findByRole('heading', { name: 'Adhérents' })
    await waitFor(() => expect(screen.queryByText('Chargement des adhérents…')).toBeNull())
    return page
  }

  it('ajoute une personne et donne le lien à lui envoyer', async () => {
    const { user } = await openMembers()
    screen.getByText(/Aucun adhérent pour le moment/)
    await user.click(button('Nouvel adhérent'))
    await user.type(screen.getByLabelText('Prénom'), 'Camille')
    await user.type(screen.getByLabelText('Nom'), 'Exemple')
    await user.type(screen.getByLabelText(/Adresse e-mail/), PERSON.email)
    await user.selectOptions(screen.getByLabelText(/Formule/), 'Loisir, BEA')
    await user.click(button('Créer l’accès'))

    await waitForMessage('Camille Exemple : adhérent ajouté.')
    expect(getRow('Exemple Camille').textContent).toMatch(/Loisir, BEA.*En attente.*Lien pas encore utilisé/)

    const { value: link } = screen.getByLabelText<HTMLInputElement>('Lien d’accès')
    expect(link).toMatch(/\/connexion#acces=[\w-]{43}$/)
    const mail = new URL(screen.getByRole<HTMLAnchorElement>('link', { name: 'Préparer l’e-mail' }).href)
    expect(decodeURIComponent(mail.pathname)).toBe(PERSON.email)
    expect(mail.searchParams.get('body')).toContain(link)

    await user.click(button('Copier le lien'))
    await screen.findByText('Lien copié.')
    expect(await navigator.clipboard.readText()).toBe(link)
  })

  it('laisse le lien à copier à la main si le navigateur refuse', async () => {
    await createConnectedMember(admin)
    const { user } = await openMembers()
    await user.click(button(/la fiche de Camille/))
    await user.click(button('Lien pour un nouveau mot de passe'))
    await waitForMessage('Camille Exemple : nouveau lien créé.')
    navigator.clipboard.writeText = () => Promise.reject(new Error('refusé'))
    await user.click(button('Copier le lien'))
    await screen.findByText(/Copie impossible/)
    await user.click(screen.getByLabelText('Lien d’accès'))
  })

  it('garde la fiche ouverte et explique un refus', async () => {
    await createMember(admin)
    const { user } = await openMembers()
    await user.click(button('Nouvel adhérent'))
    await user.type(screen.getByLabelText('Prénom'), 'Camille')
    await user.type(screen.getByLabelText('Nom'), 'Exemple')
    await user.type(screen.getByLabelText(/Adresse e-mail/), PERSON.email)
    await user.selectOptions(screen.getByLabelText(/Formule/), 'bea')
    await user.click(button('Créer l’accès'))
    await waitForMessage('Camille Exemple existe déjà avec cette adresse e-mail.')
    expect(screen.getByLabelText<HTMLInputElement>('Prénom').value).toBe('Camille')

    await user.click(button('Fermer'))
    expect(screen.queryByLabelText('Prénom')).toBeNull()
  })

  it('modifie une fiche', async () => {
    await createMember(admin)
    const { user } = await openMembers()
    await user.click(button(/la fiche de Camille/))
    const name = screen.getByLabelText('Prénom')
    await user.clear(name)
    await user.type(name, 'Camila')
    await user.selectOptions(screen.getByLabelText(/Formule/), 'Compétiteur, BA')
    await user.click(button('Enregistrer'))
    await waitForMessage('Camila Exemple : fiche enregistrée.')
    expect(getRow('Exemple Camila').textContent).toContain('Compétiteur, BA')
    expect(screen.queryByLabelText('Lien d’accès')).toBeNull()
  })

  it('demande confirmation avant de supprimer', async () => {
    await createMember(admin)
    const { user } = await openMembers()
    await user.click(button(/la fiche de Camille/))
    await user.click(button('Supprimer'))
    screen.getByText(/sans retour possible/)
    expect(await sql('select * from members')).toHaveLength(1)
    await user.click(button('Confirmer la suppression'))
    await waitForMessage('Camille Exemple : supprimé.')
    expect(await sql('select * from members')).toEqual([])
  })

  it('cherche sans accents, filtre par statut et change de saison', async () => {
    await createMember(admin, { firstName: 'Élodie', email: 'elodie@exemple.fr' })
    await createMember(admin, { firstName: 'Yanis', email: 'yanis@exemple.fr' })
    await sql(`update registrations set licence_validated = true, amount_cents = 0
      where member_id = (select id from members where first_name = 'Yanis')`)
    await sql(`update access_links set expires_at = now() - interval '1 day'`)
    const { user } = await openMembers()
    screen.getByText(`2 adhérents, dont 2 pour la saison ${SEASON}`)
    expect(getRow('Yanis').textContent).toMatch(/Actif.*Lien à refaire/)

    const search = screen.getByLabelText('Rechercher un adhérent')
    await user.type(search, 'elodie')
    expect(getRows()).toEqual([expect.stringContaining('Élodie')])
    await user.clear(search)
    await user.selectOptions(screen.getByLabelText('Filtrer par statut'), 'Actif')
    expect(getRows()).toEqual([expect.stringContaining('Yanis')])
    await user.selectOptions(screen.getByLabelText('Saison'), '2025-2026')
    screen.getByText('Aucun adhérent ne correspond.')
    await user.selectOptions(screen.getByLabelText('Filtrer par statut'), 'Non inscrit')
    expect(getRows()).toHaveLength(2)

    await user.click(button(/la fiche de Yanis/))
    expect(screen.getByRole<HTMLOptionElement>('option', { name: 'Pas inscrit cette saison' }).selected).toBe(true)
  })

  it('propose de recharger après une panne', async () => {
    await createMember(admin)
    api.mockImplementationOnce(api.getMockImplementation()!).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const { user } = await openMembers()
    await waitForMessage('Connexion impossible. Vérifiez votre réseau puis réessayez.')
    await user.click(button('Réessayer'))
    await waitFor(() => getRow('Camille'))
  })

  it('revient à la connexion quand la session a expiré', async () => {
    await createMember(admin)
    const { user } = await openMembers()
    await user.click(button(/la fiche de Camille/))
    cookies.clear()
    await user.click(button('Enregistrer'))
    await screen.findByLabelText('Mot de passe du bureau')
    expect(screen.getByRole('alert').textContent).toBe('Votre session a expiré. Reconnectez-vous.')
  })
})

describe('page Inscriptions', () => {
  async function openRegistrations() {
    const page = openPage('/admin/inscriptions')
    await screen.findByRole('heading', { name: 'Inscriptions' })
    await waitFor(() => expect(screen.queryByText('Chargement des dossiers…')).toBeNull())
    return page
  }

  it('enregistre la licence et le paiement, puis range le dossier dans les complets', async () => {
    const { id } = await createMember(admin)
    await createMember(admin, { firstName: 'Noah' })
    const { user } = await openRegistrations()
    button('Paiement en attente (2)')
    await user.click(button(/le dossier de Camille/))

    await user.type(screen.getByLabelText('Numéro de licence FFB'), 'A123')
    await user.click(screen.getByLabelText('Licence validée'))
    const amount = screen.getByLabelText<HTMLInputElement>(/Montant/)
    expect(amount.value).toBe('360')
    await user.clear(amount)
    await user.type(amount, '180.55')
    await user.click(button('Ajouter un versement'))
    expect(screen.getByLabelText<HTMLInputElement>('Versé (€)').value).toBe('180.55')
    expect(screen.getByLabelText<HTMLInputElement>('Reçu le').value).toBe('2026-12-27')
    await user.click(button('Enregistrer'))

    await waitForMessage('Camille Exemple : dossier enregistré.')
    expect(
      await sql(
        `select licence_number, licence_validated, registrations.amount_cents, payments.amount_cents as paid, payments.paid_on::text
         from registrations join payments using (member_id, season) where member_id = $1`,
        [id],
      ),
    ).toEqual([{ licence_number: 'A123', licence_validated: true, amount_cents: 18_055, paid: 18_055, paid_on: '2026-12-27' }])

    await user.click(button('Complets (1)'))
    expect(getRows()).toEqual([expect.stringMatching(/Camille.*Licence validée.*Paiement reçu/)])
    await user.click(button('Licence à valider (1)'))
    expect(getRows()).toEqual([expect.stringMatching(/Noah.*Licence à valider.*Paiement en attente/)])
  })

  it('déduit chaque versement du total, et garde le reste à payer', async () => {
    await createMember(admin)
    const { user } = await openRegistrations()
    const getBalance = () => screen.getByText(/Déjà versé|dépassent/).textContent.replace(/[\u00a0\u202f]/g, ' ')
    await user.click(button(/le dossier de Camille/))
    expect(getBalance()).toBe('Déjà versé : 0 €. Reste à payer : 360 €.')

    await user.click(button('Ajouter un versement'))
    const first = screen.getByLabelText('Versé (€)')
    await user.clear(first)
    await user.type(first, '120')
    expect(getBalance()).toBe('Déjà versé : 120 €. Reste à payer : 240 €.')

    await user.click(button('Ajouter un versement'))
    const second = screen.getAllByLabelText<HTMLInputElement>('Versé (€)')[1]!
    expect(second.value).toBe('240')
    await user.type(second, '0')
    expect(getBalance()).toBe('Les versements dépassent la cotisation de 2 160 €.')
    await user.click(button('Enregistrer'))
    await waitForMessage('Les versements dépassent le montant de la cotisation.')

    await user.click(button('Retirer le versement 2'))
    const [day] = screen.getAllByLabelText('Reçu le')
    fireEvent.change(day!, { target: { value: '2026-10-05' } })
    await user.click(button('Enregistrer'))
    await waitForMessage('Camille Exemple : dossier enregistré.')
    expect(await sql('select amount_cents, paid_on::text from payments')).toEqual([
      { amount_cents: 12_000, paid_on: '2026-10-05' },
    ])
    expect(getRow('Camille').textContent).toMatch(/Reste 240\s€/)
    button('Paiement en attente (1)')
  })

  it('accepte un versement quand la cotisation n’est pas connue', async () => {
    await createMember(admin, { formula: '6-11' })
    const { user } = await openRegistrations()
    await user.click(button(/le dossier de Camille/))
    await user.click(button('Ajouter un versement'))
    await user.type(screen.getByLabelText('Versé (€)'), '50')
    screen.getByText(/Indiquez la cotisation pour calculer le reste/)
    await user.click(button('Enregistrer'))
    await waitForMessage('Camille Exemple : dossier enregistré.')
    expect(getRow('Camille').textContent).toMatch(/50\s€ reçus, montant à préciser/)
  })

  it('ferme le dossier, et prévient quand la saison ou la liste est vide', async () => {
    await createMember(admin)
    const { user } = await openRegistrations()
    await user.click(button(/le dossier de Camille/))
    await user.click(button('Fermer'))
    expect(screen.queryByLabelText('Licence validée')).toBeNull()
    await user.click(button('Complets (0)'))
    screen.getByText('Aucun dossier dans cette liste.')
    await user.selectOptions(screen.getByLabelText('Saison'), '2025-2026')
    screen.getByText(/Aucun inscrit pour la saison 2025-2026/)
  })

  it('propose de recharger après une panne', async () => {
    await createMember(admin)
    api.mockImplementationOnce(api.getMockImplementation()!).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const { user } = await openRegistrations()
    await user.click(await screen.findByRole('button', { name: 'Réessayer' }))
    await waitFor(() => within(screen.getByRole('table')).getByText('Exemple Camille'))
  })
})
