-- Replace sample catalog with Wrapbloom 30-product catalogue & support Price on request (price_paise = 0) items.
-- Generated from src/data/categories.js and src/data/products.js via `node scripts/generate-seed.mjs`.

alter table public.product_variants
  drop constraint if exists product_variants_price_paise_check,
  add constraint product_variants_price_paise_check check (price_paise >= 0),
  drop constraint if exists product_variants_sale_price_paise_check,
  add constraint product_variants_sale_price_paise_check check (sale_price_paise is null or (sale_price_paise > 0 and sale_price_paise < price_paise));

create or replace function public.create_cod_order(p_user_id uuid, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_idempotency text := nullif(trim(coalesce(p_payload ->> 'idempotencyKey', '')), '');
  v_existing record;
  v_settings public.delivery_settings%rowtype;
  v_name text := trim(coalesce(p_payload #>> '{customer,name}', ''));
  v_phone text := regexp_replace(regexp_replace(coalesce(p_payload #>> '{customer,mobile}', ''), '[\s-]+', '', 'g'), '^\+91', '');
  v_email text := trim(coalesce(p_payload #>> '{customer,email}', ''));
  v_line1 text := trim(coalesce(p_payload #>> '{shippingAddress,line1}', ''));
  v_line2 text := trim(coalesce(p_payload #>> '{shippingAddress,line2}', ''));
  v_city text := trim(coalesce(p_payload #>> '{shippingAddress,city}', ''));
  v_state text := trim(coalesce(p_payload #>> '{shippingAddress,state}', ''));
  v_pin text := trim(coalesce(p_payload #>> '{shippingAddress,pinCode}', ''));
  v_instructions text := left(trim(coalesce(p_payload ->> 'instructions', '')), 300);
  v_note jsonb := p_payload -> 'giftNote';
  v_clean_note jsonb := null;
  v_items jsonb := coalesce(p_payload -> 'items', '[]'::jsonb);
  v_item jsonb;
  v_variant record;
  v_qty integer;
  v_custom text;
  v_unit_paise integer;
  v_line_paise integer;
  v_subtotal_paise integer := 0;
  v_delivery_fee_paise integer := 0;
  v_cod_fee_paise integer := 0;
  v_total_paise integer := 0;
  v_order_id uuid;
  v_order_number text;
  v_order_items jsonb := '[]'::jsonb;
begin
  if v_idempotency is not null then
    select id, order_number, status, payment_method, payment_status, subtotal_paise, delivery_fee_paise, cod_fee_paise, total_paise, created_at
    into v_existing
    from public.orders
    where idempotency_key = v_idempotency;

    if found then
      return jsonb_build_object(
        'created', false,
        'id', v_existing.id,
        'orderNumber', v_existing.order_number,
        'status', v_existing.status,
        'paymentMethod', v_existing.payment_method,
        'paymentStatus', v_existing.payment_status,
        'subtotalPaise', v_existing.subtotal_paise,
        'deliveryFeePaise', v_existing.delivery_fee_paise,
        'codFeePaise', v_existing.cod_fee_paise,
        'totalPaise', v_existing.total_paise,
        'createdAt', v_existing.created_at
      );
    end if;
  end if;

  if char_length(v_name) < 2 then
    raise exception 'Enter a valid full name';
  end if;
  if v_phone !~ '^[6-9][0-9]{9}$' then
    raise exception 'Enter a valid 10-digit Indian mobile number';
  end if;
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then
    raise exception 'Enter a valid email address';
  end if;
  if char_length(v_line1) < 8 or char_length(v_city) < 2 then
    raise exception 'Enter a complete delivery address and city';
  end if;
  if v_pin !~ '^[1-9][0-9]{5}$' then
    raise exception 'Enter a valid 6-digit PIN code';
  end if;
  if jsonb_typeof(v_items) <> 'array' or jsonb_array_length(v_items) = 0 then
    raise exception 'Your cart is empty';
  end if;

  select * into v_settings from public.delivery_settings where id = 1;
  if not found then
    raise exception 'Delivery settings are missing';
  end if;

  if not (v_state = any (v_settings.allowed_states)) or not (left(v_pin, 2) = any (v_settings.allowed_pin_prefixes)) then
    raise exception 'We currently deliver only within Karnataka and Tamil Nadu (PIN codes starting with %)', array_to_string(v_settings.allowed_pin_prefixes, ', ');
  end if;

  if not v_settings.cod_enabled then
    raise exception 'Cash on delivery is currently disabled';
  end if;
  if not (left(v_pin, 2) = any (v_settings.cod_allowed_pin_prefixes)) then
    raise exception 'Cash on delivery is not available for PIN code %', v_pin;
  end if;

  if v_note is not null and jsonb_typeof(v_note) = 'object' then
    if coalesce(trim(v_note ->> 'to'), '') <> '' or coalesce(trim(v_note ->> 'from'), '') <> '' or coalesce(trim(v_note ->> 'message'), '') <> '' then
      v_clean_note := jsonb_build_object(
        'to', left(trim(coalesce(v_note ->> 'to', '')), 40),
        'from', left(trim(coalesce(v_note ->> 'from', '')), 40),
        'message', left(trim(coalesce(v_note ->> 'message', '')), 220)
      );
    end if;
  end if;

  for v_item in
    select value as item
    from jsonb_array_elements(v_items)
    order by value ->> 'variantId', coalesce(value ->> 'personalization', '')
  loop
    v_qty := coalesce((v_item ->> 'qty')::integer, 0);
    if v_qty < 1 or v_qty > 10 then
      raise exception 'Each item quantity must be between 1 and 10';
    end if;

    select
      pv.id as variant_id,
      pv.product_id,
      pv.name as variant_name,
      pv.sku as variant_sku,
      pv.price_paise,
      pv.sale_price_paise,
      pv.active as variant_active,
      p.name as product_name,
      p.active as product_active,
      p.personalization_label,
      p.personalization_max_length,
      inv.quantity,
      inv.reserved_quantity
    into v_variant
    from public.product_variants pv
    join public.products p on p.id = pv.product_id
    join public.inventory inv on inv.variant_id = pv.id
    where pv.id = (v_item ->> 'variantId')::uuid
      and pv.product_id = (v_item ->> 'productId')::uuid
    for update of inv;

    if not found or not v_variant.product_active or not v_variant.variant_active then
      raise exception 'One of the items in your cart is no longer available';
    end if;

    if (v_variant.quantity - v_variant.reserved_quantity) < v_qty then
      raise exception 'Not enough stock left for %', v_variant.product_name;
    end if;

    v_custom := trim(coalesce(v_item ->> 'personalization', ''));
    if v_variant.personalization_label is not null then
      if v_custom = '' then
        raise exception 'Enter "%" for %', v_variant.personalization_label, v_variant.product_name;
      end if;
      v_custom := left(v_custom, coalesce(v_variant.personalization_max_length, 80));
    else
      v_custom := '';
    end if;

    v_unit_paise := coalesce(v_variant.sale_price_paise, v_variant.price_paise);
    if v_unit_paise <= 0 then
      raise exception '% requires a custom price quote via WhatsApp before ordering', v_variant.product_name;
    end if;
    v_line_paise := v_unit_paise * v_qty;
    v_subtotal_paise := v_subtotal_paise + v_line_paise;

    v_order_items := v_order_items || jsonb_build_array(jsonb_build_object(
      'product_id', v_variant.product_id,
      'variant_id', v_variant.variant_id,
      'product_name', v_variant.product_name,
      'variant_name', v_variant.variant_name,
      'sku', v_variant.variant_sku,
      'personalization', v_custom,
      'unit_price_paise', v_unit_paise,
      'quantity', v_qty,
      'line_total_paise', v_line_paise
    ));
  end loop;

  if v_settings.free_shipping_threshold_paise is not null and v_subtotal_paise >= v_settings.free_shipping_threshold_paise then
    v_delivery_fee_paise := 0;
  else
    v_delivery_fee_paise := v_settings.standard_shipping_paise;
  end if;

  v_cod_fee_paise := v_settings.cod_fee_paise;
  v_total_paise := v_subtotal_paise + v_delivery_fee_paise + v_cod_fee_paise;
  v_order_number := 'WB-' || nextval('public.order_number_seq')::text;

  insert into public.orders (
    order_number,
    user_id,
    idempotency_key,
    status,
    payment_method,
    payment_status,
    customer_name,
    customer_phone,
    customer_email,
    shipping_address,
    gift_note,
    delivery_instructions,
    subtotal_paise,
    discount_paise,
    delivery_fee_paise,
    cod_fee_paise,
    total_paise
  )
  values (
    v_order_number,
    p_user_id,
    v_idempotency,
    'pending',
    'cod',
    'unpaid',
    v_name,
    v_phone,
    v_email,
    jsonb_build_object(
      'recipient_name', v_name,
      'phone', v_phone,
      'line1', v_line1,
      'line2', v_line2,
      'city', v_city,
      'state', v_state,
      'pin_code', v_pin
    ),
    v_clean_note,
    v_instructions,
    v_subtotal_paise,
    0,
    v_delivery_fee_paise,
    v_cod_fee_paise,
    v_total_paise
  )
  returning id into v_order_id;

  insert into public.order_items (
    order_id, product_id, variant_id, product_name, variant_name, sku, personalization, unit_price_paise, quantity, line_total_paise
  )
  select
    v_order_id,
    (x ->> 'product_id')::uuid,
    (x ->> 'variant_id')::uuid,
    x ->> 'product_name',
    x ->> 'variant_name',
    x ->> 'sku',
    coalesce(x ->> 'personalization', ''),
    (x ->> 'unit_price_paise')::integer,
    (x ->> 'quantity')::integer,
    (x ->> 'line_total_paise')::integer
  from jsonb_array_elements(v_order_items) x;

  update public.inventory inv
  set reserved_quantity = inv.reserved_quantity + (x ->> 'quantity')::integer
  from jsonb_array_elements(v_order_items) x
  where inv.variant_id = (x ->> 'variant_id')::uuid;

  insert into public.payments (
    order_id, provider, method, status, amount_paise, currency
  )
  values (
    v_order_id, 'cod', 'cod', 'cod_pending', v_total_paise, 'INR'
  );

  if p_user_id is not null then
    delete from public.cart_items ci
    using public.carts c
    where ci.cart_id = c.id and c.user_id = p_user_id;

    update public.carts
    set note_to = '', note_from = '', note_message = ''
    where user_id = p_user_id;
  end if;

  return jsonb_build_object(
    'created', true,
    'id', v_order_id,
    'orderNumber', v_order_number,
    'status', 'pending',
    'paymentMethod', 'cod',
    'paymentStatus', 'unpaid',
    'subtotalPaise', v_subtotal_paise,
    'deliveryFeePaise', v_delivery_fee_paise,
    'codFeePaise', v_cod_fee_paise,
    'totalPaise', v_total_paise,
    'items', v_order_items,
    'createdAt', now()
  );
end;
$$;

-- Clear previous sample catalogue safely (historical order_items keep immutable snapshots via on delete set null).
delete from public.products;
delete from public.categories;

insert into public.categories (slug, name, description, image, alt, sort_order, active)
values ('pichwai-festive', 'Pichwai & Festive', 'Pichwai trays, storage jars, pooja stands and glazed diyas crafted for festive hosting and return gifts.', 'cat-pichwai-festive', 'Pichwai lotus painted decorative tray and matching round gift tin boxes', 1, true)
on conflict (slug) do update set name = excluded.name, description = excluded.description, image = excluded.image, alt = excluded.alt, sort_order = excluded.sort_order, active = excluded.active;

insert into public.categories (slug, name, description, image, alt, sort_order, active)
values ('tin-boxes', 'Tin Boxes & Jars', 'Airtight floral tins, round keepsake boxes and printed metal caddies for dry fruits, sweets and favours.', 'cat-tin-boxes', 'Botanical printed cylindrical gift tin with matte gold lid', 2, true)
on conflict (slug) do update set name = excluded.name, description = excluded.description, image = excluded.image, alt = excluded.alt, sort_order = excluded.sort_order, active = excluded.active;

insert into public.categories (slug, name, description, image, alt, sort_order, active)
values ('gift-hampers', 'Gift Boxes & Hampers', 'Ready-to-gift MDF jar hampers, Zerman silver trays and rigid keepsake boxes for celebrations.', 'cat-gift-hampers', 'Handcrafted two-jar wooden MDF gift box with brass lids filled with dry fruits', 3, true)
on conflict (slug) do update set name = excluded.name, description = excluded.description, image = excluded.image, alt = excluded.alt, sort_order = excluded.sort_order, active = excluded.active;

insert into public.categories (slug, name, description, image, alt, sort_order, active)
values ('personalized', 'Customized Gifts', 'Bespoke gifts, custom chocolate wrappers and artistic fridge magnets tailored to your occasion.', 'cat-personalized', 'Assorted pastel pink and gold personalized return gift boxes with organza bows', 4, true)
on conflict (slug) do update set name = excluded.name, description = excluded.description, image = excluded.image, alt = excluded.alt, sort_order = excluded.sort_order, active = excluded.active;

insert into public.categories (slug, name, description, image, alt, sort_order, active)
values ('wedding-favors', 'Potli & Return Favors', 'Festive potli bags, velvet bangle boxes and celebratory return favours for weddings and showers.', 'cat-wedding-favors', 'Stacked blush pink and champagne gold ribboned keepsake boxes', 5, true)
on conflict (slug) do update set name = excluded.name, description = excluded.description, image = excluded.image, alt = excluded.alt, sort_order = excluded.sort_order, active = excluded.active;

insert into public.categories (slug, name, description, image, alt, sort_order, active)
values ('kids-gifts', 'Kids & Wooden Toys', 'Handcrafted Channapatna wooden toys and cheerful kids bags for birthdays and school favours.', 'cat-kids-gifts', 'Colorful lacquered Channapatna wooden stacking rings, dolls and tops', 6, true)
on conflict (slug) do update set name = excluded.name, description = excluded.description, image = excluded.image, alt = excluded.alt, sort_order = excluded.sort_order, active = excluded.active;

with cat as (select id from public.categories where slug = 'personalized'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-01', 'customized-festive-gifts', 'WB-CUS-001', 'Customized Gifts — Festive Collection', cat.id, 'Bespoke festive hampers tailored to your theme, colour palette and budget for housewarmings, weddings and corporate events.', array['Custom-selected jars, tins or treats', 'Matching ribbon wrap and personalized gift tag'], array['wedding', 'housewarming', 'work', 'thank-you'], null, array[0, 0, 0], null, null, true, false, true, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/custom-festive-gifts-1', 'Woven festive gift hamper wrapped in blush-gold ribbon with brass diya and dry fruit jars', 1), ('products/custom-occasion-gifts-1', 'Pastel pink and gold personalized return gift boxes', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'customized-festive-gifts'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'customized-festive-gifts-1', 'Custom quote', 'WB-CUS-001', 0, null, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 20, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'pichwai-festive'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-02', 'pichwai-tray-tin-combo', 'WB-PIC-001', 'Pichwai Tray and Tin Box Combo', cat.id, 'Traditional Pichwai-inspired tray paired with matching floral tin containers, ideal for festive gifting, pooja and return favours.', array['1 Pichwai-printed decorative tray', 'Matching airtight floral tin jars'], array['wedding', 'housewarming', 'thank-you'], null, array[0, 0, 0], null, null, true, true, true, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/pichwai-tray-tin-combo-1', 'Ornate Indian Pichwai lotus and cow motif decorative metal tray with two matching round tins', 1), ('products/pichwai-art-wooden-tray-1', 'Pichwai tray lotus artwork detail', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'pichwai-tray-tin-combo'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'pichwai-tray-tin-combo-1', 'Standard combo', 'WB-PIC-001', 0, null, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 15, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'pichwai-festive'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-03', 'wooden-pooja-stand', 'WB-PIC-002', 'Wooden Pooja Stand', cat.id, 'Elegant and traditional handcrafted carved wooden pooja stand with brass bell detailing, crafted for daily prayer spaces and housewarmings.', array['Carved wooden mandir frame with step shelves', 'Hanging brass bells and pull-out utility drawer'], array['housewarming', 'wedding', 'thank-you'], null, array[0, 0, 0], null, null, true, false, false, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/wooden-pooja-stand-1', 'Handcrafted carved rosewood Indian wooden pooja mandir stand with brass bells', 1), ('products/pichwai-wooden-tray-set-1', 'Traditional festive wooden pooja decor pairing', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'wooden-pooja-stand'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'wooden-pooja-stand-1', 'Standard', 'WB-PIC-002', 0, null, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 12, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'personalized'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-04', 'customized-occasion-gifts', 'WB-CUS-002', 'Customized Gifts — Occasion Hampers', cat.id, 'Gifts for birthdays, weddings, baby showers, anniversaries and festive celebrations, custom packed with ribbon and gift tags.', array['Assorted return-gift boxes', 'Custom satin ribbon wrap and printed tag'], array['birthday', 'wedding', 'anniversary', 'thank-you'], null, array[0, 0, 0], 'Name or event text on tag', 32, true, false, true, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/custom-occasion-gifts-1', 'Pastel pink, champagne gold and ivory customized occasion gift boxes with organza bows', 1), ('products/custom-festive-gifts-1', 'Customized festive gift basket presentation', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'customized-occasion-gifts'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'customized-occasion-gifts-1', 'Custom quote', 'WB-CUS-002', 0, null, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 25, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'kids-gifts'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-05', 'kids-design-bags', 'WB-KID-001', 'Kids Design Bags', cat.id, 'Playful kids themed return-gift bags and pouches in assorted prints for birthday parties, school events and celebrations.', array['Sturdy kids carry bag with matching gift tag'], array['birthday', 'thank-you'], null, array[0, 0, 0], null, null, false, false, true, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/welcome-bag-1', 'Printed party gift bags tied with ribbons and gift tags', 1), ('products/channapatna-toys-1', 'Kids party wooden toy and bag pairing', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'kids-design-bags'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'kids-design-bags-1', 'Standard', 'WB-KID-001', 0, null, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 20, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'kids-gifts'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-06', 'channapatna-wooden-toys', 'WB-KID-002', 'Channapatna Wooden Toys', cat.id, 'Traditional handmade, eco-friendly Karnataka lacquered Channapatna wooden toys finished with child-safe natural dyes.', array['Assorted wooden stacking rings, tops and rattles'], array['birthday', 'thank-you'], null, array[0, 0, 0], null, null, true, false, true, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/channapatna-toys-1', 'Handcrafted colorful glossy lacquered Channapatna wooden stacking rings, spinning tops and dolls', 1), ('products/welcome-bag-1', 'Kids party return gift packaging', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'channapatna-wooden-toys'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'channapatna-wooden-toys-1', 'Standard set', 'WB-KID-002', 0, null, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 18, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'wedding-favors'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-07', 'potli-bags', 'WB-FAV-001', 'Potli Bags', cat.id, 'Traditional and trendy brocade Potli drawstring pouches finished with pearl tassels — ideal for wedding favours and festive return gifting.', array['1 embroidered fabric Potli drawstring pouch'], array['wedding', 'anniversary', 'thank-you'], 60, array[18, 15, 2], null, null, true, true, false, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/satin-keepsake-1', 'Soft pink satin ribbon keepsake pouch and gift packaging', 1), ('products/custom-occasion-gifts-1', 'Pastel pink return favor styling', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'potli-bags'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'potli-bags-1', 'Standard', 'WB-FAV-001', 6600, 5500, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 50, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'personalized'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-08', 'custom-chocolate-wrappers', 'WB-CUS-003', 'Custom Chocolate Wrappers', cat.id, 'Fully customised printed chocolate wrappers designed with your names, dates or photos for birthdays, weddings and announcements.', array['Custom-printed glossy gift chocolate wrapper'], array['birthday', 'wedding', 'anniversary', 'work'], 50, array[14, 7, 1], 'Name or event message on wrapper', 36, false, true, false, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/chocolatier-selection-1', 'Assorted artisanal filled gift chocolates arranged neatly', 1), ('products/custom-occasion-gifts-1', 'Personalized party favour presentation', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'custom-chocolate-wrappers'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'custom-chocolate-wrappers-1', 'Per bar wrapper', 'WB-CUS-003', 5000, 3000, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 100, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'personalized'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-09', 'premium-fridge-magnets', 'WB-CUS-004', 'Premium Fridge Magnets', cat.id, 'Artistic botanical and decorative souvenir fridge magnets; live custom fridge magnet stalls are also available for event bookings.', array['1 high-gloss backed decorative fridge magnet'], array['wedding', 'birthday', 'work', 'thank-you'], 45, array[8, 8, 1], null, null, true, true, true, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/premium-fridge-magnets-1', 'Glossy floral and botanical ceramic and acrylic fridge magnets displayed on white board', 1), ('products/customize-fridge-magnet-1', 'Close view of botanical souvenir magnets', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'premium-fridge-magnets'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'premium-fridge-magnets-1', 'Standard', 'WB-CUS-004', 12000, 9900, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 40, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'personalized'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-10', 'customize-fridge-magnet', 'WB-CUS-005', 'Customize Fridge Magnet', cat.id, 'Personalised photo and monogram fridge magnets custom-made as memorable keepsakes for weddings, birthdays and corporate gatherings.', array['1 custom-printed magnetic keepsake tile'], array['birthday', 'wedding', 'anniversary', 'thank-you'], 40, array[8, 8, 1], 'Initials or event date', 28, false, false, true, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/customize-fridge-magnet-1', 'Close view of custom pastel floral decorative fridge magnets', 1), ('products/premium-fridge-magnets-1', 'Collection of artistic gift fridge magnets', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'customize-fridge-magnet'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'customize-fridge-magnet-1', 'Custom single', 'WB-CUS-005', 9900, 8800, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 45, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'pichwai-festive'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-11', 'ceramic-diyas', 'WB-PIC-003', 'Ceramic Diya''s', cat.id, 'Hand-glazed scalloped ceramic diyas with delicate gold rim detailing for festive corners, pooja rooms and return gift boxes. DM for pricing.', array['Handcrafted glazed ceramic oil lamp with cotton wick'], array['housewarming', 'wedding', 'thank-you'], null, array[0, 0, 0], null, null, false, false, true, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/ceramic-diyas-1', 'Five hand-glazed pastel and terracotta scalloped ceramic diyas with gold rims on marble', 1), ('products/custom-festive-gifts-1', 'Festive diya gift basket pairing', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'ceramic-diyas'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'ceramic-diyas-1', 'Custom quote', 'WB-PIC-003', 0, null, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 30, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'gift-hampers'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-12', 'hamper-boxes', 'WB-HMP-001', 'Hamper Box''s', cat.id, 'Rigid blush pink and champagne gold luxury presentation hamper boxes with satin ribbon closures, built to elevate every gift curation.', array['1 rigid ribbon-tie gift presentation box'], array['birthday', 'anniversary', 'wedding', 'work'], 280, array[24, 18, 9], null, null, true, true, false, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/hamper-boxes-1', 'Stacked blush pink and champagne gold luxury hamper boxes tied with satin ribbon bows', 1), ('products/custom-occasion-gifts-1', 'Ribboned gift boxes ready for delivery', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'hamper-boxes'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'hamper-boxes-1', 'Standard', 'WB-HMP-001', 12000, 9900, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 35, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'tin-boxes'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-13', 'designed-tin', 'WB-TIN-001', 'Designed Tin', cat.id, 'Decorative cylindrical gift tin printed with fine botanical florals and topped with a snug matte gold lid.', array['1 reusable printed cylindrical gift tin'], array['birthday', 'thank-you', 'housewarming', 'work'], 180, array[10, 10, 13], null, null, true, false, false, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/designed-tin-1', 'Cylindrical wildflower printed gift tin box with matte gold lid on cream marble', 1), ('products/airtight-tin-boxes-1', 'Botanical tin artwork detail', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'designed-tin'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'designed-tin-1', 'Standard', 'WB-TIN-001', 12000, 10000, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 40, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'tin-boxes'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-14', 'printed-tin-box', 'WB-TIN-002', 'Printed Tin Box', cat.id, 'Compact festive printed metal tin box ideal for dry fruits, chocolates and bulk event return favours. Price may vary per MOQ.', array['1 festive artwork printed metal tin'], array['wedding', 'thank-you', 'birthday', 'housewarming'], 80, array[8, 8, 5], null, null, false, false, false, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/printed-tin-box-1', 'Pair of compact festive lotus-printed metal round gift tin boxes', 1), ('products/pichwai-tray-tin-combo-1', 'Tin boxes styled alongside matching Pichwai tray', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'printed-tin-box'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'printed-tin-box-1', 'Standard', 'WB-TIN-002', 4000, 3000, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 60, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'tin-boxes'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-15', 'round-box', 'WB-TIN-003', 'Round Box', cat.id, 'Compact round gift keepsake box suited for sweets, chocolates, accessories and party favours. Assorted prints and designs available.', array['1 compact round keepsake box with lid'], array['birthday', 'wedding', 'thank-you'], 75, array[9, 9, 5], null, null, false, false, false, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/bloom-box-1', 'Pastel keepsake gift box opened cleanly on light background', 1), ('products/printed-tin-box-1', 'Round keepsake gift containers', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'round-box'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'round-box-1', 'Standard', 'WB-TIN-003', 4000, 3000, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 60, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'gift-hampers'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-16', 'two-jar-mdf-box', 'WB-HMP-002', '2 Jar MDF Box', cat.id, 'Laser-cut wooden MDF keepsake box fitted with two fluted brass-lid jars — crafted for festive dry fruit gifting. Pricing may vary by design.', array['1 carved wooden MDF gift box', '2 fluted glass jars with gold brass lids'], array['wedding', 'anniversary', 'housewarming', 'work'], 480, array[22, 14, 10], null, null, true, true, true, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/two-jar-mdf-box-1', 'Laser-cut wooden MDF gift box with two fluted glass dry-fruit jars and gold lids', 1), ('products/single-zari-mdf-box-1', 'Fluted brass-lid jar detail inside wooden MDF frame', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'two-jar-mdf-box'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'two-jar-mdf-box-1', 'Standard', 'WB-HMP-002', 24000, 23000, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 24, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'tin-boxes'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-17', 'square-printed-tin-box', 'WB-TIN-004', 'Square Printed Tin Box', cat.id, 'Compact square printed metal tin box (65 mm × 65 mm × 100 mm) suited for dry fruits, candies, tea and celebratory favours.', array['1 square printed metal tin box (65 × 65 × 100 mm)'], array['wedding', 'birthday', 'thank-you'], 70, array[7, 7, 10], null, null, false, false, false, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/confetti-box-1', 'Compact square festive gift tin box presented on marble', 1), ('products/designed-tin-1', 'Floral printed metal tin finish', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'square-printed-tin-box'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'square-printed-tin-box-1', '65 x 65 x 100 mm', 'WB-TIN-004', 4000, 3000, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 55, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'tin-boxes'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-18', 'round-printed-tin-jar', 'WB-TIN-005', 'Round Printed Tin Jar', cat.id, 'Round printed festive metal storage jar with matching gold lid — charming as wedding return gifts and dry fruit hampers.', array['1 round printed tin jar with fitted gold lid'], array['wedding', 'housewarming', 'thank-you'], 110, array[9, 9, 10], null, null, false, false, false, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/round-printed-tin-jar-1', 'Round floral Pichwai printed metal tin storage jar with antique gold knob', 1), ('products/pichwai-storage-jars-1', 'Set view of Pichwai round printed tin jars', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'round-printed-tin-jar'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'round-printed-tin-jar-1', 'Standard', 'WB-TIN-005', 6000, 5000, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 45, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'pichwai-festive'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-19', 'pichwai-art-wooden-tray', 'WB-PIC-004', 'Pichwai Art Wooden Tray', cat.id, 'Handcrafted wooden serving and hamper tray finished with traditional Pichwai lotus pond artwork for pooja and festive gifting.', array['1 Pichwai artwork wooden serving tray'], array['housewarming', 'wedding', 'anniversary'], 350, array[28, 20, 4], null, null, false, false, true, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/pichwai-art-wooden-tray-1', 'Wooden serving tray painted with traditional Pichwai lotus pond floral artwork', 1), ('products/pichwai-wooden-tray-set-1', 'Nested Pichwai wooden trays showcase', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'pichwai-art-wooden-tray'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'pichwai-art-wooden-tray-1', 'Standard', 'WB-PIC-004', 17000, 15000, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 22, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'gift-hampers'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-20', 'german-silver-tray', 'WB-HMP-003', 'Zerman Silver Tray', cat.id, 'Decorative silver-finish presentation serving tray crafted for pooja offerings, engagement thalis and festive return gifting.', array['1 embossed Zerman silver-finish decorative tray'], array['wedding', 'anniversary', 'housewarming'], 320, array[26, 18, 3], null, null, false, false, false, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/boardroom-pair-1', 'Metallic accented luxury presentation gift boxes on dark background', 1), ('products/hamper-boxes-1', 'Blush pink and champagne rigid gift boxes', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'german-silver-tray'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'german-silver-tray-1', 'Standard', 'WB-HMP-003', 20000, 18000, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 18, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'gift-hampers'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-21', 'two-jar-gift-hamper', 'WB-HMP-004', '2 Jar Gift Hamper', cat.id, 'Floral rigid keepsake hamper box cradling two brass-topped faceted glass jars nestled in shredded ivory tissue for festive gifting.', array['1 floral rigid gift box', '2 faceted glass jars with gold brass lids'], array['birthday', 'anniversary', 'wedding', 'thank-you', 'work'], 420, array[22, 16, 9], null, null, true, true, true, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/two-jar-gift-hamper-1', 'Floral keepsake box holding two fluted glass dry-fruit jars nestled in ivory paper', 1), ('products/elegant-2-jar-hamper-1', 'Two gold-lidded crystal glass jars close-up inside gift box', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'two-jar-gift-hamper'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'two-jar-gift-hamper-1', 'Standard', 'WB-HMP-004', 12000, 9900, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 30, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'tin-boxes'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-22', 'printed-rectangular-tin-box', 'WB-TIN-006', 'Printed Rectangular Tin Box', cat.id, 'Slim printed rectangular metal gift tin (4 × 5 × 1.5 inch), neat for sweets, dry fruits, stationery and celebratory hampers.', array['1 rectangular printed metal tin box (4 × 5 × 1.5 inch)'], array['birthday', 'wedding', 'work', 'thank-you'], 95, array[13, 10, 4], null, null, false, false, false, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/midnight-truffles-1', 'Botanical printed rectangular presentation gift tin', 1), ('products/printed-tin-box-1', 'Compact festive metal tin containers', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'printed-rectangular-tin-box'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'printed-rectangular-tin-box-1', '4 x 5 x 1.5 inch', 'WB-TIN-006', 5000, 4000, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 50, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'gift-hampers'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-23', 'exquisite-gift-box', 'WB-HMP-005', 'Exquisite Gift Box', cat.id, 'Luxury decorative keepsake gift box with rich blush and ribbon finish, tailored for memorable return gifts, weddings and milestones.', array['1 luxury decorative keepsake presentation box'], array['wedding', 'anniversary', 'birthday', 'work'], 340, array[24, 24, 10], null, null, true, false, false, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/rose-garden-1', 'Nested pastel blush gift boxes trimmed with ribbons on clean ivory surface', 1), ('products/hamper-boxes-1', 'Blush pink and champagne rigid gift boxes', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'exquisite-gift-box'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'exquisite-gift-box-1', 'Standard', 'WB-HMP-005', 22000, 20000, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 20, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'pichwai-festive'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-24', 'single-zari-light-tin-jar-mdf-box', 'WB-PIC-005', 'Single Zari Light Tin Jar MDF Box', cat.id, 'Elegant Single Zari Light Tin Jar MDF Gift Box crafted with festive gold zari framing, suited for Diwali, wedding and corporate gifts.', array['1 zari-accented MDF presentation frame', '1 brass-lid decorative jar'], array['wedding', 'housewarming', 'work'], null, array[0, 0, 0], null, null, false, false, true, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/single-zari-mdf-box-1', 'Decorative carved MDF wooden gift box holding an ornate fluted brass-lid tin jar', 1), ('products/two-jar-mdf-box-1', 'Carved wooden MDF jar box detail', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'single-zari-light-tin-jar-mdf-box'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'single-zari-light-tin-jar-mdf-box-1', 'Custom quote', 'WB-PIC-005', 0, null, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 16, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'tin-boxes'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-25', 'premium-decorative-airtight-tin-boxes', 'WB-TIN-007', 'Premium Decorative Airtight Tin Boxes', cat.id, 'Stylish airtight decorative tin containers printed in timeless floral motifs — keeps sweets, coffee and dry fruits fresh.', array['1 airtight botanical printed decorative tin'], array['housewarming', 'birthday', 'thank-you', 'wedding'], 130, array[10, 10, 11], null, null, false, false, false, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/airtight-tin-boxes-1', 'Botanical wildflower print airtight metal storage tin box', 1), ('products/designed-tin-1', 'Full silhouette of floral gold-lid airtight tin', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'premium-decorative-airtight-tin-boxes'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'premium-decorative-airtight-tin-boxes-1', 'Standard', 'WB-TIN-007', 6000, 5000, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 48, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'pichwai-festive'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-26', 'traditional-designer-pichwai-storage-jars', 'WB-PIC-006', 'Traditional Designer Pichwai Storage Jars', cat.id, 'Compact Pichwai lotus-artwork storage jars topped with sculpted brass knobs — made for return gifts, dry fruits and festive hampers.', array['1 Pichwai-printed festive storage jar with brass knob lid'], array['wedding', 'housewarming', 'thank-you'], 120, array[9, 9, 11], null, null, true, true, true, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/pichwai-storage-jars-1', 'Three Pichwai lotus-painted metal festive storage jars with brass lids and knobs', 1), ('products/round-printed-tin-jar-1', 'Close view of floral Pichwai jar lid and painted motif', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'traditional-designer-pichwai-storage-jars'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'traditional-designer-pichwai-storage-jars-1', 'Per jar', 'WB-PIC-006', 5000, 4000, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 50, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'pichwai-festive'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-27', 'traditional-pichwai-designer-wooden-tray-set', 'WB-PIC-007', 'Traditional Pichwai Designer Wooden Tray Set', cat.id, 'Richly finished wooden designer trays featuring delicate pink Pichwai lotus illustrations — ideal for pooja, hampers and home hosting.', array['Traditional Pichwai lotus wooden designer tray'], array['housewarming', 'wedding', 'anniversary'], 390, array[30, 22, 4], null, null, false, false, true, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/pichwai-wooden-tray-set-1', 'Nested set of wooden trays painted with traditional pink Pichwai lotus floral motifs', 1), ('products/pichwai-art-wooden-tray-1', 'Lotus pond illustration on wooden Pichwai tray', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'traditional-pichwai-designer-wooden-tray-set'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'traditional-pichwai-designer-wooden-tray-set-1', 'Standard', 'WB-PIC-007', 17000, 15000, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 20, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'gift-hampers'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-28', 'elegant-2-jar-gift-hamper', 'WB-HMP-006', 'Elegant 2 Jar Gift Hamper', cat.id, 'Graceful traditional two-jar hamper packed neatly in a floral presentation box — thoughtful for Diwali, family visits and client gifts.', array['1 floral keepsake box', '2 decorative dry fruit jars with brass lids'], array['wedding', 'anniversary', 'work', 'thank-you'], 400, array[22, 16, 9], null, null, false, true, false, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/elegant-2-jar-hamper-1', 'Two ornate faceted glass dry-fruit jars presented inside a floral box', 1), ('products/two-jar-gift-hamper-1', 'Full floral hamper box with lids open', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'elegant-2-jar-gift-hamper'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'elegant-2-jar-gift-hamper-1', 'Standard', 'WB-HMP-006', 12000, 9900, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 28, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'pichwai-festive'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-29', 'pichwai-oval-tray-with-2-jars-set', 'WB-PIC-008', 'Pichwai Oval Tray with 2 Jars Set', cat.id, 'Coordinated Pichwai lotus decorative tray accompanied by two matching airtight gift jars — a complete centerpiece hamper set.', array['1 Pichwai-printed decorative tray', '2 matching Pichwai airtight gift jars'], array['wedding', 'housewarming', 'anniversary', 'work'], 540, array[30, 22, 11], null, null, true, true, true, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/pichwai-oval-tray-2-jars-1', 'Traditional Pichwai floral metal serving tray paired with two matching airtight tins', 1), ('products/pichwai-storage-jars-1', 'Matching Pichwai lotus dry-fruit jars', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'pichwai-oval-tray-with-2-jars-set'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'pichwai-oval-tray-with-2-jars-set-1', 'Complete set', 'WB-PIC-008', 30000, 26000, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 18, 0, 5 from var_row;

with cat as (select id from public.categories where slug = 'wedding-favors'),
prod as (
  insert into public.products (legacy_id, slug, sku, name, category_id, description, inside, occasions, weight_grams, dimensions_cm, personalization_label, personalization_max_length, featured, bestseller, is_new, active)
  select 'wb-30', 'bangle-box', 'WB-FAV-002', 'Bangle Box', cat.id, 'Traditional cushioned jewelry and bangle keepsake organizer box designed for wedding trousseau packing, haldi and return favours.', array['1 compact cushioned bangle organizer box'], array['wedding', 'anniversary', 'birthday'], 160, array[20, 10, 8], null, null, false, false, true, true
  from cat
  returning id
)
insert into public.product_images (product_id, storage_path, alt, sort_order)
select prod.id, img.storage_path, img.alt, img.sort_order
from prod, (values ('products/monogram-box-1', 'Pastel keepsake jewelry and bangle organizer box on clean ivory surface', 1), ('products/satin-keepsake-1', 'Ribboned gift box presentation', 2)) as img(storage_path, alt, sort_order);

with prod as (select id from public.products where slug = 'bangle-box'),
var_row as (
  insert into public.product_variants (product_id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active)
  select prod.id, 'bangle-box-1', 'Standard', 'WB-FAV-002', 6500, null, 1, true
  from prod
  returning id
)
insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select var_row.id, 35, 0, 5 from var_row;

update public.delivery_settings
set promo_offer = '{"enabled":true,"theme":"pearl","autoPlayMs":5000,"badge":"Festive Edit","title":"Pichwai Trays & Jar Sets","description":"Traditional Pichwai trays, airtight tins & dry-fruit jar sets starting from ₹30.","highlight":"Cash on Delivery · Bellari dispatch","image":"products/pichwai-oval-tray-2-jars-1","ctaLabel":"Shop Pichwai","ctaPath":"/category/pichwai-festive","slides":[{"id":"slide-1","badge":"Festive Edit","title":"Pichwai Trays & Jar Sets","description":"Traditional Pichwai trays, airtight tins & dry-fruit jar sets starting from ₹30.","highlight":"Cash on Delivery · Bellari dispatch","image":"products/pichwai-oval-tray-2-jars-1","ctaLabel":"Shop Pichwai","ctaPath":"/category/pichwai-festive"},{"id":"slide-2","badge":"Starting ₹99","title":"2 Jar MDF & Floral Hampers","description":"Hand-crafted MDF jar hampers and ribboned blush boxes ready for celebrations.","highlight":"Bulk & return gift MOQs available","image":"products/two-jar-mdf-box-1","ctaLabel":"Explore hampers","ctaPath":"/category/gift-hampers"},{"id":"slide-3","badge":"Curated With Love","title":"Printed Tins, Potlis & Custom Favors","description":"Custom wrappers, magnets and airtight printed tins tailored to your celebration.","highlight":"DM on WhatsApp for custom quotes","image":"products/designed-tin-1","ctaLabel":"Shop tin boxes","ctaPath":"/category/tin-boxes"}]}'::jsonb
where id = 1;
