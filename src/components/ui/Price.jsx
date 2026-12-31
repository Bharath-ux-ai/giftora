import { formatMoney, hasPrice } from '../../lib/money.js'

export default function Price({ variant, prefix, className = '' }) {
  if (!variant || !hasPrice(variant)) {
    return (
      <p className={`flex flex-wrap items-baseline gap-x-2 font-medium ${className}`}>
        <span className="text-blue">Price on request</span>
        <span className="text-[0.8em] font-normal text-muted">· DM / WhatsApp</span>
      </p>
    )
  }
  const onSale = variant.salePrice != null
  return (
    <p className={`flex flex-wrap items-baseline gap-x-2 font-medium tabular-nums ${className}`}>
      <span>
        {prefix && <span className="text-muted">{prefix} </span>}
        {onSale && <span className="sr-only">Sale price </span>}
        {formatMoney(variant.salePrice ?? variant.price)}
      </span>
      {onSale && (
        <s className="text-[0.85em] font-normal text-muted">
          <span className="sr-only">Was </span>
          {formatMoney(variant.price)}
        </s>
      )}
    </p>
  )
}
