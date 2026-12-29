import { useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { brand } from '../../config/brand.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { ToastProvider } from '../../context/ToastContext.jsx'
import { DEMO_ADMIN_EVENT, getDemoAdmin, isDemoAdminUnlocked, lockDemoAdminSession } from '../../lib/demoAdminAuth.js'
import { resetDemo } from '../../services/demoStore.js'
import Button from '../ui/Button.jsx'
import StateMessage from '../ui/StateMessage.jsx'

const links = [['/admin', 'Overview'], ['/admin/orders', 'Orders'], ['/admin/offers', 'Offers'], ['/admin/products', 'Products'], ['/admin/stock', 'Stock'], ['/admin/settings', 'Settings']]

const navLink = ({ isActive }) =>
  `block rounded-xl px-3 py-2.5 whitespace-nowrap transition-colors ${isActive ? 'bg-white/15 font-semibold text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'}`

function DemoBar() {
  const reset = () => {
    if (!window.confirm('Remove every change made in this demo and go back to the sample data?')) return
    resetDemo()
    window.location.reload()
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 bg-satin px-5 py-2.5 text-[0.9375rem] sm:px-8">
      <p><strong className="font-semibold">Demo.</strong> Orders are samples, and changes are saved in this browser only.</p>
      <button type="button" onClick={reset} className="font-medium underline underline-offset-4">Reset demo</button>
    </div>
  )
}

function useDemoUnlocked() {
  const [unlocked, setUnlocked] = useState(isDemoAdminUnlocked)
  useEffect(() => {
    const sync = () => setUnlocked(isDemoAdminUnlocked())
    window.addEventListener(DEMO_ADMIN_EVENT, sync)
    return () => window.removeEventListener(DEMO_ADMIN_EVENT, sync)
  }, [])
  return unlocked
}

/** The database decides who may read or change anything here. This check only chooses what to show. */
function Gate({ children }) {
  const { configured, loading, accountReady, user, role, signOut } = useAuth()
  const { pathname } = useLocation()
  const demoUnlocked = useDemoUnlocked()

  if (!configured) {
    return demoUnlocked ? children : <Navigate to="/admin/login" replace state={{ from: pathname }} />
  }
  if (loading || !accountReady) return <div role="status" className="p-10"><span className="sr-only">Checking your access</span></div>
  if (!user) return <Navigate to="/admin/login" replace state={{ from: pathname }} />
  if (role !== 'admin') {
    return (
      <StateMessage
        as="h1"
        title="This area is for the shop team"
        action={
          <div className="flex flex-wrap justify-center gap-4">
            <Button to="/admin/login">Admin sign in</Button>
            <Button variant="outline" onClick={() => signOut()}>Sign out</Button>
            <Button to="/" variant="outline">Go to the shop</Button>
          </div>
        }
      >
        You are signed in as {user.email}, which does not have admin access.
      </StateMessage>
    )
  }
  return children
}

function Shell() {
  const { configured, user, signOut } = useAuth()
  const [leaving, setLeaving] = useState(false)
  const demoAdmin = !configured ? getDemoAdmin() : null

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <a href="#admin-main" className="sr-only z-50 bg-charcoal px-4 py-3 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <header className="on-dark bg-charcoal text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:p-5">
        <div className="flex items-baseline justify-between px-5 pt-4 lg:block lg:px-3 lg:pt-2">
          <Link to="/admin" className="font-display text-2xl tracking-[0.12em]">{brand.name}</Link>
          <p className="text-sm text-white/75 lg:mt-1">Shop admin</p>
        </div>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 py-3 [scrollbar-width:none] lg:mt-6 lg:flex-col lg:px-0">
          {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/admin'} className={navLink}>{label}</NavLink>)}
          <Link to="/" className="rounded-xl px-3 py-2.5 whitespace-nowrap text-white/80 hover:bg-white/10 hover:text-white lg:hidden">View shop</Link>
        </nav>
        <div className="mt-auto space-y-3 px-3 text-[0.9375rem] text-white/80 max-lg:hidden">
          <Link to="/" className="block hover:text-white hover:underline">View shop</Link>
          {(configured ? user?.email : demoAdmin?.email) && (
            <p className="truncate text-sm">{configured ? user.email : demoAdmin.email}</p>
          )}
          {configured && (
            <button type="button" disabled={leaving} onClick={() => { setLeaving(true); signOut().catch(() => setLeaving(false)) }} className="hover:text-white hover:underline">Sign out</button>
          )}
          {!configured && demoAdmin && (
            <button type="button" onClick={lockDemoAdminSession} className="hover:text-white hover:underline">Lock admin</button>
          )}
        </div>
      </header>
      <div className="min-w-0">
        {!configured && <DemoBar />}
        <main id="admin-main" tabIndex={-1} className="mx-auto max-w-6xl px-5 py-8 focus:outline-none sm:px-8 lg:py-10"><Outlet /></main>
      </div>
    </div>
  )
}

export default function AdminLayout() {
  return <ToastProvider><Gate><Shell /></Gate><ScrollRestoration /></ToastProvider>
}
