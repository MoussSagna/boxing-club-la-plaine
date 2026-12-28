import { Moon, Sun } from 'lucide-react'
import { IconButton } from '@/components/ui/icon-button'
import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/lib/utils'

/** Bouton lune ou soleil : passe à l'autre thème. */
export function ThemeButton({ className }: { className?: string }) {
  const [theme, setTheme] = useTheme()
  const isLight = theme === 'light'
  const Next = isLight ? Moon : Sun

  return (
    <IconButton
      aria-label={isLight ? 'Passer au thème sombre' : 'Passer au thème clair'}
      className={cn('border-border', className)}
      onClick={() => setTheme(isLight ? 'dark' : 'light')}
    >
      <Next aria-hidden />
    </IconButton>
  )
}
