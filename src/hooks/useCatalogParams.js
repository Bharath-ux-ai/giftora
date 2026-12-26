import { useSearchParams } from 'react-router'

const number = (value) => (/^\d+$/.test(value ?? '') ? Number(value) : undefined)

/** Filters live in the URL, so a filtered page can be shared, bookmarked and reached with Back. */
export function useCatalogParams() {
  const [params, setParams] = useSearchParams()
  const filters = {
    q: params.get('q') || undefined,
    category: params.get('category') || undefined,
    occasion: params.get('occasion') || undefined,
    min: number(params.get('min')),
    max: number(params.get('max')),
    available: params.get('available') === '1',
    sort: params.get('sort') || 'featured',
  }
  const page = Math.max(1, number(params.get('page')) ?? 1)

  const update = (changes, { keepPage = false } = {}) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (!keepPage) next.delete('page')
        for (const [key, value] of Object.entries(changes)) {
          if (value === '' || value == null) next.delete(key)
          else next.set(key, String(value))
        }
        return next
      },
      { replace: true, preventScrollReset: true },
    )

  const clear = () => update({ category: '', occasion: '', min: '', max: '', available: '' })
  return { filters, page, update, clear }
}
