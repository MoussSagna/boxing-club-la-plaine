import { StatusBadge } from '@/components/StatusBadge'
import { FORMULAS } from '@/lib/calendar'
import { getMemberStatus, getRegistration, MEMBER_STATUS } from '@/lib/members'
import type { AdminMember } from '@/types'

const ACCESS: Record<AdminMember['access'], string> = {
  active: 'Mot de passe choisi',
  pending: 'Lien pas encore utilisé',
  expired: 'Lien à refaire',
}

type MembersTableProps = {
  members: AdminMember[]
  season: string
  onOpen: (id: string) => void
}

/** Tableau sur grand écran ; sur téléphone, chaque ligne devient un bloc. */
export function MembersTable({ members, season, onOpen }: MembersTableProps) {
  return (
    <table className="mt-2 w-full text-left text-sm max-md:block">
      <thead className="max-md:sr-only">
        <tr className="border-b border-foreground/50 [&>th]:py-3 [&>th]:pr-3 [&>th]:font-semibold">
          <th scope="col">Nom et prénom</th>
          <th scope="col">Formule</th>
          <th scope="col">Statut</th>
          <th scope="col">Accès au site</th>
          <th scope="col">Fiche</th>
        </tr>
      </thead>
      <tbody className="max-md:block">
        {members.map((member) => {
          const status = getMemberStatus(member, season)
          const registration = getRegistration(member, season)
          return (
            <tr
              key={member.id}
              className="border-b border-border max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-4 max-md:gap-y-1 max-md:py-3 md:[&>*]:py-2.5 md:[&>*]:pr-3"
            >
              <th scope="row" className="font-normal max-md:w-full">
                <span className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-black text-xs font-semibold text-cream uppercase"
                  >
                    {member.lastName[0]}
                    {member.firstName[0]}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-base font-semibold break-words">
                      {member.lastName} {member.firstName}
                    </span>
                    <span className="block break-all text-muted-foreground">{member.email}</span>
                  </span>
                </span>
              </th>
              <td>{registration ? FORMULAS[registration.formula] : 'Aucune'}</td>
              <td>
                <StatusBadge done={status === 'complete'}>{MEMBER_STATUS[status]}</StatusBadge>
              </td>
              <td>{ACCESS[member.access]}</td>
              <td>
                <button
                  type="button"
                  onClick={() => onOpen(member.id)}
                  className="min-h-11 cursor-pointer font-semibold underline underline-offset-4"
                >
                  Ouvrir
                  <span className="sr-only">
                    {' '}
                    la fiche de {member.firstName} {member.lastName}
                  </span>
                </button>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
