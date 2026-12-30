import { useState } from 'react'
import { Link } from 'react-router'
import { AdminHeading, AsyncView } from '../../components/admin/AdminUi.jsx'
import Button from '../../components/ui/Button.jsx'
import Picture from '../../components/ui/Picture.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { categories } from '../../data/categories.js'
import { useAsync } from '../../hooks/useAsync.js'
import { formatMoney, fromPrice } from '../../lib/money.js'
import { listProducts, setProductActive } from '../../services/admin.js'

const categoryName = (slug) => categories.find((c) => c.slug === slug)?.name ?? slug

export default function AdminProducts() {
  const notify = useToast()
  const [version, setVersion] = useState(0)
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [busy, setBusy] = useState(null)
  const state = useAsync(listProducts, `products-${version}`)

  const toggle = async (p) => {
    setBusy(p.id)
    try {
      await setProductActive(p.id, !p.active)
      notify(p.active ? `${p.name} is hidden from the shop` : `${p.name} is now in the shop`)
      setVersion((v) => v + 1)
    } catch (e) {
      notify(e.message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <AdminHeading title="Products" action={<Button to="/admin/products/new">Add product</Button>} />
      <div className="mb-5 grid gap-4 sm:grid-cols-[1fr_14rem]">
        <input type="search" aria-label="Search products" placeholder="Name or product code" className="field" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Category" className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      <AsyncView state={state}>
        {(products) => {
          const word = q.trim().toLowerCase()
          const found = products.filter((p) => (!category || p.category === category) && (!word || `${p.name} ${p.sku}`.toLowerCase().includes(word)))
          if (!found.length) return <p className="panel p-8 text-center text-muted">{products.length ? 'No products match. Try another search or category.' : 'No products yet. Add the first one.'}</p>
          return (
            <ul className="panel divide-y divide-line">
              {found.map((p) => {
                const stock = p.variants.reduce((n, v) => n + v.stock - v.reserved, 0)
                return (
                  <li key={p.id} className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 md:grid-cols-[3.5rem_1.7fr_1fr_6rem_9.5rem]">
                    <Picture name={p.images[0]?.name} alt={p.name} widths={[480]} sizes="56px" className="aspect-square w-14 rounded-lg" />
                    <div className="min-w-0">
                      <Link to={`/admin/products/${p.id}`} className="font-semibold text-blue hover:underline">{p.name}</Link>
                      <p className="text-sm text-muted">{categoryName(p.category)}<span className="md:hidden">, {formatMoney(fromPrice(p))}</span></p>
                    </div>
                    <p className="tabular-nums max-md:hidden">{p.variants.length > 1 && <span className="text-muted">From </span>}{formatMoney(fromPrice(p))}</p>
                    <p className={`tabular-nums max-md:hidden ${stock <= 0 ? 'text-danger' : ''}`}>{stock <= 0 ? 'Sold out' : `${stock} left`}</p>
                    <button type="button" role="switch" aria-checked={p.active} aria-label={`Show ${p.name} in the shop`} disabled={busy === p.id} onClick={() => toggle(p)} className="flex min-h-11 items-center justify-end gap-2.5 text-sm">
                      <span className={p.active ? '' : 'text-muted'}>{p.active ? 'In shop' : 'Hidden'}</span>
                      <span aria-hidden="true" className={`flex h-6 w-10 items-center rounded-full px-0.5 transition-colors ${p.active ? 'justify-end bg-blue' : 'bg-[#9e8f97]'}`}><span className="size-5 rounded-full bg-paper" /></span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )
        }}
      </AsyncView>
    </>
  )
}
