import { describeSession, type DatedSession } from '@/lib/calendar'

export function CancelledCourses({ sessions }: { sessions: DatedSession[] }) {
  return (
    <div className="rounded-card border border-primary px-4 py-3 text-sm">
      <h3 className="font-semibold">{sessions.length > 1 ? 'Cours annulés' : 'Cours annulé'}</h3>
      <ul>
        {sessions.map((session) => (
          <li key={`${session.date}-${session.id}`}>
            {describeSession(session)} : {session.cancelled}
          </li>
        ))}
      </ul>
    </div>
  )
}
