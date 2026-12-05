-- Publier / masquer depuis l'administration : met aussi à jour le statut (le catalogue n'affiche que « publiee »)
create or replace function public.admin_set_published(p_production uuid, p_published boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._assert_admin();
  update public.productions
     set published_at = case when p_published then coalesce(published_at, now()) else null end,
         status = case when p_published then 'publiee'::production_status else 'soumise'::production_status end
   where id = p_production;
end; $$;
