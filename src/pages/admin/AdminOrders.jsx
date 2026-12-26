import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { AdminHeading, AsyncView } from '../../components/admin/AdminUi.jsx'
import OrderList from '../../components/admin/OrderList.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { statuses, statusLabel } from '../../lib/orderStatus.js'
import { listOrders } from '../../services/admin.js'

const pageSize = 20

export default function AdminOrders() {
  const [params, setParams] = useSearchParams()
  const status = statuses.includes(params.get('status')) ? params.get('status') : ''
  const q = params.get('q') ?? ''
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1)
  const [typed, setTyped] = useState(q)
  const state = useAsync(() => listOrders({ status, q, page, pageSize }), `${status}|${q}|${page}`)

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
      <AdminHeading title="Orders" />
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
