-- Phase 3 seed data: 6 categories, 24 demo products, variants, inventory, images and Tamil Nadu delivery settings.
-- Generated from src/data/categories.js and src/data/products.js via `node scripts/generate-seed.mjs`.

insert into public.delivery_settings (id, allowed_states, allowed_pin_prefixes, cod_enabled, cod_fee_paise, cod_allowed_pin_prefixes, standard_shipping_paise, free_shipping_threshold_paise)
values (1, array['Tamil Nadu'], array['60', '61', '62', '63', '64'], true, 0, array['64'], 0, null)
on conflict (id) do nothing;

insert into public.categories (slug, name, description, image, alt, sort_order, active)
values ('birthday', 'Birthday Hampers', 'Breakfast crates, flower boxes and bright parcels for the person whose day it is.', 'cat-birthday', 'Open white hamper with a pink protea and jars on shredded paper', 1, true)
on conflict (slug) do nothing;

insert into public.categories (slug, name, description, image, alt, sort_order, active)
values ('anniversary', 'Anniversary Hampers', 'For one year or forty. Quiet, romantic boxes to open together.', 'cat-anniversary', 'Copper gift box tied with an orange ribbon', 2, true)
on conflict (slug) do nothing;

insert into public.categories (slug, name, description, image, alt, sort_order, active)
values ('chocolate-treats', 'Chocolate & Treats', 'Filled chocolates, truffles and small bakes, boxed to share or to hide.', 'cat-chocolate', 'Rows of moulded milk chocolates on brown paper', 3, true)
on conflict (slug) do nothing;

insert into public.categories (slug, name, description, image, alt, sort_order, active)
values ('self-care', 'Self-care Hampers', 'Candles, salts and soft towels for someone who needs an evening off.', 'cat-self-care', 'Bath products beside a vase of pink gerberas', 4, true)
on conflict (slug) do nothing;

insert into public.categories (slug, name, description, image, alt, sort_order, active)
values ('corporate', 'Corporate Gifts', 'Considered gifts for clients, new joiners and teams.', 'cat-corporate', 'Book-shaped box of chocolates on a dark wooden table', 5, true)
on conflict (slug) do nothing;

insert into public.categories (slug, name, description, image, alt, sort_order, active)
values ('personalized', 'Personalized Gifts', 'Names, initials and dates, added to the gift itself.', 'cat-personalized', 'White card box tied with a dark green ribbon', 6, true)
on conflict (slug) do nothing;

with cat as (select id from public.categories where slug = 'birthday'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-01', 'bloom-box', 'GFT-BDY-001', 'Morning Bloom Box', cat.id, 'A posy laid in a peach keepsake box, so the flowers are the first thing they see when the lid lifts.', array['Hand-tied seasonal posy', 'Peach keepsake box', 'Printed care card'], array['birthday', 'thank-you', 'get-well'], 900, array[34, 24, 12], true, true, false, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/bloom-box-1', 'Peach box opened to show a posy of orange and yellow flowers', 1), ('products/bloom-box-2', 'Flower box beside a tall vase of pink and red blooms', 2), ('products/bloom-box-3', 'Morning Bloom Box, close view', 3)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'bloom-box'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'bloom-box-1', 'Standard', 'GFT-BDY-001', 189900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 14, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'birthday'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-02', 'breakfast-crate', 'GFT-BDY-002', 'Birthday Breakfast Crate', cat.id, 'A wooden crate with leather handles, packed with everything a slow birthday morning needs.', array['Butter croissants and pastries', 'Fruit preserve', 'Yogurt pot', 'Fresh flowers', 'Reusable wooden crate'], array['birthday', 'housewarming'], 2600, array[36, 26, 18], true, true, true, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/breakfast-crate-1', 'Wooden crate filled with pastries, preserves and flowers', 1), ('products/breakfast-crate-2', 'Birthday Breakfast Crate, close view', 2)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'breakfast-crate'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'breakfast-crate-1', 'For two', 'GFT-BDY-002-1', 279900, 249900, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 9, 0, 5 from var_row
on conflict (variant_id) do nothing;

with prod as (select id from public.products where slug = 'breakfast-crate'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'breakfast-crate-2', 'For four', 'GFT-BDY-002-2', 419900, 389900, 2, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 4, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'birthday'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-03', 'tea-for-one', 'GFT-BDY-003', 'Tea for One Box', cat.id, 'A mug, a notebook, good chocolate and a small ceramic friend to keep them company.', array['Ceramic mug', 'Lined notebook', 'Almond chocolate bar', 'Lemon tea', 'Mini planter'], array['birthday', 'get-well', 'thank-you'], 1100, array[28, 28, 12], false, false, true, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/tea-for-one-1', 'Turquoise gift box with a mug, notebook, chocolate and small planter', 1), ('products/tea-for-one-2', 'Tea for One Box, close view', 2)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'tea-for-one'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'tea-for-one-1', 'Standard', 'GFT-BDY-003', 149900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 22, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'birthday'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-04', 'picnic-crate', 'GFT-BDY-004', 'Garden Picnic Crate', cat.id, 'Cookies, fruit and flowers in a slatted crate that is ready to carry straight outside.', array['Assorted cookies', 'Seasonal fruit', 'Bottled juice', 'Fresh lilies', 'Slatted wooden crate'], array['birthday', 'anniversary', 'housewarming'], 3200, array[40, 28, 20], true, false, false, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/picnic-crate-1', 'Slatted wooden crate with cookies, grapes, juice and pink lilies', 1), ('products/picnic-crate-2', 'Garden Picnic Crate, close view', 2)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'picnic-crate'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'picnic-crate-1', 'Standard', 'GFT-BDY-004', 329900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 6, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'birthday'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-05', 'confetti-box', 'GFT-BDY-005', 'Confetti Surprise Box', cat.id, 'A magenta box with a gold ribbon. Choose sweet or savoury and we fill it to match.', array['Six wrapped treats', 'Foil confetti', 'Gold satin ribbon'], array['birthday'], 700, array[26, 20, 8], false, true, false, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/confetti-box-1', 'Magenta gift box with a gold ribbon surrounded by confetti', 1), ('products/confetti-box-2', 'Confetti Surprise Box, close view', 2)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'confetti-box'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'confetti-box-1', 'Sweet', 'GFT-BDY-005-1', 129900, 109900, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 18, 0, 5 from var_row
on conflict (variant_id) do nothing;

with prod as (select id from public.products where slug = 'confetti-box'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'confetti-box-2', 'Savoury', 'GFT-BDY-005-2', 129900, 109900, 2, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 12, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'birthday'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-06', 'ribbon-parcel', 'GFT-BDY-006', 'The Ribbon Parcel', cat.id, 'Kraft paper, a generous pink bow and a small stack of treats inside. Simple and cheerful.', array['Butter cookies', 'Milk chocolate', 'Kraft gift box'], array['birthday', 'thank-you'], 600, array[24, 24, 10], false, false, false, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/ribbon-parcel-1', 'Kraft paper parcel tied with a bright pink ribbon', 1), ('products/ribbon-parcel-2', 'Close view of a gold cord on brown paper', 2), ('products/ribbon-parcel-3', 'The Ribbon Parcel, close view', 3)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'ribbon-parcel'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'ribbon-parcel-1', 'Standard', 'GFT-BDY-006', 99900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 0, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'anniversary'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-07', 'berry-heart', 'GFT-ANV-001', 'Berry Heart Box', cat.id, 'Chocolate-dipped strawberries beside fresh lilies in a heart-shaped box. Best eaten the same day.', array['Eight dipped strawberries', 'Fresh lilies', 'Heart-shaped keepsake box'], array['anniversary', 'birthday'], 800, array[26, 26, 10], true, true, false, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/berry-heart-1', 'Heart-shaped box with chocolate-dipped strawberries and pink lilies', 1), ('products/berry-heart-2', 'Berry Heart Box, close view', 2)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'berry-heart'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'berry-heart-1', 'Standard', 'GFT-ANV-001', 219900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 8, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'anniversary'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-08', 'linen-evening', 'GFT-ANV-002', 'Linen Evening Basket', cat.id, 'A woven basket with a candle, a journal and a wide ivory ribbon. Made for an evening at home.', array['Amber glass candle', 'Hardbound journal', 'Linen-wrapped soap', 'Woven basket'], array['anniversary', 'wedding', 'housewarming'], 1900, array[38, 30, 14], true, true, true, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/linen-evening-1', 'Woven basket with a white journal and candle, tied with an ivory ribbon', 1), ('products/linen-evening-2', 'Linen Evening Basket, close view', 2)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'linen-evening'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'linen-evening-1', 'Standard', 'GFT-ANV-002', 349900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 11, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'anniversary'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-09', 'rose-garden', 'GFT-ANV-003', 'Rose Garden Set', cat.id, 'Three nested white boxes trimmed in rose gold, to be opened one after the other.', array['Rose tea', 'Dried rose posy', 'Assorted chocolates', 'Three nested boxes'], array['anniversary', 'wedding'], 2400, array[40, 30, 24], true, false, false, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/rose-garden-1', 'Stack of white gift boxes with blush ribbons and dried roses', 1), ('products/rose-garden-2', 'Two people holding a white box tied with pink ribbon', 2), ('products/rose-garden-3', 'Rose Garden Set, close view', 3)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'rose-garden'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'rose-garden-1', 'Standard', 'GFT-ANV-003', 429900, 389900, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 5, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'anniversary'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-10', 'satin-keepsake', 'GFT-ANV-004', 'Satin Bow Keepsake', cat.id, 'A patterned keepsake box closed with a champagne satin bow. The box is worth keeping too.', array['Scented candle', 'Silk pouch', 'Chocolate truffles', 'Keepsake box'], array['anniversary', 'wedding', 'thank-you'], 1200, array[24, 24, 12], false, false, true, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/satin-keepsake-1', 'Patterned box with a champagne satin bow on linen', 1), ('products/satin-keepsake-2', 'Satin Bow Keepsake, close view', 2)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'satin-keepsake'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'satin-keepsake-1', 'Standard', 'GFT-ANV-004', 259900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 13, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'chocolate-treats'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-11', 'chocolatier-selection', 'GFT-CHO-001', 'Chocolatier Selection', cat.id, 'Dark, milk and white chocolates with nut, caramel and fruit centres.', array['Assorted filled chocolates', 'Flavour guide'], array['birthday', 'anniversary', 'thank-you'], 450, array[28, 20, 4], true, true, false, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/chocolatier-selection-1', 'Gold tray of assorted filled chocolates', 1), ('products/chocolatier-selection-2', 'Close view of decorated chocolates in paper cups', 2), ('products/chocolatier-selection-3', 'Chocolatier Selection, close view', 3)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'chocolatier-selection'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'chocolatier-selection-1', '12 pieces', 'GFT-CHO-001-1', 159900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 26, 0, 5 from var_row
on conflict (variant_id) do nothing;

with prod as (select id from public.products where slug = 'chocolatier-selection'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'chocolatier-selection-2', '24 pieces', 'GFT-CHO-001-2', 289900, null, 2, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 15, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'chocolate-treats'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-12', 'signature-thirty', 'GFT-CHO-002', 'The Thirty Box', cat.id, 'Thirty square chocolates in a matt black box. Some finished with gold leaf.', array['Thirty ganache squares', 'Matt black presentation box'], array['thank-you', 'work', 'anniversary'], 620, array[30, 26, 4], false, true, false, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/signature-thirty-1', 'Black box holding thirty square chocolates', 1), ('products/signature-thirty-2', 'Open box of gold-flecked chocolate squares', 2), ('products/signature-thirty-3', 'The Thirty Box, close view', 3)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'signature-thirty'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'signature-thirty-1', 'Standard', 'GFT-CHO-002', 239900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 17, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'chocolate-treats'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-13', 'grand-cabinet', 'GFT-CHO-003', 'Grand Chocolate Cabinet', cat.id, 'A red cabinet of bars, clusters and nut-topped slabs, for a table full of people.', array['Pistachio slabs', 'Dipped orange peel', 'Nut clusters', 'Praline bars'], array['wedding', 'work', 'housewarming'], 1300, array[34, 34, 8], true, false, true, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/grand-cabinet-1', 'Red presentation box with nut-topped chocolates in compartments', 1), ('products/grand-cabinet-2', 'Tray of milk and dark chocolates with gold foil', 2), ('products/grand-cabinet-3', 'Grand Chocolate Cabinet, close view', 3)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'grand-cabinet'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'grand-cabinet-1', 'Standard', 'GFT-CHO-003', 379900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 4, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'chocolate-treats'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-14', 'patisserie-tray', 'GFT-CHO-004', 'Petite Pâtisserie Tray', cat.id, 'A slim window tray of tiny bakes. Good for a doorstep visit or an office afternoon.', array['Mini croissants', 'Macarons', 'Shortbread', 'Fruit tartlets'], array['thank-you', 'birthday', 'housewarming'], 550, array[32, 14, 6], false, false, true, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/patisserie-tray-1', 'Slim white tray of miniature pastries on a pink napkin', 1), ('products/patisserie-tray-2', 'Petite Pâtisserie Tray, close view', 2)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'patisserie-tray'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'patisserie-tray-1', 'Standard', 'GFT-CHO-004', 139900, 119900, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 12, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'chocolate-treats'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-15', 'midnight-truffles', 'GFT-CHO-005', 'Midnight Truffle Tin', cat.id, 'Hand-rolled truffles in cocoa, coconut and hazelnut, packed in a deep teal tin.', array['Fifteen truffles', 'Reusable tin'], array['anniversary', 'thank-you'], 500, array[26, 18, 5], false, false, false, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/midnight-truffles-1', 'Teal tin of truffles with cocoa scattered around it', 1), ('products/midnight-truffles-2', 'Rows of hand-rolled truffles and chocolate squares', 2), ('products/midnight-truffles-3', 'Midnight Truffle Tin, close view', 3)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'midnight-truffles'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'midnight-truffles-1', 'Standard', 'GFT-CHO-005', 179900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 19, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'self-care'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-16', 'slow-sunday', 'GFT-SLF-001', 'Slow Sunday Set', cat.id, 'A handmade soap, a wooden brush and a cotton towel. Nothing to plug in.', array['Handmade soap', 'Ceramic soap dish', 'Wooden body brush', 'Cotton hand towel'], array['get-well', 'thank-you', 'birthday'], 1000, array[30, 24, 10], true, true, false, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/slow-sunday-1', 'Soap on a ceramic dish with a wooden brush and white towel', 1), ('products/slow-sunday-2', 'Slow Sunday Set, close view', 2)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'slow-sunday'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'slow-sunday-1', 'Standard', 'GFT-SLF-001', 229900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 15, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'self-care'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-17', 'rosemary-ritual', 'GFT-SLF-002', 'Rosemary Ritual Hamper', cat.id, 'A rosemary and linen candle with rolled towels and a brush, for a bath that takes its time.', array['Rosemary and linen candle', 'Three cotton face towels', 'Bamboo brush', 'Pumice stone'], array['get-well', 'anniversary', 'birthday'], 1800, array[34, 26, 16], false, true, true, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/rosemary-ritual-1', 'Amber candle beside rolled white towels and a brush', 1), ('products/rosemary-ritual-2', 'Candle and brush arranged with white orchids', 2), ('products/rosemary-ritual-3', 'Rosemary Ritual Hamper, close view', 3)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'rosemary-ritual'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'rosemary-ritual-1', 'Standard', 'GFT-SLF-002', 289900, 259900, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 10, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'self-care'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-18', 'bath-salts-trio', 'GFT-SLF-003', 'Bath Salts Trio', cat.id, 'Three jars of mineral bath salts, one each for the morning, the evening and the weekend.', array['Three 250 g jars', 'Wooden scoop'], array['thank-you', 'get-well'], 900, array[22, 16, 8], false, false, false, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/bath-salts-trio-1', 'Three glass jars of bath salts on marble', 1), ('products/bath-salts-trio-2', 'Wooden crate of natural bath essentials', 2), ('products/bath-salts-trio-3', 'Bath Salts Trio, close view', 3)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'bath-salts-trio'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'bath-salts-trio-1', 'Standard', 'GFT-SLF-003', 119900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 24, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'self-care'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-19', 'home-fragrance', 'GFT-SLF-004', 'Home Fragrance Collection', cat.id, 'Diffusers, candles and hand wash in one floral scent, enough for every room.', array['Two reed diffusers', 'Two candles', 'Hand wash and lotion', 'Room spray'], array['housewarming', 'wedding'], 2800, array[42, 32, 26], true, false, true, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/home-fragrance-1', 'Collection of grey floral diffusers, candles and hand wash', 1), ('products/home-fragrance-2', 'Home Fragrance Collection, close view', 2)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'home-fragrance'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'home-fragrance-1', 'Night garden', 'GFT-SLF-004-1', 449900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 3, 0, 5 from var_row
on conflict (variant_id) do nothing;

with prod as (select id from public.products where slug = 'home-fragrance'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'home-fragrance-2', 'White tea', 'GFT-SLF-004-2', 449900, null, 2, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 7, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'corporate'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-20', 'boardroom-pair', 'GFT-CRP-001', 'The Boardroom Pair', cat.id, 'Two rigid boxes, one marble and one charcoal. Give them together or to two people.', array['Leather-look desk notebook', 'Metal pen', 'Roasted coffee', 'Assorted nuts'], array['work', 'thank-you'], 2600, array[40, 22, 22], true, true, false, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/boardroom-pair-1', 'Marble and charcoal gift boxes with rose gold bows', 1), ('products/boardroom-pair-2', 'Grey box with a wide gold bow', 2), ('products/boardroom-pair-3', 'The Boardroom Pair, close view', 3)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'boardroom-pair'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'boardroom-pair-1', 'Standard', 'GFT-CRP-001', 499900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 20, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'corporate'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-21', 'welcome-bag', 'GFT-CRP-002', 'New Joiner Welcome Bag', cat.id, 'A deep brown bag with a handwritten tag, ready to be on the desk before they arrive.', array['Notebook', 'Ceramic mug', 'Filter coffee', 'Name tag'], array['work'], 800, array[24, 30, 10], false, false, true, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/welcome-bag-1', 'Row of brown gift bags with ribbon and handwritten tags', 1), ('products/welcome-bag-2', 'New Joiner Welcome Bag, close view', 2)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'welcome-bag'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'welcome-bag-1', 'Single', 'GFT-CRP-002-1', 134900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 60, 0, 5 from var_row
on conflict (variant_id) do nothing;

with prod as (select id from public.products where slug = 'welcome-bag'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'welcome-bag-2', 'Set of 10', 'GFT-CRP-002-2', 1284900, null, 2, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 6, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'corporate'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-22', 'blue-ribbon', 'GFT-CRP-003', 'Blue Ribbon Client Gift', cat.id, 'Navy wrap and a silver bow, with dry fruit and coffee inside. Suits a formal thank you.', array['Premium dry fruit', 'Filter coffee', 'Copper tumbler'], array['work', 'thank-you'], 1500, array[30, 24, 14], false, false, false, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/blue-ribbon-1', 'Navy gift box with a silver bow on a pale blue background', 1), ('products/blue-ribbon-2', 'Many navy and black boxes with blue bows', 2), ('products/blue-ribbon-3', 'Blue Ribbon Client Gift, close view', 3)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'blue-ribbon'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'blue-ribbon-1', 'Standard', 'GFT-CRP-003', 299900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 18, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'personalized'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-23', 'signature-candle', 'GFT-PRS-001', 'Signature Name Candle', cat.id, 'A poured candle in a hinged box, with a name or a date on the glass.', array['Poured soy candle', 'Hinged presentation box', 'Name or date on the glass'], array['birthday', 'wedding', 'housewarming', 'thank-you'], 700, array[14, 14, 18], false, true, true, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/signature-candle-1', 'White candle inside an open hinged gift box', 1), ('products/signature-candle-2', 'Signature Name Candle, close view', 2)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'signature-candle'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'signature-candle-1', 'Vanilla and amber', 'GFT-PRS-001-1', 169900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 16, 0, 5 from var_row
on conflict (variant_id) do nothing;

with prod as (select id from public.products where slug = 'signature-candle'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'signature-candle-2', 'Jasmine', 'GFT-PRS-001-2', 169900, null, 2, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 2, 0, 5 from var_row
on conflict (variant_id) do nothing;

with cat as (select id from public.categories where slug = 'personalized'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, featured, bestseller, is_new, active)
  select 'demo-24', 'monogram-box', 'GFT-PRS-002', 'Monogram Keepsake Box', cat.id, 'A large white box with an olive ribbon and their initials on the lid. Filled to suit them.', array['Keepsake box with initials', 'Scented candle', 'Chocolates', 'Greeting card'], array['wedding', 'anniversary', 'birthday'], 1600, array[36, 28, 14], true, false, false, true
  from cat
  on conflict (slug) do update set name = excluded.name
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/monogram-box-1', 'Large white box with an olive ribbon beside a protea', 1), ('products/monogram-box-2', 'Close view of an olive ribbon on a white box', 2), ('products/monogram-box-3', 'Monogram Keepsake Box, close view', 3)) as img(storage_path, alt, sort_order)
where not exists (select 1 from public.product_images pi where pi.product_id = prod.id and pi.storage_path = img.storage_path);

with prod as (select id from public.products where slug = 'monogram-box'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'monogram-box-1', 'Standard', 'GFT-PRS-002', 319900, null, 1, true
  from prod
  on conflict (sku) do update set name = excluded.name
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 7, 0, 5 from var_row
on conflict (variant_id) do nothing;
