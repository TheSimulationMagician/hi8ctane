-- Hi8ctane 0032: sign-in keys that expire, "sign out my other phones", and a one-time code to sign in on another
-- phone or the home-screen app without an email.
--
-- Run it once in Supabase > SQL Editor, AFTER 0001 to 0030 (0031 is the iPhone app's; the order between the two
-- doesn't matter). Safe to run again.
--
--   * A key nobody used for 180 days stops working (app_settings 'key_idle_days'). The rider signs in again with
--     the email link; nothing of theirs is deleted (their cartoon, crews and plate stay).
--   * hi8_sign_out_others: the rider removes every other key for their email (a lost phone, a shared laptop).
--   * hi8_pair_make / hi8_pair_claim: a signed-in rider gets a 6-letter code for 10 minutes; typing it on another
--     phone, or in Hi8ctane on the home screen (which has its own storage on iPhone), signs that one in too.
--     One code at a time per rider, used once, at most 10 tries per visitor per 10 minutes and 300 an hour for all.
--
-- Rollback: drop function hi8_sign_out_others(uuid), hi8_pair_make(uuid), hi8_pair_claim(text); drop table pair_codes;
--           and re-run hi8_email from 0002.

insert into public.app_settings (key, value, public) values ('key_idle_days', '180', false) on conflict (key) do nothing;

alter table public.rider_keys drop constraint if exists rider_keys_how_check;
alter table public.rider_keys add constraint rider_keys_how_check check (how in ('form', 'email-link', 'google', 'pair'));

-- a key unused for longer than key_idle_days is refused (same error as an unknown key: the site asks to sign in again)
create or replace function public.hi8_email(p_key uuid) returns text
language plpgsql security definer set search_path = public as $$
declare em text; idle int := coalesce((select (value #>> '{}')::int from public.app_settings where key = 'key_idle_days'), 180);
begin
  update public.rider_keys set used_at = now() where key = p_key and used_at > now() - make_interval(days => idle) returning lower(email) into em;
  if em is null then raise exception 'unknown_key' using errcode = '28000', hint = 'Sign in again on this phone.'; end if;
  return em;
end $$;
revoke execute on function public.hi8_email(uuid) from public, anon, authenticated;

-- every other phone signed in as me is signed out
create or replace function public.hi8_sign_out_others(p_key uuid) returns json
language plpgsql security definer set search_path = public as $$
declare em text := public.hi8_email(p_key); n int;
begin
  perform public.hi8_limit('edit', em, 60, interval '10 minutes');
  delete from public.rider_keys where lower(email) = em and key <> p_key; get diagnostics n = row_count;
  delete from public.pair_codes where email = em;
  return json_build_object('signed_out', n);
end $$;

-- one-time codes to sign in on another phone
create table if not exists public.pair_codes (
  code       text primary key,
  email      text not null unique,
  made_at    timestamptz not null default now()
);
alter table public.pair_codes enable row level security;
revoke all on public.pair_codes from anon, authenticated;

create or replace function public.hi8_pair_make(p_key uuid) returns json
language plpgsql security definer set search_path = public as $$
declare em text := public.hi8_email(p_key); abc text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; c text; i int; b bytea;
begin
  perform public.hi8_limit('pair', em, 10, interval '1 hour');
  delete from public.pair_codes where email = em or made_at < now() - interval '10 minutes';
  loop
    c := ''; b := uuid_send(gen_random_uuid());   -- bytes 0 to 5 of a v4 uuid are random (no pgcrypto needed)
    for i in 0..5 loop c := c || substr(abc, 1 + (get_byte(b, i) % length(abc)), 1); end loop;
    exit when not exists (select 1 from public.pair_codes where code = c);
  end loop;
  insert into public.pair_codes (code, email) values (c, em);
  return json_build_object('code', c, 'minutes', 10);
end $$;

create or replace function public.hi8_pair_claim(p_code text, p_city text default null) returns json
language plpgsql security definer set search_path = public as $$
declare c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')); em text; k uuid; pl int; cy text;
begin
  perform public.hi8_limit('pairtry', public.hi8_client(), 10, interval '10 minutes');
  perform public.hi8_limit('pairtry', 'everyone', 300, interval '1 hour');
  delete from public.pair_codes where code = c and made_at > now() - interval '10 minutes' returning email into em;
  -- a wrong code answers (not raises), so the try still counts against the limit above
  if em is null then return json_build_object('error', 'bad_code', 'hint', 'That code didn''t work. Make a new one on your other phone: it lasts 10 minutes.'); end if;
  insert into public.rider_keys (email, how) values (em, 'pair') returning key into k;
  select plate, city into pl, cy from public.signups where lower(email) = em
  order by (city = lower(trim(coalesce(p_city, '')))) desc, created_at limit 1;
  return json_build_object('key', k, 'plate', pl, 'city', cy, 'city_name', (select name from public.cities where slug = cy),
    'onboarded', exists (select 1 from public.signups where lower(email) = em and (first_name is not null or sports <> '{}')));
end $$;

revoke execute on function public.hi8_sign_out_others(uuid) from public;
revoke execute on function public.hi8_pair_make(uuid) from public;
revoke execute on function public.hi8_pair_claim(text, text) from public;
grant execute on function public.hi8_sign_out_others(uuid) to anon, authenticated;
grant execute on function public.hi8_pair_make(uuid) to anon, authenticated;
grant execute on function public.hi8_pair_claim(text, text) to anon, authenticated;
