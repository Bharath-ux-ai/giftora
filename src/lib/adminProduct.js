/** Pure logic for the product form: the text the admin types in, checks, and what gets saved. */
let counter = 0
export const newKey = () => `new-${++counter}`

export const slugify = (text) => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)

export const emptyVariant = () => ({ key: newKey(), id: null, name: '', sku: '', price: '', salePrice: '', stock: '0', loadedStock: 0 })

export const emptyDraft = () => ({
  id: null, name: '', slug: '', sku: '', category: '', description: '', inside: '', occasions: [],
  weightGrams: '', length: '', width: '', height: '',
  personalizationLabel: '', personalizationMaxLength: '24',
  featured: false, bestseller: false, isNew: true, active: false,
  variants: [{ ...emptyVariant(), name: 'Standard' }], images: [],
})

const text = (v) => (v == null ? '' : String(v))

export function toDraft(p) {
  const [length, width, height] = p.dimensionsCm ?? []
  return {
    id: p.id, name: p.name, slug: p.slug, sku: p.sku, category: p.category, description: p.description,
    inside: p.inside.join('\n'), occasions: p.occasions, weightGrams: text(p.weightGrams),
    length: text(length), width: text(width), height: text(height),
    personalizationLabel: text(p.personalizationLabel),
    personalizationMaxLength: p.personalizationMaxLength != null ? String(p.personalizationMaxLength) : '24',
    featured: p.featured, bestseller: p.bestseller, isNew: p.isNew, active: p.active,
    variants: p.variants.map((v) => ({ key: v.id, id: v.id, name: v.name, sku: v.sku, price: text(v.price), salePrice: text(v.salePrice), stock: text(v.stock), loadedStock: v.stock })),
    images: p.images.map((i) => ({ key: newKey(), path: i.path, preview: i.name, alt: i.alt })),
  }
}

const whole = (v) => /^\d{1,7}$/.test(v.trim())
const positive = (v) => whole(v) && Number(v) > 0

export function validateDraft(d) {
  const e = {}
  if (d.name.trim().length < 2) e.name = 'Enter the product name'
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.slug)) e.slug = 'Use small letters, numbers and hyphens, like rose-garden'
  if (!d.sku.trim()) e.sku = 'Enter a product code'
  if (!d.category) e.category = 'Choose a category'
  if (d.description.trim().length < 10) e.description = 'Write at least a short sentence'
  if (d.weightGrams.trim() && !positive(d.weightGrams)) e.weightGrams = 'Enter the weight in whole grams'
  if (d.personalizationLabel.trim() && (!whole(d.personalizationMaxLength) || Number(d.personalizationMaxLength) < 1 || Number(d.personalizationMaxLength) > 80)) {
    e.personalizationMaxLength = 'Enter between 1 and 80 characters'
  }
  const size = [d.length, d.width, d.height]
  if (size.some((v) => v.trim()) && !size.every(positive)) e.size = 'Enter all three sizes in whole centimetres, or leave all three empty'
  d.variants.forEach((v, i) => {
    if (!v.name.trim()) e[`variants.${i}.name`] = 'Enter a name'
    if (!whole(v.price)) e[`variants.${i}.price`] = 'Enter whole rupees (or 0 for Price on request)'
    if (v.salePrice.trim() && (Number(v.price) <= 0 || !positive(v.salePrice) || Number(v.salePrice) >= Number(v.price))) e[`variants.${i}.salePrice`] = 'Must be lower than the price'
    if (!whole(v.stock)) e[`variants.${i}.stock`] = 'Enter a whole number'
  })
  const codes = d.variants.map((v) => v.sku.trim().toLowerCase())
  codes.forEach((code, i) => {
    if (code && codes.indexOf(code) !== i) e[`variants.${i}.sku`] = 'Already used above'
  })
  if (d.active && d.images.length === 0) e.images = 'Add at least one photo before showing this in the shop'
  return e
}

/** Empty option codes are filled in from the product code. */
function withCodes(d) {
  const base = d.sku.trim()
  const used = new Set(d.variants.map((v) => v.sku.trim().toLowerCase()).filter(Boolean))
  return d.variants.map((v) => {
    if (v.sku.trim()) return v.sku.trim()
    let code = d.variants.length === 1 ? base : `${base}-1`
    for (let n = 2; used.has(code.toLowerCase()); n++) code = `${base}-${n}`
    used.add(code.toLowerCase())
    return code
  })
}

export function fromDraft(d) {
  const codes = withCodes(d)
  return {
    id: d.id, name: d.name.trim(), slug: d.slug, sku: d.sku.trim(), category: d.category, description: d.description.trim(),
    inside: d.inside.split('\n').map((s) => s.trim()).filter(Boolean), occasions: d.occasions,
    weightGrams: d.weightGrams.trim() ? Number(d.weightGrams) : null,
    dimensionsCm: d.length.trim() ? [d.length, d.width, d.height].map(Number) : null,
    personalizationLabel: d.personalizationLabel.trim() || null,
    personalizationMaxLength: d.personalizationLabel.trim() ? Number(d.personalizationMaxLength || 24) : null,
    featured: d.featured, bestseller: d.bestseller, isNew: d.isNew, active: d.active,
    variants: d.variants.map((v, i) => ({
      id: v.id, name: v.name.trim(), sku: codes[i], price: Number(v.price),
      salePrice: v.salePrice.trim() ? Number(v.salePrice) : null,
      stockChange: Number(v.stock) - v.loadedStock,
    })),
    images: d.images.map((i) => ({ path: i.path, alt: i.alt.trim() || d.name.trim(), blob: i.blob })),
  }
}
