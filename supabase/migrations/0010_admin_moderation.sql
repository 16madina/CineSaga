-- ===== Administration : file de validation des productions =====
create or replace function public.admin_pending_productions(p_status text default 'soumise')
returns table (id uuid, slug text, title text, type text, status text, poster_url text, channel text, owner_email text,
               episodes bigint, ready bigint, trailer_ready boolean, rights boolean, created_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  perform public._assert_admin();
  return query
  select p.id, p.slug, p.title, p.type::text, p.status::text, p.poster_url, pr.name, u.email::text,
         (select count(*) from episodes e where e.production_id = p.id),
         (select count(*) from episodes e where e.production_id = p.id and e.status = 'pret'),
         p.trailer_playback_id is not null, p.rights_confirmed, p.created_at
  from productions p join producers pr on pr.id = p.producer_id left join auth.users u on u.id = pr.owner_id
  where p_status = 'tous' or p.status::text = p_status
  order by p.created_at desc;
end; $$;

-- Décision : publier (visible par tous) ou refuser (retour au créateur)
create or replace function public.admin_set_production_status(p_production uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._assert_admin();
  if p_status not in ('publiee', 'refusee', 'soumise') then raise exception 'statut invalide'; end if;
  update productions set status = p_status::production_status,
    published_at = case when p_status = 'publiee' then coalesce(published_at, now()) else null end
  where id = p_production;
end; $$;

do $$ declare f text; begin
  foreach f in array array['admin_pending_productions(text)','admin_set_production_status(uuid,text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
