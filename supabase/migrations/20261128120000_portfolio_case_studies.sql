-- Refonte « boussole » : each portfolio item points to the service it
-- illustrates (the home compass shows a service's projects) and can tell its
-- story as a case study: client, need, answer and result.
-- Additive only: existing rows and policies are unchanged.

alter table public.portfolio_items
  add column if not exists service_id bigint references public.services (id) on delete set null,
  add column if not exists client     text not null default '',
  add column if not exists need       text not null default '',
  add column if not exists answer     text not null default '',
  add column if not exists result     text not null default '';

create index if not exists portfolio_service_idx on public.portfolio_items (service_id);

-- Link the existing items to the service they illustrate (by stable slugs).
update public.portfolio_items p
set service_id = s.id
from public.services s
where p.service_id is null
  and (p.slug, s.title) in (
    ('logo-identites', 'Identité visuelle'),
    ('flyers-affiches', 'Supports imprimés'),
    ('motion-design', 'Motion design'),
    ('shootings-direction-artistique', 'Photo & reportage'),
    ('reportage', 'Photo & reportage'),
    ('audiophile-e-commerce', 'Web & UX/UI'),
    ('pomodoro-app', 'Web & UX/UI'),
    ('cnc-portal', 'Web & UX/UI'),
    ('orga-africa', 'Web & UX/UI')
  );
