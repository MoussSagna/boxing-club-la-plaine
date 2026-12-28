import { useState } from 'react'
import { SpaceButton } from '@/components/SpaceButton'
import { useMembers } from '@/hooks/useMembers'
import {
  addMember,
  createLink,
  deleteMember,
  updateMember,
  type MemberInput,
} from '@/lib/admin-api'
import { getCurrentSeason, getSeasons, normalize } from '@/lib/documents'
import { getMemberStatus, getRegistration, MEMBER_STATUS, type MemberStatus } from '@/lib/members'
import { cn } from '@/lib/utils'
import { ActionMessage } from '@/sections/admin/ActionMessage'
import { AccessLink } from '@/sections/admin/members/AccessLink'
import { MemberForm } from '@/sections/admin/members/MemberForm'
import { MembersTable } from '@/sections/admin/members/MembersTable'
import { CONTROL } from '@/sections/connexion/fields'
import type { MembersUpdate } from '@/types'

/** Fiche ouverte : un ajout, ou un adhérent (par identifiant). */
type OpenForm = { id: string | null } | null
type Link = { token: string; email: string }

export function MembersSection({ onExpired }: { onExpired: (notice: string) => void }) {
  const { members, pending, message, setMessage, load, execute } = useMembers(onExpired)
  const [season, setSeason] = useState(getCurrentSeason)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<MemberStatus | 'all'>('all')
  const [openForm, setOpenForm] = useState<OpenForm>(null)
  const [link, setLink] = useState<Link | null>(null)

  async function run(action: () => Promise<MembersUpdate>, success: string, email?: string) {
    const update = await execute(action, success)
    if (!update) return
    setOpenForm(null)
    setLink(update.token && email ? { token: update.token, email } : null)
  }

  const search = normalize(query.trim())
  const visible = (members ?? []).filter(
    (member) =>
      (status === 'all' || getMemberStatus(member, season) === status) &&
      normalize(`${member.firstName} ${member.lastName} ${member.firstName} ${member.email}`).includes(search),
  )
  const edited = openForm?.id ? members?.find(({ id }) => id === openForm.id) : undefined

  function open(id: string | null) {
    setOpenForm({ id })
    setLink(null)
    setMessage(null)
  }

  function save(input: MemberInput) {
    const name = `${input.firstName} ${input.lastName}`
    return edited
      ? run(() => updateMember(edited.id, input), `${name} : fiche enregistrée.`, input.email)
      : run(() => addMember(input), `${name} : adhérent ajouté.`, input.email)
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="display text-4xl leading-[1.25]">Adhérents</h1>
          <p className="text-muted-foreground">Gérez les inscrits et leur accès au site.</p>
        </div>
        <SpaceButton disabled={pending || !members} onClick={() => open(null)}>
          Nouvel adhérent
        </SpaceButton>
      </div>

      <ActionMessage message={message} />

      {link && <AccessLink key={link.token} {...link} />}

      {openForm && (
        <MemberForm
          key={`${openForm.id}-${season}`}
          member={edited}
          season={season}
          pending={pending}
          onSubmit={(input) => void save(input)}
          onCancel={() => setOpenForm(null)}
          onLink={() => {
            if (edited) void run(() => createLink(edited.id), `${edited.firstName} ${edited.lastName} : nouveau lien créé.`, edited.email)
          }}
          onDelete={() => {
            if (edited) void run(() => deleteMember(edited.id), `${edited.firstName} ${edited.lastName} : supprimé.`)
          }}
        />
      )}

      <div data-theme="cream" className="rounded-card p-4.5">
        <div className="flex flex-wrap gap-3">
          <input
            type="search"
            aria-label="Rechercher un adhérent"
            placeholder="Rechercher un adhérent"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className={cn(CONTROL, 'flex-[1_1_15rem] border-black/50')}
          />
          <select
            aria-label="Filtrer par statut"
            value={status}
            onChange={(event) => setStatus(event.target.value as MemberStatus | 'all')}
            className={cn(CONTROL, 'flex-[1_1_10rem] border-black/50 sm:max-w-56')}
          >
            <option value="all">Tous les statuts</option>
            {Object.entries(MEMBER_STATUS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            aria-label="Saison"
            value={season}
            onChange={(event) => setSeason(event.target.value)}
            className={cn(CONTROL, 'flex-[1_1_10rem] border-black/50 sm:max-w-44')}
          >
            {getSeasons(1).map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>

        {members === null ? (
          pending ? (
            <p className="mt-5">Chargement des adhérents…</p>
          ) : (
            <SpaceButton variant="secondary" className="mt-5" onClick={() => void load()}>
              Réessayer
            </SpaceButton>
          )
        ) : visible.length > 0 ? (
          <>
            <p className="mt-4 text-sm text-muted-foreground">
              {visible.length} {visible.length > 1 ? 'adhérents' : 'adhérent'}, dont{' '}
              {visible.filter((member) => getRegistration(member, season)).length} pour la saison {season}
            </p>
            <MembersTable members={visible} season={season} onOpen={open} />
          </>
        ) : (
          <p className="mt-5">
            {members.length > 0
              ? 'Aucun adhérent ne correspond.'
              : 'Aucun adhérent pour le moment. Ajoutez le premier avec « Nouvel adhérent ».'}
          </p>
        )}
      </div>
    </>
  )
}
