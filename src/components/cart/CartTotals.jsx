import { formatMoney } from '../../lib/money.js'

export default function CartTotals({ subtotal, deliveryFee, codFee = 0, total }) {
  const known = deliveryFee != null
  return (
    <dl className="space-y-3">
      <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatMoney(subtotal)}</dd></div>
      <div className="flex justify-between gap-6 text-muted">
        <dt>Delivery</dt>
        <dd className="text-right tabular-nums">
          {!known ? 'Not set yet' : deliveryFee === 0 ? 'Free' : formatMoney(deliveryFee)}
        </dd>
      </div>
      {codFee > 0 && (
        <div className="flex justify-between gap-6 text-muted">
          <dt>Cash on delivery fee</dt>
          <dd className="text-right tabular-nums">{formatMoney(codFee)}</dd>
        </div>
      )}
      <div className="flex justify-between border-t border-line pt-4 text-lg font-medium">
        <dt>{known ? 'Total' : 'Total before delivery'}</dt>
        <dd className="tabular-nums">{formatMoney(total ?? subtotal)}</dd>
      </div>
    </dl>
  )
}
