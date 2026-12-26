-- Explicit table and function grants for anon and authenticated roles.
-- Row Level Security policies on each table still enforce row-level access.

grant usage on schema public to anon, authenticated;

-- Public storefront catalogue & delivery settings (admin writes enforced by RLS)
grant select on public.categories,
  public.products,
  public.product_variants,
  public.inventory,
  public.product_images,
  public.delivery_settings
to anon, authenticated;

grant insert, update, delete on public.categories,
  public.products,
  public.product_variants,
  public.inventory,
  public.product_images,
  public.delivery_settings
to authenticated;

-- Customer account tables (RLS limits each row to auth.uid() or admin)
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.addresses,
  public.carts,
  public.cart_items,
  public.wishlists,
  public.user_roles,
  public.coupons
to authenticated;

-- Orders & payments (customer read own, admin read/update orders; creation via service_role Edge Functions)
grant select, update on public.orders to authenticated;
grant select on public.order_items,
  public.payments,
  public.webhook_events
to authenticated;

grant execute on function public.set_default_address(uuid) to authenticated;
