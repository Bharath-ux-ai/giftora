import { formatMoney } from '../../lib/money.js'

export default function CartTotals({ subtotal }) {
  return (
    <dl className="space-y-3">
      <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatMoney(subtotal)}</dd></div>
      <div className="flex justify-between gap-6 text-muted"><dt>Delivery</dt><dd className="text-right">Not set yet</dd></div>
      <div className="flex justify-between border-t border-line pt-4 text-lg font-medium"><dt>Total before delivery</dt><dd className="tabular-nums">{formatMoney(subtotal)}</dd></div>
    </dl>
  )
}
