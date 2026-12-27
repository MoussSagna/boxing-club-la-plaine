import { useEffect, useRef, useState, type FormEvent } from 'react'
import { SpaceButton } from '@/components/SpaceButton'
import { getCoachName } from '@/data/coaches'
import { describeSession, type DatedSession } from '@/lib/calendar'
import { cn } from '@/lib/utils'
import { Field } from '@/sections/admin/fields'
import { CONTROL } from '@/sections/connexion/fields'

type SessionFormProps = {
  session: DatedSession
  pending: boolean
  onCancelSession: (reason: string) => void
  onRestore: () => void
  onDelete: () => void
  onClose: () => void
}

/** Cours choisi dans le planning : l'annuler ce jour-là, le rétablir, ou supprimer un cours ajouté. */
export function SessionForm({ session, pending, onCancelSession, onRestore, onDelete, onClose }: SessionFormProps) {
  const ref = useRef<HTMLFormElement>(null)
  const [confirming, setConfirming] = useState(false)
  const cancelled = session.cancelled !== undefined

  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest' })
    ref.current?.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true })
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (cancelled) onRestore()
    else onCancelSession(String(new FormData(event.currentTarget).get('reason')))
  }

  return (
    <form
      ref={ref}
      onSubmit={submit}
      aria-labelledby="cours-choisi"
      data-theme="cream"
      className="mb-3.5 flex scroll-mt-4 flex-col gap-4 rounded-card p-5"
    >
      <div>
        <h2 id="cours-choisi" className="display text-2xl leading-[1.3]">
          {cancelled ? 'Rétablir ce cours ?' : 'Annuler ce cours ?'}
        </h2>
        <p className="first-letter:uppercase">{describeSession(session)}</p>
        {session.coachIds.length > 0 && (
          <p className="text-sm text-muted-foreground">Avec {session.coachIds.map(getCoachName).join(' et ')}</p>
        )}
        {cancelled && <p className="text-sm font-semibold">Annulé : {session.cancelled}</p>}
      </div>
      {!cancelled && (
        <Field label="Raison affichée aux adhérents">
          <input
            name="reason"
            required
            maxLength={120}
            placeholder="Exemple : coach absent"
            className={cn(CONTROL, 'max-w-xl border-black/50')}
          />
        </Field>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <SpaceButton type="submit" disabled={pending}>
          {cancelled ? 'Rétablir le cours' : 'Annuler le cours'}
        </SpaceButton>
        <SpaceButton variant="secondary" disabled={pending} onClick={onClose}>
          Fermer
        </SpaceButton>
        {session.added && (
          <SpaceButton
            variant="text"
            disabled={pending}
            onClick={() => (confirming ? onDelete() : setConfirming(true))}
            className="rounded-none whitespace-normal md:ml-auto"
          >
            {confirming
              ? session.added.weekly
                ? 'Confirmer : supprimer toutes les semaines'
                : 'Confirmer la suppression'
              : 'Supprimer ce cours ajouté'}
          </SpaceButton>
        )}
      </div>
    </form>
  )
}
