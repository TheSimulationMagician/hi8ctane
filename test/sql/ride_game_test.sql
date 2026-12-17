-- 0035 the ride game: points come only from rides that went ahead. Run on a database with 0001 to 0035
-- (see test/live/README.md); it cleans up after itself. Every check raises an error when it fails.
begin;
insert into public.signups (city, first_name, email, plate, consent_updates, source) values ('amsterdam', 'Gamer', 'game@test.hi8', 901, false, 'test');
insert into public.rider_keys (key, email) values ('00000000-0000-4000-8000-0000000000a1', 'game@test.hi8');

-- rides relative to this week's Monday (w0): last week, the week before, three weeks ago, then a gap to six weeks ago
create temp table t_w0 as select date_trunc('week', current_date)::date as w0;
insert into public.crews (code, city, sport, spot, day, start_time, host_email, status)
select x.code, 'amsterdam', x.sport, x.spot, (select w0 from t_w0) + x.d, '12:00', x.host, x.status
from (values
  ('GAME01', 'kite', 'wijk-aan-zee', -5, 'game@test.hi8', 'on'),   -- last week, started it
  ('GAME02', 'mtb', 'schoorl', -4, 'other@test.hi8', 'on'),        -- last week, drove
  ('GAME03', 'kite', 'ijmuiden', -12, 'other@test.hi8', 'on'),     -- two weeks ago
  ('GAME04', 'kite', 'wijk-aan-zee', -19, 'other@test.hi8', 'on'), -- three weeks ago
  ('GAME05', 'kite', 'wijk-aan-zee', -40, 'other@test.hi8', 'on'), -- six weeks ago: after a gap
  ('GAME06', 'surf', 'ijmuiden', -11, 'other@test.hi8', 'on'),     -- a no-show: never counts
  ('GAME07', 'mx', 'schoorl', -3, 'other@test.hi8', 'off'),        -- called off: never counts
  ('GAME08', 'kite', 'ijmuiden', 30, 'other@test.hi8', 'on')       -- still to come: not yet
) as x(code, sport, spot, d, host, status);
insert into public.crew_members (crew_id, email, level, getting)
select id, 'game@test.hi8', 'regular', case when code = 'GAME02' then 'drive' else 'own' end from public.crews where code like 'GAME0%';
update public.crew_members set no_show = true where email = 'game@test.hi8' and crew_id = (select id from public.crews where code = 'GAME06');

do $$
declare s jsonb := public.hi8_rider_stats('game@test.hi8'); g jsonb := public.hi8_rider_game('game@test.hi8'); p json;
begin
  if (s->>'sessions')::int <> 5 then raise exception 'sessions: expected 5, got %', s->>'sessions'; end if;
  if (s->>'sports')::int <> 2 then raise exception 'sports: expected 2 (kite, mtb), got %', s->>'sports'; end if;
  if (s->>'spots')::int <> 3 then raise exception 'spots: expected 3, got %', s->>'spots'; end if;
  if (s->>'drives')::int <> 1 then raise exception 'drives: expected 1, got %', s->>'drives'; end if;
  if (s->>'started')::int <> 1 then raise exception 'started: expected 1, got %', s->>'started'; end if;
  if (s->>'no_shows')::int <> 1 then raise exception 'no_shows: expected 1, got %', s->>'no_shows'; end if;
  if (g->>'weeks')::int <> 3 then raise exception 'streak: expected 3 weeks (last week and the two before), got %', g->>'weeks'; end if;
  if (g->>'this_week')::int <> 0 then raise exception 'this week: expected 0, got %', g->>'this_week'; end if;
  if not (g->'sports' @> '["kite","mtb"]'::jsonb) or jsonb_array_length(g->'sports') <> 2 then raise exception 'sport list: got %', g->'sports'; end if;
  if (g->>'last_ride')::date <> (select w0 - 4 from t_w0) then raise exception 'last ride: got %', g->>'last_ride'; end if;
  p := public.hi8_rider_profile('00000000-0000-4000-8000-0000000000a1');
  if (p->'game'->>'weeks')::int <> 3 or (p->'stats'->>'sports')::int <> 2 then raise exception 'profile: got %', p; end if;
  -- someone with no rides: zeros, an empty list, no streak
  g := public.hi8_rider_game('nobody@test.hi8');
  if (g->>'weeks')::int <> 0 or jsonb_array_length(g->'sports') <> 0 or g->>'last_ride' is not null then raise exception 'empty rider: got %', g; end if;
  raise notice 'ride game: 13 checks passed';
end $$;

-- the website can't call the game directly, only through the rider's own profile
do $$ begin
  if has_function_privilege('anon', 'public.hi8_rider_game(text)', 'execute') then raise exception 'anon can call hi8_rider_game'; end if;
  if has_function_privilege('authenticated', 'public.hi8_rider_game(text)', 'execute') then raise exception 'authenticated can call hi8_rider_game'; end if;
  if not has_function_privilege('anon', 'public.hi8_rider_profile(uuid, boolean, int, text, text, text, boolean)', 'execute') then raise exception 'anon lost hi8_rider_profile'; end if;
  raise notice 'ride game: access checks passed';
end $$;
rollback;
