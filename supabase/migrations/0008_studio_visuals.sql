-- ===== Studio : visuels (affiche, bannière) et bande-annonce (Bunny Stream) =====
alter table public.productions add column if not exists trailer_asset_id text;      -- vidéo Bunny de la bande-annonce
alter table public.productions add column if not exists poster_has_title boolean not null default true; -- titre déjà dessiné sur l'affiche
grant update (poster_has_title) on public.productions to authenticated;

-- la création renvoie aussi la chaîne (dossier de stockage des affiches)
create or replace function public.studio_create_production(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); prid uuid; pid uuid; base text; ep jsonb; i int := 0; ids jsonb := '[]'::jsonb; eid uuid;
  st text := coalesce(p->>'status', 'brouillon');
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if (select partner_status from profiles where id = uid) <> 'actif' and not public.is_admin() then raise exception 'not a partner'; end if;
  if st not in ('brouillon', 'soumise') then st := 'brouillon'; end if;
  select id into prid from producers where owner_id = uid order by created_at limit 1;
  if prid is null then
    insert into producers (owner_id, slug, name)
    values (uid, 'chaine-' || substr(replace(uid::text, '-', ''), 1, 10), coalesce(nullif(p->>'channel_name', ''), (select display_name from profiles where id = uid), 'Ma chaîne'))
    returning id into prid;
  end if;
  base := lower(regexp_replace(translate(coalesce(p->>'title', 'production'), 'àâäéèêëîïôöùûüçÀÂÉÈÊÎÔÙÛÇ''', 'aaaeeeeiioouuucAAEEEIOUUC '), '[^a-zA-Z0-9]+', '-', 'g'));
  insert into productions (producer_id, slug, title, synopsis, type, origin, genres, country, languages, age_rating, is_free, free_episodes, in_premium_catalog, rights_confirmed, status, poster_has_title)
  values (prid, trim(both '-' from base) || '-' || substr(md5(gen_random_uuid()::text), 1, 5), p->>'title', p->>'synopsis',
          coalesce(p->>'type', 'serie')::production_type, coalesce(p->>'origin', 'traditionnelle')::production_origin,
          coalesce(array(select jsonb_array_elements_text(p->'genres')), '{}'), p->>'country', array[coalesce(p->>'language', 'fr')],
          coalesce(p->>'age_rating', 'Tous'), coalesce((p->>'is_free')::boolean, false), coalesce((p->>'free_episodes')::int, 0),
          coalesce((p->>'premium')::boolean, false), coalesce((p->>'rights')::boolean, false), st::production_status,
          coalesce((p->>'poster_has_title')::boolean, true))
  returning id into pid;
  for ep in select * from jsonb_array_elements(coalesce(p->'episodes', '[]'::jsonb)) loop
    i := i + 1;
    insert into episodes (production_id, number, title, is_free, status)
    values (pid, i, coalesce(nullif(ep->>'title', ''), 'Épisode ' || i), i <= coalesce((p->>'free_episodes')::int, 0), 'import')
    returning id into eid;
    ids := ids || to_jsonb(eid);
  end loop;
  return jsonb_build_object('production_id', pid, 'producer_id', prid, 'episode_ids', ids);
end; $$;
revoke all on function public.studio_create_production(jsonb) from public, anon;
grant execute on function public.studio_create_production(jsonb) to authenticated;
