-- Accès au dashboard : seuls les comptes de la liste `admins` gèrent le site.
--
-- Avant, tout compte connecté était admin : avec les inscriptions ouvertes,
-- n'importe qui pouvait se créer un compte et modifier le site par l'API.
-- Maintenant :
--   • un compte doit figurer dans `admins` (ajouté par invitation, fonction
--     manage-admins) ;
--   • un admin qui a activé la double authentification doit l'avoir validée
--     pendant sa session (niveau « aal2 ») : son mot de passe seul ne suffit plus.
--     Le dashboard impose l'activation dès la première connexion.
--   • le rôle `owner` (propriétaire) invite et retire les autres admins.

create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  role       text not null default 'admin' check (role in ('owner', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
    and (
      coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
      or not exists (
        select 1 from auth.mfa_factors where user_id = auth.uid() and status = 'verified'
      )
    );
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin()
    and exists (select 1 from public.admins where user_id = auth.uid() and role = 'owner');
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_owner() from public;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_owner() to anon, authenticated;

-- Les admins voient la liste ; seule la fonction manage-admins (clé de service) l'écrit.
drop policy if exists admins_read on public.admins;
create policy admins_read on public.admins for select
  using ((select public.is_admin()));

-- Le compte qui gérait le site jusqu'ici en devient le propriétaire.
insert into public.admins (user_id, email, role)
select id, email, 'owner' from auth.users order by created_at limit 1
on conflict (user_id) do nothing;

-- Chaque règle « connecté » devient « admin ».
do $$
declare
  policy record;
  logged_in constant text := '(auth.role() = ''authenticated''::text)';
  admin_only constant text := '(select public.is_admin())';
  statement text;
begin
  for policy in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where schemaname in ('public', 'storage')
      and (qual like '%auth.role()%' or with_check like '%auth.role()%')
  loop
    statement := format('alter policy %I on %I.%I', policy.policyname, policy.schemaname, policy.tablename);
    if policy.qual is not null then
      statement := statement || ' using (' || replace(policy.qual, logged_in, admin_only) || ')';
    end if;
    if policy.with_check is not null then
      statement := statement || ' with check (' || replace(policy.with_check, logged_in, admin_only) || ')';
    end if;
    execute statement;
  end loop;

  if exists (
    select 1 from pg_policies
    where schemaname in ('public', 'storage')
      and (qual like '%auth.role()%' or with_check like '%auth.role()%')
  ) then
    raise exception 'Une règle d''accès vérifie encore auth.role() : à réécrire à la main.';
  end if;
end;
$$;

-- Un admin peut publier un avis sans limite ; un robot est toujours coupé.
create or replace function public.limit_review_flood()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() and (
    select count(*) from public.reviews where created_at > now() - interval '1 hour'
  ) >= 30 then
    raise exception 'Trop d''avis reçus en peu de temps, réessayez plus tard.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on function public.limit_review_flood() from public, anon, authenticated;
