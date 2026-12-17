-- One-week deadline discount (-10 %) in the quote configurator: it applies per
-- pricing group, and websites are left out of it.
alter table public.pricing_items
  add column if not exists group_week_discount boolean not null default true;

update public.pricing_items
  set group_week_discount = false
  where group_title = 'Design web & digital';
