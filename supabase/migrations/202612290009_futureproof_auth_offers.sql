-- Future-proof operations: store promotional side-banner config & maintenance cleanup RPC.

alter table public.delivery_settings
  add column if not exists promo_offer jsonb not null default '{
    "enabled": true,
    "badge": "Current offer",
    "title": "Festive Hamper Savings",
    "description": "Hand-wrapped chocolate boxes, keepsake candles & corporate hampers curated with love in Bellari.",
    "highlight": "Cash on Delivery open · Limited edit",
    "ctaLabel": "Explore offers",
    "ctaPath": "/shop",
    "theme": "orchid"
  }'::jsonb;

create or replace function public.cleanup_old_records(p_days integer default 90)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_days integer := greatest(30, least(coalesce(p_days, 90), 3650));
  v_cutoff timestamptz := now() - make_interval(days => v_days);
  v_cart_cutoff timestamptz := now() - interval '60 days';
  v_contacts integer := 0;
  v_webhooks integer := 0;
  v_carts integer := 0;
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  delete from public.contact_messages
  where created_at < v_cutoff;
  get diagnostics v_contacts = row_count;

  delete from public.webhook_events
  where processed_at < v_cutoff;
  get diagnostics v_webhooks = row_count;

  delete from public.carts c
  where c.updated_at < v_cart_cutoff
    and coalesce(c.note_message, '') = ''
    and not exists (select 1 from public.cart_items ci where ci.cart_id = c.id);
  get diagnostics v_carts = row_count;

  return jsonb_build_object(
    'contactsRemoved', v_contacts,
    'webhooksRemoved', v_webhooks,
    'emptyCartsRemoved', v_carts
  );
end;
$$;

revoke execute on function public.cleanup_old_records(integer) from public, anon;
grant execute on function public.cleanup_old_records(integer) to authenticated, service_role;
