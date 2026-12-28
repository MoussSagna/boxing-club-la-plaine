import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { SpaceButton } from '@/components/SpaceButton'
import { StatusBadge } from '@/components/StatusBadge'
import { useMembers } from '@/hooks/useMembers'
import { updateRegistration, type RegistrationInput } from '@/lib/admin-api'
import { FORMULAS } from '@/lib/calendar'
import { getCurrentSeason, getSeasons } from '@/lib/documents'
import { formatAmount, getBalance, getRegistration } from '@/lib/members'
import { cn } from '@/lib/utils'
import { ActionMessage } from '@/sections/admin/ActionMessage'
import { RegistrationForm } from '@/sections/admin/registrations/RegistrationForm'
import { CONTROL } from '@/sections/connexion/fields'
import type { AdminMember, Registration } from '@/types'

type Filter = 'all' | 'licence' | 'payment' | 'complete'

const FILTERS: { id: Filter; label: string; keep: (registration: Registration) => boolean }[] = [
  { id: 'all', label: 'Tous', keep: () => true },
  { id: 'licence', label: 'Licence à valider', keep: (item) => !item.licenceValidated },
  { id: 'payment', label: 'Paiement en attente', keep: (item) => !getBalance(item).settled },
  { id: 'complete', label: 'Complets', keep: (item) => item.licenceValidated && getBalance(item).settled },
]

function PaymentBadge({ registration }: { registration: Registration }) {
  const { paid, remaining, settled } = getBalance(registration)
  return (
    <StatusBadge done={settled}>
      {settled
        ? 'Paiement reçu'
        : paid === 0
          ? 'Paiement en attente'
          : remaining === null
            ? `${formatAmount(paid)} reçus, montant à préciser`
            : `Reste ${formatAmount(remaining)}`}
    </StatusBadge>
  )
}

/** Licences et paiements d'une saison. Les personnes s'ajoutent depuis la page Adhérents. */
export function RegistrationsSection({ onExpired }: { onExpired: (notice: string) => void }) {
  const { members, pending, message, setMessage, load, execute } = useMembers(onExpired)
  const [season, setSeason] = useState(getCurrentSeason)
  // Le tableau de bord ouvre la page sur les dossiers à traiter : `?filtre=licence`.
  const [params] = useSearchParams()
  const [filter, setFilter] = useState<Filter>(
    () => FILTERS.find(({ id }) => id === params.get('filtre'))?.id ?? 'all',
  )
  const [openId, setOpenId] = useState<string | null>(null)

  const files = (members ?? []).flatMap((member) => {
    const registration = getRegistration(member, season)
    return registration ? [{ member, registration }] : []
  })
  const { keep } = FILTERS.find(({ id }) => id === filter)!
  const visible = files.filter(({ registration }) => keep(registration))
  const opened = files.find(({ member }) => member.id === openId)

  function open(id: string | null) {
    setOpenId(id)
    setMessage(null)
  }

  async function save(member: AdminMember, input: RegistrationInput) {
    const name = `${member.firstName} ${member.lastName}`
    if (await execute(() => updateRegistration(member.id, input), `${name} : dossier enregistré.`)) setOpenId(null)
  }

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="display text-4xl leading-[1.25]">Inscriptions</h1>
          <p className="text-muted-foreground">Suivez les licences et les paiements.</p>
        </div>
        <select
          aria-label="Saison"
          value={season}
          onChange={(event) => {
            setSeason(event.target.value)
            open(null)
          }}
          className={cn(CONTROL, 'sm:w-44')}
        >
          {getSeasons(1).map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>

      <div role="group" aria-label="Filtrer les dossiers" className="mb-3 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
            className="min-h-11 cursor-pointer rounded-control border border-foreground/50 px-4 text-sm font-semibold aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {item.label}
            {members && ` (${files.filter(({ registration }) => item.keep(registration)).length})`}
          </button>
        ))}
      </div>

      <ActionMessage message={message} />

      <div className="flex flex-col-reverse gap-3.5 xl:flex-row xl:items-start">
        <div data-theme="cream" className="min-w-0 flex-1 rounded-card p-4.5">
          {members === null ? (
            pending ? (
              <p>Chargement des dossiers…</p>
            ) : (
              <SpaceButton variant="secondary" onClick={() => void load()}>
                Réessayer
              </SpaceButton>
            )
          ) : visible.length > 0 ? (
            <table className="w-full text-left text-sm max-md:block">
              <thead className="max-md:sr-only">
                <tr className="border-b border-foreground/50 [&>th]:py-3 [&>th]:pr-3 [&>th]:font-semibold">
                  <th scope="col">Nom et prénom</th>
                  <th scope="col">Licence FFB</th>
                  <th scope="col">Paiement</th>
                  <th scope="col">Dossier</th>
                </tr>
              </thead>
              <tbody className="max-md:block">
                {visible.map(({ member, registration }) => (
                  <tr
                    key={member.id}
                    className="border-b border-border max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-4 max-md:gap-y-1 max-md:py-3 md:[&>*]:py-2.5 md:[&>*]:pr-3"
                  >
                    <th scope="row" className="font-normal max-md:w-full">
                      <span className="block text-base font-semibold break-words">
                        {member.lastName} {member.firstName}
                      </span>
                      <span className="text-muted-foreground">{FORMULAS[registration.formula]}</span>
                    </th>
                    <td>
                      <StatusBadge done={registration.licenceValidated}>
                        {registration.licenceValidated ? 'Licence validée' : 'Licence à valider'}
                      </StatusBadge>
                    </td>
                    <td>
                      <PaymentBadge registration={registration} />
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => open(member.id)}
                        className="min-h-11 cursor-pointer font-semibold underline underline-offset-4"
                      >
                        Ouvrir
                        <span className="sr-only">
                          {' '}
                          le dossier de {member.firstName} {member.lastName}
                        </span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>
              {files.length > 0
                ? 'Aucun dossier dans cette liste.'
                : `Aucun inscrit pour la saison ${season}. Les inscrits s’ajoutent depuis la page Adhérents.`}
            </p>
          )}
        </div>

        {opened && (
          <RegistrationForm
            key={`${opened.member.id}-${season}`}
            {...opened}
            pending={pending}
            onSubmit={(input) => void save(opened.member, input)}
            onCancel={() => open(null)}
          />
        )}
      </div>
    </>
  )
}
