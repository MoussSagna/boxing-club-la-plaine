import { AppLink } from '@/components/ui/link'
import { CONTACT, EMAIL_HREF } from '@/data/contact'
import { ROUTES } from '@/data/navigation'
import { scheduleDays } from '@/data/schedule'
import { getClubNow, getUpcomingSessions } from '@/lib/calendar'
import { getCurrentSeason } from '@/lib/documents'
import { getFormulas, getRegistration } from '@/lib/members'
import { CancelledCourses } from '@/sections/espace/CancelledCourses'
import { NextCourse } from '@/sections/espace/NextCourse'
import { RegistrationCards } from '@/sections/espace/RegistrationCards'
import type { MemberSpace } from '@/types'

const PHOTO = '/assets/images/hero/hero'
const NEXT_COURSES = 3

export function MemberHome({ space: { members, ...changes } }: { space: MemberSpace }) {
  const season = getCurrentSeason()
  const files = members.map((member) => ({
    member,
    registration: getRegistration(member, season),
  }))
  const upcoming = getUpcomingSessions({
    days: scheduleDays,
    changes,
    formulas: getFormulas(members, season),
    now: getClubNow(),
  })
  const cancelled = upcoming.filter((session) => session.cancelled !== undefined)
  const next = upcoming.filter((session) => session.cancelled === undefined).slice(0, NEXT_COURSES)
  const [first] = members

  return (
    <div className="flex flex-col gap-9">
      <section className="relative overflow-hidden rounded-card">
        <img
          src={`${PHOTO}-960.jpg`}
          alt=""
          className="absolute inset-y-0 right-0 h-full w-full object-cover object-[20%_50%] sm:w-[68%]"
        />
        <div
          aria-hidden
          className="absolute -inset-px bg-linear-to-r from-background from-25% to-background/60 sm:from-32% sm:via-background/55 sm:via-58% sm:to-background/10 sm:in-data-[theme=light]:via-background/20 sm:in-data-[theme=light]:to-transparent"
        />
        <div className="relative py-7 lg:py-9">
          <h1 className="display text-[clamp(2.875rem,6.4vw,5rem)] leading-[1.17]">
            Espace
            <br />
            adhérent
          </h1>
          <div aria-hidden className="mt-1 mb-4 h-1.5 w-40 -skew-x-24 bg-primary" />
          <p className="text-lg font-semibold">
            {members.length === 1 && first ? `Bonjour ${first.firstName},` : 'Bonjour,'}
          </p>
          <p className="max-w-80">Retrouvez votre inscription, votre règlement et vos prochains cours.</p>
        </div>
      </section>

      {files.map(({ member, registration }) => (
        <RegistrationCards key={member.id} member={member} registration={registration} season={season} />
      ))}
      {members.length === 0 && (
        <p className="rounded-card border border-border p-5">
          Votre compte n’est encore relié à aucune inscription. Écrivez au club à{' '}
          <AppLink href={EMAIL_HREF} variant="inline">
            {CONTACT.email}
          </AppLink>
          .
        </p>
      )}

      <section aria-labelledby="prochains-cours" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1">
          <h2 id="prochains-cours" className="display text-2xl leading-[1.3]">
            Prochains cours
          </h2>
          <AppLink href={ROUTES.espacePlanning} variant="inline" className="py-2.5 text-sm font-semibold">
            Voir tout le planning
          </AppLink>
        </div>
        {cancelled.length > 0 && <CancelledCourses sessions={cancelled} />}
        {next.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {next.map((session, index) => (
              <NextCourse key={`${session.date}-${session.id}`} session={session} index={index} />
            ))}
          </ul>
        ) : (
          <p>Aucun cours dans les deux prochaines semaines.</p>
        )}
      </section>
    </div>
  )
}
