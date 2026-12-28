import { useEffect, useState } from 'react'
import { SpaceButton } from '@/components/SpaceButton'
import { AppLink } from '@/components/ui/link'
import { ROUTES } from '@/data/navigation'
import { scheduleDays } from '@/data/schedule'
import { useAdminAction } from '@/hooks/useAdminAction'
import { getDocuments, getMembers, getPlanning } from '@/lib/admin-api'
import { addDays, getClubNow, getUpcomingSessions } from '@/lib/calendar'
import { getCurrentSeason, needsAction } from '@/lib/documents'
import { getBalance, getRegistration } from '@/lib/members'
import { ActionMessage } from '@/sections/admin/ActionMessage'
import { CancelledCourses } from '@/sections/espace/CancelledCourses'

/** Ce qui attend le bureau aujourd'hui. Rien n'est enregistré ici : tout vient des autres pages. */
async function loadSummary() {
  const now = getClubNow()
  const season = getCurrentSeason()
  const [{ members }, documents, changes] = await Promise.all([
    getMembers(),
    getDocuments(),
    getPlanning({ from: now.day, to: addDays(now.day, 13) }),
  ])
  const registrations = members.flatMap((member) => getRegistration(member, season) ?? [])
  return {
    season,
    registered: registrations.length,
    licences: registrations.filter(({ licenceValidated }) => !licenceValidated).length,
    payments: registrations.filter((registration) => !getBalance(registration).settled).length,
    documents: documents.filter((item) => item.space === 'site' && needsAction(item, season)).length,
    cancelled: getUpcomingSessions({ days: scheduleDays, changes, formulas: [], now }).filter(
      (session) => session.cancelled,
    ),
  }
}

type Summary = Awaited<ReturnType<typeof loadSummary>>

const plural = (count: number, one: string, many: string) => (count > 1 ? many : one)

const getCards = ({ registered, licences, payments, documents }: Summary) => [
  { value: registered, label: plural(registered, 'adhérent inscrit', 'adhérents inscrits'), href: ROUTES.adminInscriptions },
  { value: licences, label: plural(licences, 'licence à valider', 'licences à valider'), href: `${ROUTES.adminInscriptions}?filtre=licence` },
  { value: payments, label: plural(payments, 'paiement en attente', 'paiements en attente'), href: `${ROUTES.adminInscriptions}?filtre=payment` },
  { value: documents, label: plural(documents, 'document à mettre à jour', 'documents à mettre à jour'), href: ROUTES.adminDocuments },
]

export function HomeSection({ onExpired }: { onExpired: (notice: string) => void }) {
  const [summary, setSummary] = useState<Summary | null>(null)
  const { pending, message, settle, execute } = useAdminAction(onExpired)

  useEffect(() => {
    void settle(loadSummary()).then(setSummary)
  }, [settle])

  return (
    <>
      <h1 className="display text-4xl leading-[1.25]">Tableau de bord</h1>
      <p className="mb-5 text-muted-foreground">Saison {getCurrentSeason()}</p>

      <ActionMessage message={message} />

      {summary ? (
        <>
          <ul className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
            {getCards(summary).map(({ value, label, href }) => (
              <li key={label} data-theme="cream" className="rounded-card">
                <AppLink
                  href={href}
                  className="flex h-full flex-col rounded-card p-4.5 underline-offset-4 hover:underline"
                >
                  {/* L'espace sépare le nombre de son intitulé pour les lecteurs d'écran. */}
                  <span className="display text-6xl leading-[1.2]">{value} </span>
                  <span>{label}</span>
                </AppLink>
              </li>
            ))}
          </ul>
          <section
            data-theme="cream"
            aria-labelledby="deux-semaines"
            className="mt-3.5 flex flex-col items-start gap-3 rounded-card p-5"
          >
            <h2 id="deux-semaines" className="display text-2xl leading-[1.3]">
              Les deux prochaines semaines
            </h2>
            {summary.cancelled.length > 0 ? (
              <CancelledCourses sessions={summary.cancelled} />
            ) : (
              <p>Aucun cours annulé.</p>
            )}
            <AppLink href={ROUTES.adminPlanning} variant="inline" className="py-2 font-semibold">
              Ouvrir le planning
            </AppLink>
          </section>
        </>
      ) : pending ? (
        <p>Chargement du tableau de bord…</p>
      ) : (
        <SpaceButton variant="secondary" onClick={() => void execute(loadSummary).then(setSummary)}>
          Réessayer
        </SpaceButton>
      )}
    </>
  )
}
