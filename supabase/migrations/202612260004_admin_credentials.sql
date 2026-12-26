-- Admin credential helpers: safe first-admin bootstrap and admin-only team role management.
-- Never bypasses RLS; functions check auth.uid() and public.is_admin().

create or replace function public.has_any_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles where role = 'admin'
  );
$$;

create or replace function public.claim_initial_admin()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Sign in before claiming admin access' using errcode = '42501';
  end if;

  -- Serialize first-admin bootstrap so two simultaneous requests cannot race.
  lock table public.user_roles in share row exclusive mode;

  if exists (select 1 from public.user_roles where role = 'admin') then
    raise exception 'An admin account already exists' using errcode = '42501';
  end if;

  insert into public.user_roles (user_id, role)
  values (v_uid, 'admin')
  on conflict (user_id) do update set role = 'admin';
end;
$$;

create or replace function public.admin_list_team()
returns table (
  user_id uuid,
  email text,
  full_name text,
  role text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  return query
  select ur.user_id, coalesce(p.email, ''), coalesce(p.full_name, ''), ur.role, ur.created_at
  from public.user_roles ur
  left join public.profiles p on p.id = ur.user_id
  order by ur.created_at asc;
end;
$$;

create or replace function public.admin_set_role_by_email(p_email text, p_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target uuid;
  v_email text := lower(trim(coalesce(p_email, '')));
  v_admin_count integer;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  if v_email = '' then
    raise exception 'Enter an email address';
  end if;

  select id into v_target
  from auth.users
  where lower(email) = v_email
  limit 1;

  if v_target is null then
    raise exception 'No registered user found with that email. Ask them to register first.';
  end if;

  if p_role is null then
    if v_target = auth.uid() then
      select count(*) into v_admin_count from public.user_roles where role = 'admin';
      if v_admin_count <= 1 then
        raise exception 'Keep at least one admin account';
      end if;
    end if;
    delete from public.user_roles where user_id = v_target;
    return;
  end if;

  if p_role not in ('admin', 'staff') then
    raise exception 'Role must be admin or staff';
  end if;

  insert into public.user_roles (user_id, role)
  values (v_target, p_role)
  on conflict (user_id) do update set role = excluded.role;
end;
$$;

revoke execute on function public.has_any_admin() from public;
grant execute on function public.has_any_admin() to anon, authenticated;

revoke execute on function public.claim_initial_admin() from public, anon;
grant execute on function public.claim_initial_admin() to authenticated;

revoke execute on function public.admin_list_team() from public, anon;
grant execute on function public.admin_list_team() to authenticated;

revoke execute on function public.admin_set_role_by_email(text, text) from public, anon;
grant execute on function public.admin_set_role_by_email(text, text) to authenticated;
