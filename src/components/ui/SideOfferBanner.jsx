import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { DEFAULT_PROMO_OFFER, getPromoOffer, peekPromoOffer } from '../../services/settings.js'
import Icon from './Icon.jsx'

const DISMISS_KEY = 'wrapbloom:offer-dismissed'
const HIDDEN_PREFIXES = ['/checkout', '/cart', '/login', '/register', '/forgot-password', '/reset-password']

const themes = {
  orchid: {
    box: 'border-white/15 bg-blue text-white',
    badge: 'bg-satin text-charcoal',
    muted: 'text-white/85',
    highlight: 'border-white/25 bg-white/10 text-white',
    cta: 'bg-satin text-charcoal hover:bg-white',
    close: 'text-white/80 hover:bg-white/15 hover:text-white',
  },
  ink: {
    box: 'border-white/15 bg-charcoal text-white',
    badge: 'bg-peony text-white',
    muted: 'text-white/85',
    highlight: 'border-champagne/60 bg-white/10 text-white',
    cta: 'bg-paper text-charcoal hover:bg-blush',
    close: 'text-white/80 hover:bg-white/15 hover:text-white',
  },
  pearl: {
    box: 'border-satin bg-paper text-charcoal',
    badge: 'bg-blush text-blue',
    muted: 'text-muted',
    highlight: 'border-satin bg-blush/70 text-charcoal',
    cta: 'bg-blue text-white hover:bg-charcoal',
    close: 'text-muted hover:bg-blush hover:text-charcoal',
  },
}

export function SideOfferCard({ offer, onClose, preview = false }) {
  const palette = themes[offer.theme] ?? themes.orchid
  const target = typeof offer.ctaPath === 'string' && offer.ctaPath.startsWith('/') ? offer.ctaPath : '/shop'

  return (
    <aside
      aria-label="Current offer"
      className={`promo-in relative w-full rounded-2xl border p-4 shadow-[0_18px_40px_-14px_rgb(42_14_49/0.35)] sm:p-5 ${palette.box}`}
    >
      <div className="flex items-start justify-between gap-3">
        {offer.badge ? (
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] ${palette.badge}`}>
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
            {offer.badge}
          </span>
        ) : <span />}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Hide current offer"
            className={`-mt-1 -mr-1 grid size-8 shrink-0 place-items-center rounded-full transition-colors ${palette.close}`}
          >
            <Icon name="close" size={16} />
          </button>
        )}
      </div>

      <p className="mt-2.5 font-display text-lg leading-snug sm:text-xl">{offer.title}</p>
      {offer.description && <p className={`mt-1 text-xs leading-relaxed sm:text-[0.8125rem] ${palette.muted}`}>{offer.description}</p>}

      {offer.highlight && (
        <p className={`mt-2.5 inline-block rounded-lg border px-2.5 py-1 text-xs font-medium ${palette.highlight}`}>
          {offer.highlight}
        </p>
      )}

      <div className="mt-3.5">
        {preview ? (
          <span className={`inline-flex min-h-9 items-center justify-center rounded-xl px-4 py-1.5 text-xs font-semibold sm:text-sm ${palette.cta}`}>
            {offer.ctaLabel || 'Explore offers'}
          </span>
        ) : (
          <Link
            to={target}
            className={`inline-flex min-h-9 items-center justify-center rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${palette.cta}`}
          >
            {offer.ctaLabel || 'Explore offers'}
          </Link>
        )}
      </div>
    </aside>
  )
}

export default function SideOfferBanner() {
  const { pathname } = useLocation()
  const [offer, setOffer] = useState(() => peekPromoOffer() ?? DEFAULT_PROMO_OFFER)
  const [ready, setReady] = useState(() => peekPromoOffer() !== undefined)
  const [minimized, setMinimized] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    let cancelled = false
    getPromoOffer()
      .then((data) => {
        if (!cancelled) {
          setOffer(data)
          setReady(true)
        }
      })
      .catch(() => {
        if (!cancelled) setReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [pathname])

  const hideOnRoute = HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  if (!ready || hideOnRoute || !offer?.enabled || !offer?.title?.trim()) return null

  const minimize = () => {
    setMinimized(true)
    try {
      sessionStorage.setItem(DISMISS_KEY, '1')
    } catch {
      /* ignore storage errors */
    }
  }

  const expand = () => {
    setMinimized(false)
    try {
      sessionStorage.removeItem(DISMISS_KEY)
    } catch {
      /* ignore storage errors */
    }
  }

  if (minimized) {
    return (
      <button
        type="button"
        onClick={expand}
        className="fixed bottom-4 left-4 z-30 inline-flex min-h-10 items-center gap-2 rounded-full border border-satin bg-paper px-3.5 py-2 text-xs font-semibold text-blue shadow-[0_12px_28px_-10px_rgb(42_14_49/0.35)] transition-transform hover:scale-105 hover:bg-blush sm:bottom-6 sm:left-6"
      >
        <span aria-hidden="true" className="size-2 rounded-full bg-peony" />
        <span>Offers</span>
      </button>
    )
  }

  return (
    <div className="fixed bottom-4 left-4 z-30 w-[min(19.5rem,calc(100vw-5.75rem))] sm:bottom-6 sm:left-6 sm:w-80">
      <SideOfferCard offer={offer} onClose={minimize} />
    </div>
  )
}
