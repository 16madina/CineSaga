-- ===== Studio : le créateur corrige sa production (même publiée) : titre, résumé, affiche, bannière =====
create or replace function public.studio_update_production(p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if not exists (select 1 from productions x join producers pr on pr.id = x.producer_id where x.id = p_id and pr.owner_id = auth.uid())
    then raise exception 'forbidden'; end if;
  if p ? 'title' and length(trim(p->>'title')) = 0 then raise exception 'titre vide'; end if;
  update productions set
    title            = case when p ? 'title' then left(trim(p->>'title'), 120) else title end,
    synopsis         = case when p ? 'synopsis' then left(p->>'synopsis', 2000) else synopsis end,
    poster_url       = case when p ? 'poster_url' then p->>'poster_url' else poster_url end,
    banner_url       = case when p ? 'banner_url' then p->>'banner_url' else banner_url end,
    poster_has_title = case when p ? 'poster_has_title' then (p->>'poster_has_title')::boolean else poster_has_title end
  where id = p_id;
end; $$;
revoke all on function public.studio_update_production(uuid, jsonb) from public, anon;
grant execute on function public.studio_update_production(uuid, jsonb) to authenticated;
