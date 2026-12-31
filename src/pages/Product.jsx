import { useParams } from 'react-router'
import ProductRow from '../components/home/ProductRow.jsx'
import BuyBox from '../components/product/BuyBox.jsx'
import DeliveryCheck from '../components/product/DeliveryCheck.jsx'
import ProductGallery from '../components/product/ProductGallery.jsx'
import Breadcrumbs from '../components/ui/Breadcrumbs.jsx'
import Icon from '../components/ui/Icon.jsx'
import LoadError from '../components/ui/LoadError.jsx'
import { brand } from '../config/brand.js'
import { categories } from '../data/categories.js'
import { useAsync } from '../hooks/useAsync.js'
import { useSeo } from '../hooks/useSeo.js'
import { imageUrl } from '../lib/image.js'
import { hasPrice, inStock, unitPrice } from '../lib/money.js'
import { getProduct, listRelated, peekProduct, peekRelated } from '../services/catalog.js'
import NotFound from './NotFound.jsx'

function structuredData(product) {
  const prices = product.variants.filter(hasPrice).map(unitPrice)
  const availability = `https://schema.org/${inStock(product) ? 'InStock' : 'OutOfStock'}`
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    description: product.description,
    image: product.images.map((i) => new URL(imageUrl(i.name), window.location.origin).href),
    brand: { '@type': 'Brand', name: brand.name },
    offers: prices.length
      ? {
          '@type': 'AggregateOffer',
          priceCurrency: 'INR',
          lowPrice: Math.min(...prices),
          highPrice: Math.max(...prices),
          offerCount: prices.length,
          availability,
        }
      : {
          '@type': 'Offer',
          priceCurrency: 'INR',
          availability,
        },
  }
}

function Skeleton() {
  return (
    <div role="status" className="page grid animate-pulse gap-12 py-10 lg:grid-cols-[1.25fr_1fr] lg:gap-20">
      <span className="sr-only">Loading gift</span>
      <div className="aspect-4/5 rounded-xl bg-line" />
      <div className="space-y-5 pt-10"><div className="h-10 w-3/4 rounded-xl bg-line" /><div className="h-6 w-1/4 rounded-xl bg-line" /><div className="h-24 rounded-xl bg-line" /></div>
    </div>
  )
}

function Specs({ product }) {
  const [length, width, height] = product.dimensionsCm ?? []
  const weight = product.weightGrams >= 1000 ? `${product.weightGrams / 1000} kg` : `${product.weightGrams} g`
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 text-[0.9375rem]">
      {length > 0 && <><dt className="text-muted">Size</dt><dd>{length} × {width} × {height} cm</dd></>}
      {product.weightGrams > 0 && <><dt className="text-muted">Weight</dt><dd>{weight}</dd></>}
      <dt className="text-muted">SKU</dt><dd className="tabular-nums">{product.sku}</dd>
    </dl>
  )
}

function ProductDetails({ product }) {
  const category = categories.find((c) => c.slug === product.category)
  const lead = product.images[0]?.name
  const leadUrl = lead && !lead.startsWith('data:') ? imageUrl(lead) : undefined
  const hasSpecs = product.weightGrams || product.dimensionsCm?.some(Boolean)
  useSeo({ title: product.name, description: product.description, image: leadUrl, jsonLd: structuredData(product) })
  return (
    <>
      <div className="page pt-8 pb-20">
        <Breadcrumbs trail={[{ label: 'Home', to: '/' }, { label: category.name, to: `/category/${category.slug}` }, { label: product.name }]} />
        <div className="mt-6 grid gap-10 lg:grid-cols-[1.22fr_1fr] lg:gap-16 xl:gap-20">
          <ProductGallery images={product.images} />
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h1 className="text-title">{product.name}</h1>
            <p className="mt-4 mb-7 text-lg text-muted">{product.description}</p>
            <BuyBox product={product} />
            <div className="mt-8 border-t border-line pt-6"><DeliveryCheck /></div>
            <div className="mt-4 space-y-6 border-t border-line pt-6">
              {product.inside.length > 0 && (
                <div>
                  <h2 className="subhead mb-3">What’s inside</h2>
                  <ul className="space-y-2 text-[0.9375rem]">
                    {product.inside.map((item) => (
                      <li key={item} className="flex items-baseline gap-3">
                        <Icon name="check" size={16} className="translate-y-0.5 text-pink" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className={product.inside.length > 0 ? 'border-t border-line pt-5' : ''}>
                <h2 className="subhead mb-3">{hasSpecs ? 'Size and weight' : 'Product code'}</h2>
                <Specs product={product} />
              </div>
              <p className="border-t border-line pt-4 text-sm text-muted">Packed fresh to order in Bellari; seasonal blooms and ribbons may vary subtly.</p>
            </div>
          </div>
        </div>
      </div>
      <ProductRow title="You may also like" load={() => listRelated(product)} initial={() => peekRelated(product)} cacheKey={`related-${product.id}`} />
    </>
  )
}

export default function Product() {
  const { slug } = useParams()
  const { status, data, stale, retry } = useAsync(() => getProduct(slug), slug, peekProduct(slug))
  if (status === 'loading' || stale) return <Skeleton />
  if (status === 'error') return <LoadError onRetry={retry} />
  return data ? <ProductDetails key={data.id} product={data} /> : <NotFound />
}
