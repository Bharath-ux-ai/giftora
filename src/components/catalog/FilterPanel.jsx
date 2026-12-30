import { useState } from 'react'
import { categories } from '../../data/categories.js'
import { occasions } from '../../data/occasions.js'
import Button from '../ui/Button.jsx'
import Field from '../ui/Field.jsx'

function Choice({ checked, onChange, children, type = 'radio', name }) {
  return (
    <label className="flex min-h-9 items-center gap-3 text-[0.9375rem] transition-colors hover:text-charcoal">
      <input type={type} name={name} checked={checked} onChange={onChange} className="size-4 accent-blue" />
      <span className={checked ? 'font-medium text-charcoal' : 'text-muted'}>{children}</span>
    </label>
  )
}

const sectionTitle = 'subhead mb-3'

/** `idPrefix` keeps radio groups separate, because the panel appears in the sidebar and in the drawer. */
export default function FilterPanel({ idPrefix, filters, onChange, lockedCategory }) {
  const [min, setMin] = useState(filters.min ?? '')
  const [max, setMax] = useState(filters.max ?? '')
  const digits = (set) => (e) => set(e.target.value.replace(/\D/g, '').slice(0, 6))

  const applyPrice = (e) => {
    e.preventDefault()
    const swapped = min && max && Number(min) > Number(max)
    onChange({ min: swapped ? max : min, max: swapped ? min : max })
  }

  return (
    <div className="space-y-8 divide-y divide-line">
      {!lockedCategory && (
        <fieldset className="pb-6">
          <legend className={sectionTitle}>Category</legend>
          {[{ slug: '', name: 'All gifts' }, ...categories].map((c) => (
            <Choice key={c.slug} name={`${idPrefix}-category`} checked={(filters.category ?? '') === c.slug} onChange={() => onChange({ category: c.slug })}>{c.name}</Choice>
          ))}
        </fieldset>
      )}
      <form onSubmit={applyPrice} noValidate className="pb-6">
        <p className={sectionTitle}>Price range <span className="font-normal text-muted">(optional)</span></p>
        <div className="grid grid-cols-2 items-end gap-3">
          <Field label="From ₹" optional hideOptionalText inputMode="numeric" placeholder="Min" value={min} onChange={digits(setMin)} />
          <Field label="To ₹" optional hideOptionalText inputMode="numeric" placeholder="Max" value={max} onChange={digits(setMax)} />
        </div>
        <Button type="submit" variant="outline" className="mt-3 w-full">Apply price</Button>
      </form>
      <fieldset className="pb-6">
        <legend className={sectionTitle}>Occasion</legend>
        {[{ value: '', label: 'any occasion' }, ...occasions].map((o) => (
          <Choice key={o.value} name={`${idPrefix}-occasion`} checked={(filters.occasion ?? '') === o.value} onChange={() => onChange({ occasion: o.value })}>
            <span className="inline-block first-letter:uppercase">{o.label.replace(/^an? /, '')}</span>
          </Choice>
        ))}
      </fieldset>
      <fieldset>
        <legend className={sectionTitle}>Availability</legend>
        <Choice type="checkbox" checked={filters.available} onChange={(e) => onChange({ available: e.target.checked ? '1' : '' })}>In stock only</Choice>
      </fieldset>
    </div>
  )
}
