import { ROUTES } from '@/data/navigation'
import { usePageMeta } from '@/hooks/usePageMeta'
import { NewsList } from '@/sections/news/NewsList'

/** Page Actualités : le blog du club, écrit dans /admin/actualites. */
export function ActualitesPage() {
  usePageMeta({
    title: 'Actualités',
    description: 'Les actualités du Boxing Club de la Plaine : la vie du club, les compétitions et les événements.',
    path: ROUTES.actualites,
  })

  return <NewsList />
}
