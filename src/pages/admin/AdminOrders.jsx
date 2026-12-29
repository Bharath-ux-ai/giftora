import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { AdminHeading, AsyncView } from '../../components/admin/AdminUi.jsx'
import OrderList from '../../components/admin/OrderList.jsx'
import Button from '../../components/ui/Button.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { statuses, statusLabel } from '../../lib/orderStatus.js'
import { listOrders } from '../../services/admin.js'

const pageSize = 20

function escapeCsvCell(value) {
  const raw = String(value ?? '')
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  return `"${safe.replace(/"/g, '""')}"`
}

function ordersToCsv(orders) {
  const headers = [
    'Order Number', 'Created At', 'Status', 'Payment Method', 'Payment Status',
    'Customer Name', 'Phone', 'Email', 'Address', 'Items',
    'Subtotal', 'Discount', 'Delivery Fee', 'COD Fee', 'Total', 'Tracking',
  ]
  const rows = orders.map((o) => [
    o.orderNumber,
    o.createdAt ? new Date(o.createdAt).toLocaleString('en-IN') : '',
    statusLabel[o.status] ?? o.status,
    o.paymentMethod,
    o.paymentStatus,
    o.customerName,
    o.customerPhone,
    o.customerEmail,
    [o.address?.line1, o.address?.line2, o.address?.city, o.address?.state, o.address?.pinCode].filter(Boolean).join(', '),
    (o.items ?? []).map((i) => `${i.productName}${i.variantName ? ` (${i.variantName})` : ''}${i.personalization ? ` [${i.personalization}]` : ''} x ${i.quantity}`).join(' | '),
    o.subtotal,
    o.discount,
    o.deliveryFee,
    o.codFee,
    o.total,
    [o.trackingCarrier, o.trackingNumber].filter(Boolean).join(' - '),
  ])
  return `\uFEFF${[headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n')}`
}

export default function AdminOrders() {
  const [params, setParams] = useSearchParams()
  const status = statuses.includes(params.get('status')) ? params.get('status') : ''
  const q = params.get('q') ?? ''
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1)
  const [typed, setTyped] = useState(q)
  const [exporting, setExporting] = useState(false)
  const notify = useToast()
  const state = useAsync(() => listOrders({ status, q, page, pageSize }), `${status}|${q}|${page}`)

  const exportCsv = async () => {
    setExporting(true)
    try {
      const { items } = await listOrders({ status, q, page: 1, pageSize: 500 })
      if (!items.length) {
        notify('No matching orders to export.')
        return
      }
      const csv = ordersToCsv(items)
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `wrapbloom-orders-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      notify(`Exported ${items.length} ${items.length === 1 ? 'order' : 'orders'} to CSV.`)
    } catch (err) {
      notify(err?.message || 'Could not export orders.', 'error')
    } finally {
      setExporting(false)
    }
  }

  const update = (change) => setParams((prev) => {
    const next = new URLSearchParams(prev)
    if (!('page' in change)) next.delete('page')
    for (const [k, v] of Object.entries(change)) v ? next.set(k, v) : next.delete(k)
    return next
  }, { replace: true })

  useEffect(() => {
    if (typed === q) return undefined
    const timer = setTimeout(() => update({ q: typed.trim() }), 300)
    return () => clearTimeout(timer)
    // Runs when typing stops; `update` only wraps setParams.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed])

  return (
    <>
      <AdminHeading
        title="Orders"
        action={(
          <Button variant="outline" disabled={exporting} onClick={exportCsv} className="!min-h-10 !px-5 !py-2 !text-sm">
            {exporting ? 'Exporting...' : 'Export CSV'}
          </Button>
        )}
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-[1fr_14rem]">
        <input type="search" aria-label="Search orders" placeholder="Order number, name or phone" className="field" value={typed} onChange={(e) => setTyped(e.target.value)} />
        <select aria-label="Status" className="field" value={status} onChange={(e) => update({ status: e.target.value })}>
          <option value="">All orders</option>
          {statuses.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}
        </select>
      </div>
      <AsyncView state={state}>
        {({ items, total }) => (
          <>
            {items.length ? <OrderList orders={items} /> : <p className="panel p-8 text-center text-muted">{q || status ? 'No orders match. Try another search or status.' : 'No orders yet. They will appear here as soon as customers place them.'}</p>}
            {total > pageSize && (
              <nav aria-label="Pages" className="mt-5 flex items-center justify-between">
                <button type="button" className="link disabled:opacity-40" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>Newer</button>
                <span className="text-muted">Page {page} of {Math.ceil(total / pageSize)}</span>
                <button type="button" className="link disabled:opacity-40" disabled={page * pageSize >= total} onClick={() => update({ page: String(page + 1) })}>Older</button>
              </nav>
            )}
          </>
        )}
      </AsyncView>
    </>
  )
}
