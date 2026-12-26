-- Phase 3: Core Giftora schema, triggers, indexes, storage and Row Level Security.
-- Money values are stored as integer paise (INR * 100).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Shared trigger and authorization helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'staff')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger user_roles_updated_at
  before update on public.user_roles
  for each row execute function public.set_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------------
-- Customer profiles & addresses
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, email)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), ''),
    nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
    new.email
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Home',
  recipient_name text not null check (char_length(trim(recipient_name)) >= 2),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  line1 text not null check (char_length(trim(line1)) >= 8),
  line2 text not null default '',
  city text not null check (char_length(trim(city)) >= 2),
  state text not null default 'Tamil Nadu',
  pin_code text not null check (pin_code ~ '^[1-9][0-9]{5}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index addresses_user_id_idx on public.addresses(user_id);
create unique index addresses_one_default_per_user
  on public.addresses(user_id)
  where is_default;

create trigger addresses_updated_at
  before update on public.addresses
  for each row execute function public.set_updated_at();

create or replace function public.set_default_address(p_address_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if not exists (
    select 1 from public.addresses where id = p_address_id and user_id = v_uid
  ) then
    raise exception 'Address not found';
  end if;

  update public.addresses
  set is_default = false
  where user_id = v_uid and is_default = true and id <> p_address_id;

  update public.addresses
  set is_default = true
  where id = p_address_id and user_id = v_uid;
end;
$$;

-- ---------------------------------------------------------------------------
-- Catalogue: categories, products, variants, inventory, images
-- ---------------------------------------------------------------------------

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text not null default '',
  image text not null default '',
  alt text not null default '',
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index categories_active_sort_idx on public.categories(active, sort_order);

create trigger categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  slug text unique not null,
  sku text unique not null,
  name text not null,
  category_id uuid not null references public.categories(id) on delete restrict,
  description text not null default '',
  inside text[] not null default '{}',
  occasions text[] not null default '{}',
  weight_grams integer check (weight_grams is null or weight_grams > 0),
  dimensions_cm integer[] check (dimensions_cm is null or array_length(dimensions_cm, 1) = 3),
  featured boolean not null default false,
  bestseller boolean not null default false,
  is_new boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index products_category_active_idx on public.products(category_id, active);
create index products_featured_idx on public.products(active, featured, bestseller, is_new);
create index products_occasions_gin_idx on public.products using gin(occasions);

create trigger products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  legacy_id text unique,
  name text not null default 'Standard',
  sku text unique not null,
  price_paise integer not null check (price_paise > 0),
  sale_price_paise integer check (sale_price_paise is null or (sale_price_paise > 0 and sale_price_paise < price_paise)),
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index product_variants_product_id_idx on public.product_variants(product_id, sort_order);

create trigger product_variants_updated_at
  before update on public.product_variants
  for each row execute function public.set_updated_at();

create table public.inventory (
  variant_id uuid primary key references public.product_variants(id) on delete cascade,
  quantity integer not null default 0 check (quantity >= 0),
  reserved_quantity integer not null default 0 check (reserved_quantity >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  updated_at timestamptz not null default now()
);

create trigger inventory_updated_at
  before update on public.inventory
  for each row execute function public.set_updated_at();

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null,
  alt text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index product_images_product_id_idx on public.product_images(product_id, sort_order);

create trigger product_images_updated_at
  before update on public.product_images
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Persistent carts & wishlists
-- ---------------------------------------------------------------------------

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references auth.users(id) on delete cascade,
  note_to text not null default '',
  note_from text not null default '',
  note_message text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger carts_updated_at
  before update on public.carts
  for each row execute function public.set_updated_at();

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity integer not null check (quantity between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);

create index cart_items_cart_id_idx on public.cart_items(cart_id);

create trigger cart_items_updated_at
  before update on public.cart_items
  for each row execute function public.set_updated_at();

create table public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index wishlists_user_id_idx on public.wishlists(user_id);

create trigger wishlists_updated_at
  before update on public.wishlists
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Coupons, delivery settings, orders, order items, payments & webhooks
-- ---------------------------------------------------------------------------

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  description text not null default '',
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value integer not null check (discount_value > 0),
  min_order_paise integer not null default 0 check (min_order_paise >= 0),
  max_discount_paise integer check (max_discount_paise is null or max_discount_paise > 0),
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  times_used integer not null default 0 check (times_used >= 0),
  starts_at timestamptz,
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger coupons_updated_at
  before update on public.coupons
  for each row execute function public.set_updated_at();

create table public.delivery_settings (
  id integer primary key default 1 check (id = 1),
  allowed_states text[] not null default array['Tamil Nadu'],
  allowed_pin_prefixes text[] not null default array['60', '61', '62', '63', '64'],
  cod_enabled boolean not null default true,
  cod_fee_paise integer not null default 0 check (cod_fee_paise >= 0),
  cod_allowed_pin_prefixes text[] not null default array['64'],
  standard_shipping_paise integer not null default 0 check (standard_shipping_paise >= 0),
  free_shipping_threshold_paise integer check (free_shipping_threshold_paise is null or free_shipping_threshold_paise >= 0),
  contact_email text,
  contact_phone text,
  contact_whatsapp text,
  business_address text,
  business_hours text,
  updated_at timestamptz not null default now()
);

create trigger delivery_settings_updated_at
  before update on public.delivery_settings
  for each row execute function public.set_updated_at();

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  idempotency_key text unique,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled')),
  payment_method text not null check (payment_method in ('upi', 'card', 'netbanking', 'cod')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'pending', 'paid', 'failed', 'refunded')),
  customer_name text not null,
  customer_phone text not null,
  customer_email text not null,
  shipping_address jsonb not null,
  gift_note jsonb,
  delivery_instructions text not null default '',
  coupon_code text,
  subtotal_paise integer not null check (subtotal_paise >= 0),
  discount_paise integer not null default 0 check (discount_paise >= 0),
  delivery_fee_paise integer not null default 0 check (delivery_fee_paise >= 0),
  cod_fee_paise integer not null default 0 check (cod_fee_paise >= 0),
  total_paise integer not null check (total_paise >= 0),
  tracking_carrier text,
  tracking_number text,
  tracking_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index orders_user_id_created_idx on public.orders(user_id, created_at desc);
create index orders_status_created_idx on public.orders(status, created_at desc);

create trigger orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  variant_name text not null,
  sku text not null,
  unit_price_paise integer not null check (unit_price_paise >= 0),
  quantity integer not null check (quantity > 0),
  line_total_paise integer not null check (line_total_paise >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index order_items_order_id_idx on public.order_items(order_id);

create trigger order_items_updated_at
  before update on public.order_items
  for each row execute function public.set_updated_at();

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null check (provider in ('razorpay', 'cod')),
  method text,
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  status text not null check (status in ('created', 'authorized', 'captured', 'failed', 'refunded', 'cod_pending', 'cod_collected')),
  amount_paise integer not null check (amount_paise >= 0),
  currency text not null default 'INR',
  refund_status text,
  refund_id text,
  failure_reason text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index payments_order_id_idx on public.payments(order_id);

create trigger payments_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text unique not null,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row Level Security policies
-- ---------------------------------------------------------------------------

alter table public.user_roles enable row level security;
alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.inventory enable row level security;
alter table public.product_images enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlists enable row level security;
alter table public.coupons enable row level security;
alter table public.delivery_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.webhook_events enable row level security;

-- user_roles: users can inspect their own role; only admins/service_role can modify
create policy "Users can view own role"
  on public.user_roles for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Admins manage roles"
  on public.user_roles for all
  using (public.is_admin())
  with check (public.is_admin());

-- profiles
create policy "Users read own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- addresses
create policy "Users manage own addresses"
  on public.addresses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- catalogue: public read of active records; admin write
create policy "Public read active categories"
  on public.categories for select
  using (active = true or public.is_admin());

create policy "Admins manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public read active products"
  on public.products for select
  using (active = true or public.is_admin());

create policy "Admins manage products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public read active variants"
  on public.product_variants for select
  using (
    (active = true and exists (select 1 from public.products p where p.id = product_id and p.active = true))
    or public.is_admin()
  );

create policy "Admins manage variants"
  on public.product_variants for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public read inventory for active products"
  on public.inventory for select
  using (
    exists (
      select 1
      from public.product_variants v
      join public.products p on p.id = v.product_id
      where v.id = variant_id and v.active = true and p.active = true
    )
    or public.is_admin()
  );

create policy "Admins manage inventory"
  on public.inventory for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Public read images for active products"
  on public.product_images for select
  using (
    exists (select 1 from public.products p where p.id = product_id and p.active = true)
    or public.is_admin()
  );

create policy "Admins manage images"
  on public.product_images for all
  using (public.is_admin())
  with check (public.is_admin());

-- carts & cart_items
create policy "Users manage own cart"
  on public.carts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own cart items"
  on public.cart_items for all
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));

-- wishlists
create policy "Users manage own wishlist"
  on public.wishlists for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- coupons: admin only (customers validate coupons via Edge Function)
create policy "Admins manage coupons"
  on public.coupons for all
  using (public.is_admin())
  with check (public.is_admin());

-- delivery_settings: public read for delivery rules; admin write
create policy "Public read delivery settings"
  on public.delivery_settings for select
  using (true);

create policy "Admins manage delivery settings"
  on public.delivery_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- orders, order_items, payments: customers can ONLY read their own; Edge Functions (service_role) write
create policy "Users read own orders"
  on public.orders for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Admins update orders"
  on public.orders for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Users read own order items"
  on public.order_items for select
  using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
    or public.is_admin()
  );

create policy "Users read own payments"
  on public.payments for select
  using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
    or public.is_admin()
  );

create policy "Admins read webhook events"
  on public.webhook_events for select
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Storage bucket for uploaded product photography
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "Public read product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Admins upload product images"
  on storage.objects for insert
  with check (bucket_id = 'product-images' and public.is_admin());

create policy "Admins update product images"
  on storage.objects for update
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

create policy "Admins delete product images"
  on storage.objects for delete
  using (bucket_id = 'product-images' and public.is_admin());
