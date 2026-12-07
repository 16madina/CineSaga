-- ===== Notifications push (Expo Push) =====
-- Chaque ligne insérée dans `notifications` est aussi envoyée en push aux téléphones de l'utilisateur
-- (via pg_net → https://exp.host), si ses préférences l'autorisent.
create extension if not exists pg_net with schema extensions;

create table if not exists public.push_tokens (
  token      text primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  platform   text,
  updated_at timestamptz not null default now()
);
alter table public.push_tokens enable row level security;
drop policy if exists "push: les miens" on public.push_tokens;
create policy "push: les miens" on public.push_tokens for all using (user_id = auth.uid()) with check (user_id = auth.uid());

alter table public.profiles add column if not exists notif_prefs jsonb not null
  default '{"episodes": true, "creators": true, "studio": true, "promos": true}';

-- Enregistre le jeton de l'appareil (un jeton change de propriétaire si un autre compte se connecte)
create or replace function public.register_push_token(p_token text, p_platform text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  insert into push_tokens (token, user_id, platform, updated_at) values (p_token, auth.uid(), p_platform, now())
  on conflict (token) do update set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();
end; $$;

-- Envoi push à chaque nouvelle notification
create or replace function public._push_notification() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare
  prefs jsonb; pref text; msgs jsonb;
begin
  select notif_prefs into prefs from profiles where id = new.user_id;
  pref := case new.kind
    when 'nouvel_episode' then 'episodes'
    when 'nouvelle_serie' then 'creators'
    when 'annonce' then 'promos'
    else 'studio' end;
  if coalesce((prefs ->> pref)::boolean, true) = false then return new; end if;

  select jsonb_agg(jsonb_build_object('to', t.token, 'title', new.title, 'body', new.body, 'sound', 'default',
                                      'data', new.data || jsonb_build_object('notification_id', new.id)))
    into msgs from push_tokens t where t.user_id = new.user_id;
  if msgs is null then return new; end if;

  perform net.http_post(url := 'https://exp.host/--/api/v2/push/send', body := msgs,
                        headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb);
  return new;
end; $$;
drop trigger if exists notifications_push on public.notifications;
create trigger notifications_push after insert on public.notifications for each row execute function public._push_notification();

-- Production validée / refusée → le créateur ; nouvelle série publiée → les abonnés de la chaîne
create or replace function public._notify_production_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid; chan text;
begin
  if new.status is not distinct from old.status then return new; end if;
  select owner_id, name into owner, chan from producers where id = new.producer_id;
  if new.status = 'publiee' then
    if owner is not null then
      insert into notifications (user_id, kind, title, body, data)
      values (owner, 'validation', 'Production publiée 🎬', format('« %s » est maintenant visible sur Ciné Saga.', new.title),
              jsonb_build_object('url', '/series/' || new.slug));
    end if;
    insert into notifications (user_id, kind, title, body, data)
    select f.user_id, 'nouvelle_serie', format('Nouveau sur %s', chan), format('« %s » vient de sortir. Regardez le premier épisode !', new.title),
           jsonb_build_object('url', '/series/' || new.slug)
    from follows f where f.producer_id = new.producer_id and f.user_id is distinct from owner;
  elsif new.status = 'refusee' and owner is not null then
    insert into notifications (user_id, kind, title, body, data)
    values (owner, 'validation', 'Production à revoir', format('« %s » n’a pas été validée. Consultez Mes productions.', new.title),
            jsonb_build_object('url', '/studio/productions'));
  end if;
  return new;
end; $$;
drop trigger if exists productions_notify on public.productions;
create trigger productions_notify after update of status on public.productions for each row execute function public._notify_production_status();

-- Nouvel épisode prêt sur une série déjà publiée → ceux qui l'ont dans Ma liste ou suivent la chaîne
-- (une seule notification par série et par personne toutes les 6 h, pour ne pas inonder lors d'un import)
create or replace function public._notify_new_episode() returns trigger
language plpgsql security definer set search_path = public as $$
declare p record;
begin
  if new.status <> 'pret' or (tg_op = 'UPDATE' and old.status = 'pret') then return new; end if;
  select pr.id, pr.slug, pr.title, pr.status, pr.published_at, pr.producer_id into p from productions pr where pr.id = new.production_id;
  if p.status <> 'publiee' or p.published_at > now() - interval '10 minutes' then return new; end if;
  insert into notifications (user_id, kind, title, body, data)
  select u.uid, 'nouvel_episode', p.title, format('Nouvel épisode disponible : Ép. %s', new.number),
         jsonb_build_object('url', '/series/' || p.slug, 'production_id', p.id)
  from (select user_id uid from watchlist where production_id = p.id
        union select user_id from follows where producer_id = p.producer_id) u
  where not exists (select 1 from notifications n where n.user_id = u.uid and n.kind = 'nouvel_episode'
                      and n.data ->> 'production_id' = p.id::text and n.created_at > now() - interval '6 hours');
  return new;
end; $$;
drop trigger if exists episodes_notify on public.episodes;
create trigger episodes_notify after insert or update of status on public.episodes for each row execute function public._notify_new_episode();

-- Annonce de l'administration à tous les comptes
create or replace function public.admin_broadcast(p_title text, p_body text, p_url text default null) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  perform public._assert_admin();
  if coalesce(trim(p_title), '') = '' then raise exception 'titre requis'; end if;
  insert into notifications (user_id, kind, title, body, data)
  select id, 'annonce', trim(p_title), trim(p_body), case when p_url is null then '{}'::jsonb else jsonb_build_object('url', p_url) end
  from profiles;
  get diagnostics n = row_count;
  return n;
end; $$;

do $$ declare f text; begin
  foreach f in array array['register_push_token(text,text)','admin_broadcast(text,text,text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  foreach f in array array['_push_notification()','_notify_production_status()','_notify_new_episode()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;
