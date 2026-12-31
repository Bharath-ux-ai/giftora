import { useState } from 'react'
import { Link } from 'react-router'
import { AdminHeading, AsyncView } from '../../components/admin/AdminUi.jsx'
import Button from '../../components/ui/Button.jsx'
import Icon from '../../components/ui/Icon.jsx'
import Picture from '../../components/ui/Picture.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { categories } from '../../data/categories.js'
import { useAsync } from '../../hooks/useAsync.js'
import { formatMoney, fromPrice, hasProductPrice } from '../../lib/money.js'
import { deleteProduct, listProducts, setProductActive } from '../../services/admin.js'

const categoryName = (slug) => categories.find((c) => c.slug === slug)?.name ?? slug

export default function AdminProducts() {
  const notify = useToast()
  const [version, setVersion] = useState(0)
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [busy, setBusy] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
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

  const remove = async (p) => {
    setBusy(p.id)
    try {
      await deleteProduct(p.id)
      setConfirmDelete(null)
      notify(`${p.name} deleted`)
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
                  <li key={p.id} className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 md:grid-cols-[3.5rem_1.7fr_1fr_6rem_12.5rem]">
                    <Picture name={p.images[0]?.name} alt={p.name} widths={[480]} sizes="56px" className="aspect-square w-14 rounded-lg" />
                    <div className="min-w-0">
                      <Link to={`/admin/products/${p.id}`} className="font-semibold text-blue hover:underline">{p.name}</Link>
                      <p className="text-sm text-muted">{categoryName(p.category)}<span className="md:hidden">, {formatMoney(fromPrice(p))}</span></p>
                    </div>
                    <p className="tabular-nums max-md:hidden">{hasProductPrice(p) ? <>{p.variants.length > 1 && <span className="text-muted">From </span>}{formatMoney(fromPrice(p))}</> : <span className="text-muted">Price on request</span>}</p>
                    <p className={`tabular-nums max-md:hidden ${stock <= 0 ? 'text-danger' : ''}`}>{stock <= 0 ? 'Sold out' : `${stock} left`}</p>
                    <div className="flex items-center justify-end gap-2">
                      <button type="button" role="switch" aria-checked={p.active} aria-label={`Show ${p.name} in the shop`} disabled={busy === p.id} onClick={() => toggle(p)} className="flex min-h-11 items-center gap-2.5 text-sm">
                        <span className={p.active ? '' : 'text-muted'}>{p.active ? 'In shop' : 'Hidden'}</span>
                        <span aria-hidden="true" className={`flex h-6 w-10 items-center rounded-full px-0.5 transition-colors ${p.active ? 'justify-end bg-blue' : 'bg-[#9e8f97]'}`}><span className="size-5 rounded-full bg-paper" /></span>
                      </button>
                      <button
                        type="button"
                        disabled={busy === p.id}
                        aria-label={`Delete ${p.name}`}
                        title={`Delete ${p.name}`}
                        onClick={() => setConfirmDelete((cur) => (cur === p.id ? null : p.id))}
                        className="grid size-10 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:opacity-50"
                      >
                        <Icon name="trash" size={18} />
                      </button>
                    </div>
                    {confirmDelete === p.id && (
                      <div className="col-span-full mt-2 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/25 bg-danger/5 px-4 py-2.5 text-sm">
                        <span className="text-charcoal">Delete <strong>{p.name}</strong> permanently? Past orders remain safe.</span>
                        <div className="flex items-center gap-2.5">
                          <button type="button" disabled={busy === p.id} onClick={() => setConfirmDelete(null)} className="rounded-lg border border-line bg-paper px-3 py-1.5 font-medium hover:bg-ivory">Cancel</button>
                          <button type="button" disabled={busy === p.id} onClick={() => remove(p)} className="rounded-lg bg-danger px-3.5 py-1.5 font-semibold text-white hover:opacity-90 disabled:opacity-50">{busy === p.id ? 'Deleting...' : 'Delete permanently'}</button>
                        </div>
                      </div>
                    )}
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
