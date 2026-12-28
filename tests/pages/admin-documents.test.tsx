// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { api, chooseFile, cookies, openPage, setCookie, setToday } from '../support/browser'
import { files } from '../support/blob'
import { openAdminSession } from '../support/request'

const PDF = '%PDF-1.7 exemple'

beforeEach(async () => {
  setToday('2026-12-27T12:00:00Z')
  setCookie(await openAdminSession())
})

const button = (name: string | RegExp) => screen.getByRole('button', { name })
/** Ligne d'un document, trouvée par son titre. */
const getRow = (title: string) =>
  screen.getByRole('heading', { name: title }).closest<HTMLElement>('li')!
const getTitles = () => screen.getAllByRole('listitem').map((item) => within(item).getByRole('heading').textContent)
const getCount = (label: string) => screen.getByText(label).closest('div')!.querySelector('dd')!.textContent

async function openDocuments() {
  const page = openPage('/admin/documents')
  await screen.findByRole('heading', { name: 'RIB du club' })
  return page
}

async function addInvoice({ user }: Awaited<ReturnType<typeof openDocuments>>) {
  await user.click(button('Internes au bureau'))
  await user.click(button('Ajouter un document'))
  await user.type(screen.getByLabelText('Nom du document'), 'Facture gants')
  await user.selectOptions(screen.getByLabelText('Catégorie'), 'Factures')
  await chooseFile(user, screen.getByLabelText('Fichier PDF (4 Mo maximum)'), PDF)
  await user.click(button('Enregistrer'))
  await screen.findByText('Facture gants : ajouté.')
}

it('remplace le RIB, qui passe à jour', async () => {
  const { user } = await openDocuments()
  expect(getRow('RIB du club').textContent).toMatch(/À mettre à jour.*Encore sur l’ancien site/)
  const late = Number(getCount('à traiter'))

  await user.click(button('Remplacer : RIB du club, Règlement'))
  await user.selectOptions(screen.getByLabelText('Valable pour la saison'), '2026-2027')
  await chooseFile(user, screen.getByLabelText('Nouveau fichier PDF (4 Mo maximum)'), PDF)
  await user.click(button('Mettre en ligne'))

  await screen.findByText('RIB du club : nouvelle version enregistrée.')
  expect(getRow('RIB du club').textContent).toMatch(/À jourSaison 2026-2027/)
  expect(Number(getCount('à traiter'))).toBe(late - 1)
  const link = within(getRow('RIB du club')).getByRole('link', { name: /Voir/ })
  expect(link.getAttribute('href')).toBe('/api/admin/file?id=rib')
  expect(files.size).toBe(1)
})

it('masque un document, puis le publie de nouveau', async () => {
  const { user } = await openDocuments()
  await user.click(button(/Masquer.*Charte éthique/))
  await screen.findByText('Charte éthique : masqué du site.')
  expect(getRow('Charte éthique').textContent).toContain(', masqué du site')
  await user.click(button('Remplacer : Charte éthique, BEA et BA'))
  screen.getByText(/Le document est masqué/)
  await user.click(button(/Publier.*Charte éthique/))
  await screen.findByText('Charte éthique : publié sur le site.')
})

it('ajoute un document interne, puis le supprime après confirmation', async () => {
  const page = await openDocuments()
  const { user } = page
  await user.click(button('Internes au bureau'))
  screen.getByText(/Aucun document interne pour le moment/)
  await addInvoice(page)
  expect(getRow('Facture gants').textContent).toMatch(/Classé/)
  expect(within(getRow('Facture gants')).queryByRole('button', { name: /Masquer/ })).toBeNull()

  await user.click(button('Remplacer : Facture gants, Factures'))
  screen.getByText(/Seul le bureau pourra ouvrir ce fichier\. L’ancienne version sera supprimée/)
  await user.click(button('Supprimer ce document'))
  expect(files.size).toBe(1)
  await user.click(button('Confirmer la suppression'))
  await screen.findByText('Facture gants : supprimé.')
  expect(files.size).toBe(0)
})

it('explique un refus et garde le formulaire ouvert', async () => {
  const { user } = await openDocuments()
  await user.click(button('Ajouter un document'))
  await user.type(screen.getByLabelText('Nom du document'), 'Dossier')
  await chooseFile(user, screen.getByLabelText('Fichier PDF (4 Mo maximum)'), '<html>')
  await user.click(button('Enregistrer'))
  await screen.findByText('Ce fichier n’est pas un PDF.')
  expect(screen.getByLabelText<HTMLInputElement>('Nom du document').value).toBe('Dossier')
  await user.click(button('Annuler'))
  expect(screen.queryByLabelText('Nom du document')).toBeNull()
})

it('cherche, filtre ce qui est à traiter et suit la saison choisie', async () => {
  const { user } = await openDocuments()
  const all = getTitles()
  // Les documents à traiter passent en premier.
  expect(all.slice(0, 3)).toEqual(['Règlement intérieur', 'Engagement amateur', 'RIB du club'])
  await user.click(screen.getByLabelText('Seulement ceux à traiter'))
  expect(getTitles()).toEqual(all.slice(0, 3))

  await user.selectOptions(screen.getByLabelText('Saison à préparer'), '2027-2028')
  expect(getTitles()).toContain('Certificat ophtalmologique')
  await user.type(screen.getByLabelText('Rechercher un document'), 'reglement')
  expect(getTitles()).toEqual(['Règlement intérieur', 'RIB du club'])
  await user.type(screen.getByLabelText('Rechercher un document'), 'xyz')
  screen.getByText('Aucun document ne correspond à ces critères.')
})

it('propose d’ajouter le PDF manquant, et ferme le formulaire', async () => {
  const { user } = await openDocuments()
  const add = button('Ajouter le PDF : Engagement amateur, BA')
  await user.click(add)
  screen.getByLabelText('Nouveau fichier PDF (4 Mo maximum)')
  await user.click(add)
  expect(screen.queryByLabelText('Nouveau fichier PDF (4 Mo maximum)')).toBeNull()
  await user.click(add)
  await user.click(button('Annuler'))
  expect(screen.queryByLabelText('Nouveau fichier PDF (4 Mo maximum)')).toBeNull()
})

it('se rétablit après une panne, et revient à la connexion si la session expire', async () => {
  api.mockImplementationOnce(api.getMockImplementation()!).mockRejectedValueOnce(new TypeError('Failed to fetch'))
  const { user } = openPage('/admin/documents')
  await user.click(await screen.findByRole('button', { name: 'Réessayer' }))
  await waitFor(() => getRow('RIB du club'))
  cookies.clear()
  await user.click(button(/Masquer.*Charte éthique/))
  await screen.findByLabelText('Mot de passe du bureau')
})
