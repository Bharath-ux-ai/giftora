const toRupees = (paise) => (paise == null ? null : Math.round(paise / 100))

export function resolveImageName(storagePath, resolveStorageUrl) {
  if (!storagePath) return ''
  if (
    storagePath.startsWith('products/') ||
    storagePath.startsWith('site/') ||
    storagePath.startsWith('http://') ||
    storagePath.startsWith('https://') ||
    storagePath.startsWith('/')
  ) {
    return storagePath
  }
  return resolveStorageUrl ? resolveStorageUrl(storagePath) : storagePath
}

/** Maps a Supabase `products` row (with nested category, variants, inventory and images) to the UI product shape. */
export function mapSupabaseProduct(row, resolveStorageUrl) {
  const variants = (row.variants ?? [])
    .filter((v) => v.active !== false)
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((v) => {
      const inv = Array.isArray(v.inventory) ? v.inventory[0] : v.inventory
      const stock = Math.max(0, (inv?.quantity ?? 0) - (inv?.reserved_quantity ?? 0))
      return {
        id: v.id,
        legacyId: v.legacy_id ?? null,
        name: v.name,
        sku: v.sku,
        price: toRupees(v.price_paise),
        salePrice: toRupees(v.sale_price_paise),
        stock,
      }
    })

  const images = (row.images ?? [])
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((img) => ({
      name: resolveImageName(img.storage_path, resolveStorageUrl),
      alt: img.alt ?? row.name,
    }))
    .filter((img) => img.name)

  return {
    id: row.id,
    legacyId: row.legacy_id ?? null,
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    category: row.category?.slug ?? '',
    description: row.description ?? '',
    inside: Array.isArray(row.inside) ? row.inside : [],
    occasions: Array.isArray(row.occasions) ? row.occasions : [],
    variants,
    images,
    weightGrams: row.weight_grams ?? null,
    dimensionsCm: Array.isArray(row.dimensions_cm) ? row.dimensions_cm : [0, 0, 0],
    personalizationLabel: row.personalization_label ?? null,
    personalizationMaxLength: row.personalization_max_length ?? null,
    featured: Boolean(row.featured),
    bestseller: Boolean(row.bestseller),
    isNew: Boolean(row.is_new),
    active: Boolean(row.active),
  }
}
