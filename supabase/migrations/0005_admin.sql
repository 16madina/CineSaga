-- ===== Administration Ciné Saga =====
-- Toutes les fonctions admin sont SECURITY DEFINER et vérifient is_admin() côté serveur.

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
drop policy if exists "admin sees self" on public.admins;
create policy "admin sees self" on public.admins for select to authenticated using (user_id = auth.uid());

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
grant execute on function public.is_admin() to authenticated;

-- Demandes de partenariat (formulaire Studio)
create table if not exists public.partner_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}',
  status text not null default 'en_attente' check (status in ('en_attente','approuve','refuse','actif','suspendu')),
  admin_note text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
alter table public.partner_applications enable row level security;
drop policy if exists "own application insert" on public.partner_applications;
drop policy if exists "own application read" on public.partner_applications;
create policy "own application insert" on public.partner_applications for insert to authenticated with check (user_id = auth.uid());
create policy "own application read" on public.partner_applications for select to authenticated using (user_id = auth.uid() or public.is_admin());

alter table public.reports add column if not exists admin_note text;
alter table public.reports add column if not exists decided_at timestamptz;
drop policy if exists "admin reads reports" on public.reports;
create policy "admin reads reports" on public.reports for select to authenticated using (public.is_admin());

create or replace function public._assert_admin() returns void language plpgsql security definer set search_path = public as $$
begin if not public.is_admin() then raise exception 'forbidden'; end if; end; $$;

-- Vue d'ensemble
create or replace function public.admin_overview() returns jsonb
language plpgsql security definer set search_path = public, auth as $$
begin
  perform public._assert_admin();
  return jsonb_build_object(
    'users', (select count(*) from auth.users),
    'users_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'users_30d', (select count(*) from auth.users where created_at > now() - interval '30 days'),
    'premium', (select count(*) from public.profiles where premium_until > now()),
    'creators', (select count(*) from public.producers),
    'affiliates', (select count(*) from public.profiles where is_producer),
    'applications_pending', (select count(*) from public.partner_applications where status = 'en_attente'),
    'productions', (select count(*) from public.productions),
    'episodes', (select count(*) from public.episodes),
    'views', (select coalesce(sum(views_count),0) from public.productions),
    'reports_open', (select count(*) from public.reports where status = 'nouveau'),
    'credits_sold', (select coalesce(sum(amount),0) from public.credit_transactions where amount > 0),
    'credits_spent', (select coalesce(-sum(amount),0) from public.credit_transactions where amount < 0),
    'gross', (select coalesce(sum(gross_amount),0) from public.producer_earnings),
    'commission', (select coalesce(sum(commission),0) from public.producer_earnings),
    'creator_net', (select coalesce(sum(net_amount),0) from public.producer_earnings),
    'withdrawals_pending', (select coalesce(sum(amount),0) from public.withdrawals where status::text = 'demandee')
  );
end; $$;

-- Utilisateurs
create or replace function public.admin_users(q text default '')
returns table (id uuid, email text, display_name text, created_at timestamptz, last_sign_in_at timestamptz, birth_year int,
  is_producer boolean, premium_until timestamptz, credits int, banned_until timestamptz, is_admin boolean)
language plpgsql security definer set search_path = public, auth as $$
begin
  perform public._assert_admin();
  return query
  select u.id, u.email::text, coalesce(p.display_name, u.raw_user_meta_data->>'full_name'), u.created_at, u.last_sign_in_at,
    nullif(u.raw_user_meta_data->>'birth_year','')::int, coalesce(p.is_producer,false), p.premium_until, coalesce(p.credits,0), u.banned_until,
    exists (select 1 from public.admins a where a.user_id = u.id)
  from auth.users u left join public.profiles p on p.id = u.id
  where q = '' or u.email ilike '%'||q||'%' or coalesce(p.display_name,'') ilike '%'||q||'%'
  order by u.created_at desc limit 500;
end; $$;

-- Créateurs
create or replace function public.admin_creators()
returns table (id uuid, slug text, name text, country text, verified boolean, followers int, owner_id uuid, owner_email text,
  productions bigint, episodes bigint, views bigint, net numeric, created_at timestamptz)
language plpgsql security definer set search_path = public, auth as $$
begin
  perform public._assert_admin();
  return query
  select pr.id, pr.slug, pr.name, pr.country, pr.verified, pr.followers_count, pr.owner_id, u.email::text,
    (select count(*) from public.productions x where x.producer_id = pr.id),
    (select count(*) from public.episodes e join public.productions x on x.id = e.production_id where x.producer_id = pr.id),
    (select coalesce(sum(x.views_count),0)::bigint from public.productions x where x.producer_id = pr.id),
    (select coalesce(sum(net_amount),0) from public.producer_earnings pe where pe.producer_id = pr.id),
    pr.created_at
  from public.producers pr left join auth.users u on u.id = pr.owner_id
  order by pr.followers_count desc;
end; $$;

create or replace function public.admin_creator_productions(p_producer uuid)
returns table (id uuid, title text, published_at timestamptz, episodes bigint, views bigint, age_rating text)
language plpgsql security definer set search_path = public as $$
begin
  perform public._assert_admin();
  return query select x.id, x.title, x.published_at, (select count(*) from public.episodes e where e.production_id = x.id), x.views_count, x.age_rating
  from public.productions x where x.producer_id = p_producer order by x.created_at desc;
end; $$;

-- Signalements
create or replace function public.admin_reports(p_status text default 'nouveau')
returns table (id uuid, reason text, status text, created_at timestamptz, reporter_email text, target_producer text, target_production text, admin_note text)
language plpgsql security definer set search_path = public, auth as $$
begin
  perform public._assert_admin();
  return query select r.id, r.reason, r.status, r.created_at, u.email::text, r.target_producer, r.target_production, r.admin_note
  from public.reports r left join auth.users u on u.id = r.reporter_id
  where p_status = 'tous' or r.status = p_status order by r.created_at desc limit 300;
end; $$;

create or replace function public.admin_set_report(p_id uuid, p_status text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._assert_admin();
  update public.reports set status = p_status, admin_note = coalesce(p_note, admin_note), decided_at = now() where id = p_id;
end; $$;

-- Demandes de partenariat
create or replace function public.admin_applications(p_status text default 'en_attente')
returns table (id uuid, user_id uuid, email text, data jsonb, status text, created_at timestamptz)
language plpgsql security definer set search_path = public, auth as $$
begin
  perform public._assert_admin();
  return query select a.id, a.user_id, u.email::text, a.data, a.status, a.created_at
  from public.partner_applications a left join auth.users u on u.id = a.user_id
  where p_status = 'tous' or a.status = p_status order by a.created_at desc;
end; $$;

create or replace function public.admin_set_application(p_id uuid, p_status text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid;
begin
  perform public._assert_admin();
  update public.partner_applications set status = p_status, admin_note = p_note, decided_at = now() where id = p_id returning user_id into uid;
  if p_status in ('approuve','actif') then update public.profiles set is_producer = true where id = uid; end if;
  if p_status in ('refuse','suspendu') then update public.profiles set is_producer = false where id = uid; end if;
end; $$;

-- Actions de modération
create or replace function public.admin_ban_user(p_user uuid, p_days int) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  perform public._assert_admin();
  if p_user = auth.uid() then raise exception 'cannot ban yourself'; end if;
  update auth.users set banned_until = case when p_days <= 0 then null else now() + make_interval(days => p_days) end where id = p_user;
end; $$;

create or replace function public.admin_set_verified(p_producer uuid, p_verified boolean) returns void
language plpgsql security definer set search_path = public as $$
begin perform public._assert_admin(); update public.producers set verified = p_verified where id = p_producer; end; $$;

create or replace function public.admin_set_published(p_production uuid, p_published boolean) returns void
language plpgsql security definer set search_path = public as $$
begin perform public._assert_admin(); update public.productions set published_at = case when p_published then coalesce(published_at, now()) else null end where id = p_production; end; $$;

-- Revenus : 12 derniers mois
create or replace function public.admin_revenue()
returns table (month date, credits_sold bigint, gross numeric, commission numeric, creator_net numeric)
language plpgsql security definer set search_path = public as $$
begin
  perform public._assert_admin();
  return query
  with m as (select generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month')::date as month)
  select m.month,
    (select coalesce(sum(amount),0)::bigint from public.credit_transactions c where c.amount > 0 and date_trunc('month', c.created_at)::date = m.month),
    (select coalesce(sum(gross_amount),0) from public.producer_earnings e where date_trunc('month', e.created_at)::date = m.month),
    (select coalesce(sum(commission),0) from public.producer_earnings e where date_trunc('month', e.created_at)::date = m.month),
    (select coalesce(sum(net_amount),0) from public.producer_earnings e where date_trunc('month', e.created_at)::date = m.month)
  from m order by m.month;
end; $$;

do $$ declare f text; begin
  foreach f in array array['admin_overview()','admin_users(text)','admin_creators()','admin_creator_productions(uuid)','admin_reports(text)','admin_set_report(uuid,text,text)',
    'admin_applications(text)','admin_set_application(uuid,text,text)','admin_ban_user(uuid,int)','admin_set_verified(uuid,boolean)','admin_set_published(uuid,boolean)','admin_revenue()','_assert_admin()']
  loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- Premier administrateur (remplacer par l’e-mail réel au moment de l’exécution ; ne pas committer l’adresse)
insert into public.admins (user_id) select id from auth.users where lower(email) = lower('ADMIN_EMAIL_A_REMPLACER') on conflict do nothing;
