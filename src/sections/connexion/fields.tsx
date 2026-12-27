import { Eye, EyeOff } from 'lucide-react'
import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { IconButton } from '@/components/ui/icon-button'
import { cn } from '@/lib/utils'

export const CONTROL =
  'h-13 w-full min-w-0 scheme-light rounded-control border border-grey bg-white px-3.5 font-sans text-base text-black placeholder:text-black/60'

const LABEL = 'text-sm font-semibold'

export function EmailField() {
  return (
    <label className={cn('flex flex-col gap-1.5', LABEL)}>
      Adresse e-mail
      <input
        name="email"
        type="email"
        autoComplete="username"
        placeholder="prenom@exemple.fr"
        maxLength={254}
        required
        className={CONTROL}
      />
    </label>
  )
}

type PasswordFieldProps = Omit<ComponentProps<'input'>, 'id' | 'type' | 'className'> & {
  label: string
  hint?: string
}

export function PasswordField({ label, hint, ...props }: PasswordFieldProps) {
  const id = useId()
  const [visible, setVisible] = useState(false)

  return (
    // Le bouton reste hors du label pour ne pas s'ajouter au nom du champ.
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={200}
          required
          aria-describedby={hint && `${id}-aide`}
          className={cn(CONTROL, 'pr-14 [&::-ms-reveal]:hidden')}
          {...props}
        />
        <IconButton
          variant="ghost"
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          onClick={() => setVisible(!visible)}
          className="absolute inset-y-0 right-1 my-auto rounded-control text-black hover:text-white"
        >
          {visible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
        </IconButton>
      </div>
      {hint && (
        <p id={`${id}-aide`} className="text-sm">
          {hint}
        </p>
      )}
    </div>
  )
}

/** Toujours présent, pour que le message soit annoncé dès qu'il apparaît. */
export function FormError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-control border border-primary bg-black px-4 py-3 text-sm font-semibold empty:hidden">
      {children}
    </p>
  )
}

/** Bouton des espaces adhérent et bureau : arrondi, sans capitales. */
export function SpaceButton({ className, ...props }: ComponentProps<typeof Button>) {
  return (
    <Button
      className={cn('rounded-control text-base tracking-normal normal-case', className)}
      {...props}
    />
  )
}
