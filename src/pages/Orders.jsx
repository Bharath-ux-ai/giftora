import { Link } from 'react-router'
import Button from '../components/ui/Button.jsx'
import LoadError from '../components/ui/LoadError.jsx'
import PageHeader from '../components/ui/PageHeader.jsx'
import StateMessage from '../components/ui/StateMessage.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useAsync } from '../hooks/useAsync.js'
import { useSeo } from '../hooks/useSeo.js'
import { formatMoney } from '../lib/money.js'
import { listMyOrders } from '../services/orders.js'

const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN', { dateStyle: 'medium' })

export default function Orders() {
  useSeo({ title: 'My orders', noindex: true })
  const { configured, loading, user } = useAuth()
  const { status, data, retry } = useAsync(
    () => (user ? listMyOrders(user.id) : Promise.resolve([])),
    user ? `orders-${user.id}` : 'orders-anon',
  )

  if (!configured || (!loading && !user)) {
    return (
      <StateMessage as="h1" title="My orders" action={<Button to="/login" state={{ from: '/account/orders' }}>Sign in</Button>}>
        Sign in to see your orders and follow a delivery.
      </StateMessage>
    )
  }

  if (loading || status === 'loading') {
    return <div role="status" className="page animate-pulse py-20"><span className="sr-only">Loading orders</span><div className="h-64 bg-line" /></div>
  }

  if (status === 'error') return <LoadError onRetry={retry} />

  if (!data?.length) {
    return (
      <StateMessage as="h1" title="No orders yet" action={<Button to="/shop">Shop all gifts</Button>}>
        Orders you place will appear here with delivery updates.
      </StateMessage>
    )
  }

  return (
    <>
      <PageHeader title="My orders">
        <Link to="/account" className="link text-[0.9375rem]">Back to account</Link>
      </PageHeader>
      <div className="page pt-10 pb-24">
        <ul className="space-y-6">
          {data.map((order) => (
            <li key={order.id} className="panel p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line pb-4">
                <div>
                  <p className="font-display text-xl">{order.orderNumber}</p>
                  <p className="text-sm text-muted">Placed on {formatDate(order.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className="font-medium tabular-nums">{formatMoney(order.total)}</p>
                  <p className="text-sm text-muted capitalize">{order.status} · {order.paymentStatus}</p>
                </div>
              </div>
              <ul className="mt-4 space-y-2 text-[0.9375rem]">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-4">
                    <span>
                      {item.productName}{item.variantName !== 'Standard' && `, ${item.variantName}`} × {item.quantity}
                      {item.personalization && <span className="block text-sm text-muted">Personalization: “{item.personalization}”</span>}
                    </span>
                    <span className="tabular-nums">{formatMoney(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              {order.trackingNumber && (
                <p className="mt-4 border-t border-line pt-3 text-sm text-muted">
                  Tracking: {order.trackingCarrier ? `${order.trackingCarrier} — ` : ''}{order.trackingNumber}
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
