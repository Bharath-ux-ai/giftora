-- Phase 4: Transactional COD order creation, stock reservation, and safe public order tracking.

create sequence if not exists public.order_number_seq start 1001;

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
  -- Return existing order immediately if retried with the same idempotency key.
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

  -- Pass 1: lock all requested variants/inventory rows in deterministic order to avoid deadlocks and verify stock.
  for v_item in
    select value as item
    from jsonb_array_elements(v_items)
    order by value ->> 'variantId'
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

    v_unit_paise := coalesce(v_variant.sale_price_paise, v_variant.price_paise);
    v_line_paise := v_unit_paise * v_qty;
    v_subtotal_paise := v_subtotal_paise + v_line_paise;

    v_order_items := v_order_items || jsonb_build_array(jsonb_build_object(
      'product_id', v_variant.product_id,
      'variant_id', v_variant.variant_id,
      'product_name', v_variant.product_name,
      'variant_name', v_variant.variant_name,
      'sku', v_variant.variant_sku,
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
    order_id, product_id, variant_id, product_name, variant_name, sku, unit_price_paise, quantity, line_total_paise
  )
  select
    v_order_id,
    (x ->> 'product_id')::uuid,
    (x ->> 'variant_id')::uuid,
    x ->> 'product_name',
    x ->> 'variant_name',
    x ->> 'sku',
    (x ->> 'unit_price_paise')::integer,
    (x ->> 'quantity')::integer,
    (x ->> 'line_total_paise')::integer
  from jsonb_array_elements(v_order_items) x;

  -- Reserve stock for each ordered variant.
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

  -- Clear signed-in user's server cart after order creation.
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

revoke execute on function public.create_cod_order(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.create_cod_order(uuid, jsonb) to service_role;

revoke execute on function public.track_order(text, text) from public;
grant execute on function public.track_order(text, text) to anon, authenticated;
