import { useState } from 'react'
import Button from '../ui/Button.jsx'
import Field from '../ui/Field.jsx'
import Notice from '../ui/Notice.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { normalizePrefixes } from '../../lib/checkoutPricing.js'
import { saveDeliverySettings } from '../../services/admin.js'

const digits = (value) => value.replace(/\D/g, '').slice(0, 6)

export default function DeliverySettingsCard({ initial }) {
  const notify = useToast()
  const [codEnabled, setCodEnabled] = useState(Boolean(initial.codEnabled))
  const [codFee, setCodFee] = useState(String(initial.codFee ?? 0))
  const [codPrefixes, setCodPrefixes] = useState((initial.codAllowedPinPrefixes ?? ['58']).join(', '))
  const [shipping, setShipping] = useState(String(initial.standardShipping ?? 0))
  const [freeThreshold, setFreeThreshold] = useState(initial.freeShippingThreshold == null ? '' : String(initial.freeShippingThreshold))
  const [allowedPrefixes, setAllowedPrefixes] = useState((initial.allowedPinPrefixes ?? ['56', '57', '58', '59', '60', '61', '62', '63', '64']).join(', '))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const parsedAllowed = normalizePrefixes(allowedPrefixes)
    const parsedCod = normalizePrefixes(codPrefixes)
    if (!parsedAllowed.length) {
      setError('Enter at least one 2-digit or 3-digit delivery PIN prefix (e.g. 56, 57, 58, 59, 60, 61, 62, 63, 64).')
      return
    }
    if (codEnabled && !parsedCod.length) {
      setError('Enter at least one PIN prefix where Cash on Delivery is available (e.g. 58).')
      return
    }

    setBusy(true)
    try {
      await saveDeliverySettings({
        allowedPinPrefixes: parsedAllowed,
        codEnabled,
        codFee: Number(codFee || 0),
        codAllowedPinPrefixes: parsedCod,
        standardShipping: Number(shipping || 0),
        freeShippingThreshold: freeThreshold.trim() === '' ? null : Number(freeThreshold),
      })
      notify('Delivery and COD settings saved')
    } catch (err) {
      setError(err.message || 'Could not save settings')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form noValidate onSubmit={submit} className="panel max-w-2xl p-5 sm:p-7">
      <h2 className="text-heading">Delivery &amp; Cash on Delivery</h2>
      <p className="mt-1 mb-6 text-muted">Controls delivery charges, PIN prefixes, and COD rules at checkout.</p>

      <div className="space-y-5">
        <label className="flex items-center gap-3 text-[0.9375rem] font-medium">
          <input
            type="checkbox"
            checked={codEnabled}
            onChange={(e) => setCodEnabled(e.target.checked)}
            className="size-4 accent-blue"
          />
          Accept Cash on Delivery (COD) orders
        </label>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Delivery PIN prefixes"
            hint="Comma-separated, e.g. 56–59 (Karnataka), 60–64 (TN)"
            value={allowedPrefixes}
            onChange={(e) => setAllowedPrefixes(e.target.value)}
          />
          <Field
            label="COD PIN prefixes"
            hint="58 for Bellari; add 56–59 for Karnataka, 60–64 for TN"
            value={codPrefixes}
            onChange={(e) => setCodPrefixes(e.target.value)}
          />
          <Field
            label="Standard delivery fee (₹)"
            inputMode="numeric"
            value={shipping}
            onChange={(e) => setShipping(digits(e.target.value))}
          />
          <Field
            label="Free delivery above (₹)"
            optional
            hint="Leave empty if never free or fee is ₹0"
            inputMode="numeric"
            value={freeThreshold}
            onChange={(e) => setFreeThreshold(digits(e.target.value))}
          />
          <Field
            label="Cash on delivery fee (₹)"
            inputMode="numeric"
            value={codFee}
            onChange={(e) => setCodFee(digits(e.target.value))}
          />
        </div>
      </div>

      {error && <Notice role="alert" title="Settings not saved" className="mt-5">{error}</Notice>}
      <Button type="submit" disabled={busy} className="mt-6">{busy ? 'Saving...' : 'Save delivery & COD settings'}</Button>
    </form>
  )
}
