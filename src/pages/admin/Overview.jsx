import { Link } from 'react-router'
import { AdminHeading, AsyncView } from '../../components/admin/AdminUi.jsx'
import OrderList from '../../components/admin/OrderList.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { formatMoney } from '../../lib/money.js'
import { listOrders, listProducts, orderSummary } from '../../services/admin.js'

const load = async () => {
  const [summary, recent, products] = await Promise.all([orderSummary(), listOrders({ pageSize: 5 }), listProducts()])
  const low = products.filter((p) => p.active).flatMap((p) => p.variants.filter((v) => v.stock - v.reserved <= v.lowAt).map((v) => ({ ...v, product: p })))
  return { summary, recent: recent.items, low: low.sort((a, b) => a.stock - b.stock) }
}

const todo = [['pending', 'to confirm'], ['confirmed', 'to pack'], ['packed', 'to ship']]

export default function Overview() {
  const state = useAsync(load, 'overview')
  return (
    <>
      <AdminHeading title="Overview" />
      <AsyncView state={state}>
        {({ summary, recent, low }) => (
          <div className="space-y-10">
            <section aria-labelledby="todo-title">
              <h2 id="todo-title" className="subhead mb-3">Orders waiting for you</h2>
              <ul className="grid grid-cols-3 gap-3 sm:gap-5">
                {todo.map(([status, label]) => {
                  const n = summary.byStatus[status] ?? 0
                  return (
                    <li key={status}>
                      <Link to={`/admin/orders?status=${status}`} className={`panel block h-full px-4 py-4 transition-colors hover:border-blue sm:px-6 sm:py-5 ${n ? '' : 'text-muted'}`}>
                        <span className="font-display text-4xl tabular-nums">{n}</span>
                        <span className="mt-1 block">{label}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
              <p className="mt-4 text-muted">
                Last 30 days: <strong className="font-semibold text-charcoal">{summary.orders30d} {summary.orders30d === 1 ? 'order' : 'orders'}</strong>, <strong className="font-semibold text-charcoal">{formatMoney(summary.paid30d)}</strong> paid.
              </p>
            </section>
            <section aria-labelledby="recent-title">
              <div className="mb-3 flex items-baseline justify-between"><h2 id="recent-title" className="subhead">Latest orders</h2><Link to="/admin/orders" className="link">All orders</Link></div>
              {recent.length ? <OrderList orders={recent} /> : <p className="panel p-6 text-muted">No orders yet. They will appear here as soon as customers place them.</p>}
            </section>
            <section aria-labelledby="low-title">
              <div className="mb-3 flex items-baseline justify-between"><h2 id="low-title" className="subhead">Running low</h2><Link to="/admin/stock" className="link">Update stock</Link></div>
              {low.length ? (
                <ul className="panel divide-y divide-line">
                  {low.map((v) => (
                    <li key={v.id} className="flex items-baseline justify-between gap-4 px-5 py-3">
                      <span>{v.product.name}{v.product.variants.length > 1 && <span className="text-muted">, {v.name}</span>}</span>
                      <span className={`shrink-0 font-medium ${v.stock - v.reserved <= 0 ? 'text-danger' : ''}`}>{v.stock - v.reserved <= 0 ? 'Sold out' : `${v.stock - v.reserved} left`}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="panel p-6 text-muted">Everything in the shop has enough stock.</p>}
            </section>
          </div>
        )}
      </AsyncView>
    </>
  )
}
