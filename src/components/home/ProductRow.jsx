import { useId } from 'react'
import { Link } from 'react-router'
import { useAsync } from '../../hooks/useAsync.js'
import ProductGrid from '../product/ProductGrid.jsx'
import LoadError from '../ui/LoadError.jsx'
import Reveal from '../ui/Reveal.jsx'

export default function ProductRow({ title, load, initial, cacheKey, link }) {
  const id = useId()
  const initialData = typeof initial === 'function' ? initial() : initial
  const { status, data, retry } = useAsync(load, cacheKey, initialData)
  if (status === 'ready' && data.length === 0) return null
  return (
    <section aria-labelledby={id} className="py-16 lg:py-20">
      <div className="page">
        <Reveal kind="fade" className="mb-8 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 lg:mb-10">
          <h2 id={id} className="text-title">{title}</h2>
          {link && <Link to={link.to} className="link">{link.label}</Link>}
        </Reveal>
        {status === 'error' ? <LoadError onRetry={retry} /> : <ProductGrid products={data} loading={status === 'loading'} count={4} animate />}
      </div>
    </section>
  )
}
