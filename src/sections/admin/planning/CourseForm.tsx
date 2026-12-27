import { useEffect, useRef, type FormEvent } from 'react'
import { SpaceButton } from '@/components/SpaceButton'
import { coaches } from '@/data/coaches'
import { AUDIENCES } from '@/lib/calendar'
import { cn } from '@/lib/utils'
import { Field } from '@/sections/admin/fields'
import { CONTROL } from '@/sections/connexion/fields'
import type { AddedCourse, Audience } from '@/types'

const INPUT = cn(CONTROL, 'border-black/50')
const CHECK = 'inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-semibold'
const BOX = 'size-5.5 shrink-0 scheme-light accent-primary'

type CourseFormProps = {
  defaultDay: string
  pending: boolean
  onSubmit: (course: Omit<AddedCourse, 'id'>) => void
  onCancel: () => void
}

export function CourseForm({ defaultDay, pending, onSubmit, onCancel }: CourseFormProps) {
  const ref = useRef<HTMLFormElement>(null)

  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest' })
    ref.current?.querySelector('input')?.focus({ preventScroll: true })
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    onSubmit({
      firstDay: String(form.get('firstDay')),
      weekly: form.has('weekly'),
      start: String(form.get('start')),
      end: String(form.get('end')),
      audience: String(form.get('audience')) as Audience,
      coachIds: form.getAll('coach').map(String),
    })
  }

  return (
    <form
      ref={ref}
      onSubmit={submit}
      aria-labelledby="nouveau-cours"
      data-theme="cream"
      className="mb-3.5 flex scroll-mt-4 flex-col gap-4 rounded-card p-5"
    >
      <h2 id="nouveau-cours" className="display text-2xl leading-[1.3]">
        Nouveau cours
      </h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Field label="Jour">
          <input name="firstDay" type="date" required defaultValue={defaultDay} className={INPUT} />
        </Field>
        <Field label="Pour qui">
          <select name="audience" className={INPUT}>
            {Object.entries(AUDIENCES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Début">
          <input name="start" type="time" required className={INPUT} />
        </Field>
        <Field label="Fin">
          <input name="end" type="time" required className={INPUT} />
        </Field>
      </div>
      <fieldset>
        <legend className="text-sm font-semibold">Coachs (facultatif)</legend>
        <div className="flex flex-wrap gap-x-6">
          {coaches
            .filter(({ status }) => status === 'current')
            .map(({ id, name }) => (
              <label key={id} className={cn(CHECK, 'font-normal')}>
                <input type="checkbox" name="coach" value={id} className={BOX} />
                {name}
              </label>
            ))}
        </div>
      </fieldset>
      <label className={CHECK}>
        <input type="checkbox" name="weekly" className={BOX} />
        Répéter chaque semaine
      </label>
      <div className="flex flex-wrap gap-3">
        <SpaceButton type="submit" disabled={pending}>
          Ajouter
        </SpaceButton>
        <SpaceButton variant="secondary" disabled={pending} onClick={onCancel}>
          Fermer
        </SpaceButton>
      </div>
    </form>
  )
}
