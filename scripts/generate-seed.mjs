import { writeFileSync } from 'node:fs'
import { categories } from '../src/data/categories.js'
import { products } from '../src/data/products.js'

const sqlString = (v) => `'${String(v).replaceAll("'", "''")}'`
const sqlArray = (arr) => (arr.length === 0 ? `array[]::text[]` : `array[${arr.map(sqlString).join(', ')}]`)
const sqlIntArray = (arr) => `array[${arr.join(', ')}]`

const lines = [
  '-- Phase 3 seed data: 6 categories, 24 demo products, variants, inventory, images and Tamil Nadu delivery settings.',
  '-- Generated from src/data/categories.js and src/data/products.js via `node scripts/generate-seed.mjs`.',
  '',
  'insert into public.delivery_settings (id, allowed_states, allowed_pin_prefixes, cod_enabled, cod_fee_paise, cod_allowed_pin_prefixes, standard_shipping_paise, free_shipping_threshold_paise)',
  "values (1, array['Tamil Nadu'], array['60', '61', '62', '63', '64'], true, 0, array['64'], 0, null)",
  'on conflict (id) do nothing;',
  '',
]

categories.forEach((cat, idx) => {
  lines.push(
    `insert into public.categories (slug, name, description, image, alt, sort_order, active)`,
    `values (${sqlString(cat.slug)}, ${sqlString(cat.name)}, ${sqlString(cat.intro)}, ${sqlString(cat.image)}, ${sqlString(cat.alt)}, ${idx + 1}, true)`,
    `on conflict (slug) do nothing;`,
    '',
  )
})

for (const p of products) {
  lines.push(
    `with cat as (select id from public.categories where slug = ${sqlString(p.category)}),`,
    `prod as (`,
    `  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)`,
    `  select ${sqlString(p.id)}, ${sqlString(p.slug)}, ${sqlString(p.sku)}, ${sqlString(p.name)}, cat.id, ${sqlString(p.description)}, ${sqlArray(p.inside)}, ${sqlArray(p.occasions)}, ${p.weightGrams}, ${sqlIntArray(p.dimensionsCm)}, ${p.featured}, ${p.bestseller}, ${p.isNew}, ${p.active}`,
    `  from cat`,
    `  on conflict (slug) do update set name = excluded.name`,
    `  returning id`,
    `)`,
    `insert into public.product_images (product_id, storage_path, alt, sort_order)`,
    `select prod.id, img.storage_path, img.alt, img.sort_order`,
    `from prod, (values ${p.images.map((img, i) => `(${sqlString(img.name)}, ${sqlString(img.alt)}, ${i + 1})`).join(', ')}) as img(storage_path, alt, sort_order)`,
    `where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);`,
    '',
  )

  p.variants.forEach((v, vi) => {
    const pricePaise = v.price * 100
    const salePaise = v.salePrice == null ? 'null' : v.salePrice * 100
    lines.push(
      `with prod as (select id from public.products where slug = ${sqlString(p.slug)}),`,
      `var_row as (`,
      `  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)`,
      `  select prod.id, ${sqlString(v.id)}, ${sqlString(v.name)}, ${sqlString(v.sku)}, ${pricePaise}, ${salePaise}, ${vi + 1}, true`,
      `  from prod`,
      `  on conflict (sku) do update set name = excluded.name`,
      `  returning id`,
      `)`,
      `insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)`,
      `select var_row.id, ${v.stock}, 0, 5 from var_row`,
      `on conflict (variant_id) do nothing;`,
      '',
    )
  })
}

writeFileSync('supabase/migrations/202612240002_seed_catalog.sql', lines.join('\n'))
console.log(`Generated supabase/migrations/202612240002_seed_catalog.sql (${products.length} products)`)
