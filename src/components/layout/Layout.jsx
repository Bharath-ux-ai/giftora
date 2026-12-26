import { Outlet, ScrollRestoration, useNavigation } from 'react-router'
import { ToastProvider } from '../../context/ToastContext.jsx'
import Footer from './Footer.jsx'
import Header from './Header.jsx'

/** First loads all share the key "default", so use the address to keep their scroll positions apart. */
const scrollKey = (location) => (location.key === 'default' ? location.pathname + location.search : location.key)

export default function Layout() {
  const busy = useNavigation().state !== 'idle'
  return (
    <ToastProvider>
      <a href="#main" className="sr-only z-50 bg-charcoal px-4 py-3 text-ivory focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
      <p className="bg-charcoal px-4 py-2 text-center text-sm text-white">Gift hampers for Coimbatore and all of Tamil Nadu</p>
      <Header />
      <main id="main" tabIndex={-1} aria-busy={busy} className="min-h-[70vh] focus:outline-none"><Outlet /></main>
      <Footer />
      <ScrollRestoration getKey={scrollKey} />
    </ToastProvider>
  )
}
