import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  deleteDocument,
  getDocuments,
  setHidden,
  signOut,
  uploadDocument,
} from '@/lib/admin-api'
import { ApiError } from '@/lib/api'
import { getCategoryLabel, getCurrentSeason, getStatus, needsAction, normalize } from '@/lib/documents'
import { cn } from '@/lib/utils'
import { AdminHeader } from '@/sections/admin/AdminHeader'
import { DocumentRow } from '@/sections/admin/DocumentRow'
import { CONTROL } from '@/sections/admin/fields'
import { NewDocumentForm } from '@/sections/admin/NewDocumentForm'
import type { ClubDocument, DocumentSpace } from '@/types'

const SPACES: { id: DocumentSpace; label: string; intro: string }[] = [
  {
    id: 'site',
    label: 'Sur le site',
    intro: 'Ce que les adhérents téléchargent sur la page Inscription.',
  },
  {
    id: 'club',
    label: 'Internes au bureau',
    intro: 'Visibles uniquement ici, jamais sur le site.',
  },
]

/** Formulaire ouvert : l'ajout, ou le document en cours de remplacement. */
const NEW = 'new'

type Message = { kind: 'success' | 'error'; text: string }

export function AdminDashboard({ onSignedOut }: { onSignedOut: (notice: string) => void }) {
  const [documents, setDocuments] = useState<ClubDocument[] | null>(null)
  const [space, setSpace] = useState<DocumentSpace>('site')
  const [season, setSeason] = useState(getCurrentSeason)
  const [query, setQuery] = useState('')
  const [onlyTodo, setOnlyTodo] = useState(false)
  const [openForm, setOpenForm] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<Message | null>(null)

  /** Exécute une action, met la liste à jour et annonce le résultat. */
  async function run(action: () => Promise<ClubDocument[]>, success?: string) {
    setPending(true)
    setMessage(null)
    try {
      setDocuments(await action())
      if (success) {
        setOpenForm(null)
        setMessage({ kind: 'success', text: success })
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return onSignedOut(error.message)
      setMessage({ kind: 'error', text: (error as Error).message })
    } finally {
      setPending(false)
    }
  }

  // Chargement initial uniquement.
  useEffect(() => {
    void run(getDocuments)
    // oxlint-disable-next-line react/exhaustive-deps
  }, [])

  async function leave() {
    try {
      await signOut()
      onSignedOut('')
    } catch (error) {
      setMessage({ kind: 'error', text: (error as Error).message })
    }
  }

  const all = documents ?? []
  const onSite = all.filter((document) => document.space === 'site')
  const count = (...statuses: string[]) =>
    onSite.filter((document) => statuses.includes(getStatus(document, season))).length

  const search = normalize(query.trim())
  const visible = all.filter(
    (document) =>
      document.space === space &&
      (!onlyTodo || needsAction(document, season)) &&
      normalize(`${document.title} ${getCategoryLabel(document)}`).includes(search),
  )
  // Ce qui demande une action passe en premier ; l'ordre d'origine est gardé ensuite.
  const sorted = [
    ...visible.filter((document) => needsAction(document, season)),
    ...visible.filter((document) => !needsAction(document, season)),
  ]
  const isFiltered = search !== '' || onlyTodo

  function openSpace(id: DocumentSpace) {
    setSpace(id)
    setOpenForm(null)
    setMessage(null)
  }

  return (
    <div data-theme="cream" className="min-h-dvh">
      <AdminHeader
        season={season}
        onSeasonChange={setSeason}
        onSignOut={() => void leave()}
        counts={[
          { label: 'à traiter', value: count('missing', 'late'), rule: 'border-primary' },
          { label: 'à jour pour la saison', value: count('current'), rule: 'border-foreground' },
          { label: 'sans saison', value: count('undated'), rule: 'border-muted-foreground' },
        ]}
      />

      <main className="container-site py-8 lg:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div role="group" aria-label="Type de documents" className="flex flex-wrap">
            {SPACES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={space === id}
                onClick={() => openSpace(id)}
                className="min-h-13 cursor-pointer border border-foreground px-4 text-small font-semibold aria-pressed:bg-foreground aria-pressed:text-background sm:px-6"
              >
                {label}
              </button>
            ))}
          </div>
          <Button disabled={pending || !documents} onClick={() => setOpenForm(NEW)}>
            Ajouter un document
          </Button>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
          <input
            type="search"
            aria-label="Rechercher un document"
            placeholder="Rechercher un document"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className={cn(CONTROL, 'sm:max-w-md placeholder:text-black/60')}
          />
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-small font-medium">
            <input
              type="checkbox"
              checked={onlyTodo}
              onChange={(event) => setOnlyTodo(event.target.checked)}
              className="size-5 scheme-light accent-primary"
            />
            Seulement ceux à traiter
          </label>
        </div>

        <p className="mt-4 text-small text-muted-foreground">
          {SPACES.find(({ id }) => id === space)?.intro}
        </p>
        <div aria-live="polite" className="my-4 min-h-6">
          {message && (
            <p className={cn('font-semibold', message.kind === 'error' && 'text-accent-text')}>
              {message.text}
            </p>
          )}
        </div>

        {openForm === NEW && (
          <NewDocumentForm
            key={space}
            space={space}
            season={season}
            pending={pending}
            onCancel={() => setOpenForm(null)}
            onSubmit={(form) => run(() => uploadDocument(form), `${String(form.get('title'))} : ajouté.`)}
          />
        )}

        {documents === null ? (
          pending ? (
            <p>Chargement des documents…</p>
          ) : (
            <Button variant="secondary" onClick={() => void run(getDocuments)}>
              Réessayer
            </Button>
          )
        ) : sorted.length > 0 ? (
          <ul className="border-b border-foreground">
            {sorted.map((document) => (
              <DocumentRow
                key={document.id}
                document={document}
                season={season}
                editing={openForm === document.id}
                pending={pending}
                onEdit={() => {
                  setOpenForm(document.id)
                  setMessage(null)
                }}
                onClose={() => setOpenForm(null)}
                onUpload={(form) =>
                  run(() => uploadDocument(form), `${document.title} : nouvelle version enregistrée.`)
                }
                onToggle={() =>
                  run(
                    () => setHidden(document.id, !document.hidden),
                    `${document.title} : ${document.hidden ? 'publié sur le site' : 'masqué du site'}.`,
                  )
                }
                onDelete={() => run(() => deleteDocument(document.id), `${document.title} : supprimé.`)}
              />
            ))}
          </ul>
        ) : (
          <p className="border-t border-foreground pt-6">
            {isFiltered
              ? 'Aucun document ne correspond à ces critères.'
              : 'Aucun document interne pour le moment. Ajoutez le premier : statuts, PV, facture, assurance…'}
          </p>
        )}
      </main>
    </div>
  )
}
