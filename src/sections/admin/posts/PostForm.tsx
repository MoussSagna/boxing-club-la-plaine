import { useEffect, useRef, useState, type FormEvent } from 'react'
import { SpaceButton } from '@/components/SpaceButton'
import type { PostInput } from '@/lib/admin-api'
import { cn } from '@/lib/utils'
import { Field, FileInput } from '@/sections/admin/fields'
import { CONTROL } from '@/sections/connexion/fields'
import type { Post } from '@/types'

const INPUT = cn(CONTROL, 'border-black/50')

type PostFormProps = {
  /** Absente : nouvelle actualité. */
  post: Post | undefined
  pending: boolean
  onSubmit: (input: PostInput) => void
  onCancel: () => void
  onDelete: () => void
}

export function PostForm({ post, pending, onSubmit, onCancel, onDelete }: PostFormProps) {
  const ref = useRef<HTMLFormElement>(null)
  const [confirming, setConfirming] = useState(false)

  // Le formulaire s'ouvre au-dessus de la liste : il est amené à l'écran, puis reçoit le focus.
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest' })
    ref.current?.querySelector('input')?.focus({ preventScroll: true })
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const { submitter } = event.nativeEvent as SubmitEvent
    const photo = form.get('photo')
    onSubmit({
      id: post?.id,
      title: String(form.get('title')).trim(),
      body: String(form.get('body')).trim(),
      published: submitter?.getAttribute('value') !== 'draft',
      photo: photo instanceof File && photo.size > 0 ? photo : null,
      removePhoto: form.has('removePhoto'),
    })
  }

  return (
    <form
      ref={ref}
      onSubmit={submit}
      aria-labelledby="fiche-actualite"
      data-theme="cream"
      className="mb-3.5 flex scroll-mt-4 flex-col gap-5 rounded-card p-5"
    >
      <h2 id="fiche-actualite" className="display text-2xl leading-[1.3]">
        {post ? 'Modifier l’actualité' : 'Nouvelle actualité'}
      </h2>
      <Field label="Titre">
        <input
          name="title"
          required
          maxLength={120}
          defaultValue={post?.title}
          // Entrée validerait le formulaire, donc publierait sans le vouloir.
          onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
          className={INPUT}
        />
      </Field>
      <div className="flex flex-col gap-3">
        <Field label={post?.photo ? 'Remplacer la photo (facultatif)' : 'Photo (facultatif)'}>
          <FileInput
            name="photo"
            // Sans « image/* », l'iPhone convertit lui-même ses photos HEIC en JPEG.
            accept="image/jpeg,image/png,image/webp"
            required={false}
            className={cn(
              INPUT,
              'py-2 text-sm file:mr-3 file:h-8 file:rounded-control file:border-0 file:bg-black file:px-3 file:font-medium file:text-cream',
            )}
          />
        </Field>
        {post?.photo && (
          <div className="flex flex-wrap items-center gap-4">
            <img src={post.photo} alt="Photo actuelle" className="h-20 w-30 rounded-control object-cover" />
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
              <input type="checkbox" name="removePhoto" className="size-5.5 scheme-light accent-primary" />
              Retirer la photo
            </label>
          </div>
        )}
        <p className="text-sm">Vérifiez que les personnes reconnaissables, ou leurs parents, sont d’accord.</p>
      </div>
      <Field label="Texte">
        <textarea
          name="body"
          required
          rows={9}
          maxLength={10_000}
          defaultValue={post?.body}
          className={cn(INPUT, 'h-auto resize-y py-3 leading-normal font-normal')}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <SpaceButton type="submit" value="publish" disabled={pending}>
          {pending ? 'Envoi…' : post?.published ? 'Enregistrer' : 'Publier sur le site'}
        </SpaceButton>
        {!post?.published && (
          // Un brouillon peut être enregistré sans texte.
          <SpaceButton type="submit" value="draft" formNoValidate variant="secondary" disabled={pending}>
            Garder en brouillon
          </SpaceButton>
        )}
        <SpaceButton variant="secondary" disabled={pending} onClick={onCancel}>
          Fermer
        </SpaceButton>
        {post && (
          <SpaceButton
            variant="text"
            disabled={pending}
            onClick={() => (confirming ? onDelete() : setConfirming(true))}
            className="rounded-none lg:ml-auto"
          >
            {confirming ? 'Confirmer la suppression' : 'Supprimer'}
          </SpaceButton>
        )}
      </div>
      {confirming && (
        <p role="status" className="text-sm font-semibold text-accent-text">
          Le texte et la photo seront effacés, sans retour possible.
        </p>
      )}
    </form>
  )
}
