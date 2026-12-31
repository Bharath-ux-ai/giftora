import { useState } from 'react'
import { Link } from 'react-router'
import { budgets, occasions } from '../../data/occasions.js'
import { useAsync } from '../../hooks/useAsync.js'
import { hasPrice, unitPrice } from '../../lib/money.js'
import { listProducts, peekProducts } from '../../services/catalog.js'
import Button from '../ui/Button.jsx'
import Picture from '../ui/Picture.jsx'
import Price from '../ui/Price.jsx'
import Reveal from '../ui/Reveal.jsx'

function InlineSelect({ label, value, onChange, options }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="field-sizing-content max-w-full px-0 border-b border-pink bg-transparent text-blue transition-colors hover:border-blue">
      {options.map((o) => <option key={o.value} value={o.value} className="bg-paper font-sans text-base text-charcoal">{o.label}</option>)}
    </select>
  )
}

const cheapest = (product) => {
  const priced = product.variants.filter(hasPrice)
  const pool = priced.length ? priced : product.variants
  return pool.reduce((best, v) => (unitPrice(v) < unitPrice(best) ? v : best))
}

/** Finish the sentence and the matching gifts change beside it. */
export default function GiftFinder() {
  const [occasion, setOccasion] = useState(occasions[0].value)
  const [max, setMax] = useState(budgets[1].value)
  const finderQuery = { occasion, max: max ? Number(max) : undefined, available: true, limit: 3 }
  const { status, data } = useAsync(
    () => listProducts(finderQuery),
    `${occasion}-${max}`,
    peekProducts(finderQuery),
  )
  const total = data?.total ?? 0
  const link = `/shop?${new URLSearchParams({ occasion, ...(max && { max }), available: '1' })}`

  return (
    <section id="gift-finder" aria-labelledby="finder-title" className="scroll-mt-20 bg-blush">
      <div className="page grid items-center gap-10 py-14 lg:grid-cols-[1fr_1.15fr] lg:gap-16 lg:py-24">
        <Reveal>
          <h2 id="finder-title" className="sr-only">Find a gift by occasion and budget</h2>
          <div className="font-display text-title tracking-[-0.01em]">
            <p className="leading-[1.5]">I need a gift for <InlineSelect label="Occasion" value={occasion} onChange={setOccasion} options={occasions} /></p>
            <p className="leading-[1.5]"><InlineSelect label="Budget" value={max} onChange={setMax} options={budgets} /></p>
          </div>
          <div className="mt-9">
            {status === 'ready' && total === 0
              ? <Button to={`/shop?occasion=${occasion}`}>See gifts at any price</Button>
              : <Button to={link}>{total > 0 ? `See ${total} matching ${total === 1 ? 'gift' : 'gifts'}` : 'See matching gifts'}</Button>}
          </div>
          <p role="status" className="sr-only">{status === 'ready' && `${total} matching gifts`}</p>
        </Reveal>
        {status === 'ready' && total === 0 ? (
          <p className="text-lg text-muted">Nothing fits that budget yet. Try a higher one.</p>
        ) : (
          <Reveal delay={80} className="min-w-0">
            <ul className="grid min-h-48 grid-cols-3 gap-3 sm:gap-5">
              {data?.items.map((p) => (
                <li key={p.id} className="photo-in">
                  <Link to={`/product/${p.slug}`} className="group block">
                    <Picture name={p.images[0]?.name} alt={p.images[0]?.alt || p.name} widths={[480]} sizes="(min-width: 1024px) 18vw, 33vw" className="aspect-3/4 w-full rounded-xl" />
                    <span className="mt-3 block leading-snug font-medium decoration-pink decoration-1 underline-offset-4 group-hover:underline max-sm:text-sm">{p.name}</span>
                    <Price variant={cheapest(p)} prefix={p.variants.length > 1 ? 'From' : undefined} className="text-[0.9375rem] max-sm:hidden" />
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        )}
      </div>
    </section>
  )
}
