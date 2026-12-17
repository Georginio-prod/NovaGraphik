-- 20261215130000_i18n_auto recorded today's French as the source of the English
-- written by hand on 2026-12-15. Where the French had been rewritten in
-- between, that English describes the old French yet counts as up to date, so
-- it is never translated again (portfolio item #12 kept its old one-line
-- English under a new paragraph). Every row is translated afresh from its
-- current French: its `i18n_auto` is emptied (which does not fire the
-- translation trigger), then the row asks `translate-content` for its English
-- the way `request_auto_translation()` does. The admin's own English (`i18n`)
-- is left as it is.
do $$
declare
  cms_table text;
  webhook_secret text := (select decrypted_secret from vault.decrypted_secrets where name = 'translate_webhook_secret');
begin
  foreach cms_table in array array[
    'sections', 'team_members', 'portfolio_items', 'nav_items', 'services',
    'articles', 'testimonials', 'pricing_items', 'pricing_formulas', 'promotions'
  ] loop
    execute format('update public.%I set i18n_auto = ''{}''::jsonb', cms_table);
    execute format(
      'select net.http_post(
         url := ''https://iksyoxumzctnwxeziiad.supabase.co/functions/v1/translate-content'',
         body := jsonb_build_object(''table'', %L, ''record'', to_jsonb(t)),
         headers := jsonb_build_object(''Content-Type'', ''application/json'', ''x-translate-secret'', %L),
         timeout_milliseconds := 60000
       ) from public.%I t',
      cms_table, webhook_secret, cms_table
    );
  end loop;
end;
$$;
