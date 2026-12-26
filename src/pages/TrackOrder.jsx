import { useState } from 'react'
import Button from '../components/ui/Button.jsx'
import Field from '../components/ui/Field.jsx'
import Notice from '../components/ui/Notice.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import { useForm } from '../hooks/useForm.js'
import { useSeo } from '../hooks/useSeo.js'
import { formatMoney } from '../lib/money.js'
import { methodLabel, paymentLabel, statusLabel } from '../lib/orderStatus.js'
import { isSupabaseConfigured } from '../lib/supabase.js'
import { trackOrderStatus } from '../services/orders.js'

const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN', { dateStyle: 'medium' })

export default function TrackOrder() {
  useSeo({ title: 'Track an order', noindex: true })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(undefined)
  const { field, formRef, handleSubmit } = useForm({ order: '', mobile: '' }, { order: 'orderNumber', mobile: 'mobile' })

  const submit = handleSubmit(async ({ order, mobile }) => {
    setError('')
    setResult(undefined)
    if (!isSupabaseConfigured) {
      setResult('unconfigured')
      return
    }
    setBusy(true)
    try {
      const found = await trackOrderStatus({ orderNumber: order, mobile })
      setResult(found)
    } catch (e) {
      setError(e.message || 'Could not look up order')
    } finally {
      setBusy(false)
    }
  })

  return (
    <div className="pb-24">
      <PageHeader title="Track an order">Use the order number and the mobile number given at checkout.</PageHeader>
      <div className="page pt-10">
        <form ref={formRef} noValidate onSubmit={submit} className="panel mx-auto max-w-xl space-y-5 p-6 sm:p-8">
          <Field label="Order number" placeholder="GFT-1001" autoComplete="off" {...field('order')} />
          <Field label="Mobile number" type="tel" inputMode="tel" autoComplete="tel-national" {...field('mobile')} />
          <Button type="submit" disabled={busy} className="w-full">{busy ? 'Checking...' : 'Track order'}</Button>

          <div role="status" className="space-y-4">
            {error && <Notice role="alert" title="Lookup failed">{error}</Notice>}
            {result === 'unconfigured' && (
              <Notice title="Order tracking is temporarily unavailable">Please chat with us on WhatsApp with your order number for a live update.</Notice>
            )}
            {result === null && (
              <Notice title="No matching order found">Check the order number and the 10-digit mobile number used at checkout.</Notice>
            )}
            {result && typeof result === 'object' && (
              <div className="border-t border-line pt-5">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <p className="font-display text-xl">{result.orderNumber}</p>
                    <p className="text-sm text-muted">Placed on {formatDate(result.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{statusLabel[result.status] ?? result.status}</p>
                    <p className="text-sm text-muted">
                      {methodLabel[result.paymentMethod] ?? result.paymentMethod} · {paymentLabel[result.paymentStatus] ?? result.paymentStatus}
                    </p>
                  </div>
                </div>
                <ul className="mt-4 space-y-1.5 border-t border-line pt-3 text-[0.9375rem]">
                  {result.items.map((item, idx) => (
                    <li key={`${item.productName}-${idx}`} className="flex justify-between gap-4">
                      <span>
                        {item.productName}{item.variantName !== 'Standard' && `, ${item.variantName}`} × {item.quantity}
                        {item.personalization && <span className="block text-sm text-muted">Personalization: “{item.personalization}”</span>}
                      </span>
                      <span className="tabular-nums">{formatMoney(item.lineTotal)}</span>
                    </li>
                  ))}
                  <li className="flex justify-between border-t border-line pt-2 font-medium">
                    <span>Total</span>
                    <span className="tabular-nums">{formatMoney(result.total)}</span>
                  </li>
                </ul>
                {(result.trackingCarrier || result.trackingNumber) && (
                  <div className="mt-4 border-t border-line pt-3 text-sm">
                    <p className="text-muted">
                      Courier: <strong className="font-medium text-charcoal">{result.trackingCarrier || 'Assigned'}</strong>
                      {result.trackingNumber && ` · ${result.trackingNumber}`}
                    </p>
                    {result.trackingUrl && (
                      <a href={result.trackingUrl} target="_blank" rel="noreferrer" className="link mt-1 inline-block">
                        Open courier tracking
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
