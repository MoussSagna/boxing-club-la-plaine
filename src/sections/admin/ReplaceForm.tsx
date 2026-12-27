import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { BASE_DOCUMENTS } from '@/data/documents'
import { getSeasons, getStatus } from '@/lib/documents'
import { CONTROL, Field, FileInput, SeasonOptions } from '@/sections/admin/fields'
import type { ClubDocument } from '@/types'

type ReplaceFormProps = {
  id: string
  document: ClubDocument
  season: string
  pending: boolean
  onSubmit: (form: FormData) => void
  onDelete: () => void
  onCancel: () => void
}

/** Dépôt d'une nouvelle version, ouvert sous le document concerné. */
export function ReplaceForm({ id, document, season, pending, onSubmit, onDelete, onCancel }: ReplaceFormProps) {
  const [confirming, setConfirming] = useState(false)
  const onSite = document.space === 'site'
  const isAdded = !BASE_DOCUMENTS.some((item) => item.id === document.id)
  const dated = document.season !== null || getStatus(document, season) === 'missing'

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    form.set('id', document.id)
    onSubmit(form)
  }

  return (
    <form
      id={id}
      onSubmit={submit}
      className="mt-5 flex flex-col gap-5 border border-foreground bg-white p-5 lg:p-6"
    >
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Nouveau fichier PDF (4 Mo maximum)">
          <FileInput name="file" autoFocus />
        </Field>
        <Field label="Valable pour la saison">
          <select name="season" defaultValue={dated ? season : ''} className={CONTROL}>
            <SeasonOptions seasons={getSeasons(5)} />
          </select>
        </Field>
      </div>
      <p className="text-small">
        {onSite
          ? 'La page Inscription ouvrira ce nouveau fichier d’ici une à deux minutes.'
          : 'Seul le bureau pourra ouvrir ce fichier.'}
        {document.file && ' L’ancienne version sera supprimée.'}
        {document.hidden && ' Le document est masqué : publiez-le ensuite pour qu’il soit visible.'}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? 'Envoi…' : onSite && !document.hidden ? 'Mettre en ligne' : 'Enregistrer'}
        </Button>
        <Button variant="secondary" disabled={pending} onClick={onCancel}>
          Annuler
        </Button>
        {isAdded && (
          <Button
            variant="text"
            disabled={pending}
            onClick={() => (confirming ? onDelete() : setConfirming(true))}
            className="md:ml-auto"
          >
            {confirming ? 'Confirmer la suppression' : 'Supprimer ce document'}
          </Button>
        )}
      </div>
    </form>
  )
}
