import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from '@/components/ui/icon-button'
import { addDays, formatDay, getMonday } from '@/lib/calendar'

type WeekBarProps = {
  /** Lundi de la semaine affichée. */
  monday: string
  today: string
  onChange: (monday: string) => void
}

const DAY = { day: 'numeric', month: 'long' } as const

/** Semaine affichée, et boutons pour en changer. */
export function WeekBar({ monday, today, onChange }: WeekBarProps) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2.5">
      <IconButton aria-label="Semaine précédente" className="rounded-control" onClick={() => onChange(addDays(monday, -7))}>
        <ChevronLeft aria-hidden />
      </IconButton>
      <IconButton aria-label="Semaine suivante" className="rounded-control" onClick={() => onChange(addDays(monday, 7))}>
        <ChevronRight aria-hidden />
      </IconButton>
      <p role="status" className="ml-1 font-semibold">
        Du {formatDay(monday, DAY)} au {formatDay(addDays(monday, 6), { ...DAY, year: 'numeric' })}
      </p>
      {monday !== getMonday(today) && (
        <button
          type="button"
          onClick={() => onChange(getMonday(today))}
          className="ml-auto min-h-11 cursor-pointer text-sm font-semibold underline underline-offset-4"
        >
          Cette semaine
        </button>
      )}
    </div>
  )
}
