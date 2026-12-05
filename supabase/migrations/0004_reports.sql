-- Signalements de contenus (modération UGC : Apple 1.2, Google Play)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid default auth.uid() references auth.users(id) on delete set null,
  target_producer text,
  target_production text,
  reason text not null check (char_length(reason) between 1 and 1000),
  status text not null default 'nouveau',
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
create policy "insert own report" on public.reports for insert to anon, authenticated with check (reporter_id is null or reporter_id = auth.uid());
