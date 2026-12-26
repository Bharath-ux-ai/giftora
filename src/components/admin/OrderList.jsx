import { Link } from 'react-router'
import { formatMoney } from '../../lib/money.js'
import { paymentLabel } from '../../lib/orderStatus.js'
import { formatDate, StatusBadge } from './AdminUi.jsx'

const summary = (items) => items.map((i) => `${i.productName}${i.quantity > 1 ? ` × ${i.quantity}` : ''}`).join(', ')

export default function OrderList({ orders }) {
  return (
    <ul className="panel divide-y divide-line">
      {orders.map((o) => (
        <li key={o.id} className="relative grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 px-5 py-4 transition-colors hover:bg-sky md:grid-cols-[7.5rem_1.6fr_1fr_7rem_6.5rem] md:items-center">
          <div>
            <Link to={`/admin/orders/${o.id}`} className="font-semibold text-blue after:absolute after:inset-0">{o.orderNumber}</Link>
            <p className="text-sm text-muted">{formatDate(o.createdAt)}</p>
          </div>
          <div className="min-w-0 max-md:order-3 max-md:col-span-2">
            <p className="font-medium">{o.customerName}, {o.address.city}</p>
            <p className="truncate text-sm text-muted">{summary(o.items)}</p>
          </div>
          <p className="text-sm text-muted max-md:order-4">{paymentLabel[o.paymentStatus]}</p>
          <p className="text-right font-medium tabular-nums max-md:order-5">{formatMoney(o.total)}</p>
          <p className="text-right"><StatusBadge status={o.status} /></p>
        </li>
      ))}
    </ul>
  )
}
