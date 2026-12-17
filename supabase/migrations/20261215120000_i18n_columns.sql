-- ============================================================================
-- Bilingual content (fr / en)
-- ----------------------------------------------------------------------------
-- French stays in the existing columns (the source of truth). Each translatable
-- table gains an `i18n` jsonb holding the other languages, keyed by locale:
--   { "en": { "title": "…", "body": "…" } }
-- The site merges i18n.<locale> over the French row; any missing or empty
-- value falls back to French. Settings use `<key>_en` rows instead.
-- ============================================================================

do $$
declare t text;
begin
  foreach t in array array[
    'sections','team_members','portfolio_items','nav_items','services',
    'articles','testimonials','pricing_items','pricing_formulas','promotions'
  ] loop
    execute format(
      'alter table public.%I add column if not exists i18n jsonb not null default ''{}''::jsonb',
      t
    );
  end loop;
end $$;
