-- Hi8ctane 0037: swap rider cards with a QR at events (2.43). Run after 0036. Safe to run again.
--
-- At a Hi8 night, a launch party or a beach clean-up you meet riders. Each rider shows a QR on their phone (CREW page,
-- SWAP CARDS). The other rider scans it with the phone's camera: the link (hi8ctane.com/?m=CODE) opens Hi8ctane and
-- the two of you are in each other's RIDERS YOU MET. From then on:
--   * their card sits in your deck, with where you met;
--   * you see the crews they're going to, and can join in one tap (RIDE WITH …);
--   * when you start or join a crew, one tap emails the riders you met: "Frankie is going Sat at Wijk aan Zee" (once
--     per crew and rider, like the crew call in 0015).
-- What the other rider sees: your rider name, plate, cartoon, sports, years, home spot, your line and your counts,
-- the same as an open rider card, plus your Instagram name if you filled it in (showing your QR is saying yes to
-- that). Never your email or phone. Either of you can remove the other (FORGET), which removes it for both.
--   * swap_codes: one code per rider, 6 letters, lasts 4 hours (an evening), many riders can scan it. A new code
--     replaces the old one. Wrong codes count against a limit per phone, so codes can't be guessed.
--   * riders_met: one row per pair (a < b), where and when you met.
--   * erase_email also deletes both.
-- Also a fix: a crew starting at 21:00 or later with no end time counted as over the moment it was made (start + 3 hours
-- wrapped past midnight, 0027). It now ends at 23:59 that day.
-- The website works the same before this runs: the SWAP CARDS button then says it opens soon.

create or replace function public.hi8_crew_ended(c public.crews) returns boolean
language sql stable security definer set search_path = public as $$
  select c.day < public.hi8_today(c.city)
      or (c.day = public.hi8_today(c.city)
          and (now() at time zone (select tz from public.cities where slug = c.city))::time
              > coalesce(c.end_time, case when c.start_time >= time '20:59' then time '23:59' else c.start_time + interval '3 hours' end));
$$;
revoke execute on function public.hi8_crew_ended(public.crews) from public, anon, authenticated;

create table if not exists public.swap_codes (
  code     text primary key,
  email    text not null unique,
  event    text,
  made_at  timestamptz not null default now()
);
create table if not exists public.riders_met (
  id       bigint generated always as identity primary key,
  a        text not null,
  b        text not null,
  event    text,
  met_at   timestamptz not null default now(),
  check (a < b),
  unique (a, b)
);
create index if not exists riders_met_b on public.riders_met (b);
alter table public.swap_codes enable row level security;
alter table public.riders_met enable row level security;
revoke all on public.swap_codes, public.riders_met from anon, authenticated;
do $$ declare s text := pg_get_serial_sequence('public.riders_met', 'id');
begin if s is not null then execute 'revoke all on sequence ' || s || ' from anon, authenticated'; end if; end $$;

-- a rider as the one who met them sees them (server-only)
create or replace function public.hi8_met_card(p_email text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'name', public.hi8_name(s.email, s.city), 'plate', public.hi8_plate(s.email, s.city), 'city', s.city,
    'avatar', public.hi8_avatar(s.email), 'sports', to_jsonb(coalesce(s.sports, '{}')), 'years', s.years_riding,
    'home', (select name from public.spots where slug = s.home_spot), 'tagline', s.tagline, 'insta', s.insta,
    'stats', public.hi8_rider_stats(s.email)))
  from public.signups s where lower(s.email) = lower(p_email) order by s.created_at limit 1;
$$;

-- your QR's code (the same one all evening, unless you change where you are)
create or replace function public.hi8_swap_make(p_key uuid, p_event text default null) returns json
language plpgsql security definer set search_path = public as $$
declare
  em text := public.hi8_email(p_key); abc text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; c text; i int; b bytea; old public.swap_codes;
  ev text := nullif(left(regexp_replace(trim(coalesce(p_event, '')), '[[:cntrl:]]', '', 'g'), 40), '');
begin
  if ev ~* '(https?://|www\.|[a-z0-9-]+\.(com|nl|es|net|org|me|io|app|co|ly|link|gg)(/|\M)|@[a-z0-9_.]{2,}|\+?[0-9][0-9 ]{7,})' then
    raise exception 'bad_event' using errcode = '22023', hint = 'Just the name of the event, like Hi8 night Amsterdam.';
  end if;
  select * into old from public.swap_codes where email = em;
  if old.code is not null and old.made_at > now() - interval '3 hours' and old.event is not distinct from ev then
    return json_build_object('code', old.code, 'event', old.event, 'until', old.made_at + interval '4 hours');
  end if;
  perform public.hi8_limit('swapmake', em, 20, interval '1 hour');
  delete from public.swap_codes where email = em or made_at < now() - interval '4 hours';
  loop
    c := ''; b := uuid_send(gen_random_uuid());   -- bytes 0 to 5 of a v4 uuid are random (as in 0032)
    for i in 0..5 loop c := c || substr(abc, 1 + (get_byte(b, i) % length(abc)), 1); end loop;
    exit when not exists (select 1 from public.swap_codes where code = c);
  end loop;
  insert into public.swap_codes (code, email, event) values (c, em, ev);
  return json_build_object('code', c, 'event', ev, 'until', now() + interval '4 hours');
end $$;

-- the code's owner, or null (counts the try against the phone's limit)
create or replace function public.hi8_swap_owner(p_code text) returns public.swap_codes
language plpgsql security definer set search_path = public as $$
declare c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')); r public.swap_codes;
begin
  perform public.hi8_limit('swaptry', public.hi8_client(), 40, interval '10 minutes');
  perform public.hi8_limit('swaptry', 'everyone', 3000, interval '1 hour');
  select * into r from public.swap_codes where code = c and made_at > now() - interval '4 hours';
  return r;
end $$;

-- before you're signed in: whose QR this is (first name and cartoon only), so the page can say who you're adding
create or replace function public.hi8_swap_peek(p_code text) returns json
language plpgsql security definer set search_path = public as $$
declare r public.swap_codes := public.hi8_swap_owner(p_code); s public.signups;
begin
  if r.code is null then return json_build_object('error', 'bad_swap', 'hint', 'That QR has run out. Ask them to open SWAP CARDS again.'); end if;
  select * into s from public.signups where lower(email) = r.email order by created_at limit 1;
  return json_build_object('name', public.hi8_name(s.email, s.city), 'avatar', public.hi8_avatar(s.email), 'event', r.event,
    'sports', to_jsonb(coalesce(s.sports, '{}')));
end $$;

-- scan: the two of you are in each other's RIDERS YOU MET
create or replace function public.hi8_swap(p_key uuid, p_code text) returns json
language plpgsql security definer set search_path = public as $$
declare em text := public.hi8_email(p_key); r public.swap_codes; x text; y text; fresh boolean;
begin
  perform public.hi8_limit('swap', em, 60, interval '1 hour');
  r := public.hi8_swap_owner(p_code);
  if r.code is null then return json_build_object('error', 'bad_swap', 'hint', 'That QR has run out. Ask them to open SWAP CARDS again.'); end if;
  if r.email = em then return json_build_object('error', 'own_swap', 'hint', 'That''s your own QR: let the rider you met scan it.'); end if;
  x := least(em, r.email); y := greatest(em, r.email);
  insert into public.riders_met (a, b, event) values (x, y, r.event) on conflict (a, b) do nothing;
  get diagnostics fresh = row_count;
  return json_build_object('new', fresh, 'event', r.event,
    'id', (select id from public.riders_met where a = x and b = y), 'card', public.hi8_met_card(r.email));
end $$;

-- your RIDERS YOU MET, newest first, with the crews each is going to next (up to 2, the public crew card)
create or replace function public.hi8_met(p_key uuid) returns json
language plpgsql security definer set search_path = public as $$
declare em text := public.hi8_email(p_key);
begin
  return (select coalesce(json_agg(o order by met_at desc), '[]'::json) from (
    select m.met_at, jsonb_build_object('id', m.id, 'event', m.event, 'met_at', m.met_at,
      'card', public.hi8_met_card(case when m.a = em then m.b else m.a end),
      'next', coalesce((select jsonb_agg(public.hi8_crew_card(z2.c) order by (z2.c).day, (z2.c).start_time) from (
                select c from public.crews c join public.crew_members cm on cm.crew_id = c.id
                where lower(cm.email) = case when m.a = em then m.b else m.a end and c.status = 'on' and not public.hi8_crew_past(c)
                order by c.day, c.start_time limit 2) z2), '[]'::jsonb)) as o
    from public.riders_met m where m.a = em or m.b = em
    order by m.met_at desc limit 100) z);
end $$;

create or replace function public.hi8_met_forget(p_key uuid, p_id bigint) returns json
language plpgsql security definer set search_path = public as $$
declare em text := public.hi8_email(p_key); n int;
begin
  delete from public.riders_met where id = p_id and (a = em or b = em);
  get diagnostics n = row_count;
  return json_build_object('forgot', n);
end $$;

-- "going Sat?": email the riders you met who aren't in your crew yet (once per crew and rider)
create or replace function public.hi8_met_call(p_key uuid, p_crew text) returns json
language plpgsql security definer set search_path = public as $$
declare em text := public.hi8_email(p_key); c public.crews; m record; n int := 0; who text;
begin
  perform public.hi8_limit('metcall', em, 10, interval '1 hour');
  select * into c from public.crews where code = upper(trim(coalesce(p_crew, '')));
  if c.id is null then raise exception 'no_crew' using errcode = '22023'; end if;
  if not exists (select 1 from public.crew_members where crew_id = c.id and lower(email) = em) then
    raise exception 'not_in_crew' using errcode = '42501', hint = 'Join the crew first.';
  end if;
  if c.status <> 'on' or public.hi8_crew_past(c) then raise exception 'crew_over' using errcode = '22023'; end if;
  who := public.hi8_name(em, c.city);
  for m in select case when r.a = em then r.b else r.a end as e from public.riders_met r where r.a = em or r.b = em loop
    continue when exists (select 1 from public.crew_members x where x.crew_id = c.id and lower(x.email) = m.e);
    perform public.hi8_mail(m.e, 'met_call', who || ': going? ' || public.hi8_crew_line(c),
      who || ' (you swapped rider cards) is going: ' || public.hi8_crew_line(c) || E'.\n\nI''m going, in one tap: ' || public.hi8_crew_url(c),
      c.id, 'metcall:' || c.id || ':' || m.e);
    n := n + 1;
  end loop;
  return json_build_object('told', n);
end $$;

-- erasing a rider deletes their codes and who they met: added to erase_email once (as 0033 does)
do $$
declare src text; bad text := 'delete from public.riders_met where a = em or b = em;';
  good text := 'delete from public.riders_met rm where rm.a = em or rm.b = em;';
begin
  select pg_get_functiondef('public.erase_email(text)'::regprocedure) into src;
  if position(bad in src) > 0 then   -- an early copy of 0037 named the columns ambiguously
    execute replace(src, bad, good);
  elsif position('riders_met' in src) = 0 then
    if position('delete from public.outbox where to_email = em;' in src) = 0 then raise exception 'erase_email changed shape: riders_met not added'; end if;
    execute replace(src, 'delete from public.outbox where to_email = em;', good || chr(10) ||
      '  delete from public.swap_codes sc where sc.email = em;' || chr(10) || '  delete from public.outbox where to_email = em;');
  end if;
end $$;

revoke execute on function public.hi8_met_card(text) from public, anon, authenticated;
revoke execute on function public.hi8_swap_owner(text) from public, anon, authenticated;
revoke execute on function public.hi8_swap_make(uuid, text) from public;
revoke execute on function public.hi8_swap_peek(text) from public;
revoke execute on function public.hi8_swap(uuid, text) from public;
revoke execute on function public.hi8_met(uuid) from public;
revoke execute on function public.hi8_met_forget(uuid, bigint) from public;
revoke execute on function public.hi8_met_call(uuid, text) from public;
grant execute on function public.hi8_swap_make(uuid, text) to anon, authenticated;
grant execute on function public.hi8_swap_peek(text) to anon, authenticated;
grant execute on function public.hi8_swap(uuid, text) to anon, authenticated;
grant execute on function public.hi8_met(uuid) to anon, authenticated;
grant execute on function public.hi8_met_forget(uuid, bigint) to anon, authenticated;
grant execute on function public.hi8_met_call(uuid, text) to anon, authenticated;

-- check: should print t | t
select to_regprocedure('public.hi8_swap(uuid, text)') is not null as swap,
       position('riders_met' in pg_get_functiondef('public.erase_email(text)'::regprocedure)) > 0 as erase;

notify pgrst, 'reload schema';
