import { fromPrice, inStock } from '../lib/money.js'

export const sortOptions = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'New arrivals' },
  { value: 'price-asc', label: 'Price, low to high' },
  { value: 'price-desc', label: 'Price, high to low' },
  { value: 'name', label: 'Name, A to Z' },
]

const comparators = {
  featured: (a, b) => b.featured - a.featured || b.bestseller - a.bestseller,
  newest: (a, b) => b.isNew - a.isNew,
  'price-asc': (a, b) => fromPrice(a) - fromPrice(b),
  'price-desc': (a, b) => fromPrice(b) - fromPrice(a),
  name: (a, b) => a.name.localeCompare(b.name),
}

const matches = (product, query) => {
  const text = [product.name, product.sku, product.category, product.description, ...product.inside, ...product.occasions].join(' ').toLowerCase()
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word) || (word.length > 3 && text.includes(word.replace(/s$/, ''))))
}

export function filterProducts(all, { category, occasion, q, min, max, available, sort = 'featured' } = {}) {
  return all
    .filter((p) => p.active)
    .filter((p) => !category || p.category === category)
    .filter((p) => !occasion || p.occasions.includes(occasion))
    .filter((p) => !q || matches(p, q))
    .filter((p) => min == null || fromPrice(p) >= min)
    .filter((p) => max == null || fromPrice(p) <= max)
    .filter((p) => !available || inStock(p))
    .sort(comparators[sort] ?? comparators.featured)
}
