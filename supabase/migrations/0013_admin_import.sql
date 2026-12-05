-- ===== Administration : remplacer les épisodes d'une production par de vraies vidéos =====
-- Supprime les épisodes existants (fictifs) et crée les nouveaux ; renvoie leurs identifiants dans l'ordre.
create or replace function public.admin_replace_episodes(p_production uuid, p_titles text[], p_free boolean default true)
returns jsonb language plpgsql security definer set search_path = public as $$
declare ids jsonb := '[]'::jsonb; eid uuid; i int;
begin
  perform public._assert_admin();
  delete from episodes where production_id = p_production;
  for i in 1 .. coalesce(array_length(p_titles, 1), 0) loop
    insert into episodes (production_id, number, title, is_free, status)
    values (p_production, i, coalesce(nullif(trim(p_titles[i]), ''), 'Épisode ' || i), p_free, 'import')
    returning id into eid;
    ids := ids || to_jsonb(eid);
  end loop;
  update productions set free_episodes = case when p_free then coalesce(array_length(p_titles, 1), 0) else free_episodes end where id = p_production;
  return ids;
end; $$;
revoke all on function public.admin_replace_episodes(uuid, text[], boolean) from public, anon;
grant execute on function public.admin_replace_episodes(uuid, text[], boolean) to authenticated;

-- Admin : liste de toutes les productions (pour l'import)
create or replace function public.admin_all_productions()
returns table (id uuid, slug text, title text, type text, status text, poster_url text, channel text, episodes bigint, ready bigint)
language plpgsql security definer set search_path = public as $$
begin
  perform public._assert_admin();
  return query select p.id, p.slug, p.title, p.type::text, p.status::text, p.poster_url, pr.name,
    (select count(*) from episodes e where e.production_id = p.id),
    (select count(*) from episodes e where e.production_id = p.id and e.status = 'pret')
  from productions p join producers pr on pr.id = p.producer_id order by p.title;
end; $$;
revoke all on function public.admin_all_productions() from public, anon;
grant execute on function public.admin_all_productions() to authenticated;
