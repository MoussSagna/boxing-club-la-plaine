import { addDays, formatDay, getAudience, type DatedSession } from '@/lib/calendar'
import { formatTime } from '@/lib/schedule'
import { cn } from '@/lib/utils'

/** Hauteur d'une heure dans la grille, en rem. */
const HOUR = 3

const toHours = (time: string) => Number(time.slice(0, 2)) + Number(time.slice(3)) / 60

const getKey = (session: DatedSession) => `${session.date}-${session.id}`

const getHours = ({ start, end }: DatedSession) => `${formatTime(start)} – ${formatTime(end)}`

function getColors({ cancelled, ageRange, disciplines }: DatedSession) {
  if (cancelled !== undefined) return 'border border-dashed border-primary bg-cream text-dark-red'
  if (ageRange) return 'bg-grey text-black'
  return disciplines.length > 1 ? 'bg-red text-white' : 'bg-black text-cream'
}

/** Colonne de chaque séance d'un jour : deux cours en même temps se placent côte à côte. */
function getLanes(sessions: DatedSession[]) {
  const ends: string[] = []
  const lanes = sessions.map(({ start, end }) => {
    const free = ends.findIndex((other) => other <= start)
    const lane = free === -1 ? ends.length : free
    ends[lane] = end
    return lane
  })
  return { lanes, count: Math.max(ends.length, 1) }
}

type WeekCalendarProps = {
  monday: string
  today: string
  sessions: DatedSession[]
  /** Rend les cours cliquables. */
  onSelect?: (session: DatedSession) => void
}

/** Semaine en grille horaire sur grand écran, en liste par jour sinon. */
export function WeekCalendar({ monday, today, sessions, onSelect }: WeekCalendarProps) {
  const first = Math.min(10, ...sessions.map(({ start }) => Math.floor(toHours(start))))
  const last = Math.max(21, ...sessions.map(({ end }) => Math.ceil(toHours(end))))
  const hours = Array.from({ length: last - first }, (_, index) => first + index)
  const height = `${hours.length * HOUR}rem`
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(monday, index)
    return { date, sessions: sessions.filter((session) => session.date === date) }
  })

  return (
    <>
      <div className="hidden grid-cols-[2.75rem_repeat(7,minmax(0,1fr))] lg:grid">
        <div />
        {days.map(({ date }) => (
          <p
            key={date}
            aria-current={date === today ? 'date' : undefined}
            className="rounded-t-control py-2 text-center text-sm font-semibold aria-[current=date]:bg-primary aria-[current=date]:text-primary-foreground"
          >
            {formatDay(date, { weekday: 'short' })}
            <br />
            {formatDay(date, { day: 'numeric', month: 'short' })}
          </p>
        ))}
        <div aria-hidden className="relative text-xs text-muted-foreground" style={{ height }}>
          {hours.map((hour, index) => (
            <span key={hour} className="absolute" style={{ top: `${index * HOUR}rem` }}>
              {hour}h
            </span>
          ))}
        </div>
        {days.map(({ date, sessions: daily }) => {
          const { lanes, count } = getLanes(daily)
          return (
            <ul
              key={date}
              aria-label={formatDay(date, { weekday: 'long', day: 'numeric', month: 'long' })}
              className="relative border-t border-l border-border"
              style={{
                height,
                backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 calc(${HOUR}rem - 1px), var(--border) calc(${HOUR}rem - 1px) ${HOUR}rem)`,
              }}
            >
              {daily.map((session, index) => {
                const Block = onSelect ? 'button' : 'div'
                return (
                  <li
                    key={getKey(session)}
                    className="absolute p-0.5"
                    style={{
                      top: `${(toHours(session.start) - first) * HOUR}rem`,
                      height: `${(toHours(session.end) - toHours(session.start)) * HOUR}rem`,
                      left: `${((lanes[index] ?? 0) / count) * 100}%`,
                      width: `${100 / count}%`,
                    }}
                  >
                    <Block
                      {...(onSelect && { type: 'button' as const, onClick: () => onSelect(session) })}
                      className={cn(
                        'flex size-full flex-col items-start overflow-hidden rounded-md px-1.5 py-1 text-left text-xs leading-tight',
                        onSelect && 'cursor-pointer',
                        getColors(session),
                      )}
                    >
                      <span className={cn('font-semibold', session.cancelled !== undefined && 'line-through')}>
                        {getAudience(session)}
                      </span>
                      <span>{getHours(session)}</span>
                      {session.cancelled !== undefined && <span className="font-semibold">Annulé</span>}
                    </Block>
                  </li>
                )
              })}
            </ul>
          )
        })}
      </div>

      <div className="lg:hidden">
        {days.map(({ date, sessions: daily }) => (
          <section key={date} className="border-t border-border py-3 first:border-t-0">
            <h2 className={cn('text-sm font-semibold first-letter:uppercase', date === today && 'text-accent-text')}>
              {formatDay(date, { weekday: 'long', day: 'numeric', month: 'long' })}
              {date === today && ', aujourd’hui'}
            </h2>
            {daily.length === 0 && <p className="text-sm text-muted-foreground">Pas de cours</p>}
            <ul>
              {daily.map((session) => (
                <li key={getKey(session)} className="flex items-center justify-between gap-4 py-1.5 text-sm">
                  <p>
                    <span className={cn('font-semibold', session.cancelled !== undefined && 'line-through')}>
                      {getHours(session)}, {getAudience(session)}
                    </span>
                    {session.cancelled !== undefined && (
                      <span className="block font-semibold text-accent-text">Annulé : {session.cancelled}</span>
                    )}
                  </p>
                  {onSelect && (
                    <button
                      type="button"
                      onClick={() => onSelect(session)}
                      className="min-h-11 shrink-0 cursor-pointer font-semibold underline underline-offset-4"
                    >
                      Modifier
                      <span className="sr-only"> le cours de {formatTime(session.start)}</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}
