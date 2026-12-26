import Reveal from '../ui/Reveal.jsx'
import ProductCard from './ProductCard.jsx'

const grid = { 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4' }

export default function ProductGrid({ products, columns = 4, loading = false, count = 8, headingLevel, animate = false }) {
  const classes = `grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:gap-x-7 lg:gap-y-10 ${grid[columns]}`
  if (loading) {
    return (
      <div role="status" className={classes}>
        <span className="sr-only">Loading gifts</span>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} aria-hidden="true" className="animate-pulse">
            <div className="aspect-4/5 rounded-xl bg-line" />
            <div className="mt-4 h-5 w-3/4 bg-line/70" />
            <div className="mt-3 h-4 w-1/3 bg-line/70" />
          </div>
        ))}
      </div>
    )
  }
  const Item = animate ? Reveal : 'li'
  return (
    <ul className={classes}>
      {products.map((p, i) => (
        <Item key={p.id} {...(animate && { as: 'li', delay: (i % 4) * 90 })}>
          <ProductCard product={p} as={headingLevel} />
        </Item>
      ))}
    </ul>
  )
}
