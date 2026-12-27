import { createBrowserRouter } from 'react-router'
import { ROUTES } from '@/data/navigation'
import { RootLayout } from '@/layouts/RootLayout'
import { ActualitesPage } from '@/pages/ActualitesPage'
import { ClubPage } from '@/pages/ClubPage'
import { CoachsPage } from '@/pages/CoachsPage'
import { ContactPage } from '@/pages/ContactPage'
import { CoursPage } from '@/pages/CoursPage'
import { HomePage } from '@/pages/HomePage'
import { InscriptionPage } from '@/pages/InscriptionPage'
import { MentionsLegalesPage } from '@/pages/MentionsLegalesPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PlanningPage } from '@/pages/PlanningPage'
import { PolitiqueConfidentialitePage } from '@/pages/PolitiqueConfidentialitePage'

export const router = createBrowserRouter([
  {
    Component: RootLayout,
    // Rien à afficher pendant le chargement initial d'une route `lazy`.
    HydrateFallback: () => null,
    children: [
      { path: ROUTES.home, Component: HomePage },
      { path: ROUTES.club, Component: ClubPage },
      { path: ROUTES.cours, Component: CoursPage },
      { path: ROUTES.planning, Component: PlanningPage },
      { path: ROUTES.coachs, Component: CoachsPage },
      { path: ROUTES.actualites, Component: ActualitesPage },
      { path: ROUTES.inscription, Component: InscriptionPage },
      { path: ROUTES.contact, Component: ContactPage },
      { path: ROUTES.mentionsLegales, Component: MentionsLegalesPage },
      { path: ROUTES.confidentialite, Component: PolitiqueConfidentialitePage },
      {
        // Page interne de référence du design system : chargée à la demande, non indexée.
        path: ROUTES.designSystem,
        lazy: async () => ({
          Component: (await import('@/pages/DesignSystemPage')).DesignSystemPage,
        }),
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
  {
    // Espace du bureau : hors du gabarit du site (ni navigation, ni rideau de transition),
    // chargé à la demande pour ne rien ajouter au site public.
    path: `${ROUTES.admin}/:section?`,
    HydrateFallback: () => null,
    lazy: async () => ({ Component: (await import('@/pages/AdminPage')).AdminPage }),
  },
  {
    // Même principe pour les adhérents.
    path: ROUTES.connexion,
    HydrateFallback: () => null,
    lazy: async () => ({ Component: (await import('@/pages/ConnexionPage')).ConnexionPage }),
  },
  {
    path: `${ROUTES.espace}/:section?`,
    HydrateFallback: () => null,
    lazy: async () => ({ Component: (await import('@/pages/EspacePage')).EspacePage }),
  },
])
