import { readFileSync, writeFileSync } from 'node:fs'
import { categories } from '../src/data/categories.js'
import { products } from '../src/data/products.js'
import { DEFAULT_PROMO_OFFER } from '../src/services/settings.js'

const sqlString = (v) => `'${String(v).replaceAll("'", "''")}'`
const sqlNullableStr = (v) => (v == null ? 'null' : sqlString(v))
const sqlNullableInt = (v) => (v == null ? 'null' : String(v))
const sqlArray = (arr) => (arr.length === 0 ? 'array[]::text[]' : `array[${arr.map(sqlString).join(', ')}]`)
const sqlIntArray = (arr) => `array[${arr.join(', ')}]`

const m8 = readFileSync('supabase/migrations/202612290008_wrapbloom_rebrand_and_bellari_settings.sql', 'utf8')
const fnStart = m8.indexOf('create or replace function public.create_cod_order')
const fnSql = m8
  .slice(fnStart)
  .replace(
    'v_unit_paise := coalesce(v_variant.sale_price_paise, v_variant.price_paise);',
    `v_unit_paise := coalesce(v_variant.sale_price_paise, v_variant.price_paise);\n    if v_unit_paise <= 0 then\n      raise exception '% requires a custom price quote via WhatsApp before ordering', v_variant.product_name;\n    end if;`,
  )
  .trim()

const lines = [
  '-- Replace sample catalog with Wrapbloom 30-product catalogue & support Price on request (price_paise = 0) items.',
  '-- Generated from src/data/categories.js and src/data/products.js via `node scripts/generate-seed.mjs`.',
  '',
  'alter table public.product_variants',
  '  drop constraint if exists product_variants_price_paise_check,',
  '  add constraint product_variants_price_paise_check check (price_paise >= 0),',
  '  drop constraint if exists product_variants_sale_price_paise_check,',
  '  add constraint product_variants_sale_price_paise_check check (sale_price_paise is null or (sale_price_paise > 0 and sale_price_paise < price_paise));',
  '',
  fnSql,
  '',
  '-- Clear previous sample catalogue safely (historical order_items keep immutable snapshots via on delete set null).',
  'delete from public.products;',
  'delete from public.categories;',
  '',
]

categories.forEach((cat, idx) => {
  lines.push(
    'insert into public.categories (slug, name, description, image, alt, sort_order, active)',
    `values (${sqlString(cat.slug)}, ${sqlString(cat.name)}, ${sqlString(cat.intro)}, ${sqlString(cat.image)}, ${sqlString(cat.alt)}, ${idx + 1}, true)`,
    'on conflict (slug) do update set name = excluded.name, description = excluded.description, image = excluded.image, alt = excluded.alt, sort_order = excluded.sort_order, active = excluded.active;',
    '',
  )
})

for (const p of products) {
  lines.push(
    `with cat as (select id from public.categories where slug = ${sqlString(p.category)}),`,
    'prod as (',
    '  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)',
    `  select ${sqlString(p.id)}, ${sqlString(p.slug)}, ${sqlString(p.sku)}, ${sqlString(p.name)}, cat.id, ${sqlString(p.description)}, ${sqlArray(p.inside)}, ${sqlArray(p.occasions)}, ${sqlNullableInt(p.weightGrams)}, ${sqlIntArray(p.dimensionsCm)}, ${sqlNullableStr(p.personalizationLabel)}, ${sqlNullableInt(p.personalizationMaxLength)}, ${p.featured}, ${p.bestseller}, ${p.isNew}, ${p.active}`,
    '  from cat',
    '  returning id',
    ')',
    'insert into public.product_images (product_id, storage_path, alt, sort_order)',
    'select prod.id, img.storage_path, img.alt, img.sort_order',
    `from prod, (values ${p.images.map((img, i) => `(${sqlString(img.name)}, ${sqlString(img.alt)}, ${i + 1})`).join(', ')}) as img(storage_path, alt, sort_order);`,
    '',
  )

  p.variants.forEach((v, vi) => {
    const pricePaise = v.price * 100
    const salePaise = v.salePrice == null ? 'null' : v.salePrice * 100
    lines.push(
      `with prod as (select id from public.products where slug = ${sqlString(p.slug)}),`,
      'var_row as (',
      '  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)',
      `  select prod.id, ${sqlString(v.id)}, ${sqlString(v.name)}, ${sqlString(v.sku)}, ${pricePaise}, ${salePaise}, ${vi + 1}, true`,
      '  from prod',
      '  returning id',
      ')',
      'insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)',
      `select var_row.id, ${v.stock}, 0, 5 from var_row;`,
      '',
    )
  })
}

lines.push(
  'update public.delivery_settings',
  `set promo_offer = ${sqlString(JSON.stringify(DEFAULT_PROMO_OFFER))}::jsonb`,
  'where id = 1;',
  '',
)

writeFileSync('supabase/migrations/202612310010_wrapbloom_30_products_and_enquiry.sql', lines.join('\n'))
console.log(`Generated migration 010 (${products.length} products, ${categories.length} categories)`)
