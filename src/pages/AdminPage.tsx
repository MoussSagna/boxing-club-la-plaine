import { CalendarDays, FileText, IdCard, LayoutDashboard, Newspaper, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { SpaceShell } from '@/components/SpaceShell'
import { ROUTES } from '@/data/navigation'
import { usePageMeta } from '@/hooks/usePageMeta'
import { useTheme } from '@/hooks/useTheme'
import { getSession, signOut } from '@/lib/admin-api'
import { AdminDashboard } from '@/sections/admin/AdminDashboard'
import { AdminLogin } from '@/sections/admin/AdminLogin'
import { HomeSection } from '@/sections/admin/home/HomeSection'
import { MembersSection } from '@/sections/admin/members/MembersSection'
import { PlanningSection } from '@/sections/admin/planning/PlanningSection'
import { PostsSection } from '@/sections/admin/posts/PostsSection'
import { RegistrationsSection } from '@/sections/admin/registrations/RegistrationsSection'

type Session = { state: 'checking' } | { state: 'connected' } | { state: 'signed-out'; notice: string }

/** Une entrée par page déjà construite. */
const MENU = [
  { label: 'Accueil', href: ROUTES.admin, Icon: LayoutDashboard, Section: HomeSection },
  { label: 'Adhérents', href: ROUTES.adminAdherents, Icon: Users, Section: MembersSection },
  { label: 'Inscriptions', href: ROUTES.adminInscriptions, Icon: IdCard, Section: RegistrationsSection },
  { label: 'Planning', href: ROUTES.adminPlanning, Icon: CalendarDays, Section: PlanningSection },
  { label: 'Actualités', href: ROUTES.adminActualites, Icon: Newspaper, Section: PostsSection },
  { label: 'Documents', href: ROUTES.adminDocuments, Icon: FileText, Section: AdminDashboard },
]

/** Espace du bureau. Non indexé, absent de la navigation. */
export function AdminPage() {
  const { section } = useParams()
  const page = MENU.find(({ href }) => href === (section ? `${ROUTES.admin}/${section}` : ROUTES.admin))
  usePageMeta({ title: page ? `${page.label}, espace admin` : 'Espace admin', path: ROUTES.admin, noindex: true })
  const [session, setSession] = useState<Session>({ state: 'checking' })
  const [theme] = useTheme()

  useEffect(() => {
    getSession().then(
      ({ connected }) =>
        setSession(connected ? { state: 'connected' } : { state: 'signed-out', notice: '' }),
      (error: Error) => setSession({ state: 'signed-out', notice: error.message }),
    )
  }, [])

  const close = (notice: string) => setSession({ state: 'signed-out', notice })

  async function leave() {
    await signOut()
    close('')
  }

  if (session.state === 'checking') {
    return (
      <p role="status" data-theme={theme} className="min-h-dvh p-(--gutter)">
        Chargement…
      </p>
    )
  }
  if (session.state === 'signed-out') {
    return (
      <AdminLogin notice={session.notice} onSignedIn={() => setSession({ state: 'connected' })} />
    )
  }
  if (!page) return <Navigate to={ROUTES.admin} replace />
  return (
    <SpaceShell label="Espace admin" menu={MENU} identity="Bureau du club" onSignOut={leave}>
      <page.Section onExpired={close} />
    </SpaceShell>
  )
}
