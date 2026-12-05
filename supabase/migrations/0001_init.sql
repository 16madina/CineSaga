-- ════════════════════════════════════════════════════════════════
-- CINÉ SAGA — schéma initial
-- Spectateurs, producteurs, productions, épisodes, monétisation,
-- notifications et réglages plateforme. RLS activé partout.
-- ════════════════════════════════════════════════════════════════

-- ── Types ───────────────────────────────────────────────────────
create type production_type   as enum ('film', 'serie', 'mini_serie');
create type production_origin as enum ('traditionnelle', 'assistee_ia', 'generee_ia');
create type production_status as enum ('brouillon', 'soumise', 'publiee', 'refusee', 'programmee');
create type episode_status    as enum ('import', 'encodage', 'pret', 'erreur');
create type credit_kind       as enum ('achat_credits', 'deblocage_episode', 'deblocage_serie', 'remboursement', 'bonus');
create type withdrawal_status as enum ('demandee', 'en_cours', 'versee', 'refusee');

-- ── Utilitaire updated_at ───────────────────────────────────────
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

-- ── Profils (1 par compte) ──────────────────────────────────────
create table public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  display_name    text,
  avatar_url      text,
  language        text not null default 'fr',
  favorite_genres text[] not null default '{}',
  credits         integer not null default 0 check (credits >= 0),
  premium_until   timestamptz,
  is_producer     boolean not null default false,
  parental_control boolean not null default false,
  data_saver      boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();

-- Création automatique du profil à l'inscription
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'), new.raw_user_meta_data->>'avatar_url');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ── Chaînes producteurs ─────────────────────────────────────────
create table public.producers (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid references public.profiles(id) on delete set null,
  slug        text unique not null,
  name        text not null,
  country     text,
  bio         text,
  avatar_url  text,
  banner_url  text,
  verified    boolean not null default false,
  followers_count integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index on public.producers (owner_id);
create trigger producers_updated before update on public.producers for each row execute function public.set_updated_at();

-- ── Productions ─────────────────────────────────────────────────
create table public.productions (
  id            uuid primary key default gen_random_uuid(),
  producer_id   uuid not null references public.producers(id) on delete cascade,
  slug          text unique not null,
  title         text not null,
  tagline       text,
  synopsis      text,
  type          production_type not null default 'serie',
  origin        production_origin not null default 'traditionnelle',
  genres        text[] not null default '{}',
  country       text,
  languages     text[] not null default '{fr}',
  age_rating    text not null default 'Tous',
  release_year  integer,
  is_original   boolean not null default false,
  is_free       boolean not null default false,
  free_episodes integer not null default 0,
  in_premium_catalog boolean not null default false,
  vertical      boolean not null default true,
  poster_url    text,
  banner_url    text,
  hero_url      text,
  trailer_playback_id text,
  rating        numeric(2,1) not null default 0,
  views_count   bigint not null default 0,
  status        production_status not null default 'brouillon',
  rights_confirmed boolean not null default false,
  scheduled_at  timestamptz,
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index on public.productions (producer_id);
create index on public.productions (status, published_at desc);
create index on public.productions using gin (genres);
create trigger productions_updated before update on public.productions for each row execute function public.set_updated_at();

-- ── Épisodes ────────────────────────────────────────────────────
create table public.episodes (
  id             uuid primary key default gen_random_uuid(),
  production_id  uuid not null references public.productions(id) on delete cascade,
  season         integer not null default 1,
  number         integer not null,
  title          text not null,
  description    text,
  duration_sec   integer not null default 0,
  is_free        boolean not null default false,
  price_credits  integer not null default 30,
  thumbnail_url  text,
  video_asset_id text,      -- identifiant Mux / Cloudflare Stream
  playback_id    text,      -- identifiant de lecture
  subtitles      jsonb not null default '[]',
  status         episode_status not null default 'import',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (production_id, season, number)
);
create trigger episodes_updated before update on public.episodes for each row execute function public.set_updated_at();

-- ── Interactions spectateurs ────────────────────────────────────
create table public.follows (
  user_id     uuid references public.profiles(id) on delete cascade,
  producer_id uuid references public.producers(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, producer_id)
);

create table public.watchlist (
  user_id       uuid references public.profiles(id) on delete cascade,
  production_id uuid references public.productions(id) on delete cascade,
  created_at    timestamptz not null default now(),
  primary key (user_id, production_id)
);

create table public.watch_progress (
  user_id       uuid references public.profiles(id) on delete cascade,
  episode_id    uuid references public.episodes(id) on delete cascade,
  production_id uuid not null references public.productions(id) on delete cascade,
  position_sec  integer not null default 0,
  completed     boolean not null default false,
  updated_at    timestamptz not null default now(),
  primary key (user_id, episode_id)
);
create index on public.watch_progress (user_id, updated_at desc);

create table public.reviews (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  production_id uuid not null references public.productions(id) on delete cascade,
  stars         integer not null check (stars between 1 and 5),
  body          text,
  created_at    timestamptz not null default now(),
  unique (user_id, production_id)
);

-- ── Monétisation ────────────────────────────────────────────────
create table public.unlocks (
  user_id       uuid references public.profiles(id) on delete cascade,
  episode_id    uuid references public.episodes(id) on delete cascade,
  credits_spent integer not null default 0,
  created_at    timestamptz not null default now(),
  primary key (user_id, episode_id)
);

create table public.credit_transactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  kind        credit_kind not null,
  amount      integer not null,           -- + achat, − dépense
  store_ref   text,                       -- reçu App Store / Google Play / RevenueCat
  meta        jsonb not null default '{}',
  created_at  timestamptz not null default now()
);
create index on public.credit_transactions (user_id, created_at desc);

-- Revenus des producteurs (calculés côté serveur)
create table public.producer_earnings (
  id            uuid primary key default gen_random_uuid(),
  producer_id   uuid not null references public.producers(id) on delete cascade,
  production_id uuid references public.productions(id) on delete set null,
  gross_amount  numeric(12,2) not null,
  commission    numeric(12,2) not null,
  net_amount    numeric(12,2) not null,
  currency      text not null default 'CAD',
  period_start  date,
  period_end    date,
  available_at  timestamptz,
  created_at    timestamptz not null default now()
);
create index on public.producer_earnings (producer_id, created_at desc);

create table public.withdrawals (
  id          uuid primary key default gen_random_uuid(),
  producer_id uuid not null references public.producers(id) on delete cascade,
  amount      numeric(12,2) not null check (amount > 0),
  currency    text not null default 'CAD',
  method      text not null,              -- virement, mobile money, paypal
  status      withdrawal_status not null default 'demandee',
  created_at  timestamptz not null default now(),
  processed_at timestamptz
);

-- ── Notifications ───────────────────────────────────────────────
create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  kind       text not null,               -- nouvel_episode, achat, validation, revenus…
  title      text not null,
  body       text,
  data       jsonb not null default '{}',
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notifications (user_id, created_at desc);

-- ── Réglages plateforme (commission configurable, etc.) ─────────
create table public.platform_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);
insert into public.platform_settings (key, value) values
  ('commission_rate',        '0.30'),
  ('credits_per_episode',    '30'),
  ('series_unlock_discount', '0.40'),
  ('currency',               '"CAD"');

-- ════════════════════════════════════════════════════════════════
-- Sécurité (RLS)
-- ════════════════════════════════════════════════════════════════
alter table public.profiles            enable row level security;
alter table public.producers           enable row level security;
alter table public.productions         enable row level security;
alter table public.episodes            enable row level security;
alter table public.follows             enable row level security;
alter table public.watchlist           enable row level security;
alter table public.watch_progress      enable row level security;
alter table public.reviews             enable row level security;
alter table public.unlocks             enable row level security;
alter table public.credit_transactions enable row level security;
alter table public.producer_earnings   enable row level security;
alter table public.withdrawals         enable row level security;
alter table public.notifications       enable row level security;
alter table public.platform_settings   enable row level security;

-- Le producteur connecté possède-t-il cette chaîne ?
create or replace function public.owns_producer(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.producers where id = pid and owner_id = auth.uid())
$$;

-- Profils : chacun lit et modifie le sien (crédits / premium modifiés uniquement côté serveur)
create policy "profil: lecture perso"  on public.profiles for select using (id = auth.uid());
create policy "profil: maj perso"      on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid());
-- (les droits par colonne ne s'appliquent que si le droit global est retiré)
revoke update on public.profiles from authenticated, anon;
grant update (display_name, avatar_url, language, favorite_genres, parental_control, data_saver) on public.profiles to authenticated;

-- Chaînes : lecture publique, gestion par le propriétaire
create policy "chaînes: lecture publique" on public.producers for select using (true);
create policy "chaînes: création"         on public.producers for insert to authenticated with check (owner_id = auth.uid());
create policy "chaînes: maj propriétaire" on public.producers for update using (owner_id = auth.uid());
revoke update on public.producers from authenticated, anon;
grant update (slug, name, country, bio, avatar_url, banner_url) on public.producers to authenticated;

-- Productions : publiées visibles par tous ; le producteur voit et gère les siennes
create policy "productions: publiées"      on public.productions for select using (status = 'publiee' or public.owns_producer(producer_id));
create policy "productions: création"      on public.productions for insert to authenticated with check (public.owns_producer(producer_id));
create policy "productions: maj producteur" on public.productions for update using (public.owns_producer(producer_id))
  with check (public.owns_producer(producer_id) and status in ('brouillon', 'soumise', 'programmee'));
create policy "productions: suppr brouillon" on public.productions for delete using (public.owns_producer(producer_id) and status = 'brouillon');
revoke update on public.productions from authenticated, anon;
grant update (slug, title, tagline, synopsis, type, origin, genres, country, languages, age_rating, release_year,
  is_free, free_episodes, in_premium_catalog, vertical, poster_url, banner_url, hero_url, trailer_playback_id,
  status, rights_confirmed, scheduled_at) on public.productions to authenticated;

-- Épisodes : visibles si la production l'est (le lien vidéo des épisodes payants sera signé côté serveur)
create policy "épisodes: lecture" on public.episodes for select using (
  exists (select 1 from public.productions p where p.id = production_id and (p.status = 'publiee' or public.owns_producer(p.producer_id))));
create policy "épisodes: gestion producteur" on public.episodes for all using (
  exists (select 1 from public.productions p where p.id = production_id and public.owns_producer(p.producer_id)))
  with check (exists (select 1 from public.productions p where p.id = production_id and public.owns_producer(p.producer_id)));

-- Données personnelles : uniquement les siennes
create policy "abonnements: perso" on public.follows        for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "ma liste: perso"    on public.watchlist      for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "progression: perso" on public.watch_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notifs: lecture"    on public.notifications  for select using (user_id = auth.uid());
create policy "notifs: marquer lu" on public.notifications  for update using (user_id = auth.uid());

-- Avis : lecture publique, écriture par l'auteur
create policy "avis: lecture publique" on public.reviews for select using (true);
create policy "avis: auteur"           on public.reviews for insert to authenticated with check (user_id = auth.uid());
create policy "avis: maj auteur"       on public.reviews for update using (user_id = auth.uid());
create policy "avis: suppr auteur"     on public.reviews for delete using (user_id = auth.uid());

-- Achats et déblocages : lecture seule pour l'utilisateur (écriture via fonctions serveur / webhooks des stores)
create policy "déblocages: lecture perso"   on public.unlocks             for select using (user_id = auth.uid());
create policy "transactions: lecture perso" on public.credit_transactions for select using (user_id = auth.uid());

-- Revenus et retraits : visibles par le producteur propriétaire
create policy "revenus: producteur"  on public.producer_earnings for select using (public.owns_producer(producer_id));
create policy "retraits: lecture"    on public.withdrawals for select using (public.owns_producer(producer_id));
create policy "retraits: demande"    on public.withdrawals for insert to authenticated with check (public.owns_producer(producer_id) and status = 'demandee');

-- Réglages : lecture publique
create policy "réglages: lecture" on public.platform_settings for select using (true);

-- ════════════════════════════════════════════════════════════════
-- Fonctions métier (exécutées côté serveur, atomiques)
-- ════════════════════════════════════════════════════════════════

-- Débloquer un épisode avec des crédits
create or replace function public.unlock_episode(p_episode uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_price int; v_credits int;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  if exists (select 1 from unlocks where user_id = auth.uid() and episode_id = p_episode) then return true; end if;
  select price_credits into v_price from episodes where id = p_episode;
  if v_price is null then raise exception 'épisode introuvable'; end if;
  select credits into v_credits from profiles where id = auth.uid() for update;
  if v_credits < v_price then return false; end if;
  update profiles set credits = credits - v_price where id = auth.uid();
  insert into unlocks (user_id, episode_id, credits_spent) values (auth.uid(), p_episode, v_price);
  insert into credit_transactions (user_id, kind, amount, meta) values (auth.uid(), 'deblocage_episode', -v_price, jsonb_build_object('episode_id', p_episode));
  return true;
end $$;

-- Débloquer toute une série (avec remise configurable)
create or replace function public.unlock_production(p_production uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_cost int; v_discount numeric; v_credits int;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  select (value #>> '{}')::numeric into v_discount from platform_settings where key = 'series_unlock_discount';
  select coalesce(round(sum(e.price_credits) * (1 - coalesce(v_discount, 0))), 0) into v_cost
    from episodes e
   where e.production_id = p_production and not e.is_free
     and not exists (select 1 from unlocks u where u.user_id = auth.uid() and u.episode_id = e.id);
  if v_cost = 0 then return true; end if;
  select credits into v_credits from profiles where id = auth.uid() for update;
  if v_credits < v_cost then return false; end if;
  update profiles set credits = credits - v_cost where id = auth.uid();
  insert into unlocks (user_id, episode_id, credits_spent)
    select auth.uid(), e.id, 0 from episodes e
     where e.production_id = p_production and not e.is_free
    on conflict do nothing;
  insert into credit_transactions (user_id, kind, amount, meta) values (auth.uid(), 'deblocage_serie', -v_cost, jsonb_build_object('production_id', p_production));
  return true;
end $$;

-- Compteur d'abonnés maintenu automatiquement
create or replace function public.sync_followers_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update producers set followers_count = (select count(*) from follows where producer_id = coalesce(new.producer_id, old.producer_id))
   where id = coalesce(new.producer_id, old.producer_id);
  return null;
end $$;
create trigger follows_count after insert or delete on public.follows for each row execute function public.sync_followers_count();

-- ════════════════════════════════════════════════════════════════
-- Stockage des images (affiches, bannières, avatars)
-- ════════════════════════════════════════════════════════════════
insert into storage.buckets (id, name, public) values
  ('posters', 'posters', true),
  ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "images: lecture publique" on storage.objects for select using (bucket_id in ('posters', 'avatars'));
create policy "avatars: dossier perso"   on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "affiches: producteurs"    on storage.objects for insert to authenticated
  with check (bucket_id = 'posters' and public.owns_producer(((storage.foldername(name))[1])::uuid));
