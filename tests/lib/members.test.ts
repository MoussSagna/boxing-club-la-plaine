import { describe, expect, it } from 'vitest'
import { getSeasonYear, getStatus } from '@/lib/documents'
import { getBalance, getFormulas, getMemberStatus } from '@/lib/members'
import type { ClubDocument, Member, Registration } from '@/types'

const SEASON = '2026-2027'

const PAID = { amountCents: 36_000, paidOn: '2026-09-15' }

const createMember = (registration?: Partial<Registration>): Member => ({
  id: 'camille',
  firstName: 'Camille',
  lastName: 'Exemple',
  registrations: registration
    ? [
        {
          season: SEASON,
          formula: 'bea',
          licenceNumber: null,
          licenceValidated: false,
          amountCents: 36_000,
          payments: [],
          ...registration,
        },
      ]
    : [],
})

describe('statut d’un adhérent', () => {
  it.each([
    ['unregistered', undefined],
    ['unregistered', { season: '2025-2026', licenceValidated: true, payments: [PAID] }],
    ['waiting', {}],
    ['waiting', { licenceValidated: true }],
    ['waiting', { payments: [PAID] }],
    ['waiting', { licenceValidated: true, payments: [{ ...PAID, amountCents: 35_999 }] }],
    ['complete', { licenceValidated: true, payments: [PAID] }],
  ])('%s pour %j', (status, registration) => {
    expect(getMemberStatus(createMember(registration), SEASON)).toBe(status)
  })
})

it.each([
  [36_000, [], { paid: 0, remaining: 36_000, settled: false }],
  [36_000, [10_000, 5_050], { paid: 15_050, remaining: 20_950, settled: false }],
  [36_000, [10_000, 26_000], { paid: 36_000, remaining: 0, settled: true }],
  [0, [], { paid: 0, remaining: 0, settled: true }],
  [null, [10_000], { paid: 10_000, remaining: null, settled: false }],
])('déduit les versements d’une cotisation de %j : %j', (amountCents, amounts, balance) => {
  const payments = amounts.map((amount) => ({ amountCents: amount, paidOn: '2026-09-15' }))
  expect(getBalance({ amountCents, payments })).toEqual(balance)
})

it('réunit les formules de la saison pour toute la famille', () => {
  const family = [createMember({ formula: 'ba' }), createMember({ formula: '6-11' }), createMember()]
  expect(getFormulas(family, SEASON)).toEqual(['ba', '6-11'])
  expect(getFormulas(family, '2025-2026')).toEqual([])
})

it('change de saison en juillet', () => {
  expect(getSeasonYear(new Date(2027, 5, 30))).toBe(2026)
  expect(getSeasonYear(new Date(2027, 6, 1))).toBe(2027)
})

describe('statut d’un document', () => {
  const document: ClubDocument = {
    id: 'dossier',
    title: 'Dossier',
    space: 'site',
    category: 'bea',
    season: SEASON,
    href: '/dossier.pdf',
    file: null,
    hidden: false,
  }

  it.each([
    ['current', {}],
    ['late', { season: '2025-2026' }],
    ['late', { legacy: true }],
    ['undated', { season: null }],
    ['missing', { href: null }],
    ['filed', { space: 'club', category: 'factures', season: '2025-2026' }],
    ['late', { space: 'club', category: 'assurance', season: '2025-2026' }],
  ] as const)('%s pour %j', (status, change) => {
    expect(getStatus({ ...document, ...change }, SEASON)).toBe(status)
  })
})
