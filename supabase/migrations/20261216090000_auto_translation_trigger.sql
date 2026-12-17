-- Every CMS row written, however it was written (dashboard, script, SQL), asks
-- the `translate-content` Edge Function for its English version. The function
-- recognises these calls by a secret kept in the Vault.
create extension if not exists pg_net with schema extensions;

select vault.create_secret(gen_random_uuid()::text, 'translate_webhook_secret', 'Signs the calls of request_auto_translation()')
where not exists (select 1 from vault.secrets where name = 'translate_webhook_secret');

create or replace function public.is_translation_webhook_secret(candidate text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'translate_webhook_secret' and decrypted_secret = candidate
  );
$$;

revoke all on function public.is_translation_webhook_secret(text) from public, anon, authenticated;
grant execute on function public.is_translation_webhook_secret(text) to service_role;

create or replace function public.request_auto_translation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform net.http_post(
    url := 'https://iksyoxumzctnwxeziiad.supabase.co/functions/v1/translate-content',
    body := jsonb_build_object('table', tg_table_name, 'record', to_jsonb(new)),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-translate-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'translate_webhook_secret')
    ),
    timeout_milliseconds := 60000
  );
  return null;
end;
$$;

revoke all on function public.request_auto_translation() from public, anon, authenticated;

-- Writing the translation itself (only `i18n_auto` changes) must not ask again.
do $$
declare
  cms_table text;
begin
  foreach cms_table in array array[
    'sections', 'team_members', 'portfolio_items', 'nav_items', 'services',
    'articles', 'testimonials', 'pricing_items', 'pricing_formulas', 'promotions'
  ] loop
    execute format('drop trigger if exists auto_translate_insert on public.%I', cms_table);
    execute format('drop trigger if exists auto_translate_update on public.%I', cms_table);
    execute format(
      'create trigger auto_translate_insert after insert on public.%I
         for each row execute function public.request_auto_translation()',
      cms_table
    );
    execute format(
      'create trigger auto_translate_update after update on public.%I
         for each row when (old.i18n_auto is not distinct from new.i18n_auto and old is distinct from new)
         execute function public.request_auto_translation()',
      cms_table
    );
  end loop;
end;
$$;
