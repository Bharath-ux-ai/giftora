import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { imageUrl } from '../../lib/image.js'
import { DEFAULT_OFFER_SLIDES, DEFAULT_PROMO_OFFER, getPromoOffer, normalizePromoOffer, peekPromoOffer } from '../../services/settings.js'
import Icon from './Icon.jsx'
import Picture from './Picture.jsx'

const DISMISS_KEY = 'wrapbloom:offer-dismissed'
const HIDDEN_PREFIXES = ['/checkout', '/cart', '/login', '/register', '/forgot-password', '/reset-password']

const themes = {
  orchid: {
    box: 'border-white/15 bg-blue text-white',
    badge: 'bg-satin text-charcoal',
    muted: 'text-white/85',
    highlight: 'border-white/25 bg-white/10 text-white',
    cta: 'bg-satin text-charcoal hover:bg-white',
    counter: 'text-white/75',
  },
  ink: {
    box: 'border-white/15 bg-charcoal text-white',
    badge: 'bg-peony text-white',
    muted: 'text-white/85',
    highlight: 'border-champagne/60 bg-white/10 text-white',
    cta: 'bg-paper text-charcoal hover:bg-blush',
    counter: 'text-white/75',
  },
  pearl: {
    box: 'border-satin bg-paper text-charcoal',
    badge: 'bg-blush text-blue',
    muted: 'text-muted',
    highlight: 'border-satin bg-blush/70 text-charcoal',
    cta: 'bg-blue text-white hover:bg-charcoal',
    counter: 'text-muted',
  },
}

export function SideOfferCard({ offer, activeIndex, onIndexChange, onClose, preview = false }) {
  const normalized = normalizePromoOffer(offer)
  const slides = normalized.slides?.length ? normalized.slides : DEFAULT_OFFER_SLIDES
  const [internalIndex, setInternalIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const touchStartX = useRef(null)

  const controlled = typeof activeIndex === 'number'
  const safeIndex = Math.max(0, Math.min(controlled ? activeIndex : internalIndex, slides.length - 1))
  const slide = slides[safeIndex] ?? slides[0]
  const palette = themes[normalized.theme] ?? themes.orchid

  const setIndex = (next) => {
    const wrapped = ((next % slides.length) + slides.length) % slides.length
    if (onIndexChange) onIndexChange(wrapped)
    if (!controlled) setInternalIndex(wrapped)
  }

  useEffect(() => {
    if (preview || slides.length <= 1 || typeof Image === 'undefined') return undefined
    const nextSlide = slides[(safeIndex + 1) % slides.length]
    if (!nextSlide?.image) return undefined
    const img = new Image()
    img.src = imageUrl(nextSlide.image, 480)
    return undefined
  }, [preview, safeIndex, slides])

  useEffect(() => {
    if (controlled || preview || paused || slides.length <= 1 || !normalized.autoPlayMs) return undefined
    const timer = setInterval(() => {
      setInternalIndex((prev) => (prev + 1) % slides.length)
    }, normalized.autoPlayMs)
    return () => clearInterval(timer)
  }, [controlled, preview, paused, slides.length, normalized.autoPlayMs])

  const target = typeof slide.ctaPath === 'string' && slide.ctaPath.startsWith('/') ? slide.ctaPath : '/shop'

  const onTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null
  }
  const onTouchEnd = (e) => {
    if (touchStartX.current == null || slides.length <= 1) return
    const endX = e.changedTouches?.[0]?.clientX
    if (typeof endX !== 'number') return
    const dx = endX - touchStartX.current
    touchStartX.current = null
    if (Math.abs(dx) >= 36) setIndex(dx < 0 ? safeIndex + 1 : safeIndex - 1)
  }

  const onKeyDown = (e) => {
    if (slides.length <= 1) return
    if (e.key === 'ArrowLeft') setIndex(safeIndex - 1)
    if (e.key === 'ArrowRight') setIndex(safeIndex + 1)
  }

  return (
    <aside
      aria-label="Current offers slider"
      aria-roledescription="carousel"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className={`promo-in group relative w-full overflow-hidden rounded-2xl border shadow-[0_22px_50px_-14px_rgb(42_14_49/0.42)] focus-visible:outline-2 focus-visible:outline-offset-2 ${palette.box}`}
    >
      <div className="relative h-48 w-full overflow-hidden bg-charcoal/15 sm:h-52">
        <div key={`${slide.id}-${safeIndex}`} className="promo-slide-in h-full w-full">
          <Picture
            name={slide.image}
            alt={slide.title}
            widths={[480]}
            sizes="(max-width: 640px) 340px, 440px"
            ratio={[16, 10]}
            eager
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
        </div>

        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-black/35" />

        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          {slide.badge ? (
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] shadow-sm ${palette.badge}`}>
              <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
              {slide.badge}
            </span>
          ) : <span />}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Hide current offers"
              className="grid size-8 shrink-0 place-items-center rounded-full bg-black/50 text-white backdrop-blur-md transition-colors hover:bg-black/75"
            >
              <Icon name="close" size={16} />
            </button>
          )}
        </div>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setIndex(safeIndex - 1)}
              aria-label="Previous offer slide"
              className="absolute top-1/2 left-2.5 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-black/75"
            >
              <Icon name="chevronLeft" size={16} />
            </button>
            <button
              type="button"
              onClick={() => setIndex(safeIndex + 1)}
              aria-label="Next offer slide"
              className="absolute top-1/2 right-2.5 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-black/75"
            >
              <Icon name="chevronRight" size={16} />
            </button>
          </>
        )}

        <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2">
          {slide.highlight ? (
            <span className="truncate rounded-md bg-black/55 px-2.5 py-1 text-[0.6875rem] font-medium text-white backdrop-blur-md">
              {slide.highlight}
            </span>
          ) : <span />}

          {slides.length > 1 && (
            <div className="flex items-center gap-1.5 rounded-full bg-black/45 px-2 py-1.5 backdrop-blur-md" role="tablist" aria-label="Choose offer slide">
              {slides.map((s, idx) => (
                <button
                  key={s.id || idx}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeIndex}
                  aria-label={`Slide ${idx + 1}: ${s.title}`}
                  onClick={() => setIndex(idx)}
                  className={`h-1.5 rounded-full transition-all ${idx === safeIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/85'}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <div key={`copy-${slide.id}-${safeIndex}`} className="promo-slide-in">
          <p className="font-display text-xl font-semibold leading-snug sm:text-[1.4rem]">{slide.title}</p>
          {slide.description && <p className={`mt-1.5 line-clamp-2 text-xs leading-relaxed sm:text-sm ${palette.muted}`}>{slide.description}</p>}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          {preview ? (
            <span className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold sm:text-sm ${palette.cta}`}>
              <span>{slide.ctaLabel || 'Explore offers'}</span>
              <Icon name="chevronRight" size={14} />
            </span>
          ) : (
            <Link
              to={target}
              className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${palette.cta}`}
            >
              <span>{slide.ctaLabel || 'Explore offers'}</span>
              <Icon name="chevronRight" size={14} />
            </Link>
          )}
          {slides.length > 1 && (
            <span className={`text-xs font-medium tabular-nums ${palette.counter}`}>
              {safeIndex + 1} / {slides.length}
            </span>
          )}
        </div>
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
      const saved = sessionStorage.getItem(DISMISS_KEY)
      if (saved === '1') return true
      if (saved === '0') return false
      return typeof window !== 'undefined' && window.innerWidth < 640
    } catch {
      return typeof window !== 'undefined' && window.innerWidth < 640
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
  if (!ready || hideOnRoute || !offer?.enabled) return null
  const slides = offer.slides?.length ? offer.slides : []
  if (!slides.length) return null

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
      sessionStorage.setItem(DISMISS_KEY, '0')
    } catch {
      /* ignore storage errors */
    }
  }

  if (minimized) {
    return (
      <button
        type="button"
        onClick={expand}
        className="fixed bottom-4 left-3 z-30 inline-flex min-h-11 items-center gap-2.5 rounded-full border border-satin bg-paper pr-4 pl-1.5 py-1 text-xs font-semibold text-blue shadow-[0_14px_32px_-10px_rgb(42_14_49/0.38)] transition-transform hover:scale-105 hover:bg-blush sm:bottom-6 sm:left-6 sm:text-sm"
      >
        <span className="size-8 shrink-0 overflow-hidden rounded-full border border-satin">
          <Picture name={slides[0].image} alt={slides[0].title} widths={[480]} sizes="32px" ratio={[1, 1]} className="h-full w-full object-cover" />
        </span>
        <span aria-hidden="true" className="size-2 rounded-full bg-peony" />
        <span>{slides.length > 1 ? `${slides.length} Offers` : 'Offers'}</span>
      </button>
    )
  }

  return (
    <div className="fixed bottom-20 left-3 z-30 w-[calc(100vw-1.5rem)] max-w-[23.5rem] sm:bottom-6 sm:left-6 sm:w-[25.5rem] sm:max-w-none md:w-[27.5rem]">
      <SideOfferCard offer={offer} onClose={minimize} />
    </div>
  )
}
