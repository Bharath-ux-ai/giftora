import { statusLabel } from '../../lib/orderStatus.js'
import { useSeo } from '../../hooks/useSeo.js'
import Button from '../ui/Button.jsx'

export function AdminHeading({ title, children, action }) {
  useSeo({ title: `${title}, shop admin`, noindex: true })
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-title">{title}</h1>
        {children && <div className="mt-1 text-muted">{children}</div>}
      </div>
      {action}
    </div>
  )
}

const tones = {
  pending: 'bg-pink text-white', confirmed: 'bg-sky text-blue', packed: 'bg-sky text-blue', shipped: 'bg-blue text-white',
  delivered: 'border border-line text-charcoal', cancelled: 'border border-line text-muted',
}
export const StatusBadge = ({ status }) => <span className={`inline-block rounded-md px-2.5 py-0.5 text-sm font-medium whitespace-nowrap ${tones[status]}`}>{statusLabel[status]}</span>

/** Loading, error and ready states for an admin screen. Keeps the old data on screen while refreshing. */
export function AsyncView({ state, children }) {
  if (state.status === 'error') {
    return (
      <div role="alert" className="panel p-8 text-center">
        <p className="font-medium">This did not load.</p>
        <p className="mt-1 mb-5 text-muted">Check your internet connection, then try again.</p>
        <Button onClick={state.retry}>Try again</Button>
      </div>
    )
  }
  if (!state.data && state.status === 'loading') return <div role="status" className="h-64 animate-pulse rounded-xl bg-line/60"><span className="sr-only">Loading</span></div>
  return children(state.data)
}

export const formatDate = (iso, withTime = false) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', ...(withTime && { timeStyle: 'short' }) })
