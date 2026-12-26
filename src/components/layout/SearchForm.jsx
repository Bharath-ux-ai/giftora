import { useNavigate } from 'react-router'
import Icon from '../ui/Icon.jsx'

export default function SearchForm({ defaultValue = '', autoFocus = false, onDone, className = '' }) {
  const navigate = useNavigate()
  const submit = (e) => {
    e.preventDefault()
    const q = new FormData(e.currentTarget).get('q').trim()
    if (!q) return
    navigate(`/search?${new URLSearchParams({ q })}`)
    onDone?.()
  }
  return (
    <form role="search" onSubmit={submit} className={`flex items-center border-b border-charcoal ${className}`}>
      <input key={defaultValue} name="q" type="search" defaultValue={defaultValue} autoFocus={autoFocus} aria-label="Search gifts" placeholder="Search gifts, like chocolate or candle" className="min-w-0 flex-1 bg-transparent py-3 text-lg placeholder:text-muted focus:outline-none" />
      <button type="submit" aria-label="Search" className="grid size-11 place-items-center">
        <Icon name="search" />
      </button>
    </form>
  )
}
