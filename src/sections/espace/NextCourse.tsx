import { getCoachName } from '@/data/coaches'
import { formatDay, getAudience, type DatedSession } from '@/lib/calendar'
import { formatTime } from '@/lib/schedule'

const PHOTOS = ['salle-ring', 'salle-ring-coin', 'salle-sacs']

export function NextCourse({ session, index }: { session: DatedSession; index: number }) {
  const { date, start, end, coachIds } = session

  return (
    <li data-theme="cream" className="flex items-stretch overflow-hidden rounded-card">
      <p className="m-1 flex w-20 shrink-0 flex-col items-center justify-center rounded-control bg-black py-2 text-sm font-semibold text-cream uppercase">
        <span className="sr-only">{formatDay(date, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        <span aria-hidden>{formatDay(date, { weekday: 'short' }).replace('.', '')}</span>
        <span aria-hidden className="display text-3xl leading-tight">
          {Number(date.slice(8))}
        </span>
        <span aria-hidden>{formatDay(date, { month: 'short' }).replace('.', '')}</span>
      </p>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-8 gap-y-1 px-4 py-3">
        <h3 className="flex-[1_1_8rem] text-xl font-semibold">{getAudience(session)}</h3>
        <p className="flex-[2_1_12rem] text-sm">
          <span className="font-semibold">
            {formatTime(start)} – {formatTime(end)}
          </span>
          {coachIds.length > 0 && (
            <>
              <br />
              Avec {coachIds.map(getCoachName).join(' et ')}
            </>
          )}
        </p>
      </div>
      <img
        src={`/assets/images/club/${PHOTOS[index % PHOTOS.length]}-720.jpg`}
        alt=""
        className="m-1 hidden h-23 w-42 rounded-control object-cover object-[50%_62%] sm:block"
      />
    </li>
  )
}
