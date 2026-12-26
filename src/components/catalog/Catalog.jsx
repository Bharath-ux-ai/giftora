import { useState } from 'react'
import { store } from '../../config/store.js'
import { categories } from '../../data/categories.js'
import { occasionLabel } from '../../data/occasions.js'
import { useAsync } from '../../hooks/useAsync.js'
import { useCatalogParams } from '../../hooks/useCatalogParams.js'
import { formatMoney } from '../../lib/money.js'
import { listProducts, peekProducts } from '../../services/catalog.js'
import { sortOptions } from '../../services/catalogFilters.js'
import ProductGrid from '../product/ProductGrid.jsx'
import Button from '../ui/Button.jsx'
import Drawer from '../ui/Drawer.jsx'
import Icon from '../ui/Icon.jsx'
import LoadError from '../ui/LoadError.jsx'
import StateMessage from '../ui/StateMessage.jsx'
import FilterPanel from './FilterPanel.jsx'

function activeFilters(filters, lockedCategory) {
  const chips = []
  if (filters.category && !lockedCategory) chips.push([{ category: '' }, categories.find((c) => c.slug === filters.category)?.name ?? filters.category])
  if (filters.occasion) chips.push([{ occasion: '' }, `For ${occasionLabel(filters.occasion) ?? filters.occasion}`])
  if (filters.min != null) chips.push([{ min: '' }, `From ${formatMoney(filters.min)}`])
  if (filters.max != null) chips.push([{ max: '' }, `Up to ${formatMoney(filters.max)}`])
  if (filters.available) chips.push([{ available: '' }, 'In stock'])
  return chips
}

/** Filters, sorting, results and "show more", shared by Shop, Category and Search. */
export default function Catalog({ category: lockedCategory }) {
  const { filters, page, update, clear } = useCatalogParams()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const query = { ...filters, category: lockedCategory ?? filters.category, limit: page * store.pageSize }
  const { status, data, stale, retry } = useAsync(() => listProducts(query), JSON.stringify(query), peekProducts(query))
  const chips = activeFilters(filters, lockedCategory)
  const panel = { filters, onChange: update, lockedCategory }
  // Remounts the price inputs when the price changes from elsewhere, such as a removed chip.
  const panelKey = `${filters.min}-${filters.max}`

  return (
    <div className="page grid gap-x-12 pt-10 pb-24 lg:grid-cols-[16.5rem_1fr] xl:gap-x-16">
      <aside aria-label="Filters" className="hidden self-start lg:block">
        <FilterPanel key={panelKey} idPrefix="side" {...panel} />
      </aside>
      <div>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line pb-4">
          <button type="button" onClick={() => setDrawerOpen(true)} className="inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-medium lg:hidden">
            <Icon name="filter" size={18} /> Filter{chips.length > 0 && ` (${chips.length})`}
          </button>
          <p role="status" className="text-[0.9375rem] font-medium text-muted max-lg:order-3 max-lg:w-full">
            {status === 'ready' && `${data.total} ${data.total === 1 ? 'hamper' : 'hampers'}`}
          </p>
          <label className="flex items-center gap-3">
            <span className="text-[0.9375rem] font-medium text-muted max-sm:sr-only">Sort</span>
            <select value={filters.sort} onChange={(e) => update({ sort: e.target.value === 'featured' ? '' : e.target.value })} className="min-h-11 max-w-48 rounded-lg border border-[#a9a5c4] bg-paper px-3 text-[0.9375rem]">
              {sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
        </div>

        {chips.length > 0 && (
          <ul className="mb-8 flex flex-wrap items-center gap-2">
            {chips.map(([change, label]) => (
              <li key={label}>
                <button type="button" onClick={() => update(change)} className="pill inline-flex min-h-10 items-center gap-2 px-3 text-sm transition-colors hover:border-pink">
                  <span className="sr-only">Remove filter: </span>{label}<Icon name="close" size={14} />
                </button>
              </li>
            ))}
            <li><button type="button" onClick={clear} className="link ml-2 min-h-10 text-[0.9375rem] font-medium">Clear all</button></li>
          </ul>
        )}

        {status === 'loading' && <ProductGrid loading columns={3} count={9} />}
        {status === 'error' && <LoadError onRetry={retry} />}
        {status === 'ready' && data.total === 0 && (
          <StateMessage title="No gifts match" action={chips.length > 0 ? <Button onClick={clear}>Clear filters</Button> : <Button to="/shop">Shop all gifts</Button>}>
            {chips.length > 0 ? 'Try a wider price range or a different occasion.' : 'Check the spelling, or try a simpler word like candle or chocolate.'}
          </StateMessage>
        )}
        {status === 'ready' && data.total > 0 && (
          <div className={`transition-opacity ${stale ? 'opacity-50' : ''}`}>
            <ProductGrid products={data.items} columns={3} headingLevel="h2" />
            {data.items.length < data.total && (
              <div className="mt-14 text-center">
                <p className="mb-4 text-[0.9375rem] text-muted">Showing {data.items.length} of {data.total}</p>
                <Button variant="outline" onClick={() => update({ page: page + 1 }, { keepPage: true })}>Show more gifts</Button>
              </div>
            )}
          </div>
        )}
      </div>

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Filter">
        <FilterPanel key={panelKey} idPrefix="drawer" {...panel} />
        <Button onClick={() => setDrawerOpen(false)} className="sticky bottom-0 mt-8 w-full">
          {data ? `Show ${data.total} ${data.total === 1 ? 'gift' : 'gifts'}` : 'Show gifts'}
        </Button>
      </Drawer>
    </div>
  )
}
