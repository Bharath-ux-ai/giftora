import Icon from './Icon.jsx'

export default function FaqList({ items }) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map(({ q, a }) => (
        <details key={q} className="faq group">
          <summary className="flex list-none items-center justify-between gap-6 py-5 font-display text-xl [&::-webkit-details-marker]:hidden">
            {q}<Icon name="plus" size={18} className="transition-transform duration-300 group-open:rotate-45" />
          </summary>
          <p className="max-w-2xl pb-6 text-muted">{a}</p>
        </details>
      ))}
    </div>
  )
}
