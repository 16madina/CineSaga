-- ===== Notifications push : automatisations (façon ReelShort / DramaBox) + envoi ciblé =====
create extension if not exists pg_cron;

-- Réglages des envois automatiques, modifiables dans Administration › Notifications push
create table if not exists public.push_automations (
  key         text primary key,
  enabled     boolean not null default true,
  title       text not null,
  body        text not null,
  delay_hours numeric not null default 0,
  sort        integer not null default 0
);
alter table public.push_automations enable row level security; -- lecture/écriture via fonctions admin uniquement

insert into public.push_automations (key, enabled, title, body, delay_hours, sort) values
  ('reprise_1',     true,  '{serie} 🎬', 'L’épisode {episode} vous attend… Que va-t-il se passer ensuite ?', 3, 1),
  ('reprise_2',     true,  'Ne restez pas sur ce suspense !', 'Reprenez {serie} à l’épisode {episode}.', 24, 2),
  ('inactif_3j',    true,  'Vos séries vous attendent 🍿', 'De nouvelles histoires sont arrivées sur Ciné Saga. Venez voir !', 72, 3),
  ('inactif_7j',    true,  'Ça fait longtemps !', 'Découvrez les nouveautés de la semaine sur Ciné Saga.', 168, 4),
  ('nouvelle_serie', true, 'Nouvelle série : {serie}', 'Regardez le premier épisode gratuitement dès maintenant.', 0, 5),
  ('nouvel_episode', true, '{serie}', 'Nouvel épisode disponible : Ép. {episode}', 0, 6)
on conflict (key) do nothing;

-- Réglages généraux : heures calmes et plafond quotidien (heure de Côte d’Ivoire / UTC par défaut)
insert into public.platform_settings (key, value) values
  ('push_quiet_start', '22'), ('push_quiet_end', '8'), ('push_daily_cap', '2'), ('push_timezone', '"Africa/Abidjan"')
on conflict (key) do nothing;

create or replace function public._push_setting(k text, d text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select trim(both '"' from value::text) from platform_settings where key = k), d) $$;

create or replace function public._fill(t text, serie text, ep text) returns text
language sql immutable as $$ select replace(replace(t, '{serie}', coalesce(serie, '')), '{episode}', coalesce(ep, '')) $$;

-- Préférences : reprise → nouveaux épisodes ; relance → annonces
create or replace function public._push_notification() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare prefs jsonb; pref text; msgs jsonb;
begin
  select notif_prefs into prefs from profiles where id = new.user_id;
  pref := case new.kind
    when 'nouvel_episode' then 'episodes' when 'reprise' then 'episodes'
    when 'nouvelle_serie' then 'creators'
    when 'annonce' then 'promos' when 'relance' then 'promos'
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

-- Publication : le créateur + (si activé) tout le monde, sinon seulement les abonnés de la chaîne
create or replace function public._notify_production_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid; chan text; a record;
begin
  if new.status is not distinct from old.status then return new; end if;
  select owner_id, name into owner, chan from producers where id = new.producer_id;
  if new.status = 'publiee' then
    if owner is not null then
      insert into notifications (user_id, kind, title, body, data)
      values (owner, 'validation', 'Production publiée 🎬', format('« %s » est maintenant visible sur Ciné Saga.', new.title),
              jsonb_build_object('url', '/series/' || new.slug));
    end if;
    select * into a from push_automations where key = 'nouvelle_serie';
    insert into notifications (user_id, kind, title, body, data)
    select u.id, 'nouvelle_serie', _fill(a.title, new.title, '1'), _fill(a.body, new.title, '1'),
           jsonb_build_object('url', '/series/' || new.slug, 'production_id', new.id)
    from profiles u
    where u.id is distinct from owner
      and (coalesce(a.enabled, false) or exists (select 1 from follows f where f.producer_id = new.producer_id and f.user_id = u.id));
  elsif new.status = 'refusee' and owner is not null then
    insert into notifications (user_id, kind, title, body, data)
    values (owner, 'validation', 'Production à revoir', format('« %s » n’a pas été validée. Consultez Mes productions.', new.title),
            jsonb_build_object('url', '/studio/productions'));
  end if;
  return new;
end; $$;

create or replace function public._notify_new_episode() returns trigger
language plpgsql security definer set search_path = public as $$
declare p record; a record;
begin
  if new.status <> 'pret' or (tg_op = 'UPDATE' and old.status = 'pret') then return new; end if;
  select * into a from push_automations where key = 'nouvel_episode';
  if not coalesce(a.enabled, true) then return new; end if;
  select pr.id, pr.slug, pr.title, pr.status, pr.published_at, pr.producer_id into p from productions pr where pr.id = new.production_id;
  if p.status <> 'publiee' or p.published_at > now() - interval '10 minutes' then return new; end if;
  insert into notifications (user_id, kind, title, body, data)
  select u.uid, 'nouvel_episode', _fill(a.title, p.title, new.number::text), _fill(a.body, p.title, new.number::text),
         jsonb_build_object('url', '/series/' || p.slug, 'production_id', p.id)
  from (select user_id uid from watchlist where production_id = p.id
        union select user_id from follows where producer_id = p.producer_id
        union select user_id from watch_progress where production_id = p.id) u
  where not exists (select 1 from notifications n where n.user_id = u.uid and n.kind = 'nouvel_episode'
                      and n.data ->> 'production_id' = p.id::text and n.created_at > now() - interval '6 hours');
  return new;
end; $$;

-- Tourne toutes les heures : rappels « reprendre la série » et relances des inactifs
create or replace function public.run_push_automations() returns integer
language plpgsql security definer set search_path = public as $$
declare
  tz text := _push_setting('push_timezone', 'UTC');
  qs int := _push_setting('push_quiet_start', '22')::int;
  qe int := _push_setting('push_quiet_end', '8')::int;
  cap int := _push_setting('push_daily_cap', '2')::int;
  h int := extract(hour from now() at time zone tz);
  a record; r record; total int := 0; n int;
begin
  -- heures calmes (ex. 22 h → 8 h)
  if (qs > qe and (h >= qs or h < qe)) or (qs < qe and h >= qs and h < qe) then return 0; end if;

  -- Reprise d'une série commencée et non terminée (2 rappels maximum par arrêt)
  for a in select * from push_automations where key in ('reprise_1', 'reprise_2') and enabled order by sort loop
    for r in
      with last as (
        select wp.user_id, wp.production_id, max(wp.updated_at) at_
        from watch_progress wp group by wp.user_id, wp.production_id
      ), nxt as (
        select l.*, pr.title, pr.slug,
          (select min(e.number) from episodes e where e.production_id = l.production_id and e.status = 'pret'
             and not exists (select 1 from watch_progress w where w.user_id = l.user_id and w.episode_id = e.id and w.completed)) ep
        from last l join productions pr on pr.id = l.production_id and pr.status = 'publiee'
      )
      select * from nxt
      where ep is not null
        and at_ < now() - make_interval(secs => a.delay_hours * 3600)
        and at_ > now() - interval '14 days'
        and (select count(*) from notifications n where n.user_id = nxt.user_id and n.kind = 'reprise'
               and n.data ->> 'production_id' = nxt.production_id::text and n.created_at > nxt.at_)
            = case a.key when 'reprise_1' then 0 else 1 end
        and (select count(*) from notifications n where n.user_id = nxt.user_id and n.kind in ('reprise','relance','nouvel_episode','nouvelle_serie','annonce')
               and n.created_at > now() - interval '24 hours') < cap
    loop
      insert into notifications (user_id, kind, title, body, data)
      values (r.user_id, 'reprise', _fill(a.title, r.title, r.ep::text), _fill(a.body, r.title, r.ep::text),
              jsonb_build_object('url', '/series/' || r.slug, 'production_id', r.production_id, 'step', a.key));
      total := total + 1;
    end loop;
  end loop;

  -- Relance des personnes qui ne sont pas revenues depuis X jours
  for a in select * from push_automations where key in ('inactif_3j', 'inactif_7j') and enabled order by sort loop
    insert into notifications (user_id, kind, title, body, data)
    select u.id, 'relance', a.title, a.body, jsonb_build_object('url', '/', 'step', a.key)
    from profiles u
    cross join lateral (select coalesce(max(updated_at), u.created_at) seen from watch_progress w where w.user_id = u.id) s
    where s.seen < now() - make_interval(secs => a.delay_hours * 3600)
      and s.seen > now() - interval '60 days'
      and exists (select 1 from push_tokens t where t.user_id = u.id)
      and not exists (select 1 from notifications n where n.user_id = u.id and n.kind = 'relance'
                        and n.data ->> 'step' = a.key and n.created_at > s.seen)
      and (select count(*) from notifications n where n.user_id = u.id and n.created_at > now() - interval '24 hours') < cap;
    get diagnostics n = row_count; total := total + n;
  end loop;
  return total;
end; $$;
revoke all on function public.run_push_automations() from public, anon, authenticated;

do $$ begin
  perform cron.unschedule('push-automations') where exists (select 1 from cron.job where jobname = 'push-automations');
  perform cron.schedule('push-automations', '7 * * * *', 'select public.run_push_automations()');
end $$;

-- ===== Fonctions pour l'onglet admin =====
create or replace function public.admin_push_overview() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public._assert_admin();
  return jsonb_build_object(
    'devices', (select count(*) from push_tokens),
    'users_with_device', (select count(distinct user_id) from push_tokens),
    'users', (select count(*) from profiles),
    'sent_24h', (select count(*) from notifications where created_at > now() - interval '24 hours'),
    'read_7d', (select count(*) from notifications where read_at is not null and created_at > now() - interval '7 days'),
    'sent_7d', (select count(*) from notifications where created_at > now() - interval '7 days'),
    'quiet_start', _push_setting('push_quiet_start', '22')::int,
    'quiet_end', _push_setting('push_quiet_end', '8')::int,
    'daily_cap', _push_setting('push_daily_cap', '2')::int,
    'automations', (select jsonb_agg(to_jsonb(a) order by a.sort) from push_automations a),
    'history', (select jsonb_agg(h) from (
       select title, body, max(created_at) sent_at, count(*) recipients, count(read_at) opened
       from notifications where kind = 'annonce'
       group by title, body, date_trunc('minute', created_at)
       order by max(created_at) desc limit 15) h)
  );
end; $$;

create or replace function public.admin_push_update_automation(p_key text, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._assert_admin();
  update push_automations set
    enabled = coalesce((p ->> 'enabled')::boolean, enabled),
    title = coalesce(nullif(trim(p ->> 'title'), ''), title),
    body = coalesce(nullif(trim(p ->> 'body'), ''), body),
    delay_hours = coalesce((p ->> 'delay_hours')::numeric, delay_hours)
  where key = p_key;
end; $$;

create or replace function public.admin_push_settings(p_quiet_start int, p_quiet_end int, p_daily_cap int) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._assert_admin();
  insert into platform_settings (key, value) values
    ('push_quiet_start', to_jsonb(p_quiet_start)), ('push_quiet_end', to_jsonb(p_quiet_end)), ('push_daily_cap', to_jsonb(p_daily_cap))
  on conflict (key) do update set value = excluded.value;
end; $$;

-- Envoi manuel avec ciblage
create or replace function public.admin_broadcast(p_title text, p_body text, p_url text default null, p_audience text default 'tous')
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  perform public._assert_admin();
  if coalesce(trim(p_title), '') = '' then raise exception 'titre requis'; end if;
  insert into notifications (user_id, kind, title, body, data)
  select u.id, 'annonce', trim(p_title), trim(p_body),
         case when coalesce(p_url, '') = '' then '{}'::jsonb else jsonb_build_object('url', p_url) end
  from profiles u
  where case p_audience
    when 'actifs'    then exists (select 1 from watch_progress w where w.user_id = u.id and w.updated_at > now() - interval '7 days')
    when 'inactifs'  then not exists (select 1 from watch_progress w where w.user_id = u.id and w.updated_at > now() - interval '7 days')
    when 'en_cours'  then exists (select 1 from watch_progress w where w.user_id = u.id and not w.completed and w.updated_at > now() - interval '30 days')
    when 'createurs' then exists (select 1 from producers p where p.owner_id = u.id)
    when 'moi'       then u.id = auth.uid()
    else true end;
  get diagnostics n = row_count;
  return n;
end; $$;

drop function if exists public.admin_broadcast(text, text, text);

do $$ declare f text; begin
  foreach f in array array['admin_push_overview()','admin_push_update_automation(text,jsonb)','admin_push_settings(int,int,int)','admin_broadcast(text,text,text,text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
notify pgrst, 'reload schema';
