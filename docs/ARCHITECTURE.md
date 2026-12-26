# Architecture

## Layers

```
Browser (React)                 Supabase                          Outside services
pages → components              PostgreSQL + Row Level Security
      → hooks / context         Auth, Storage
      → services  ───────────►  Edge Functions  ───────────────►  Razorpay, email
```

- **UI** never reads the database directly. It calls `src/services` (`catalog.js`, `auth.js`, `accountSync.js`, `orders.js`).
- **Services** are the seam between UI and backend. `catalog.js` queries Supabase when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured, and falls back to the local demo file otherwise.
- **Money and stock decisions** belong to Edge Functions and database functions. Totals shown in the browser are for display only, and the cart stores ids and quantities, never prices.

## Folders

```
src/
  config/      brand.js (identity), store.js (settings and feature switches)
  data/        demo products, categories, copy, draft policies
  services/    catalogue access, filtering, Supabase auth/profile/addresses, cart/wishlist sync, orders read
  lib/         pure logic: supabase client, cart, money, validation, storage
  context/     auth, cart, wishlist, notifications
  hooks/       async loading, forms, SEO tags, URL filters
  components/  ui, layout, home, catalog, product, cart, gift, account
  pages/       one file per route, loaded on demand
scripts/       sample photo download and SQL seed generator
supabase/      config.toml, SQL migrations (schema, RLS, storage, seed) and server secrets template
tests/         unit tests
```

## Dependencies

Runtime: React, React Router, `@supabase/supabase-js` and three self-hosted fonts. Build: Vite, Tailwind CSS, Vitest, ESLint. Razorpay Checkout loads from Razorpay in Phase 5.

## Decisions for the backend phases

- **`product_variants` table**, in addition to the tables in the brief. Hampers have sizes and scents with their own SKU, price and stock, so inventory and order items must point at a variant.
- **`user_roles` table** for admin access, checked in RLS policies (`public.is_admin()`) and Edge Functions. Not a column on `profiles`, which customers can edit.
- **Webhook events table** with a unique event id, so a repeated Razorpay webhook is processed once.
- **Order creation** (Phase 4) is one database transaction: lock variants, check stock, recalculate prices, delivery and coupon, reserve stock, store item snapshots. An idempotency key prevents duplicate orders.
- **Prices** are whole rupees in the demo file. The database stores integer paise (`*_paise`), which is what Razorpay expects; `catalogMapper.js` converts paise to whole rupees for storefront display.
- **Social previews** of individual products need server-rendered tags, because most link crawlers do not run JavaScript. Planned for Phase 8.

## Admin portal

`/admin` calls `services/admin.js`, which picks `adminRemote.js` (Supabase) or `adminDemo.js` (browser storage, sample orders). Product saves go through the `admin_save_product` database function so details, options and photos change together or not at all. Stock is sent as a change, never as a new total. All admin functions run as the signed-in user, so RLS still applies.

Phase 4 must store `orders.shipping_address` with the keys `recipient_name, phone, line1, line2, city, state, pin_code` and `gift_note` with `to, from, message`, which the order page reads.

## Phases

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Setup and responsive storefront UI | Done |
| 2 | Catalogue, product details, search, filters, cart | Done |
| 3 | Supabase schema, RLS, authentication, account pages, cart/wishlist sync | Done |
| 4 | COD order creation, saved addresses at checkout, delivery rules, Brevo email | Done |
| 5 | Razorpay online payments | Next |
| 6 | Admin dashboard and inventory | Done |
| 7 | Contact form, newsletter, remaining polish | |
| 8 | Security review, SEO, accessibility, deployment | |

## Pages waiting for Phases 5 & 7

Online payments (UPI, card, net banking on Checkout), contact form, and newsletter.
