import { formatMoney } from '../../lib/money.js'

export default function Price({ variant, prefix, className = '' }) {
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
