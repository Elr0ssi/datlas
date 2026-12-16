-- PROPOSITION — NON APPLIQUÉE. À relire puis appliquer par le fondateur sur Supabase.
-- Faille R1 (rapport agent 7) : tout compte connecté peut écrire role = 'admin' sur son profil.
-- Correctif en deux couches, sans perte de données ni changement pour l'utilisateur :
--   1) privilèges par colonne : seuls pseudo, bio, widgets restent modifiables par les comptes ;
--   2) déclencheur : refuse tout changement de role (et toute création avec un role ≠ 'lecteur')
--      hors service_role / postgres. Couvre aussi l'INSERT et une future politique trop large.
-- Retour arrière : voir le bloc ROLLBACK en bas.

begin;

revoke update on public.profils from anon, authenticated;
grant update (pseudo, bio, widgets) on public.profils to authenticated;

create or replace function public.profils_proteger_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_user in ('postgres', 'supabase_admin', 'service_role')
     or coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;
  if tg_op = 'INSERT' and new.role is distinct from 'lecteur' then
    raise exception 'role non modifiable' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and new.role is distinct from old.role then
    raise exception 'role non modifiable' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists profils_proteger_role on public.profils;
create trigger profils_proteger_role
  before insert or update on public.profils
  for each row execute function public.profils_proteger_role();

commit;

-- Vérification attendue après application (avec un JWT d'utilisateur ordinaire) :
--   PATCH /rest/v1/profils?id=eq.<soi>  {"role":"admin"}   → erreur 401/403/42501
--   PATCH /rest/v1/profils?id=eq.<soi>  {"pseudo":"nouveau"} → OK
--   La page /compte (pseudo, bio, widgets) fonctionne comme avant.

-- ROLLBACK :
--   drop trigger if exists profils_proteger_role on public.profils;
--   drop function if exists public.profils_proteger_role();
--   grant update on public.profils to authenticated;
