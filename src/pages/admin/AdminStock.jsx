import { useState } from 'react'
import { AdminHeading, AsyncView } from '../../components/admin/AdminUi.jsx'
import Icon from '../../components/ui/Icon.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { adjustStock, deleteProduct, listProducts } from '../../services/admin.js'

function StockRow({ variant, product, onSaved, onDeleted }) {
  const notify = useToast()
  const [value, setValue] = useState(String(variant.stock))
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const changed = value.trim() !== String(variant.stock)
  const free = variant.stock - variant.reserved
  const name = `${product.name}${product.variants.length > 1 ? `, ${variant.name}` : ''}`

  const submit = async (e) => {
    e.preventDefault()
    if (!/^\d{1,7}$/.test(value.trim())) return setError('Enter a whole number')
    setBusy(true)
    try {
      const stock = await adjustStock(variant.id, Number(value) - variant.stock)
      setValue(String(stock))
      onSaved(variant.id, stock)
      notify(`${name}: ${stock} in stock`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    setError('')
    try {
      await deleteProduct(product.id)
      setConfirming(false)
      notify(`${product.name} deleted`)
      onDeleted()
    } catch (err) {
      setError(err.message || 'Could not delete product')
      setBusy(false)
    }
  }

  return (
    <li className="px-5 py-3.5">
      <form onSubmit={submit} noValidate className="grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-2 sm:grid-cols-[1fr_7rem_auto]">
        <div>
          <p className="font-medium">{name}</p>
          <p className="text-sm text-muted">{variant.sku}{variant.reserved > 0 && `, ${variant.reserved} held for orders`}{!product.active && ', hidden from the shop'}</p>
        </div>
        <p className={`text-sm max-sm:text-right ${free <= 0 ? 'text-danger' : free <= variant.lowAt ? 'text-pink' : 'text-muted'}`}>{free <= 0 ? 'Sold out' : free <= variant.lowAt ? 'Running low' : 'In stock'}</p>
        <div className="flex items-center gap-2.5 max-sm:col-span-2">
          <input aria-label={`Stock for ${name}`} aria-invalid={error ? true : undefined} inputMode="numeric" className="field !w-24 !py-2 text-right tabular-nums" value={value} onChange={(e) => { setValue(e.target.value); setError('') }} />
          <button type="submit" disabled={!changed || busy} className="min-h-11 rounded-xl bg-blue px-5 font-semibold text-white transition-colors hover:bg-charcoal disabled:bg-line disabled:text-muted">Save</button>
          <button
            type="button"
            disabled={busy}
            aria-label={`Delete ${product.name}`}
            title={`Delete ${product.name}`}
            onClick={() => setConfirming((v) => !v)}
            className="grid size-10 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:opacity-50"
          >
            <Icon name="trash" size={18} />
          </button>
        </div>
      </form>
      {confirming && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/25 bg-danger/5 px-4 py-2.5 text-sm">
          <span className="text-charcoal">Delete <strong>{product.name}</strong> permanently? Past orders remain safe.</span>
          <div className="flex items-center gap-2.5">
            <button type="button" disabled={busy} onClick={() => setConfirming(false)} className="rounded-lg border border-line bg-paper px-3 py-1.5 font-medium hover:bg-ivory">Cancel</button>
            <button type="button" disabled={busy} onClick={remove} className="rounded-lg bg-danger px-3.5 py-1.5 font-semibold text-white hover:opacity-90 disabled:opacity-50">{busy ? 'Deleting...' : 'Delete permanently'}</button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="mt-1.5 text-sm text-danger">{error}</p>}
    </li>
  )
}

export default function AdminStock() {
  const [q, setQ] = useState('')
  const [onlyLow, setOnlyLow] = useState(false)
  const [saved, setSaved] = useState({})
  const [version, setVersion] = useState(0)
  const state = useAsync(listProducts, `stock-${version}`)
  return (
    <>
      <AdminHeading title="Stock">Type the new total and save.</AdminHeading>
      <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <input type="search" aria-label="Search stock" placeholder="Name or code" className="field sm:max-w-sm" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="flex items-center gap-2.5"><input type="checkbox" className="size-[1.125rem] accent-blue" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} />Only sold out or running low</label>
      </div>
      <AsyncView state={state}>
        {(products) => {
          const word = q.trim().toLowerCase()
          // The low-stock filter uses the loaded numbers, so a row stays put after it is topped up.
          const rows = products.flatMap((product) => product.variants.map((variant) => ({ product, variant })))
            .filter(({ product, variant }) => !word || `${product.name} ${variant.name} ${variant.sku}`.toLowerCase().includes(word))
            .filter(({ variant }) => !onlyLow || variant.stock - variant.reserved <= variant.lowAt)
          if (!rows.length) return <p className="panel p-8 text-center text-muted">{onlyLow && !word ? 'Nothing is running low.' : 'Nothing matches. Try another search.'}</p>
          return (
            <ul className="panel divide-y divide-line">
              {rows.map(({ product, variant }) => <StockRow key={variant.id} product={product} variant={{ ...variant, stock: saved[variant.id] ?? variant.stock }} onSaved={(id, stock) => setSaved((s) => ({ ...s, [id]: stock }))} onDeleted={() => setVersion((v) => v + 1)} />)}
            </ul>
          )
        }}
      </AsyncView>
    </>
  )
}
