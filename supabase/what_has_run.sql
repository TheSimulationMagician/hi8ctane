-- Which database updates (migrations 0013 to 0041) has this Supabase project had?
-- Paste into Supabase > SQL Editor and press Run. It only reads; it changes nothing.
-- Every "no" is a file to run, in number order, from supabase/migrations/.
select m.file, case when m.done then 'yes' else 'NO: run it' end as has_run
from (values
  ('0041_apps.sql',            to_regclass('public.rider_blocks') is not null),
  ('0031_iphone_push.sql',    to_regclass('public.push_native') is not null),
  ('0040_first_lesson.sql',   exists (select 1 from public.plans where slug = 'first-lesson-amsterdam')),
  ('0013_nl_days_out.sql',   exists (select 1 from public.plans where slug = 'schoorl-mtb-day')),
  ('0014_looking.sql',       to_regclass('public.looks') is not null),
  ('0015_my_crew.sql',       to_regclass('public.squads') is not null),
  ('0016_audit_fixes.sql',   exists (select 1 from information_schema.columns where table_schema = 'public' and column_name = 'is_test')),
  ('0017_cartoons.sql',      to_regclass('public.rider_avatars') is not null),
  ('0018_lockdown.sql',      exists (select 1 from pg_default_acl d join pg_namespace n on n.oid = d.defaclnamespace where n.nspname = 'public' and d.defaclobjtype = 'f')),
  ('0019_alerts_push.sql',   to_regclass('public.wind_alerts') is not null),
  ('0020_rider_cards.sql',   exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'signups' and column_name = 'card_public')),
  ('0021_alerts_cron.sql',   to_regclass('public.fx_cache') is not null),
  ('0022_one_letter.sql',    exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'hi8_crew_cards' and p.prosrc like '%c.city), 1)%')),
  ('0023_matching.sql',      to_regclass('public.ride_asks') is not null),
  ('0024_session_plan.sql',  to_regprocedure('public.hi8_crew_base(text, uuid)') is not null),
  ('0025_keys.sql',          to_regprocedure('public.hi8_join_v1(text, text, text, text)') is not null),
  ('0026_metrics.sql',       to_regclass('public.events') is not null),
  ('0027_release_guards.sql', to_regprocedure('public.hi8_still_in(uuid, text, integer)') is not null),
  ('0028_autopilot.sql',     to_regclass('public.spot_notes') is not null),
  ('0029_one_step_ahead.sql', to_regprocedure('public.hi8_lifts()') is not null),
  ('0030_spot_truth.sql',     to_regclass('public.spot_reports') is not null),
  ('0032_security.sql',       to_regclass('public.pair_codes') is not null),
  ('0033_spot_chat.sql',      to_regclass('public.spot_messages') is not null),
  ('0034_surf_indoor.sql',    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'plans' and column_name = 'indoor')),
  ('0035_ride_game.sql',      to_regprocedure('public.hi8_rider_game(text)') is not null),
  ('0036_ride_game_rules.sql', to_regclass('public.crew_leaves') is not null),
  ('0037_card_swap.sql',      to_regclass('public.riders_met') is not null),
  ('0038_boulder_gyms.sql',   exists (select 1 from public.plans where slug = 'beta-boulders')),
  ('0039_partner_dates.sql',  to_regclass('public.partner_dates') is not null)
) as m(file, done)
order by m.file;
