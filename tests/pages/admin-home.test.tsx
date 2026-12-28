// @vitest-environment jsdom
import { screen, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { api, cookies, openPage, setCookie, setToday } from '../support/browser'
import { createMember } from '../support/members'
import { sql } from '../support/postgres'
import { openAdminSession } from '../support/request'

let admin: string
beforeEach(async () => {
  setToday('2026-12-28T12:00:00Z')
  admin = await openAdminSession()
  setCookie(admin)
})

async function openHome() {
  const page = openPage('/admin')
  await screen.findByRole('heading', { name: 'Les deux prochaines semaines' })
  return page
}
const getCards = () => within(screen.getAllByRole('list')[0]!).getAllByRole('link').map(({ textContent }) => textContent)
const cancel = (session: string, day: string) =>
  sql(`insert into cancellations (session_id, day, reason) values ($1, $2, 'réveillon')`, [session, day])

it('compte les dossiers de la saison, et ouvre ceux à traiter', async () => {
  const { id } = await createMember(admin)
  await createMember(admin, { firstName: 'Noah' })
  await createMember(admin, { firstName: 'Ancienne', season: '2025-2026' })
  await sql(`update registrations set licence_validated = true where member_id = $1`, [id])

  const { user, getPath } = await openHome()
  expect(getCards()).toEqual([
    '2 adhérents inscrits',
    '1 licence à valider',
    '2 paiements en attente',
    '3 documents à mettre à jour',
  ])
  await user.click(screen.getByRole('link', { name: /2 ?paiements en attente/ }))
  await screen.findByRole('button', { name: 'Tous (2)' })
  expect(getPath()).toBe('/admin/inscriptions')
  const filters = within(screen.getByRole('group', { name: 'Filtrer les dossiers' }))
  expect(filters.getByRole('button', { pressed: true }).textContent).toBe('Paiement en attente (2)')
})

it('annonce les cours annulés des deux prochaines semaines seulement', async () => {
  await cancel('thursday-1800', '2026-12-31')
  await cancel('monday-1800', '2027-01-11')
  await openHome()
  const section = within(screen.getByRole('region', { name: 'Les deux prochaines semaines' }))
  expect(section.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
    expect.stringMatching(/^jeudi 31 décembre.* : réveillon$/),
  ])
})

it('le dit quand aucun cours n’est annulé, même sans adhérent', async () => {
  await openHome()
  expect(getCards()[0]).toBe('0 adhérent inscrit')
  screen.getByText('Aucun cours annulé.')
})

it('se rétablit après une panne, et revient à la connexion si la session expire', async () => {
  api.mockImplementationOnce(api.getMockImplementation()!).mockRejectedValueOnce(new TypeError('Failed to fetch'))
  const { user } = openPage('/admin')
  const retry = await screen.findByRole('button', { name: 'Réessayer' })
  await user.click(retry)
  await screen.findByText('Aucun cours annulé.')
  cookies.clear()
  await user.click(screen.getByRole('link', { name: 'Adhérents' }))
  await screen.findByLabelText('Mot de passe du bureau')
})

it('ramène une adresse inconnue au tableau de bord', async () => {
  const { getPath } = openPage('/admin/inconnu')
  await screen.findByText('Aucun cours annulé.')
  expect(getPath()).toBe('/admin')
})
