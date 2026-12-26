-- Phase 7: Contact form, Newsletter subscribers, and Product personalization.

-- ---------------------------------------------------------------------------
-- 1. Contact messages & Newsletter subscribers
-- ---------------------------------------------------------------------------

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 120),
  email text not null check (char_length(trim(email)) <= 254),
  message text not null check (char_length(trim(message)) between 10 and 2000),
  ip_hash text,
  created_at timestamptz not null default now()
);

create index if not exists contact_messages_created_idx on public.contact_messages(created_at desc);
create index if not exists contact_messages_email_created_idx on public.contact_messages(lower(email), created_at desc);

alter table public.contact_messages enable row level security;

drop policy if exists "Admins read contact messages" on public.contact_messages;
create policy "Admins read contact messages"
  on public.contact_messages for select
  using (public.is_admin());

drop policy if exists "Admins delete contact messages" on public.contact_messages;
create policy "Admins delete contact messages"
  on public.contact_messages for delete
  using (public.is_admin());

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null check (char_length(trim(email)) <= 254),
  ip_hash text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index if not exists newsletter_subscribers_email_uidx
  on public.newsletter_subscribers(lower(email));

alter table public.newsletter_subscribers enable row level security;

drop policy if exists "Admins read newsletter subscribers" on public.newsletter_subscribers;
create policy "Admins read newsletter subscribers"
  on public.newsletter_subscribers for select
  using (public.is_admin());

drop policy if exists "Admins manage newsletter subscribers" on public.newsletter_subscribers;
create policy "Admins manage newsletter subscribers"
  on public.newsletter_subscribers for delete
  using (public.is_admin());

grant select, delete on public.contact_messages, public.newsletter_subscribers to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Product personalization settings & order/cart item snapshots
-- ---------------------------------------------------------------------------

alter table public.products
  add column if not exists personalization_label text,
  add column if not exists personalization_max_length integer
    check (personalization_max_length is null or personalization_max_length between 1 and 80);

alter table public.cart_items
  add column if not exists personalization text not null default '';

alter table public.cart_items
  drop constraint if exists cart_items_cart_id_variant_id_key;

create unique index if not exists cart_items_cart_variant_custom_uidx
  on public.cart_items(cart_id, variant_id, personalization);

alter table public.order_items
  add column if not exists personalization text not null default '';

update public.products
set personalization_label = 'Name on the glass',
    personalization_max_length = 24
where slug = 'signature-candle' and personalization_label is null;

update public.products
set personalization_label = 'Initials or name for the lid',
    personalization_max_length = 18
where slug = 'monogram-box' and personalization_label is null;

-- Keep admin_save_product aligned with personalization fields
create or replace function public.admin_save_product(p jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid := nullif(p ->> 'id', '')::uuid;
  v_category uuid;
  v_variant uuid;
  v_kept uuid[] := '{}';
  v_p_label text := nullif(trim(coalesce(p ->> 'personalization_label', '')), '');
  v_p_max integer := (p ->> 'personalization_max_length')::integer;
  r record;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select id into v_category from categories where slug = p ->> 'category';
  if v_category is null then
    raise exception 'Category not found';
  end if;
  if jsonb_array_length(coalesce(p -> 'variants', '[]'::jsonb)) = 0 then
    raise exception 'A product needs at least one option';
  end if;

  if v_id is null then
    insert into products (slug, sku, name, category_id)
    values (p ->> 'slug', p ->> 'sku', p ->> 'name', v_category)
    returning id into v_id;
  end if;

  update products set
    slug = p ->> 'slug',
    sku = p ->> 'sku',
    name = p ->> 'name',
    category_id = v_category,
    description = coalesce(p ->> 'description', ''),
    inside = array(select jsonb_array_elements_text(coalesce(p -> 'inside', '[]'::jsonb))),
    occasions = array(select jsonb_array_elements_text(coalesce(p -> 'occasions', '[]'::jsonb))),
    weight_grams = (p ->> 'weight_grams')::integer,
    dimensions_cm = case when jsonb_typeof(p -> 'dimensions_cm') = 'array'
      then array(select x::integer from jsonb_array_elements_text(p -> 'dimensions_cm') x) end,
    personalization_label = v_p_label,
    personalization_max_length = case when v_p_label is not null then coalesce(v_p_max, 24) else null end,
    featured = coalesce((p ->> 'featured')::boolean, false),
    bestseller = coalesce((p ->> 'bestseller')::boolean, false),
    is_new = coalesce((p ->> 'is_new')::boolean, false),
    active = coalesce((p ->> 'active')::boolean, false)
  where id = v_id;
  if not found then
    raise exception 'Product not found';
  end if;

  select array_agg((v ->> 'id')::uuid) into v_kept
  from jsonb_array_elements(p -> 'variants') v where nullif(v ->> 'id', '') is not null;
  v_kept := coalesce(v_kept, '{}');

  if exists (
    select 1 from product_variants pv join inventory i on i.variant_id = pv.id
    where pv.product_id = v_id and pv.id <> all (v_kept) and i.reserved_quantity > 0
  ) then
    raise exception 'An option with reserved stock cannot be removed';
  end if;
  delete from product_variants where product_id = v_id and id <> all (v_kept);

  for r in select v, n from jsonb_array_elements(p -> 'variants') with ordinality t(v, n) loop
    v_variant := nullif(r.v ->> 'id', '')::uuid;
    if v_variant is null then
      insert into product_variants (product_id, name, sku, price_paise, sale_price_paise, sort_order)
      values (v_id, r.v ->> 'name', r.v ->> 'sku', (r.v ->> 'price_paise')::integer, (r.v ->> 'sale_price_paise')::integer, r.n)
      returning id into v_variant;
    else
      update product_variants set
        name = r.v ->> 'name',
        sku = r.v ->> 'sku',
        price_paise = (r.v ->> 'price_paise')::integer,
        sale_price_paise = (r.v ->> 'sale_price_paise')::integer,
        sort_order = r.n
      where id = v_variant and product_id = v_id;
      if not found then
        raise exception 'Option not found on this product';
      end if;
    end if;
    insert into inventory (variant_id) values (v_variant) on conflict (variant_id) do nothing;
    if coalesce((r.v ->> 'stock_change')::integer, 0) <> 0 then
      perform public.admin_adjust_stock(v_variant, (r.v ->> 'stock_change')::integer);
    end if;
  end loop;

  delete from product_images where product_id = v_id;
  insert into product_images (product_id, storage_path, alt, sort_order)
  select v_id, i ->> 'path', coalesce(i ->> 'alt', ''), n
  from jsonb_array_elements(coalesce(p -> 'images', '[]'::jsonb)) with ordinality t(i, n);

  return v_id;
end;
$$;

-- Update create_cod_order & track_order to validate and store item personalization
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
    raise exception 'We currently deliver only within Tamil Nadu (PIN codes starting with %)', array_to_string(v_settings.allowed_pin_prefixes, ', ');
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
  v_order_number := 'GFT-' || nextval('public.order_number_seq')::text;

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

create or replace function public.track_order(p_order_number text, p_mobile text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_number text := upper(trim(coalesce(p_order_number, '')));
  v_phone text := regexp_replace(regexp_replace(coalesce(p_mobile, ''), '[\s-]+', '', 'g'), '^\+91', '');
  v_order record;
  v_items jsonb;
begin
  if v_number = '' or v_phone !~ '^[6-9][0-9]{9}$' then
    return null;
  end if;

  select
    id, order_number, status, payment_method, payment_status,
    total_paise, tracking_carrier, tracking_number, tracking_url, created_at
  into v_order
  from public.orders
  where upper(order_number) = v_number
    and customer_phone = v_phone;

  if not found then
    return null;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'productName', product_name,
        'variantName', variant_name,
        'personalization', personalization,
        'quantity', quantity,
        'lineTotalPaise', line_total_paise
      )
      order by created_at asc
    ),
    '[]'::jsonb
  )
  into v_items
  from public.order_items
  where order_id = v_order.id;

  return jsonb_build_object(
    'orderNumber', v_order.order_number,
    'status', v_order.status,
    'paymentMethod', v_order.payment_method,
    'paymentStatus', v_order.payment_status,
    'totalPaise', v_order.total_paise,
    'trackingCarrier', v_order.tracking_carrier,
    'trackingNumber', v_order.tracking_number,
    'trackingUrl', v_order.tracking_url,
    'createdAt', v_order.created_at,
    'items', v_items
  );
end;
$$;
