-- Automatic English version of the CMS content (see supabase/functions/_shared/auto-translation.ts).
-- `i18n_auto` holds the machine translations and the French each one was made
-- from; `i18n` keeps only what the admin writes by hand, which wins over it.
alter table public.sections         add column if not exists i18n_auto jsonb not null default '{}'::jsonb;
alter table public.team_members     add column if not exists i18n_auto jsonb not null default '{}'::jsonb;
alter table public.portfolio_items  add column if not exists i18n_auto jsonb not null default '{}'::jsonb;
alter table public.nav_items        add column if not exists i18n_auto jsonb not null default '{}'::jsonb;
alter table public.services         add column if not exists i18n_auto jsonb not null default '{}'::jsonb;
alter table public.articles         add column if not exists i18n_auto jsonb not null default '{}'::jsonb;
alter table public.testimonials     add column if not exists i18n_auto jsonb not null default '{}'::jsonb;
alter table public.pricing_items    add column if not exists i18n_auto jsonb not null default '{}'::jsonb;
alter table public.pricing_formulas add column if not exists i18n_auto jsonb not null default '{}'::jsonb;
alter table public.promotions       add column if not exists i18n_auto jsonb not null default '{}'::jsonb;

-- The English written on 2026-12-15 becomes the automatic translation of
-- today's French (recorded as its source), so it is redone when the French
-- changes. The admin's own English starts empty.

update public.sections t set
  i18n_auto = jsonb_build_object(
    'en', coalesce(t.i18n -> 'en', '{}'::jsonb),
    'sources', jsonb_build_object('en', (select case when jsonb_typeof(r #> '{type}') = 'string' and btrim(r #>> '{type}') <> '' then jsonb_build_object('eyebrow', r #>> '{type}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{title}') = 'string' and btrim(r #>> '{title}') <> '' then jsonb_build_object('title', r #>> '{title}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{body}') = 'string' and btrim(r #>> '{body}') <> '' then jsonb_build_object('body', r #>> '{body}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{data,buttonLabel}') = 'string' and btrim(r #>> '{data,buttonLabel}') <> '' then jsonb_build_object('data.buttonLabel', r #>> '{data,buttonLabel}') else '{}'::jsonb end
      || (select coalesce(jsonb_object_agg('data.items.' || (o - 1) || '.title', e #>> '{title}'), '{}'::jsonb) from jsonb_array_elements(case when jsonb_typeof(r #> '{data,items}') = 'array' then r #> '{data,items}' else '[]'::jsonb end) with ordinality as x(e, o) where jsonb_typeof(e #> '{title}') = 'string' and btrim(e #>> '{title}') <> '')
      || (select coalesce(jsonb_object_agg('data.items.' || (o - 1) || '.desc', e #>> '{desc}'), '{}'::jsonb) from jsonb_array_elements(case when jsonb_typeof(r #> '{data,items}') = 'array' then r #> '{data,items}' else '[]'::jsonb end) with ordinality as x(e, o) where jsonb_typeof(e #> '{desc}') = 'string' and btrim(e #>> '{desc}') <> '')
      || (select coalesce(jsonb_object_agg('data.items.' || (o - 1) || '.caption', e #>> '{caption}'), '{}'::jsonb) from jsonb_array_elements(case when jsonb_typeof(r #> '{data,items}') = 'array' then r #> '{data,items}' else '[]'::jsonb end) with ordinality as x(e, o) where jsonb_typeof(e #> '{caption}') = 'string' and btrim(e #>> '{caption}') <> '') from (select to_jsonb(t) as r) as row_json))
  ),
  i18n = t.i18n - 'en'
where t.i18n ? 'en';

update public.team_members t set
  i18n_auto = jsonb_build_object(
    'en', coalesce(t.i18n -> 'en', '{}'::jsonb),
    'sources', jsonb_build_object('en', (select case when jsonb_typeof(r #> '{role}') = 'string' and btrim(r #>> '{role}') <> '' then jsonb_build_object('role', r #>> '{role}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{bio}') = 'string' and btrim(r #>> '{bio}') <> '' then jsonb_build_object('bio', r #>> '{bio}') else '{}'::jsonb end from (select to_jsonb(t) as r) as row_json))
  ),
  i18n = t.i18n - 'en'
where t.i18n ? 'en';

update public.portfolio_items t set
  i18n_auto = jsonb_build_object(
    'en', coalesce(t.i18n -> 'en', '{}'::jsonb),
    'sources', jsonb_build_object('en', (select case when jsonb_typeof(r #> '{title}') = 'string' and btrim(r #>> '{title}') <> '' then jsonb_build_object('title', r #>> '{title}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{category}') = 'string' and btrim(r #>> '{category}') <> '' then jsonb_build_object('category', r #>> '{category}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{description}') = 'string' and btrim(r #>> '{description}') <> '' then jsonb_build_object('description', r #>> '{description}') else '{}'::jsonb end from (select to_jsonb(t) as r) as row_json))
  ),
  i18n = t.i18n - 'en'
where t.i18n ? 'en';

update public.nav_items t set
  i18n_auto = jsonb_build_object(
    'en', coalesce(t.i18n -> 'en', '{}'::jsonb),
    'sources', jsonb_build_object('en', (select case when jsonb_typeof(r #> '{label}') = 'string' and btrim(r #>> '{label}') <> '' then jsonb_build_object('label', r #>> '{label}') else '{}'::jsonb end from (select to_jsonb(t) as r) as row_json))
  ),
  i18n = t.i18n - 'en'
where t.i18n ? 'en';

update public.services t set
  i18n_auto = jsonb_build_object(
    'en', coalesce(t.i18n -> 'en', '{}'::jsonb),
    'sources', jsonb_build_object('en', (select case when jsonb_typeof(r #> '{title}') = 'string' and btrim(r #>> '{title}') <> '' then jsonb_build_object('title', r #>> '{title}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{description}') = 'string' and btrim(r #>> '{description}') <> '' then jsonb_build_object('description', r #>> '{description}') else '{}'::jsonb end from (select to_jsonb(t) as r) as row_json))
  ),
  i18n = t.i18n - 'en'
where t.i18n ? 'en';

update public.articles t set
  i18n_auto = jsonb_build_object(
    'en', coalesce(t.i18n -> 'en', '{}'::jsonb),
    'sources', jsonb_build_object('en', (select case when jsonb_typeof(r #> '{title}') = 'string' and btrim(r #>> '{title}') <> '' then jsonb_build_object('title', r #>> '{title}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{category}') = 'string' and btrim(r #>> '{category}') <> '' then jsonb_build_object('category', r #>> '{category}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{date}') = 'string' and btrim(r #>> '{date}') <> '' then jsonb_build_object('date', r #>> '{date}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{excerpt}') = 'string' and btrim(r #>> '{excerpt}') <> '' then jsonb_build_object('excerpt', r #>> '{excerpt}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{body}') = 'string' and btrim(r #>> '{body}') <> '' then jsonb_build_object('body', r #>> '{body}') else '{}'::jsonb end from (select to_jsonb(t) as r) as row_json))
  ),
  i18n = t.i18n - 'en'
where t.i18n ? 'en';

update public.testimonials t set
  i18n_auto = jsonb_build_object(
    'en', coalesce(t.i18n -> 'en', '{}'::jsonb),
    'sources', jsonb_build_object('en', (select case when jsonb_typeof(r #> '{quote}') = 'string' and btrim(r #>> '{quote}') <> '' then jsonb_build_object('quote', r #>> '{quote}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{author_role}') = 'string' and btrim(r #>> '{author_role}') <> '' then jsonb_build_object('author_role', r #>> '{author_role}') else '{}'::jsonb end from (select to_jsonb(t) as r) as row_json))
  ),
  i18n = t.i18n - 'en'
where t.i18n ? 'en';

update public.pricing_items t set
  i18n_auto = jsonb_build_object(
    'en', coalesce(t.i18n -> 'en', '{}'::jsonb),
    'sources', jsonb_build_object('en', (select case when jsonb_typeof(r #> '{group_title}') = 'string' and btrim(r #>> '{group_title}') <> '' then jsonb_build_object('group_title', r #>> '{group_title}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{name}') = 'string' and btrim(r #>> '{name}') <> '' then jsonb_build_object('name', r #>> '{name}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{description}') = 'string' and btrim(r #>> '{description}') <> '' then jsonb_build_object('description', r #>> '{description}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{price}') = 'string' and btrim(r #>> '{price}') <> '' then jsonb_build_object('price', r #>> '{price}') else '{}'::jsonb end from (select to_jsonb(t) as r) as row_json))
  ),
  i18n = t.i18n - 'en'
where t.i18n ? 'en';

update public.pricing_formulas t set
  i18n_auto = jsonb_build_object(
    'en', coalesce(t.i18n -> 'en', '{}'::jsonb),
    'sources', jsonb_build_object('en', (select case when jsonb_typeof(r #> '{name}') = 'string' and btrim(r #>> '{name}') <> '' then jsonb_build_object('name', r #>> '{name}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{price}') = 'string' and btrim(r #>> '{price}') <> '' then jsonb_build_object('price', r #>> '{price}') else '{}'::jsonb end
      || (select coalesce(jsonb_object_agg('features.' || (o - 1), e #>> '{}'), '{}'::jsonb) from jsonb_array_elements(case when jsonb_typeof(r #> '{features}') = 'array' then r #> '{features}' else '[]'::jsonb end) with ordinality as x(e, o) where jsonb_typeof(e) = 'string' and btrim(e #>> '{}') <> '') from (select to_jsonb(t) as r) as row_json))
  ),
  i18n = t.i18n - 'en'
where t.i18n ? 'en';

update public.promotions t set
  i18n_auto = jsonb_build_object(
    'en', coalesce(t.i18n -> 'en', '{}'::jsonb),
    'sources', jsonb_build_object('en', (select case when jsonb_typeof(r #> '{title}') = 'string' and btrim(r #>> '{title}') <> '' then jsonb_build_object('title', r #>> '{title}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{subtitle}') = 'string' and btrim(r #>> '{subtitle}') <> '' then jsonb_build_object('subtitle', r #>> '{subtitle}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{category}') = 'string' and btrim(r #>> '{category}') <> '' then jsonb_build_object('category', r #>> '{category}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{body}') = 'string' and btrim(r #>> '{body}') <> '' then jsonb_build_object('body', r #>> '{body}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{details}') = 'string' and btrim(r #>> '{details}') <> '' then jsonb_build_object('details', r #>> '{details}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{conditions}') = 'string' and btrim(r #>> '{conditions}') <> '' then jsonb_build_object('conditions', r #>> '{conditions}') else '{}'::jsonb end
      || case when jsonb_typeof(r #> '{valid_until}') = 'string' and btrim(r #>> '{valid_until}') <> '' then jsonb_build_object('valid_until', r #>> '{valid_until}') else '{}'::jsonb end
      || (select coalesce(jsonb_object_agg('codes.' || (o - 1) || '.label', e #>> '{label}'), '{}'::jsonb) from jsonb_array_elements(case when jsonb_typeof(r #> '{codes}') = 'array' then r #> '{codes}' else '[]'::jsonb end) with ordinality as x(e, o) where jsonb_typeof(e #> '{label}') = 'string' and btrim(e #>> '{label}') <> '')
      || (select coalesce(jsonb_object_agg('codes.' || (o - 1) || '.description', e #>> '{description}'), '{}'::jsonb) from jsonb_array_elements(case when jsonb_typeof(r #> '{codes}') = 'array' then r #> '{codes}' else '[]'::jsonb end) with ordinality as x(e, o) where jsonb_typeof(e #> '{description}') = 'string' and btrim(e #>> '{description}') <> '') from (select to_jsonb(t) as r) as row_json))
  ),
  i18n = t.i18n - 'en'
where t.i18n ? 'en';
