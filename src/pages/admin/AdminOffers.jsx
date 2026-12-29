import { useEffect, useRef, useState } from 'react'
import { AdminHeading, AsyncView } from '../../components/admin/AdminUi.jsx'
import Button from '../../components/ui/Button.jsx'
import Field from '../../components/ui/Field.jsx'
import Notice from '../../components/ui/Notice.jsx'
import Picture from '../../components/ui/Picture.jsx'
import { SideOfferCard } from '../../components/ui/SideOfferBanner.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { categories } from '../../data/categories.js'
import { useAsync } from '../../hooks/useAsync.js'
import { preparePhoto } from '../../lib/photo.js'
import { savePromoOffer } from '../../services/admin.js'
import { DEFAULT_OFFER_SLIDES, DEFAULT_PROMO_OFFER, getPromoOffer, normalizePromoOffer, PROMO_PHOTO_PRESETS } from '../../services/settings.js'

const MAX_SLIDES = 6

const linkPresets = [
  ['/shop', 'Shop all gifts (/shop)'],
  ['/shop?sort=featured', 'Featured gifts (/shop?sort=featured)'],
  ['/shop?sort=newest', 'New arrivals (/shop?sort=newest)'],
  ...categories.map((c) => [`/category/${c.slug}`, `${c.name} (/category/${c.slug})`]),
]

const createBlankSlide = (count) => {
  const preset = PROMO_PHOTO_PRESETS[count % PROMO_PHOTO_PRESETS.length]
  return {
    id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    badge: 'Special offer',
    title: 'Curated Gift Edit',
    description: 'Hand-packed keepsake hampers with personalised notes and careful delivery.',
    highlight: 'Limited festive stock',
    image: preset.path,
    ctaLabel: 'Explore offers',
    ctaPath: '/shop',
  }
}

function OffersForm({ initial }) {
  const notify = useToast()
  const [form, setForm] = useState(() => normalizePromoOffer(initial))
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [busy, setBusy] = useState(false)
  const [preparingPhoto, setPreparingPhoto] = useState(false)
  const [error, setError] = useState('')
  const previewUrlsRef = useRef(new Set())

  useEffect(() => () => {
    for (const url of previewUrlsRef.current) URL.revokeObjectURL(url)
    previewUrlsRef.current.clear()
  }, [])

  const slides = form.slides?.length ? form.slides : DEFAULT_OFFER_SLIDES
  const safeIndex = Math.max(0, Math.min(selectedIndex, slides.length - 1))
  const activeSlide = slides[safeIndex] ?? slides[0]

  const updateSlide = (patch) => {
    setError('')
    setForm((prev) => ({
      ...prev,
      slides: prev.slides.map((s, idx) => (idx === safeIndex ? { ...s, ...patch } : s)),
    }))
  }

  const setField = (key) => (e) => updateSlide({ [key]: e.target.value })

  const addSlide = () => {
    if (slides.length >= MAX_SLIDES) return
    const nextSlides = [...slides, createBlankSlide(slides.length)]
    setForm((prev) => ({ ...prev, slides: nextSlides }))
    setSelectedIndex(nextSlides.length - 1)
    setError('')
  }

  const removeSlide = () => {
    if (slides.length <= 1) return
    const removing = slides[safeIndex]
    if (removing?.previewUrl && previewUrlsRef.current.has(removing.previewUrl)) {
      URL.revokeObjectURL(removing.previewUrl)
      previewUrlsRef.current.delete(removing.previewUrl)
    }
    const nextSlides = slides.filter((_, idx) => idx !== safeIndex)
    setForm((prev) => ({ ...prev, slides: nextSlides }))
    setSelectedIndex(Math.max(0, safeIndex - 1))
    setError('')
  }

  const moveSlide = (delta) => {
    const target = safeIndex + delta
    if (target < 0 || target >= slides.length) return
    const nextSlides = [...slides]
    const [moved] = nextSlides.splice(safeIndex, 1)
    nextSlides.splice(target, 0, moved)
    setForm((prev) => ({ ...prev, slides: nextSlides }))
    setSelectedIndex(target)
  }

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPreparingPhoto(true)
    setError('')
    try {
      const blob = await preparePhoto(file, 1200)
      const previewUrl = URL.createObjectURL(blob)
      previewUrlsRef.current.add(previewUrl)
      if (activeSlide.previewUrl && previewUrlsRef.current.has(activeSlide.previewUrl)) {
        URL.revokeObjectURL(activeSlide.previewUrl)
        previewUrlsRef.current.delete(activeSlide.previewUrl)
      }
      updateSlide({ image: previewUrl, imageBlob: blob, previewUrl })
    } catch (err) {
      setError(err.message || 'Could not process image')
    } finally {
      setPreparingPhoto(false)
    }
  }

  const selectPresetImage = (path) => {
    if (activeSlide.previewUrl && previewUrlsRef.current.has(activeSlide.previewUrl)) {
      URL.revokeObjectURL(activeSlide.previewUrl)
      previewUrlsRef.current.delete(activeSlide.previewUrl)
    }
    updateSlide({ image: path, imageBlob: undefined, previewUrl: undefined })
  }

  const submit = async (e) => {
    e.preventDefault()
    for (let i = 0; i < slides.length; i++) {
      const s = slides[i]
      if (!s.title?.trim()) {
        setSelectedIndex(i)
        setError(`Slide ${i + 1} needs a headline.`)
        return
      }
      if (s.ctaPath?.trim() && !s.ctaPath.trim().startsWith('/')) {
        setSelectedIndex(i)
        setError(`Slide ${i + 1} target link must start with / (for example /shop or /category/chocolate-treats).`)
        return
      }
    }

    setBusy(true)
    setError('')
    try {
      const saved = await savePromoOffer(form)
      for (const url of previewUrlsRef.current) URL.revokeObjectURL(url)
      previewUrlsRef.current.clear()
      setForm(saved)
      notify('Offer carousel updated on storefront', { to: '/', label: 'View storefront' })
    } catch (err) {
      setError(err.message || 'Could not save offer settings')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-8 xl:grid-cols-[1.35fr_1fr] xl:items-start">
      <form noValidate onSubmit={submit} className="panel space-y-6 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 className="text-heading">Floating Offers Slider</h2>
            <p className="mt-1 text-sm text-muted">Showcase up to {MAX_SLIDES} visual offer slides that rotate automatically on your store.</p>
          </div>
          <label className="flex shrink-0 items-center gap-2.5 text-sm font-semibold">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm((prev) => ({ ...prev, enabled: e.target.checked }))}
              className="size-4 accent-blue"
            />
            {form.enabled ? 'Active on store' : 'Hidden'}
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Widget style"
            as="select"
            value={form.theme}
            onChange={(e) => setForm((prev) => ({ ...prev, theme: e.target.value }))}
          >
            <option value="orchid">Orchid (Signature Purple)</option>
            <option value="ink">Ink Plum (Dark Luxury)</option>
            <option value="pearl">Pearl &amp; Peony (Light)</option>
          </Field>

          <Field
            label="Auto-slide timing"
            as="select"
            value={String(form.autoPlayMs ?? 5000)}
            onChange={(e) => setForm((prev) => ({ ...prev, autoPlayMs: Number(e.target.value) }))}
          >
            <option value="4000">Every 4 seconds</option>
            <option value="5000">Every 5 seconds (Recommended)</option>
            <option value="7000">Every 7 seconds</option>
            <option value="0">Manual swipe / arrows only</option>
          </Field>
        </div>

        <div className="space-y-3 border-t border-line pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">Slides ({slides.length} / {MAX_SLIDES})</span>
            <Button type="button" variant="outline" disabled={slides.length >= MAX_SLIDES} onClick={addSlide} className="!min-h-9 !px-3.5 !py-1.5 !text-xs sm:!text-sm">
              + Add slide
            </Button>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Edit offer slides">
            {slides.map((s, idx) => (
              <button
                key={s.id || idx}
                type="button"
                role="tab"
                aria-selected={idx === safeIndex}
                onClick={() => setSelectedIndex(idx)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                  idx === safeIndex
                    ? 'border-blue bg-blue text-white'
                    : 'border-line bg-ivory text-charcoal hover:border-blue/50 hover:bg-blush/50'
                }`}
              >
                Slide {idx + 1}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-5 rounded-xl border border-line bg-ivory/60 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <h3 className="text-sm font-semibold">Editing Slide {safeIndex + 1}</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={safeIndex === 0}
                onClick={() => moveSlide(-1)}
                className="rounded-md border border-line bg-paper px-2.5 py-1 text-xs font-medium hover:bg-blush disabled:opacity-40"
              >
                Move left
              </button>
              <button
                type="button"
                disabled={safeIndex === slides.length - 1}
                onClick={() => moveSlide(1)}
                className="rounded-md border border-line bg-paper px-2.5 py-1 text-xs font-medium hover:bg-blush disabled:opacity-40"
              >
                Move right
              </button>
              <button
                type="button"
                disabled={slides.length <= 1}
                onClick={removeSlide}
                className="rounded-md border border-danger/30 bg-paper px-2.5 py-1 text-xs font-medium text-danger hover:bg-danger/10 disabled:opacity-40"
              >
                Remove
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Slide photo</p>
                <p className="text-xs text-muted">Upload a custom banner or choose a store hamper photo below.</p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-blue/35 bg-paper px-3.5 py-2 text-xs font-semibold text-blue transition-colors hover:bg-blush">
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={preparingPhoto} onChange={handleUpload} />
                <span>{preparingPhoto ? 'Preparing photo...' : 'Upload custom photo'}</span>
              </label>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
              {PROMO_PHOTO_PRESETS.map((preset) => {
                const selected = activeSlide.image === preset.path
                return (
                  <button
                    key={preset.path}
                    type="button"
                    aria-pressed={selected}
                    title={preset.label}
                    onClick={() => selectPresetImage(preset.path)}
                    className={`group relative aspect-square overflow-hidden rounded-lg border-2 transition-all ${
                      selected ? 'border-blue ring-2 ring-blue/25' : 'border-transparent hover:border-satin'
                    }`}
                  >
                    <Picture name={preset.path} alt={preset.label} widths={[480]} sizes="96px" ratio={[1, 1]} className="h-full w-full object-cover" />
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Badge label" optional maxLength={40} placeholder="Limited Edit" value={activeSlide.badge ?? ''} onChange={setField('badge')} />
            <Field label="Promo highlight tag" optional maxLength={80} placeholder="Cash on Delivery open" value={activeSlide.highlight ?? ''} onChange={setField('highlight')} />
            <Field label="Slide headline" maxLength={90} className="sm:col-span-2" placeholder="Festive Hamper Savings" value={activeSlide.title ?? ''} onChange={setField('title')} />
            <Field label="Offer description" as="textarea" rows={2} optional maxLength={180} className="sm:col-span-2" value={activeSlide.description ?? ''} onChange={setField('description')} />
            <Field label="Button text" maxLength={40} placeholder="Explore offers" value={activeSlide.ctaLabel ?? ''} onChange={setField('ctaLabel')} />
            <Field
              label="Quick page preset"
              as="select"
              optional
              value={linkPresets.some(([path]) => path === activeSlide.ctaPath) ? activeSlide.ctaPath : ''}
              onChange={(e) => e.target.value && updateSlide({ ctaPath: e.target.value })}
            >
              <option value="">Custom path</option>
              {linkPresets.map(([path, label]) => (
                <option key={path} value={path}>{label}</option>
              ))}
            </Field>
            <Field label="Target link" maxLength={160} className="sm:col-span-2" hint="Starts with / (e.g. /category/chocolate-treats)" value={activeSlide.ctaPath ?? ''} onChange={setField('ctaPath')} />
          </div>
        </div>

        {error && <Notice role="alert" title="Could not save">{error}</Notice>}
        <Button type="submit" disabled={busy || preparingPhoto}>{busy ? 'Saving slides...' : 'Save offer slides'}</Button>
      </form>

      <div className="panel space-y-4 p-5 sm:sticky sm:top-6 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="subhead">Live Storefront Preview</h2>
          <span className="text-xs text-muted">Slide {safeIndex + 1} of {slides.length}</span>
        </div>
        <p className="text-sm text-muted">
          {form.enabled ? 'This floating photo slider appears at the bottom-left of your storefront.' : 'Currently turned off — hidden from shoppers.'}
        </p>
        <div className={`rounded-xl bg-ivory p-4 ${form.enabled ? '' : 'opacity-45'}`}>
          <SideOfferCard
            offer={form}
            activeIndex={safeIndex}
            onIndexChange={setSelectedIndex}
            preview
          />
        </div>
      </div>
    </div>
  )
}

export default function AdminOffers() {
  const state = useAsync(getPromoOffer, 'admin-promo-offer')
  return (
    <>
      <AdminHeading title="Offers & Promotions">Create rotating image offer slides displayed on the storefront.</AdminHeading>
      <AsyncView state={state}>
        {(offer) => <OffersForm initial={offer ?? DEFAULT_PROMO_OFFER} />}
      </AsyncView>
    </>
  )
}
