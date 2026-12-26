import { Link } from 'react-router'

/** trail: [{ label, to }] ending with the current page, which has no `to`. */
export default function Breadcrumbs({ trail }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted">
      <ol className="flex flex-wrap gap-x-2">
        {trail.map(({ label, to }, i) => (
          <li key={label} className="flex gap-x-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {to ? <Link to={to} className="hover:text-charcoal hover:underline">{label}</Link> : <span aria-current="page">{label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}
