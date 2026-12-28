// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { coaches, currentCoaches, getCoachName } from '@/data/coaches'
import { CONTACT, PHONE_HREF } from '@/data/contact'
import { REGISTRATION } from '@/data/registration'
import { scheduleDays } from '@/data/schedule'
import { SITE } from '@/data/site'
import { formatTime } from '@/lib/schedule'
import { ClubTestimonials } from '@/sections/club/ClubTestimonials'
import { PATCH as hide } from '../../api/admin/documents'
import { sql } from '../support/postgres'
import { api } from '../support/browser'
import { call, openAdminSession } from '../support/request'
import { visit } from '../support/site'

const sessions = scheduleDays.flatMap((day) => day.sessions)

describe('planning public', () => {
  it.each(['/', '/planning'])('montre chaque séance officielle, avec ses coachs, sur %s', async (path) => {
    await visit(path)
    const rows = [...document.querySelectorAll('[data-schedule-session]')].map(({ textContent }) => textContent)
    expect(rows).toHaveLength(sessions.length)
    sessions.forEach(({ start, end, coachIds, disciplines, ageRange }, index) => {
      const expected = [formatTime(start), formatTime(end), ...coachIds.map(getCoachName), ...disciplines, ageRange ?? '']
      for (const text of expected) expect(rows[index]).toContain(text)
    })
  })

  it('n’a que des séances possibles, avec des coachs actuels', () => {
    const current = currentCoaches.map(({ id }) => id)
    for (const { start, end, coachIds } of sessions) {
      expect(start < end).toBe(true)
      expect(current).toEqual(expect.arrayContaining(coachIds))
    }
    expect(new Set(sessions.map(({ id }) => id)).size).toBe(sessions.length)
  })

  it('refuse un coach inconnu', () => {
    expect(() => getCoachName('inconnu')).toThrow('Encadrant inconnu')
  })
})

it('ne présente que les coachs actuels', async () => {
  await visit('/coachs')
  const names = within(screen.getByRole('region', { name: 'Les coachs' }))
    .getAllByRole('heading', { level: 2 })
    .map(({ textContent }) => textContent.toLowerCase().replace(/\s/g, ''))
  expect(names).toEqual(currentCoaches.map(({ name }) => name.toLowerCase().replace(/\s/g, '')))
  for (const { name, status } of coaches) if (status !== 'current') expect(document.body.textContent).not.toContain(name)
})

it('donne les coordonnées officielles, les mêmes que pour les moteurs de recherche', async () => {
  await visit('/contact')
  const main = within(screen.getByRole('main'))
  expect(main.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(
    expect.arrayContaining([`mailto:${CONTACT.email}`, PHONE_HREF]),
  )
  const [, json] = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(readFileSync('index.html', 'utf8'))!
  expect(JSON.parse(json!)).toMatchObject({
    name: SITE.name,
    email: CONTACT.email,
    address: { streetAddress: CONTACT.address, postalCode: CONTACT.postalCode },
  })
})

describe('documents de la page Inscription', () => {
  const getLink = (name: RegExp) => screen.getByRole('link', { name }).getAttribute('href')
  const MISSING = REGISTRATION.steps.documents.missing

  it('ouvre la version déposée par le bureau, et retire un document masqué', async () => {
    const cookie = await openAdminSession()
    const hidden = await call(hide, 'admin/documents', {
      method: 'PATCH',
      cookie,
      body: { id: 'charte-ethique', hidden: true },
    })
    expect(hidden.status).toBe(200)
    await sql(
      `insert into documents (id, position, title, space, category, file_pathname, file_name, file_size, file_uploaded_at)
       values ('rib', 9, 'RIB du club', 'site', 'reglement', 'documents/rib/x.pdf', 'rib.pdf', 10, now())`,
    )
    await visit('/inscription')
    await waitFor(() => expect(getLink(/Télécharger le RIB/)).toBe('/documents/rib.pdf'))
    expect(screen.queryByText('Charte éthique')).toBeNull()
  })

  it('garde les fichiers livrés avec le site si le service ne répond pas', async () => {
    api.mockRejectedValue(new TypeError('Failed to fetch'))
    await visit('/inscription')
    expect(getLink(/Télécharger la demande de cours d’essai/)).toBe('/assets/documents/demande-cours-essai.pdf')
    expect(screen.getAllByText('Charte éthique', { exact: false })).toHaveLength(2)
    expect(screen.getAllByText(MISSING)).toHaveLength(1)
  })

  it('ignore une réponse en erreur', async () => {
    api.mockResolvedValue(Response.json({ error: 'panne' }, { status: 500 }))
    await visit('/inscription')
    await waitFor(() => expect(api).toHaveBeenCalled())
    expect(getLink(/Télécharger la demande de cours d’essai/)).toBe('/assets/documents/demande-cours-essai.pdf')
  })

  it('donne le tarif des adultes', async () => {
    await visit('/inscription')
    expect(screen.getAllByText(/^360\s€$/)).toHaveLength(2)
  })
})

describe('témoignages du club', () => {
  const content = { eyebrow: 'Ils le disent', title: 'Paroles de membres', items: [] }

  it('n’affiche rien tant qu’il n’y en a pas', () => {
    const { container } = render(<ClubTestimonials content={content} />)
    expect(container.childElementCount).toBe(0)
  })

  it('affiche la citation, l’auteur et la précision', () => {
    const items = [
      { id: 'a', quote: 'Un vrai club familial.', author: 'Camille', detail: 'Boxe loisir' },
      { id: 'b', quote: 'On progresse vite.', author: 'Noah' },
    ]
    render(<ClubTestimonials content={{ ...content, items }} />)
    const region = within(screen.getByRole('region', { name: 'Paroles de membres' }))
    expect(region.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
      '« Un vrai club familial. »CamilleBoxe loisir',
      '« On progresse vite. »Noah',
    ])
  })
})
