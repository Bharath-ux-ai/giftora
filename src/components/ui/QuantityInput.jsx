import Icon from './Icon.jsx'

export default function QuantityInput({ value, max, onChange, label }) {
  const button = 'grid size-11 place-items-center transition-colors hover:bg-blush disabled:text-muted/50 disabled:hover:bg-transparent'
  return (
    <div role="group" aria-label={label} className="inline-flex items-center overflow-hidden rounded-xl border border-[#8f93ad] bg-paper">
      <button type="button" className={button} disabled={value <= 1} onClick={() => onChange(Math.min(value - 1, max))} aria-label="Decrease quantity">
        <Icon name="minus" size={16} />
      </button>
      <output className="w-8 text-center tabular-nums">{value}</output>
      <button type="button" className={button} disabled={value >= max} onClick={() => onChange(value + 1)} aria-label="Increase quantity">
        <Icon name="plus" size={16} />
      </button>
    </div>
  )
}
