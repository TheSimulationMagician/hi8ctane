-- 0036 the ride game's rules: late cancels, the points, LOCALS crews and the first call on trips. Run on a database
-- with 0001 to 0036 (see test/live/README.md); it cleans up after itself. Every check raises an error when it fails.
begin;
insert into public.signups (city, first_name, email, plate, consent_updates, source) values
  ('amsterdam', 'Rules', 'rules@test.hi8', 904, false, 'test'),
  ('amsterdam', 'Cap', 'cap@test.hi8', 905, false, 'test'),
  ('amsterdam', 'Pro', 'pro@test.hi8', 906, false, 'test');
insert into public.rider_keys (key, email) values
  ('00000000-0000-4000-8000-0000000000b1', 'rules@test.hi8'),
  ('00000000-0000-4000-8000-0000000000b2', 'cap@test.hi8'),
  ('00000000-0000-4000-8000-0000000000b3', 'pro@test.hi8');

-- the start times, in Amsterdam: an hour from now (late to leave), in two days (fine to leave)
create temp table t_now as select (now() at time zone 'Europe/Amsterdam') as l;
insert into public.crews (code, city, sport, spot, day, start_time, host_email, status, levels)
select x.code, 'amsterdam', 'kite', 'wijk-aan-zee', (x.at)::date, (x.at)::time, 'cap@test.hi8', 'on', 'regular'
from (values
  ('RULE01', (select l + interval '1 hour' from t_now)),    -- left late, the crew went: counts
  ('RULE02', (select l + interval '2 days' from t_now)),    -- left early: never counts
  ('RULE03', (select l + interval '1 hour' from t_now)),    -- left late, but asked to reconfirm after a plan change
  ('RULE04', (select l + interval '1 hour' from t_now)),    -- left late, then came back
  ('RULE05', (select l + interval '1 hour' from t_now)),    -- left late, then it was called off
  ('RULE06', (select l + interval '2 days' from t_now))     -- the LOCALS crew
) as x(code, at);
insert into public.crew_members (crew_id, email, level, getting)
select id, e, 'regular', 'own' from public.crews, unnest(array['cap@test.hi8', 'rules@test.hi8']) e where code in ('RULE01', 'RULE02', 'RULE03', 'RULE04', 'RULE05');
insert into public.crew_members (crew_id, email, level, getting) select id, 'cap@test.hi8', 'regular', 'own' from public.crews where code = 'RULE06';
update public.crew_members set unsure = true where email = 'rules@test.hi8' and crew_id = (select id from public.crews where code = 'RULE03');

do $$
declare k uuid := '00000000-0000-4000-8000-0000000000b1'; s jsonb; n int;
begin
  perform public.hi8_leave_crew(k, 'RULE01'); perform public.hi8_leave_crew(k, 'RULE02'); perform public.hi8_leave_crew(k, 'RULE03');
  perform public.hi8_leave_crew(k, 'RULE04'); perform public.hi8_leave_crew(k, 'RULE05');
  select count(*) into n from public.crew_leaves where email = 'rules@test.hi8';
  if n <> 5 then raise exception 'leaves written: expected 5, got %', n; end if;
  if not (select late from public.crew_leaves l join public.crews c on c.id = l.crew_id where c.code = 'RULE01') then raise exception 'RULE01 should be late'; end if;
  if (select late from public.crew_leaves l join public.crews c on c.id = l.crew_id where c.code = 'RULE02') then raise exception 'RULE02 (two days ahead) should not be late'; end if;
  if (select late from public.crew_leaves l join public.crews c on c.id = l.crew_id where c.code = 'RULE03') then raise exception 'RULE03 (asked to reconfirm) should not be late'; end if;
  -- back into RULE04; RULE05 called off; then all five sessions are in the past
  insert into public.crew_members (crew_id, email, level, getting) select id, 'rules@test.hi8', 'regular', 'own' from public.crews where code = 'RULE04';
  update public.crews set status = 'off' where code = 'RULE05';
  update public.crews set day = day - 7 where code in ('RULE01', 'RULE02', 'RULE03', 'RULE04', 'RULE05');
  s := public.hi8_rider_stats('rules@test.hi8');
  if (s->>'late_cancels')::int <> 1 then raise exception 'late cancels: expected 1 (RULE01 only), got %', s->>'late_cancels'; end if;
  if (s->>'sessions')::int <> 1 then raise exception 'sessions: expected 1 (RULE04, came back), got %', s->>'sessions'; end if;
  -- points: one ride (100), one late cancel (-50) = 50; a no-show on top would take it to 0, never below
  if public.hi8_rider_xp('rules@test.hi8') <> 50 then raise exception 'points: expected 50, got %', public.hi8_rider_xp('rules@test.hi8'); end if;
  update public.crew_members set no_show = true where email = 'rules@test.hi8' and crew_id = (select id from public.crews where code = 'RULE04');
  if public.hi8_rider_xp('rules@test.hi8') <> 0 then raise exception 'points after a no-show: expected 0 (never below), got %', public.hi8_rider_xp('rules@test.hi8'); end if;
  update public.crew_members set no_show = false where email = 'rules@test.hi8' and crew_id = (select id from public.crews where code = 'RULE04');
  raise notice 'late cancels and points: 8 checks passed';
end $$;

-- a rider with 15 rides at 3 spots: a Sender
insert into public.crews (code, city, sport, spot, day, start_time, host_email, status)
select 'PRO' || lpad(g::text, 3, '0'), 'amsterdam', 'kite', (array['wijk-aan-zee', 'ijmuiden', 'zandvoort'])[1 + g % 3], current_date - 7 - g, '12:00', 'pro@test.hi8', 'on'
from generate_series(1, 15) g;
insert into public.crew_members (crew_id, email, level, getting) select id, 'pro@test.hi8', 'ripper', 'drive' from public.crews where code like 'PRO%';

do $$
declare cap uuid := '00000000-0000-4000-8000-0000000000b2'; me uuid := '00000000-0000-4000-8000-0000000000b1'; pro uuid := '00000000-0000-4000-8000-0000000000b3'; j json; ok boolean;
begin
  if public.hi8_rider_xp('pro@test.hi8') < 1500 then raise exception 'pro should be a Sender, has %', public.hi8_rider_xp('pro@test.hi8'); end if;
  -- only the captain switches LOCALS on
  ok := false; begin perform public.hi8_crew_locals(me, 'RULE06', true); exception when others then ok := sqlerrm = 'not_host'; end;
  if not ok then raise exception 'a rider switched LOCALS on'; end if;
  j := public.hi8_crew_locals(cap, 'RULE06', true);
  if not coalesce((j->>'locals')::boolean, false) then raise exception 'crew should say locals: %', j->>'locals'; end if;
  -- a rider with 50 points can't join; a Sender can
  ok := false; begin perform public.hi8_join_crew(me, 'RULE06', 'regular', 'own'); exception when others then ok := sqlerrm = 'locals_only'; end;
  if not ok then raise exception 'a rider under 300 points joined a LOCALS crew'; end if;
  perform public.hi8_join_crew(pro, 'RULE06', 'ripper', 'own');
  if not exists (select 1 from public.crew_members m join public.crews c on c.id = m.crew_id where c.code = 'RULE06' and m.email = 'pro@test.hi8') then raise exception 'the Sender did not get in'; end if;
  -- switched off, anyone can join again; a crew for learners can't be LOCALS
  perform public.hi8_crew_locals(cap, 'RULE06', false);
  perform public.hi8_join_crew(me, 'RULE06', 'regular', 'own');
  update public.crews set levels = 'all' where code = 'RULE06';
  ok := false; begin perform public.hi8_crew_locals(cap, 'RULE06', true); exception when others then ok := sqlerrm = 'locals_regular'; end;
  if not ok then raise exception 'an all-levels crew went LOCALS'; end if;

  -- the first call on a trip: Senders only until it ends
  insert into public.plans (slug, city, kind, title, place, blurb, trip, first_call_until) values ('rules-trip', 'amsterdam', 'kite', 'Test trip', 'Somewhere', 'A test.', true, now() + interval '1 day');
  if (select (x->>'first_call') is null from json_array_elements(public.hi8_plans('amsterdam')) x where x->>'slug' = 'rules-trip') then raise exception 'hi8_plans should say first_call'; end if;
  ok := false; begin perform public.hi8_plan_interest('rules-trip', me); exception when others then ok := sqlerrm = 'first_call'; end;
  if not ok then raise exception 'a rider under 1,500 points got in on the first call'; end if;
  perform public.hi8_plan_interest('rules-trip', pro);
  update public.plans set first_call_until = now() - interval '1 minute' where slug = 'rules-trip';
  perform public.hi8_plan_interest('rules-trip', me);
  if (select count(*) from public.plan_leads where plan = 'rules-trip') <> 2 then raise exception 'trip leads: expected 2'; end if;
  raise notice 'LOCALS crews and the first call: 10 checks passed';
end $$;

-- the website can't read the points or the leaves directly; it can switch LOCALS (the function checks the captain)
do $$ begin
  if has_function_privilege('anon', 'public.hi8_rider_xp(text)', 'execute') then raise exception 'anon can call hi8_rider_xp'; end if;
  if has_function_privilege('anon', 'public.hi8_crew_starts(public.crews)', 'execute') then raise exception 'anon can call hi8_crew_starts'; end if;
  if has_table_privilege('anon', 'public.crew_leaves', 'select') then raise exception 'anon can read crew_leaves'; end if;
  if not has_function_privilege('anon', 'public.hi8_crew_locals(uuid, text, boolean)', 'execute') then raise exception 'anon cannot call hi8_crew_locals'; end if;
  raise notice 'ride rules: access checks passed';
end $$;

-- page views: the five pages are counted like any other event (anonymous), and an unknown event is still dropped
do $$ begin
  perform set_config('request.headers', '{"x-forwarded-for": "10.9.9.9"}', true);
  perform public.hi8_track('page', 'pagetest01', null, null, 'spots');
  perform public.hi8_track('pagez', 'pagetest01', null, null, 'spots');
  if (select count(*) from public.events where anon = 'pagetest01') <> 1 then raise exception 'page views: expected exactly 1 row'; end if;
  if not exists (select 1 from public.events where anon = 'pagetest01' and name = 'page' and extra = 'spots') then raise exception 'page view not stored'; end if;
  raise notice 'page views: 2 checks passed';
end $$;
rollback;
