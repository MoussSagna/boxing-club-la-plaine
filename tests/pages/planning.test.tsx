// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { api, cookies, openPage, setCookie, setToday } from '../support/browser'
import { createConnectedMember, createMember, SEASON } from '../support/members'
import { sql } from '../support/postgres'
import { openAdminSession } from '../support/request'

let admin: string
beforeEach(async () => {
  // Dimanche : la semaine affichée est celle du 21 décembre.
  setToday('2026-12-27T08:00:00Z')
  admin = await openAdminSession()
})

const button = (name: string | RegExp) => screen.getByRole('button', { name })
/** Jour de la grille affichée sur grand écran. */
const findDay = (name: string) => screen.findByRole('list', { name })
const cancelThursday = () =>
  sql(`insert into cancellations (session_id, day, reason) values ('thursday-1800', '2026-12-31', 'Réveillon')`)

describe('planning du bureau', () => {
  async function openNextWeek() {
    setCookie(admin)
    const page = openPage('/admin/planning')
    await page.user.click(await screen.findByRole('button', { name: 'Semaine suivante' }))
    screen.getByText('Du 28 décembre au 3 janvier 2027')
    await findDay('jeudi 31 décembre')
    return page
  }

  it('annule un cours, puis le rétablit', async () => {
    const { user } = await openNextWeek()
    await user.click(within(await findDay('jeudi 31 décembre')).getByRole('button'))
    screen.getByRole('heading', { name: 'Annuler ce cours ?' })
    await user.type(screen.getByLabelText('Raison affichée aux adhérents'), 'Réveillon')
    await user.click(button('Annuler le cours'))
    await screen.findByText('jeudi 31 décembre, 18h, BEA et BA : cours annulé.')

    const cancelled = within(await findDay('jeudi 31 décembre')).getByRole('button')
    expect(cancelled.textContent).toContain('Annulé')
    await user.click(cancelled)
    screen.getByRole('heading', { name: 'Rétablir ce cours ?' })
    await user.click(button('Rétablir le cours'))
    await screen.findByText('jeudi 31 décembre, 18h, BEA et BA : cours rétabli.')
    expect(await sql('select * from cancellations')).toEqual([])
  })

  it('ajoute un cours hebdomadaire, puis le supprime après confirmation', async () => {
    const { user } = await openNextWeek()
    await user.click(button('Ajouter un cours'))
    const day = screen.getByLabelText<HTMLInputElement>('Jour')
    expect(day.value).toBe('2026-12-28')
    fireEvent.change(day, { target: { value: '2026-12-29' } })
    fireEvent.change(screen.getByLabelText('Début'), { target: { value: '18:30' } })
    fireEvent.change(screen.getByLabelText('Fin'), { target: { value: '19:30' } })
    await user.selectOptions(screen.getByLabelText('Pour qui'), '12/16 ans')
    await user.click(screen.getByLabelText('Paul Marius'))
    await user.click(screen.getByLabelText('Répéter chaque semaine'))
    await user.click(button('Ajouter'))
    await screen.findByText('Cours ajouté chaque mardi à partir du 29 décembre.')

    // Il chevauche le cours de 18h : les deux partagent la largeur de la colonne.
    const items = within(await findDay('mardi 29 décembre')).getAllByRole('listitem')
    expect(items.map(({ style }) => [style.left, style.width])).toEqual([['0%', '50%'], ['50%', '50%']])

    await user.click(within(items[1]!).getByRole('button'))
    await user.click(button('Supprimer ce cours ajouté'))
    expect(await sql('select * from courses')).toHaveLength(1)
    await user.click(button('Confirmer : supprimer toutes les semaines'))
    await screen.findByText('Cours ajouté supprimé.')
    expect(await sql('select * from courses')).toEqual([])
  })

  it('ajoute un cours une seule fois, et garde la saisie après un refus', async () => {
    const { user } = await openNextWeek()
    await user.click(button('Ajouter un cours'))
    const end = screen.getByLabelText('Fin')
    fireEvent.change(screen.getByLabelText('Début'), { target: { value: '09:00' } })
    fireEvent.change(end, { target: { value: '08:00' } })
    await user.click(button('Ajouter'))
    await screen.findByText('L’heure de fin doit être après l’heure de début.')
    fireEvent.change(end, { target: { value: '10:00' } })
    await user.click(button('Ajouter'))
    await screen.findByText('Cours ajouté le 28 décembre.')

    await user.click(within(await findDay('lundi 28 décembre')).getAllByRole('button')[0]!)
    await user.click(button('Supprimer ce cours ajouté'))
    button('Confirmer la suppression')
    await user.click(button('Fermer'))
    expect(screen.queryByRole('button', { name: 'Confirmer la suppression' })).toBeNull()
  })

  it('change de semaine et revient à la semaine en cours', async () => {
    const { user } = await openNextWeek()
    await user.click(button('Ajouter un cours'))
    await user.click(button('Fermer'))
    await user.click(button('Semaine précédente'))
    screen.getByText('Du 21 décembre au 27 décembre 2026')
    expect(screen.queryByRole('button', { name: 'Cette semaine' })).toBeNull()
    await screen.findByText(/dimanche 27 décembre.*aujourd’hui/i)
    await user.click(button('Semaine précédente'))
    await user.click(button('Cette semaine'))
    screen.getByText('Du 21 décembre au 27 décembre 2026')
  })

  it('propose de recharger après une panne', async () => {
    setCookie(admin)
    api.mockImplementationOnce(api.getMockImplementation()!).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const { user } = openPage('/admin/planning')
    await user.click(await screen.findByRole('button', { name: 'Réessayer' }))
    await findDay('jeudi 24 décembre')
  })
})

describe('espace adhérent', () => {
  const open = async (path: string, formula = 'bea') => {
    const { id, cookie } = await createConnectedMember(admin, { formula })
    setCookie(cookie)
    return { id, ...openPage(path) }
  }

  it('annonce les prochains cours et ceux qui sont annulés', async () => {
    await cancelThursday()
    await sql(`insert into courses (first_day, weekly, start_time, end_time, audience) values ('2026-12-27', false, '08:00', '09:30', 'bea')`)
    const { user, getPath } = await open('/espace')
    const section = within(await screen.findByRole('region', { name: 'Prochains cours' }))
    section.getByText('jeudi 31 décembre, 18h, BEA et BA : Réveillon')
    const [cancelled, ...next] = section.getAllByRole('listitem').map(({ textContent }) => textContent)
    expect(cancelled).toContain('Réveillon')
    expect(next).toEqual([
      expect.stringMatching(/dimanche 27 décembre.*8h – 9h30$/),
      expect.stringMatching(/dimanche 27 décembre.*10h – 12hAvec/),
      expect.stringMatching(/lundi 28 décembre/),
    ])
    await user.click(section.getByRole('link', { name: 'Voir tout le planning' }))
    await screen.findByRole('heading', { name: 'Mon planning' })
    expect(getPath()).toBe('/espace/planning')
  })

  it('montre ses cours, ou tous ceux du club', async () => {
    await cancelThursday()
    const { user } = await open('/espace/planning', '6-11')
    expect(within(await findDay('mercredi 23 décembre')).getAllByRole('listitem')).toHaveLength(1)
    expect(within(await findDay('jeudi 24 décembre')).queryAllByRole('listitem')).toEqual([])

    await user.click(button('Tous les cours'))
    expect(within(await findDay('mercredi 23 décembre')).getAllByRole('listitem')).toHaveLength(3)
    await user.click(button('Semaine suivante'))
    await screen.findByText('jeudi 31 décembre, 18h, BEA et BA : Réveillon')
    expect(within(await findDay('jeudi 31 décembre')).queryByRole('button')).toBeNull()

    await user.click(button('Mes cours'))
    expect(screen.queryByText(/Réveillon/)).toBeNull()
  })

  it('se rétablit après une panne du planning', async () => {
    const { user } = await open('/espace/planning')
    await findDay('jeudi 24 décembre')
    api.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await user.click(button('Semaine suivante'))
    await screen.findByText('Connexion impossible. Vérifiez votre réseau puis réessayez.')
    await user.click(button('Réessayer'))
    await findDay('jeudi 31 décembre')
  })

  it('revient à la connexion si la session expire en changeant de semaine', async () => {
    const { user, getPath } = await open('/espace/planning')
    await findDay('jeudi 24 décembre')
    cookies.clear()
    await user.click(button('Semaine suivante'))
    await screen.findByLabelText('Adresse e-mail')
    expect(getPath()).toBe('/connexion')
  })

  it('renvoie une adresse inconnue vers l’accueil', async () => {
    const { getPath } = await open('/espace/inconnu')
    await screen.findByText('Bonjour Camille,')
    expect(getPath()).toBe('/espace')
  })

  it('montre la licence et le règlement de chaque personne de la famille', async () => {
    const { cookie, id } = await createConnectedMember(admin)
    await createMember(admin, { firstName: 'Noah', formula: '6-11' })
    await createMember(admin, { firstName: 'Zoé', season: '2025-2026' })
    await sql(
      `update registrations set licence_number = 'A1', licence_validated = true, amount_cents = 36050
       where member_id = $1`,
      [id],
    )
    await sql(
      `insert into payments (member_id, season, amount_cents, paid_on)
       values ($1, $2, 12000, '2026-09-01'), ($1, $2, 10050, '2026-10-01')`,
      [id, SEASON],
    )
    setCookie(cookie)
    openPage('/espace')
    const read = async (name: string) =>
      (await screen.findByRole('region', { name })).textContent.replace(/[\u00a0\u202f]/g, ' ')
    await screen.findByText('Bonjour,')
    expect(await read('Camille Exemple')).toMatch(
      new RegExp(`Saison ${SEASON}.*N° A1Validée.*360,50 €Reste 140 €120 € reçus le 1er septembre 2026100,50 € reçus le 1er octobre 2026.*Trouver le RIB`),
    )
    expect(await read('Noah Exemple')).toMatch(/6\/11 ans.*Numéro à venirEn attente.*Montant à venirEn attente.*Trouver le RIB/)
    expect(await read('Zoé Exemple')).toContain('Pas encore d’inscription pour cette saison.')
  })

  it('ne demande plus rien une fois la cotisation réglée', async () => {
    const { cookie, id } = await createConnectedMember(admin)
    await sql(`insert into payments (member_id, season, amount_cents, paid_on) values ($1, $2, 36000, '2026-09-01')`, [id, SEASON])
    setCookie(cookie)
    openPage('/espace')
    const { textContent } = await screen.findByRole('region', { name: 'Camille Exemple' })
    expect(textContent).toContain('Reçu')
    expect(textContent).not.toContain('Trouver le RIB')
  })

  it('prévient quand le compte ne suit personne', async () => {
    const { id, cookie } = await createConnectedMember(admin)
    await sql('delete from members where id = $1', [id])
    setCookie(cookie)
    openPage('/espace')
    await screen.findByText(/Votre compte n’est encore relié à aucune inscription/)
  })
})
