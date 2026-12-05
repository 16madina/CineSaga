-- ===== Données synchronisées : blocages, statut partenaire, codes partenaires =====

-- Créateurs bloqués par un utilisateur (modération Apple 1.2 / Google UGC)
create table if not exists public.blocks (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  producer_id uuid not null references public.producers(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, producer_id)
);
alter table public.blocks enable row level security;
drop policy if exists "blocages: perso" on public.blocks;
create policy "blocages: perso" on public.blocks for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Statut partenaire : modifiable uniquement par le serveur (pas de droit UPDATE colonne pour l'utilisateur)
alter table public.profiles add column if not exists partner_status text not null default 'aucun'
  check (partner_status in ('aucun','en_attente','approuve','actif','refuse','suspendu'));

-- Codes partenaires : jamais lisibles depuis l'app, vérifiés par activate_partner_code
create table if not exists public.partner_codes (
  code text primary key,
  user_id uuid references auth.users(id) on delete cascade,   -- code personnel (null = tout compte)
  expires_at timestamptz not null default now() + interval '30 days',
  used_at timestamptz,
  used_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.partner_codes enable row level security; -- aucune politique : inaccessible depuis l'app

create or replace function public.activate_partner_code(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare c public.partner_codes; uid uuid := auth.uid();
begin
  if uid is null then return 'invalide'; end if;
  select * into c from public.partner_codes where code = upper(trim(p_code)) for update;
  if not found then return 'invalide'; end if;
  if c.user_id is not null and c.user_id <> uid then return 'invalide'; end if;
  if c.used_at is not null then return 'deja_utilise'; end if;
  if c.expires_at < now() then return 'expire'; end if;
  update public.partner_codes set used_at = now(), used_by = uid where code = c.code;
  update public.profiles set partner_status = 'actif', is_producer = true where id = uid;
  update public.partner_applications set status = 'actif' where user_id = uid and status in ('en_attente','approuve');
  return 'ok';
end; $$;
revoke all on function public.activate_partner_code(text) from public, anon;
grant execute on function public.activate_partner_code(text) to authenticated;

-- Dépôt de candidature : passe le profil « en attente »
create or replace function public.submit_partner_application(p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if (select partner_status from public.profiles where id = uid) in ('actif','suspendu') then raise exception 'not allowed'; end if;
  insert into public.partner_applications (user_id, data) values (uid, coalesce(p_data, '{}'::jsonb));
  update public.profiles set partner_status = 'en_attente' where id = uid;
end; $$;
revoke all on function public.submit_partner_application(jsonb) from public, anon;
grant execute on function public.submit_partner_application(jsonb) to authenticated;

-- Admin : décision sur une candidature (approbation => code personnel généré et renvoyé)
drop function if exists public.admin_set_application(uuid, text, text);
create or replace function public.admin_set_application(p_id uuid, p_status text, p_note text default null) returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid; new_code text;
begin
  perform public._assert_admin();
  update public.partner_applications set status = p_status, admin_note = p_note, decided_at = now() where id = p_id returning user_id into uid;
  update public.profiles set partner_status = p_status, is_producer = (p_status in ('approuve','actif')) where id = uid;
  if p_status = 'approuve' then
    new_code := 'CINE-' || to_char(now(), 'YYYY') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
    insert into public.partner_codes (code, user_id) values (new_code, uid);
    return new_code;
  end if;
  return null;
end; $$;

-- Admin : suspendre / réactiver un partenaire
create or replace function public.admin_set_partner_status(p_user uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._assert_admin();
  update public.profiles set partner_status = p_status, is_producer = (p_status = 'actif') where id = p_user;
end; $$;

do $$ declare f text; begin
  foreach f in array array['admin_set_application(uuid,text,text)','admin_set_partner_status(uuid,text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
