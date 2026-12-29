import { useEffect } from 'react'
import { Outlet, ScrollRestoration, useLocation, useNavigation } from 'react-router'
import { ToastProvider } from '../../context/ToastContext.jsx'
import { prefetchPrimaryRoutes, prefetchRoute } from '../../routes.jsx'
import WhatsAppButton from '../ui/WhatsAppButton.jsx'
import SideOfferBanner from '../ui/SideOfferBanner.jsx'
import Footer from './Footer.jsx'
import Header from './Header.jsx'

/** First loads all share the key "default", so use the address to keep their scroll positions apart. */
const scrollKey = (location) => (location.key === 'default' ? location.pathname + location.search : location.key)

const warmLink = (e) => {
  const link = e.target?.closest?.('a[href^="/"]')
  if (link) prefetchRoute(link.getAttribute('href'))
}

export default function Layout() {
  const { pathname } = useLocation()
  const busy = useNavigation().state !== 'idle'

  useEffect(() => {
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => prefetchPrimaryRoutes(), { timeout: 1200 })
      return () => window.cancelIdleCallback(id)
    }
    const timer = setTimeout(prefetchPrimaryRoutes, 300)
    return () => clearTimeout(timer)
  }, [])

  return (
    <ToastProvider>
      {busy && <div aria-hidden="true" className="nav-progress fixed inset-x-0 top-0 z-50 h-0.5 bg-pink" />}
      <div onPointerOverCapture={warmLink} onTouchStartCapture={warmLink} onFocusCapture={warmLink}>
        <a href="#main" className="sr-only z-50 bg-charcoal px-4 py-3 text-ivory focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
        <Header />
        <main key={pathname} id="main" tabIndex={-1} aria-busy={busy} className="page-enter min-h-[70vh] focus:outline-none"><Outlet /></main>
        <Footer />
        <SideOfferBanner />
        <WhatsAppButton />
      </div>
      <ScrollRestoration getKey={scrollKey} />
    </ToastProvider>
  )
}
