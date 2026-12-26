import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { AdminHeading, AsyncView, formatDate, StatusBadge } from '../../components/admin/AdminUi.jsx'
import NoteCard from '../../components/gift/NoteCard.jsx'
import Button from '../../components/ui/Button.jsx'
import Field from '../../components/ui/Field.jsx'
import Notice from '../../components/ui/Notice.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { formatMoney } from '../../lib/money.js'
import { canCancel, canMove, methodLabel, nextAction, nextStatus, paymentLabel, previousStatus, statusLabel } from '../../lib/orderStatus.js'
import { getOrder, updateOrder } from '../../services/admin.js'

function Tracking({ order, busy, onSave }) {
  const [form, setForm] = useState({ trackingCarrier: order.trackingCarrier, trackingNumber: order.trackingNumber, trackingUrl: order.trackingUrl })
  const [error, setError] = useState('')
  const field = (name) => ({ value: form[name], onChange: (e) => { setForm({ ...form, [name]: e.target.value }); setError('') } })
  const submit = (e) => {
    e.preventDefault()
    if (form.trackingUrl.trim() && !/^https:\/\/\S+\.\S+$/.test(form.trackingUrl.trim())) return setError('Enter a full link that starts with https://')
    return onSave(Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()])), 'Tracking saved')
  }
  return (
    <form onSubmit={submit} noValidate className="panel space-y-4 p-5 sm:p-6">
      <h2 className="subhead">Delivery tracking</h2>
      <Field label="Courier" optional maxLength={80} {...field('trackingCarrier')} />
      <Field label="Tracking number" optional maxLength={80} {...field('trackingNumber')} />
      <Field label="Tracking link" type="url" optional maxLength={500} error={error} {...field('trackingUrl')} />
      <Button type="submit" variant="outline" disabled={busy}>Save tracking</Button>
    </form>
  )
}

function OrderView({ order, onChanged }) {
  const notify = useToast()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const next = nextStatus(order.status)
  const back = previousStatus(order.status)

  const save = async (change, message) => {
    if (change.status && !canMove(order.status, change.status)) return
    setBusy(true)
    setError('')
    try {
      await updateOrder(order, change)
      notify(message)
      onChanged()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  const cancel = () => window.confirm(`Cancel order ${order.orderNumber}? Refunds and returning items to stock are not automatic, so do those yourself.`) && save({ status: 'cancelled' }, 'Order cancelled')
  const { address: a } = order
  const rows = [['Subtotal', order.subtotal], ['Discount', -order.discount], ['Delivery', order.deliveryFee], ['Cash on delivery fee', order.codFee]].filter(([, v], i) => i === 0 || v)

  return (
    <>
      <AdminHeading title={`Order ${order.orderNumber}`}>Placed {formatDate(order.createdAt, true)}</AdminHeading>
      <div className="panel mb-6 flex flex-wrap items-center gap-x-6 gap-y-4 p-5 sm:p-6">
        <p className="mr-auto flex items-center gap-3">Status <StatusBadge status={order.status} /></p>
        {canCancel(order.status) && <button type="button" disabled={busy} onClick={cancel} className="py-2 font-medium text-danger underline underline-offset-4">Cancel order</button>}
        {back && <button type="button" disabled={busy} onClick={() => save({ status: back }, `Moved back to ${statusLabel[back].toLowerCase()}`)} className="link py-2">Back to {statusLabel[back].toLowerCase()}</button>}
        {next && <Button disabled={busy} onClick={() => save({ status: next }, `Order marked ${statusLabel[next].toLowerCase()}`)}>{nextAction[order.status]}</Button>}
      </div>
      {error && <Notice role="alert" title="The order was not changed" className="mb-6">{error}</Notice>}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <div className="space-y-6">
          <section className="panel p-5 sm:p-6">
            <h2 className="subhead mb-3">Items</h2>
            <ul className="divide-y divide-line">
              {order.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-4 py-3">
                  <span>
                    <span className="font-medium">{i.quantity} × {i.productName}</span>{i.variantName !== 'Standard' && `, ${i.variantName}`}
                    {i.personalization && <span className="block text-sm text-charcoal">Personalization: “{i.personalization}”</span>}
                    <span className="block text-sm text-muted">{i.sku}</span>
                  </span>
                  <span className="tabular-nums">{formatMoney(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-1.5 border-t border-line pt-4">
              {rows.map(([label, value]) => <div key={label} className="flex justify-between text-muted"><dt>{label}{label === 'Discount' && order.couponCode && ` (${order.couponCode})`}</dt><dd className="tabular-nums">{formatMoney(value)}</dd></div>)}
              <div className="flex justify-between pt-1 text-lg font-semibold"><dt>Total</dt><dd className="tabular-nums">{formatMoney(order.total)}</dd></div>
            </dl>
          </section>
          <section>
            <h2 className="subhead mb-3">Gift note</h2>
            {order.note ? <NoteCard note={{ to: order.note.to ?? '', from: order.note.from ?? '', message: order.note.message ?? '' }} className="!mx-0" /> : <p className="panel p-5 text-muted">The customer did not add a note.</p>}
          </section>
        </div>
        <div className="space-y-6">
          <section className="panel p-5 sm:p-6">
            <h2 className="subhead mb-3">Payment</h2>
            <p>{methodLabel[order.paymentMethod]}, {paymentLabel[order.paymentStatus].toLowerCase()}</p>
            {order.paymentMethod === 'cod' && order.paymentStatus !== 'paid' && order.status !== 'cancelled' && (
              <button type="button" disabled={busy} className="link mt-3" onClick={() => window.confirm(`Mark ${formatMoney(order.total)} as received in cash?`) && save({ paymentStatus: 'paid' }, 'Payment marked as received')}>Mark cash as received</button>
            )}
          </section>
          <section className="panel p-5 sm:p-6">
            <h2 className="subhead mb-3">Deliver to</h2>
            <address className="not-italic">
              <span className="font-medium">{a.recipientName}</span><br />{a.line1}<br />{a.line2 && <>{a.line2}<br /></>}{a.city}, {a.state} {a.pinCode}<br />
              <a href={`tel:+91${a.phone}`} className="link">{a.phone}</a>
            </address>
            {order.instructions && <p className="mt-3 border-t border-line pt-3">{order.instructions}</p>}
          </section>
          <section className="panel p-5 sm:p-6">
            <h2 className="subhead mb-3">Ordered by</h2>
            <p>{order.customerName}<br /><a href={`tel:+91${order.customerPhone}`} className="link">{order.customerPhone}</a><br /><a href={`mailto:${order.customerEmail}`} className="link break-all">{order.customerEmail}</a></p>
          </section>
          {order.status !== 'cancelled' && <Tracking order={order} busy={busy} onSave={save} />}
        </div>
      </div>
    </>
  )
}

export default function AdminOrder() {
  const { id } = useParams()
  const [version, setVersion] = useState(0)
  const state = useAsync(() => getOrder(id), `${id}|${version}`)
  return (
    <>
      <Link to="/admin/orders" className="link mb-4 inline-block">All orders</Link>
      <AsyncView state={state}>
        {(order) => (order ? <OrderView order={order} onChanged={() => setVersion((v) => v + 1)} /> : <p className="panel p-8 text-center text-muted">This order was not found.</p>)}
      </AsyncView>
    </>
  )
}
