import { useEffect, useState } from 'react'
import { ROUTES } from '@/data/navigation'
import { usePageMeta } from '@/hooks/usePageMeta'
import { getSession } from '@/lib/admin-api'
import { AdminDashboard } from '@/sections/admin/AdminDashboard'
import { AdminLogin } from '@/sections/admin/AdminLogin'

type Session = { state: 'checking' } | { state: 'connected' } | { state: 'signed-out'; notice: string }

/** Espace du bureau : gestion des documents. Non indexé, absent de la navigation. */
export function AdminPage() {
  usePageMeta({ title: 'Espace admin', path: ROUTES.admin, noindex: true })
  const [session, setSession] = useState<Session>({ state: 'checking' })

  useEffect(() => {
    getSession().then(
      ({ connected }) =>
        setSession(connected ? { state: 'connected' } : { state: 'signed-out', notice: '' }),
      (error: Error) => setSession({ state: 'signed-out', notice: error.message }),
    )
  }, [])

  if (session.state === 'checking') {
    return (
      <p role="status" className="p-(--gutter)">
        Chargement…
      </p>
    )
  }
  if (session.state === 'connected') {
    return <AdminDashboard onSignedOut={(notice) => setSession({ state: 'signed-out', notice })} />
  }
  return (
    <AdminLogin notice={session.notice} onSignedIn={() => setSession({ state: 'connected' })} />
  )
}
