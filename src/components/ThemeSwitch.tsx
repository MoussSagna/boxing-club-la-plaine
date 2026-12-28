import { Moon, Sun } from 'lucide-react'
import { IconButton } from '@/components/ui/icon-button'
import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/lib/utils'

const CHOICES = [
  { value: 'light', label: 'Clair', Icon: Sun },
  { value: 'dark', label: 'Sombre', Icon: Moon },
] as const

/** Choix du thème : « Clair / Sombre » sur grand écran, un seul bouton sur téléphone. */
export function ThemeSwitch() {
  const [theme, setTheme] = useTheme()
  const isLight = theme === 'light'
  const Next = isLight ? Moon : Sun

  return (
    <>
      <IconButton
        aria-label={isLight ? 'Passer au thème sombre' : 'Passer au thème clair'}
        className="rounded-control border-border lg:hidden"
        onClick={() => setTheme(isLight ? 'dark' : 'light')}
      >
        <Next aria-hidden />
      </IconButton>
      <div role="group" aria-labelledby="choix-theme" className="hidden lg:block">
        <p id="choix-theme" className="mb-2.5 px-1 text-sm font-semibold">
          Thème
        </p>
        <div className="grid grid-cols-2 gap-1 rounded-card border border-border p-1">
          {CHOICES.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={theme === value}
              onClick={() => setTheme(value)}
              className={cn(
                'flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control text-sm',
                theme === value && 'font-semibold ring-1 ring-border',
                theme === value && (isLight ? 'bg-white' : 'bg-foreground/15'),
              )}
            >
              <Icon aria-hidden className="size-4.5" />
              {label}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
