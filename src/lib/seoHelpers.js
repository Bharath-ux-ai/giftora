const TITLE_SUFFIXES = [
  'Luxury Gift Hampers',
  'Handcrafted Gifts',
  'Curated Luxury Gift Hampers',
  'Luxury Gift Hampers, Bellari',
  'Luxury Gift Hampers, Karnataka & TN',
]

function trimWords(text, limit) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim()
  if (clean.length <= limit) return clean
  const slice = clean.slice(0, limit).trimEnd()
  const cut = slice.lastIndexOf(' ')
  return (cut > limit * 0.6 ? slice.slice(0, cut) : slice).replace(/[,:;—–-]+$/, '').trim()
}

/** Ensures indexable page titles land comfortably in the 45-61 character SEO sweet spot. */
export function formatSeoTitle(title, { brandName = 'Wrapbloom', fallback = `${brandName} | Luxury Gift Hampers — Curated With Love`, noindex = false } = {}) {
  const raw = String(title ?? '').replace(/\s+/g, ' ').trim()
  if (!raw) return fallback

  const suffix = ` | ${brandName}`
  const base = `${raw}${suffix}`
  if (noindex) return base

  if (base.length >= 45 && base.length <= 61) return base
  if (base.length > 61) {
    return `${trimWords(raw, Math.max(15, 61 - suffix.length))}${suffix}`
  }

  for (const tag of TITLE_SUFFIXES) {
    const candidate = `${raw} — ${tag}${suffix}`
    if (candidate.length >= 45 && candidate.length <= 61) return candidate
  }
  return base
}

/** Ensures indexable meta descriptions sit cleanly between 120 and 151 characters. */
export function formatSeoDescription(description, { fallback = '', noindex = false } = {}) {
  const raw = String(description ?? '').replace(/\s+/g, ' ').trim() || fallback
  if (!raw || noindex) return raw
  if (raw.length >= 120 && raw.length <= 151) return raw

  if (raw.length > 151) {
    const trimmed = trimWords(raw, 150)
    return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`
  }

  const additions = [
    'Hand-wrapped by Wrapbloom in Bellari with fast delivery across Karnataka and Tamil Nadu.',
    'Crafted by Wrapbloom in Bellari for Karnataka & Tamil Nadu.',
    'Curated with love by Wrapbloom, Bellari.',
  ]
  const joined = /[.!?]$/.test(raw) ? raw : `${raw}.`
  for (const extra of additions) {
    const candidate = `${joined} ${extra}`
    if (candidate.length >= 120 && candidate.length <= 151) return candidate
  }
  const fallbackExpanded = `${joined} ${additions[0]}`
  const trimmed = trimWords(fallbackExpanded, 150)
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`
}
