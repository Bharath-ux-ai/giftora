import { Link } from 'react-router'
import { useCart } from '../../context/CartContext.jsx'
import { formatMoney } from '../../lib/money.js'
import Picture from '../ui/Picture.jsx'
import Price from '../ui/Price.jsx'
import QuantityInput from '../ui/QuantityInput.jsx'

export default function CartLine({ line }) {
  const { setQty, remove } = useCart()
  const { product, variant, lineKey, personalization, qty, limit, soldOut, tooMany, total } = line
  return (
    <li className="grid grid-cols-[6rem_1fr] gap-x-5 py-7 sm:grid-cols-[8rem_1fr_auto] sm:gap-x-7">
      <Picture name={product.images[0]?.name} alt={product.images[0]?.alt || product.name} widths={[480]} sizes="128px" className={`aspect-4/5 w-full rounded-lg ${soldOut ? 'opacity-50' : ''}`} />
      <div>
        <h2 className="text-xl leading-snug"><Link to={`/product/${product.slug}`} className="hover:underline hover:decoration-pink hover:underline-offset-4">{product.name}</Link></h2>
        {product.variants.length > 1 && <p className="text-muted">{variant.name}</p>}
        {personalization && (
          <p className="mt-1 text-[0.9375rem] text-charcoal">
            <span className="text-muted">{product.personalizationLabel || 'Personalization'}:</span> “{personalization}”
          </p>
        )}
        <Price variant={variant} className="mt-1 text-[0.9375rem]" />
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          {!soldOut && <QuantityInput value={qty} max={limit} onChange={(n) => setQty(lineKey, n)} label={`Quantity of ${product.name}`} />}
          <button type="button" onClick={() => remove(lineKey)} className="link min-h-11 text-[0.9375rem]">Remove<span className="sr-only"> {product.name}</span></button>
        </div>
        {soldOut && <p role="alert" className="mt-3 text-[0.9375rem] text-danger">Sold out. Remove it to continue.</p>}
        {tooMany && <p role="alert" className="mt-3 text-[0.9375rem] text-danger">Only {limit} available across your cart for this option. Lower the quantity to continue.</p>}
      </div>
      {!soldOut && <p className="text-right font-medium tabular-nums max-sm:col-span-2 max-sm:mt-3">{formatMoney(total)}</p>}
    </li>
  )
}
