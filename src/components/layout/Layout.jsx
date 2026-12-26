import { Link, Outlet, ScrollRestoration, useNavigation } from 'react-router'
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
      <div className="on-dark bg-charcoal text-sm text-white">
        <div className="page flex flex-wrap items-center justify-center gap-x-6 gap-y-1 py-2 md:justify-between">
          <p className="text-center">Gift hampers for Coimbatore &amp; Tamil Nadu · Cash on Delivery available</p>
          <div className="hidden items-center gap-5 text-white/85 md:flex">
            <Link to="/track-order" className="transition-colors hover:text-white hover:underline hover:decoration-satin hover:underline-offset-4">Track order</Link>
            <Link to="/account/orders" className="transition-colors hover:text-white hover:underline hover:decoration-satin hover:underline-offset-4">My orders</Link>
            <Link to="/contact" className="transition-colors hover:text-white hover:underline hover:decoration-satin hover:underline-offset-4">Need help?</Link>
          </div>
        </div>
      </div>
      <Header />
      <main id="main" tabIndex={-1} aria-busy={busy} className="min-h-[70vh] focus:outline-none"><Outlet /></main>
      <Footer />
      <ScrollRestoration getKey={scrollKey} />
    </ToastProvider>
  )
}
