-- Phase 6: functions used by the admin portal.
-- All run as the signed-in user (security invoker), so the Row Level Security
-- policies still apply. The is_admin() check gives a clear error first.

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
    featured = coalesce((p ->> 'featured')::boolean, false),
    bestseller = coalesce((p ->> 'bestseller')::boolean, false),
    is_new = coalesce((p ->> 'is_new')::boolean, false),
    active = coalesce((p ->> 'active')::boolean, false)
  where id = v_id;
  if not found then
    raise exception 'Product not found';
  end if;

  -- Options left out of the form are removed, unless an open order has reserved them.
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

-- Stock changes are sent as "add or remove this many", never as a new total,
-- so an order placed while the admin page is open is not overwritten.
create or replace function public.admin_adjust_stock(p_variant_id uuid, p_change integer)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_quantity integer;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  update inventory set quantity = quantity + p_change
  where variant_id = p_variant_id and quantity + p_change >= reserved_quantity
  returning quantity into v_quantity;
  if v_quantity is null then
    raise exception 'Stock cannot go below what is already reserved for orders';
  end if;
  return v_quantity;
end;
$$;

create or replace function public.admin_order_summary()
returns jsonb
language plpgsql
stable
security invoker
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'by_status', (select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) from (select status, count(*) n from orders group by status) s),
    'orders_30d', (select count(*) from orders where created_at > now() - interval '30 days' and status <> 'cancelled'),
    'paid_30d_paise', (select coalesce(sum(total_paise), 0) from orders where created_at > now() - interval '30 days' and payment_status = 'paid')
  );
end;
$$;

revoke execute on function public.admin_save_product(jsonb) from public, anon;
revoke execute on function public.admin_adjust_stock(uuid, integer) from public, anon;
revoke execute on function public.admin_order_summary() from public, anon;
grant execute on function public.admin_save_product(jsonb) to authenticated;
grant execute on function public.admin_adjust_stock(uuid, integer) to authenticated;
grant execute on function public.admin_order_summary() to authenticated;
