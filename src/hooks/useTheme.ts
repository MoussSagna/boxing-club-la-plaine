import { useSyncExternalStore } from 'react'
import { getTheme, setTheme, subscribeToTheme } from '@/lib/theme'

/** Thème clair ou sombre, et de quoi en changer. */
export function useTheme() {
  return [useSyncExternalStore(subscribeToTheme, getTheme), setTheme] as const
}

/** Thème d'un bloc du site public : fond crème en clair, noir en sombre. */
export function useSectionTheme() {
  const [theme] = useTheme()
  return theme === 'light' ? 'cream' : 'dark'
}
