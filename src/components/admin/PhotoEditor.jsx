import { useState } from 'react'
import { newKey } from '../../lib/adminProduct.js'
import { preparePhoto } from '../../lib/photo.js'
import { isSupabaseConfigured } from '../../lib/supabase.js'
import Picture from '../ui/Picture.jsx'

/** Demo photos are kept in browser storage, which is small, so they are made smaller. */
const maxSide = isSupabaseConfigured ? 1600 : 800

export default function PhotoEditor({ images, onChange, error }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  const choose = async (e) => {
    const files = [...e.target.files]
    e.target.value = ''
    setBusy(true)
    setProblem('')
    const added = []
    for (const file of files) {
      try {
        const blob = await preparePhoto(file, maxSide)
        added.push({ key: newKey(), path: null, blob, preview: URL.createObjectURL(blob), alt: '' })
      } catch (err) {
        setProblem(err.message)
      }
    }
    onChange((list) => [...list, ...added])
    setBusy(false)
  }
  const makeFirst = (key) => onChange((list) => [list.find((i) => i.key === key), ...list.filter((i) => i.key !== key)])

  return (
    <div>
      {images.length > 0 && (
        <ul className="mb-5 grid gap-5 sm:grid-cols-2">
          {images.map((image, i) => (
            <li key={image.key} className="flex gap-4">
              <Picture name={image.preview} alt={image.alt || 'Product preview photo'} widths={[480]} sizes="96px" className="aspect-4/5 w-24 shrink-0 self-start rounded-lg" />
              <div className="min-w-0 flex-1">
                <label className="block text-sm font-medium">What the photo shows
                  <input className="field mt-1 !px-3 !py-2" maxLength={160} value={image.alt} onChange={(e) => onChange((list) => list.map((x) => (x.key === image.key ? { ...x, alt: e.target.value } : x)))} />
                </label>
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  {i === 0 ? <span className="py-1 text-muted">Main photo</span> : <button type="button" className="link py-1" onClick={() => makeFirst(image.key)}>Make main photo</button>}
                  <button type="button" className="py-1 font-medium text-danger underline underline-offset-4" onClick={() => onChange((list) => list.filter((x) => x.key !== image.key))}>Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <label className="inline-flex min-h-12 items-center rounded-xl border border-charcoal px-6 font-semibold transition-colors hover:bg-charcoal hover:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-blue">
        {busy ? 'Preparing photos...' : 'Add photos'}
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={choose} className="sr-only" aria-invalid={error ? true : undefined} />
      </label>
      <p className="mt-2 text-sm text-muted">JPG, PNG or WebP. Upright photos (4:5) fit the shop best.</p>
      {(problem || error) && <p role="alert" className="mt-2 text-sm text-danger">{problem || error}</p>}
    </div>
  )
}
