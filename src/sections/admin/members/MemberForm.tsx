import { useEffect, useRef, useState, type FormEvent } from 'react'
import { SpaceButton } from '@/components/SpaceButton'
import type { MemberInput } from '@/lib/admin-api'
import { FORMULAS } from '@/lib/calendar'
import { getRegistration } from '@/lib/members'
import { cn } from '@/lib/utils'
import { Field } from '@/sections/admin/fields'
import { CONTROL } from '@/sections/connexion/fields'
import type { AdminMember } from '@/types'

const INPUT = cn(CONTROL, 'border-black/50')

type MemberFormProps = {
  /** Absent : nouvel adhérent. */
  member: AdminMember | undefined
  season: string
  pending: boolean
  onSubmit: (input: MemberInput) => void
  onCancel: () => void
  onLink: () => void
  onDelete: () => void
}

export function MemberForm({ member, season, pending, onSubmit, onCancel, onLink, onDelete }: MemberFormProps) {
  const ref = useRef<HTMLFormElement>(null)
  const [confirming, setConfirming] = useState(false)
  const registration = member && getRegistration(member, season)

  // La fiche s'ouvre au-dessus de la liste : elle est amenée à l'écran, puis reçoit le focus.
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest' })
    ref.current?.querySelector('input')?.focus({ preventScroll: true })
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const read = (name: string) => String(form.get(name) ?? '').trim()
    onSubmit({
      firstName: read('firstName'),
      lastName: read('lastName'),
      email: read('email'),
      formula: read('formula') as MemberInput['formula'],
      season,
    })
  }

  return (
    <form
      ref={ref}
      onSubmit={submit}
      aria-labelledby="fiche-adherent"
      data-theme="cream"
      className="mb-3.5 flex scroll-mt-4 flex-col gap-5 rounded-card p-5"
    >
      <h2 id="fiche-adherent" className="display text-2xl leading-[1.3]">
        {member ? `${member.firstName} ${member.lastName}` : 'Nouvel adhérent'}
      </h2>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Prénom">
          <input name="firstName" required maxLength={80} defaultValue={member?.firstName} className={INPUT} />
        </Field>
        <Field label="Nom">
          <input name="lastName" required maxLength={80} defaultValue={member?.lastName} className={INPUT} />
        </Field>
        <Field label="Adresse e-mail (celle du parent pour un enfant)">
          <input
            name="email"
            type="email"
            required
            maxLength={254}
            defaultValue={member?.email}
            placeholder="prenom@exemple.fr"
            className={INPUT}
          />
        </Field>
        <Field label={`Formule pour la saison ${season}`}>
          <select name="formula" required={!member} defaultValue={registration?.formula ?? ''} className={INPUT}>
            {!registration && <option value="">{member ? 'Pas inscrit cette saison' : 'Choisir une formule'}</option>}
            {Object.entries(FORMULAS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {!member && (
        <p className="text-sm">
          Un lien s’affichera ensuite, à envoyer à l’adhérent pour qu’il choisisse son mot de passe. Plusieurs
          personnes d’une famille peuvent partager la même adresse e-mail.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <SpaceButton type="submit" disabled={pending}>
          {member ? 'Enregistrer' : 'Créer l’accès'}
        </SpaceButton>
        <SpaceButton variant="secondary" disabled={pending} onClick={onCancel}>
          Fermer
        </SpaceButton>
        {member && (
          <>
            <SpaceButton variant="secondary" disabled={pending} onClick={onLink}>
              {member.access === 'active' ? 'Lien pour un nouveau mot de passe' : 'Nouveau lien d’accès'}
            </SpaceButton>
            <SpaceButton
              variant="text"
              disabled={pending}
              onClick={() => (confirming ? onDelete() : setConfirming(true))}
              className="rounded-none lg:ml-auto"
            >
              {confirming ? 'Confirmer la suppression' : 'Supprimer'}
            </SpaceButton>
          </>
        )}
      </div>
      {confirming && (
        <p role="status" className="text-sm font-semibold text-accent-text">
          Sa fiche, ses licences et ses règlements seront effacés, sans retour possible.
        </p>
      )}
    </form>
  )
}
