import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export const CONTROL =
  'h-13 w-full min-w-0 scheme-light border border-foreground bg-white px-3 font-sans text-base text-black'

/** Champ avec son intitulé visible. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-2 text-small font-semibold">
      {label}
      {children}
    </label>
  )
}

export function FileInput(props: ComponentProps<'input'>) {
  return (
    <input
      type="file"
      accept="application/pdf,.pdf"
      required
      className={cn(
        CONTROL,
        'py-2 text-small file:mr-3 file:h-8 file:border-0 file:bg-black file:px-3 file:font-medium file:text-cream',
      )}
      {...props}
    />
  )
}

export function SeasonOptions({ seasons }: { seasons: string[] }) {
  return (
    <>
      <option value="">Sans saison</option>
      {seasons.map((season) => (
        <option key={season} value={season}>
          {season}
        </option>
      ))}
    </>
  )
}
