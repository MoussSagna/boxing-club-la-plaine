import type { FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { CLUB_CATEGORIES, getSeasons, SITE_CATEGORIES } from '@/lib/documents'
import { CONTROL, Field, FileInput, SeasonOptions } from '@/sections/admin/fields'
import type { DocumentSpace } from '@/types'

/** L'essai et le RIB ont un emplacement unique sur le site : on les remplace, on n'en ajoute pas. */
const { 'bea-ba': both, bea, ba } = SITE_CATEGORIES
const CATEGORIES = { site: { 'bea-ba': both, bea, ba }, club: CLUB_CATEGORIES }

type NewDocumentFormProps = {
  space: DocumentSpace
  season: string
  pending: boolean
  onSubmit: (form: FormData) => void
  onCancel: () => void
}

export function NewDocumentForm({ space, season, pending, onSubmit, onCancel }: NewDocumentFormProps) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    form.set('space', space)
    onSubmit(form)
  }

  return (
    <form
      onSubmit={submit}
      aria-labelledby="nouveau-document"
      className="mb-8 flex flex-col gap-6 border border-foreground bg-white p-5 lg:p-6"
    >
      <h2 id="nouveau-document" className="display text-heading">
        {space === 'site' ? 'Nouveau document du site' : 'Nouveau document interne'}
      </h2>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <Field label="Nom du document">
          <input name="title" required maxLength={80} autoFocus className={CONTROL} />
        </Field>
        <Field label={space === 'site' ? 'Pour qui' : 'Catégorie'}>
          <select name="category" className={CONTROL}>
            {Object.entries(CATEGORIES[space]).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Saison">
          <select name="season" defaultValue={season} className={CONTROL}>
            <SeasonOptions seasons={getSeasons(5)} />
          </select>
        </Field>
        <Field label="Fichier PDF (4 Mo maximum)">
          <FileInput name="file" />
        </Field>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? 'Envoi…' : 'Enregistrer'}
        </Button>
        <Button variant="secondary" disabled={pending} onClick={onCancel}>
          Annuler
        </Button>
      </div>
    </form>
  )
}
