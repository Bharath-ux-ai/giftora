export default function VariantPicker({ variants, value, onChange }) {
  if (variants.length < 2) return null
  return (
    <fieldset>
      <legend className="mb-2 text-[0.9375rem] font-medium">Choose an option</legend>
      <div className="flex flex-wrap gap-3">
        {variants.map((v) => (
          <label key={v.id} className="relative rounded-xl border border-[#d5c8ce] bg-paper px-5 py-2.5 font-medium transition-colors hover:border-charcoal has-checked:border-blue has-checked:bg-sky has-checked:ring-1 has-checked:ring-blue has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-blue">
            <input type="radio" name="variant" value={v.id} checked={v.id === value} onChange={() => onChange(v.id)} className="sr-only" />
            {v.name}
            {v.stock === 0 && ' (sold out)'}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
