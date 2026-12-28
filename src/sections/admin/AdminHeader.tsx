import { getSeasons } from '@/lib/documents'

type AdminHeaderProps = {
  season: string
  onSeasonChange: (season: string) => void
  counts: { label: string; value: number; rule: string }[]
}

export function AdminHeader({ season, onSeasonChange, counts }: AdminHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-12 gap-y-8 pb-8">
      <div className="flex flex-col gap-6">
        <h1 className="display text-display-m leading-[1.15]">
          Les documents
          <br />
          du club
        </h1>
        <label className="flex flex-wrap items-center gap-x-4 gap-y-2 font-semibold">
          Saison à préparer
          <select
            value={season}
            onChange={(event) => onSeasonChange(event.target.value)}
            className="h-13 border border-foreground bg-background px-3 text-base"
          >
            {getSeasons(0).map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
      </div>

      <dl
        aria-label="État des documents du site"
        className="grid w-full max-w-lg grid-cols-3 gap-4 lg:gap-6"
      >
        {counts.map(({ label, value, rule }) => (
          <div key={label} className={`flex flex-col-reverse justify-end border-t-4 pt-3 ${rule}`}>
            <dt className="text-small">{label}</dt>
            <dd className="display text-display-m">{value}</dd>
          </div>
        ))}
      </dl>
    </header>
  )
}
