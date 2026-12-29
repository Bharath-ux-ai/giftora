import { useState } from 'react'
import { AdminHeading, AsyncView } from '../../components/admin/AdminUi.jsx'
import Button from '../../components/ui/Button.jsx'
import Field from '../../components/ui/Field.jsx'
import Notice from '../../components/ui/Notice.jsx'
import { SideOfferCard } from '../../components/ui/SideOfferBanner.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { categories } from '../../data/categories.js'
import { useAsync } from '../../hooks/useAsync.js'
import { savePromoOffer } from '../../services/admin.js'
import { DEFAULT_PROMO_OFFER, getPromoOffer } from '../../services/settings.js'

const linkPresets = [
  ['/shop', 'Shop all gifts (/shop)'],
  ['/shop?sort=featured', 'Featured gifts (/shop?sort=featured)'],
  ['/shop?sort=newest', 'New arrivals (/shop?sort=newest)'],
  ...categories.map((c) => [`/category/${c.slug}`, `${c.name} (/category/${c.slug})`]),
]

function OffersForm({ initial }) {
  const notify = useToast()
  const [form, setForm] = useState({ ...DEFAULT_PROMO_OFFER, ...initial })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const set = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }))
    setError('')
  }

  const submit = async (e) => {
    e.preventDefault()
    if (form.enabled && !form.title.trim()) {
      setError('Enter an offer title before enabling the banner.')
      return
    }
    if (form.ctaPath.trim() && !form.ctaPath.trim().startsWith('/')) {
      setError('Target link must start with / (for example /shop or /category/chocolate-treats).')
      return
    }
    setBusy(true)
    setError('')
    try {
      const saved = await savePromoOffer(form)
      setForm(saved)
      notify('Storefront offer banner updated', { to: '/', label: 'View storefront' })
    } catch (err) {
      setError(err.message || 'Could not save offer settings')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-start">
      <form noValidate onSubmit={submit} className="panel space-y-5 p-5 sm:p-7">
        <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 className="text-heading">Floating Side Offer Banner</h2>
            <p className="mt-1 text-sm text-muted">Shows current offers in a side card when customers visit the shop.</p>
          </div>
          <label className="flex shrink-0 items-center gap-2.5 text-sm font-semibold">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm((prev) => ({ ...prev, enabled: e.target.checked }))}
              className="size-4 accent-blue"
            />
            {form.enabled ? 'Active' : 'Hidden'}
          </label>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Badge label" optional maxLength={40} placeholder="Current offer" value={form.badge} onChange={set('badge')} />
          <Field label="Card style" as="select" value={form.theme} onChange={set('theme')}>
            <option value="orchid">Orchid (Signature Purple)</option>
            <option value="ink">Ink Plum (Dark Luxury)</option>
            <option value="pearl">Pearl &amp; Peony (Light)</option>
          </Field>
          <Field label="Offer title" maxLength={90} className="sm:col-span-2" placeholder="Festive Hamper Savings" value={form.title} onChange={set('title')} />
          <Field label="Offer description" as="textarea" rows={3} optional maxLength={180} className="sm:col-span-2" value={form.description} onChange={set('description')} />
          <Field label="Promo tag or highlight" optional maxLength={80} placeholder="e.g. Use code DIWALI or COD available" value={form.highlight} onChange={set('highlight')} />
          <Field label="Button text" maxLength={40} placeholder="Explore offers" value={form.ctaLabel} onChange={set('ctaLabel')} />

          <Field
            label="Quick page preset"
            as="select"
            optional
            value={linkPresets.some(([path]) => path === form.ctaPath) ? form.ctaPath : ''}
            onChange={(e) => e.target.value && setForm((prev) => ({ ...prev, ctaPath: e.target.value }))}
          >
            <option value="">Custom path</option>
            {linkPresets.map(([path, label]) => (
              <option key={path} value={path}>{label}</option>
            ))}
          </Field>
          <Field label="Target link" maxLength={160} hint="Starts with / (e.g. /category/chocolate-treats)" value={form.ctaPath} onChange={set('ctaPath')} />
        </div>

        {error && <Notice role="alert" title="Could not save">{error}</Notice>}
        <Button type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save offer banner'}</Button>
      </form>

      <div className="panel space-y-4 p-5 sm:p-6">
        <h2 className="subhead">Live Storefront Preview</h2>
        <p className="text-sm text-muted">
          {form.enabled ? 'This card appears on the bottom-left of your store pages.' : 'Currently turned off — hidden from shoppers.'}
        </p>
        <div className={`rounded-xl bg-ivory p-4 ${form.enabled ? '' : 'opacity-45'}`}>
          <SideOfferCard offer={{ ...form, title: form.title || 'Offer headline preview' }} preview />
        </div>
      </div>
    </div>
  )
}

export default function AdminOffers() {
  const state = useAsync(getPromoOffer, 'admin-promo-offer')
  return (
    <>
      <AdminHeading title="Offers & Promotions">Control the floating side offer card shown to customers on the storefront.</AdminHeading>
      <AsyncView state={state}>
        {(offer) => <OffersForm initial={offer} />}
      </AsyncView>
    </>
  )
}
