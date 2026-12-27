import { Logo } from '@/components/Logo'
import { getSeasons } from '@/lib/documents'

const LINK = 'inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4'

type AdminHeaderProps = {
  season: string
  onSeasonChange: (season: string) => void
  counts: { label: string; value: number; rule: string }[]
  onSignOut: () => void
}

export function AdminHeader({ season, onSeasonChange, counts, onSignOut }: AdminHeaderProps) {
  return (
    <header data-theme="dark">
      <div className="container-site">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-4">
          <p className="flex items-center gap-4 text-small font-semibold">
            <Logo />
            Espace admin
          </p>
          <nav aria-label="Compte" className="flex flex-wrap gap-x-6 text-small">
            <a href="/" className={LINK}>
              Voir le site
            </a>
            <button type="button" onClick={onSignOut} className={LINK}>
              Se déconnecter
            </button>
          </nav>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-10 pt-8 pb-10 lg:pt-10 lg:pb-14">
          <div className="flex flex-col gap-6">
            <h1 className="display text-display-l">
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
        </div>
      </div>
    </header>
  )
}
