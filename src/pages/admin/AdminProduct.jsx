import { useEffect, useRef, useState } from 'react'
import { Link, useBlocker, useNavigate, useParams } from 'react-router'
import { AdminHeading, AsyncView } from '../../components/admin/AdminUi.jsx'
import PhotoEditor from '../../components/admin/PhotoEditor.jsx'
import Button from '../../components/ui/Button.jsx'
import Field from '../../components/ui/Field.jsx'
import Icon from '../../components/ui/Icon.jsx'
import Notice from '../../components/ui/Notice.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { categories } from '../../data/categories.js'
import { occasions } from '../../data/occasions.js'
import { useAsync } from '../../hooks/useAsync.js'
import { emptyDraft, emptyVariant, fromDraft, slugify, toDraft, validateDraft } from '../../lib/adminProduct.js'
import { deleteProduct, getProduct, saveProduct } from '../../services/admin.js'

const flags = [
  ['active', 'Show in the shop', 'Turn off to hide it without losing anything.'],
  ['bestseller', 'Bestseller', 'Appears in the home page bestsellers.'],
  ['isNew', 'New arrival', 'Shows a New label and appears in new arrivals.'],
  ['featured', 'Featured', 'Listed first on shop pages.'],
]
const occasionName = (label) => { const name = label.replace(/^an? /, ''); return name[0].toUpperCase() + name.slice(1) }

function Section({ title, children }) {
  return <section className="panel p-5 sm:p-7"><h2 className="mb-5 text-heading">{title}</h2>{children}</section>
}

function Check({ label, hint, ...props }) {
  return (
    <label className="flex items-start gap-3 py-1.5">
      <input type="checkbox" className="mt-1 size-[1.125rem] shrink-0 accent-blue" {...props} />
      <span>{label}{hint && <span className="block text-sm text-muted">{hint}</span>}</span>
    </label>
  )
}

function ProductForm({ initial }) {
  const navigate = useNavigate()
  const notify = useToast()
  const formRef = useRef(null)
  const saved = useRef(false)
  const [draft, setDraft] = useState(initial)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [failure, setFailure] = useState('')
  const isNew = !initial.id
  const dirty = draft !== initial

  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !saved.current && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm('Leave without saving your changes?')) blocker.proceed()
    else blocker.reset()
  }, [blocker])
  useEffect(() => {
    if (!dirty) return undefined
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const set = (change) => { setDraft((d) => ({ ...d, ...change })); setErrors({}) }
  const field = (name) => ({ value: draft[name], error: errors[name], onChange: (e) => set({ [name]: e.target.value }) })
  const setVariant = (key, change) => set({ variants: draft.variants.map((v) => (v.key === key ? { ...v, ...change } : v)) })
  const variantField = (v, i, name) => ({ value: v[name], error: errors[`variants.${i}.${name}`], onChange: (e) => setVariant(v.key, { [name]: e.target.value }) })

  const submit = async (e) => {
    e.preventDefault()
    const found = validateDraft(draft)
    setErrors(found)
    setFailure('')
    if (Object.keys(found).length) {
      requestAnimationFrame(() => formRef.current?.querySelector('[aria-invalid="true"]')?.focus())
      return
    }
    setBusy(true)
    try {
      await saveProduct(fromDraft(draft))
      saved.current = true
      notify(`${draft.name.trim()} saved`, draft.active ? { to: `/product/${draft.slug}`, label: 'View in shop' } : undefined)
      navigate('/admin/products')
    } catch (err) {
      setFailure(err.message)
      setBusy(false)
    }
  }

  const remove = async () => {
    setDeleting(true)
    setFailure('')
    try {
      await deleteProduct(initial.id)
      saved.current = true
      notify(`${draft.name.trim() || 'Product'} deleted`)
      navigate('/admin/products', { replace: true })
    } catch (err) {
      setFailure(err.message || 'Could not delete this product')
      setDeleting(false)
    }
  }

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="space-y-6">
      <Section title="Details">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Product name" maxLength={120} className="sm:col-span-2" value={draft.name} error={errors.name} onChange={(e) => set({ name: e.target.value, ...(isNew && draft.slug === slugify(draft.name) && { slug: slugify(e.target.value) }) })} />
          <Field label="Category" as="select" {...field('category')}>
            <option value="">Choose a category</option>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </Field>
          <Field label="Product code" maxLength={40} hint="Your own code for this product, like GFT-BDY-007" {...field('sku')} />
          <Field label="Description" as="textarea" rows={3} maxLength={600} className="sm:col-span-2" {...field('description')} />
          <Field label="What’s inside" as="textarea" rows={5} optional hint="One item on each line" className="sm:col-span-2" {...field('inside')} />
          <Field label="Web address" maxLength={60} hint={isNew ? `The page will be /product/${draft.slug || '...'}` : 'Changing this breaks links people have already shared'} className="sm:col-span-2" {...field('slug')} />
        </div>
      </Section>

      <Section title="Photos">
        <PhotoEditor images={draft.images} error={errors.images} onChange={(change) => { setDraft((d) => ({ ...d, images: change(d.images) })); setErrors({}) }} />
      </Section>

      <Section title="Price and stock">
        <p className="-mt-3 mb-5 text-muted">Add an option for each size or scent that has its own price or stock.</p>
        <ul className="space-y-6">
          {draft.variants.map((v, i) => (
            <li key={v.key} className="grid grid-cols-2 gap-4 border-b border-line pb-6 lg:grid-cols-[1.5fr_1.4fr_1fr_1fr_0.8fr]">
              <Field label="Option" maxLength={60} className="max-lg:col-span-2" {...variantField(v, i, 'name')} />
              <Field label="Option code" optional maxLength={40} className="max-lg:col-span-2" {...variantField(v, i, 'sku')} />
              <Field label="Price ₹" inputMode="numeric" hint="0 for DM / Enquiry" {...variantField(v, i, 'price')} />
              <Field label="Sale price ₹" optional inputMode="numeric" {...variantField(v, i, 'salePrice')} />
              <Field label="In stock" inputMode="numeric" {...variantField(v, i, 'stock')} />
              {draft.variants.length > 1 && <button type="button" className="col-span-full justify-self-start text-sm font-medium text-danger underline underline-offset-4" onClick={() => set({ variants: draft.variants.filter((x) => x.key !== v.key) })}>Remove {v.name || 'this option'}</button>}
            </li>
          ))}
        </ul>
        <button type="button" className="link mt-5" onClick={() => set({ variants: [...draft.variants, emptyVariant()] })}>Add another option</button>
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Where it appears">
          {flags.map(([name, label, hint]) => <Check key={name} label={label} hint={hint} checked={draft[name]} onChange={(e) => set({ [name]: e.target.checked })} />)}
        </Section>
        <Section title="Occasions">
          <p className="-mt-3 mb-3 text-muted">Used by the gift finder and shop filters.</p>
          {occasions.map((o) => <Check key={o.value} label={occasionName(o.label)} checked={draft.occasions.includes(o.value)} onChange={(e) => set({ occasions: e.target.checked ? [...draft.occasions, o.value] : draft.occasions.filter((x) => x !== o.value) })} />)}
        </Section>
      </div>

      <Section title="Personalization">
        <p className="-mt-3 mb-5 text-muted">Optional text box on the product page for names, initials or dates.</p>
        <div className="grid gap-5 sm:grid-cols-[1.6fr_1fr]">
          <Field label="Label shown to customer" optional maxLength={80} hint="Leave empty if this gift is not personalized" placeholder="Name on the glass" {...field('personalizationLabel')} />
          <Field label="Maximum characters" optional inputMode="numeric" hint="1 to 80 characters" {...field('personalizationMaxLength')} />
        </div>
      </Section>

      <Section title="Size and weight">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Field label="Length cm" optional inputMode="numeric" {...field('length')} error={undefined} aria-invalid={errors.size ? true : undefined} />
          <Field label="Width cm" optional inputMode="numeric" {...field('width')} error={undefined} />
          <Field label="Height cm" optional inputMode="numeric" {...field('height')} error={undefined} />
          <Field label="Weight g" optional inputMode="numeric" {...field('weightGrams')} />
        </div>
        {errors.size && <p role="alert" className="mt-2 text-sm text-danger">{errors.size}</p>}
      </Section>

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-paper px-5 py-4 sm:-mx-8 sm:px-8">
        {failure && <Notice role="alert" title="Action failed" className="mb-3">{failure}</Notice>}
        {Object.keys(errors).length > 0 && <p role="alert" className="mb-3 text-danger">Some details need fixing. They are marked in the form.</p>}
        {confirmDelete && !isNew && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/25 bg-danger/5 px-4 py-2.5 text-sm">
            <span className="text-charcoal">Delete <strong>{draft.name || 'this product'}</strong> permanently? Past orders remain safe.</span>
            <div className="flex items-center gap-2.5">
              <button type="button" disabled={deleting} onClick={() => setConfirmDelete(false)} className="rounded-lg border border-line bg-paper px-3 py-1.5 font-medium hover:bg-ivory">Cancel</button>
              <button type="button" disabled={deleting} onClick={remove} className="rounded-lg bg-danger px-3.5 py-1.5 font-semibold text-white hover:opacity-90 disabled:opacity-50">{deleting ? 'Deleting...' : 'Delete permanently'}</button>
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Button type="submit" disabled={busy || deleting}>{busy ? 'Saving...' : 'Save product'}</Button>
            <Link to="/admin/products" className="link">Cancel</Link>
          </div>
          {!isNew && (
            <button
              type="button"
              disabled={busy || deleting}
              onClick={() => setConfirmDelete((v) => !v)}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-danger/30 px-3.5 py-1.5 text-sm font-medium text-danger transition-colors hover:bg-danger/10 disabled:opacity-50"
            >
              <Icon name="trash" size={16} />
              <span>Delete product</span>
            </button>
          )}
        </div>
      </div>
    </form>
  )
}

function EditProduct({ id }) {
  // A new visit always loads fresh values, so stock changes are counted from the right number.
  const state = useAsync(async () => { const p = await getProduct(id); return p && toDraft(p) }, id)
  return (
    <AsyncView state={state}>
      {(draft) => (draft ? <><AdminHeading title={draft.name} /><ProductForm initial={draft} /></> : <p className="panel p-8 text-center text-muted">This product was not found.</p>)}
    </AsyncView>
  )
}

function NewProduct() {
  const [draft] = useState(emptyDraft)
  return <><AdminHeading title="Add product" /><ProductForm initial={draft} /></>
}

export default function AdminProduct() {
  const { id } = useParams()
  return (
    <>
      <Link to="/admin/products" className="link mb-4 inline-block">All products</Link>
      {id ? <EditProduct key={id} id={id} /> : <NewProduct />}
    </>
  )
}
