-- Hi8ctane 0036: the ride game's rules (2.43). Run after 0035.
--
-- 1. Late cancels. Leaving a crew in the last 3 hours before it starts is written down (crew_leaves). It costs points
--    only when the crew still went ahead, you didn't come back to it, and you hadn't been asked to reconfirm because
--    the captain changed the plan. Called off, moved, or you rejoined: nothing counts. No-shows (marked by the
--    captain) were already counted by hi8_rider_stats.
-- 2. hi8_rider_stats also says 'late_cancels'. hi8_rider_xp(email), server-only, is the rider's points: the same sum
--    the website shows (100 a ride, +50 drove, +50 started, +150 a new sport, +25 a new spot, -100 a no-show,
--    -50 a late cancel, never below 0).
-- 3. What ranks unlock, on the server:
--    * LOCALS crews: a captain can open an independent crew only to riders ranked Local and up (300 points), so
--      everyone in it has shown up before. hi8_crew_locals(key, code, on); it's checked whenever a rider is added to a crew.
--    * First call on Crew Trips: a trip with first_call_until in the future takes I'M IN only from Senders (1,500
--      points) until then. Set it when you add a trip, e.g. update plans set first_call_until = now() + interval
--      '48 hours' where slug = '…'.
--    Captain applications (Charger and up) and the Legend perks are on the website; they need nothing stored.
-- 4. Page views. The front page is five pages now (RIDE, SPOTS, CREW, TRIPS, TV): hi8_track takes 'page', with the
--    page's name, so we can see which ones riders use. Anonymous like every other event (a random id per browser),
--    and off with the 'metrics' setting.
-- The website works the same before this runs: no late cancels, no LOCALS switch, no first call.

-- 1. who left, and when ----------------------------------------------------------------------------------------------
create table if not exists public.crew_leaves (
  id       bigint generated always as identity primary key,
  crew_id  uuid not null references public.crews (id) on delete cascade,
  email    text not null,
  left_at  timestamptz not null default now(),
  late     boolean not null default false     -- in the last 3 hours before the start, and not after a plan change
);
create index if not exists crew_leaves_email on public.crew_leaves (lower(email));
alter table public.crew_leaves enable row level security;
revoke all on public.crew_leaves from anon, authenticated;
do $$ declare s text := pg_get_serial_sequence('public.crew_leaves', 'id');
begin if s is not null then execute 'revoke all on sequence ' || s || ' from anon, authenticated'; end if; end $$;

-- when a crew starts, in its city's time
create or replace function public.hi8_crew_starts(c public.crews) returns timestamptz
language sql stable security definer set search_path = public as $$
  select (c.day + c.start_time) at time zone coalesce((select tz from public.cities where slug = c.city), 'Europe/Amsterdam');
$$;
revoke execute on function public.hi8_crew_starts(public.crews) from public, anon, authenticated;

-- hi8_leave_crew (0003, guarded by 0027 and 0028) writes the leave down; the rest of it is unchanged
do $$
declare d text := pg_get_functiondef('public.hi8_leave_crew(uuid, text, text)'::regprocedure);
  a1 text := '  mid uuid;';
  a2 text := 'returning member_id into mid;';
  a3 text := '    if mid is not null then';
begin
  if position('crew_leaves' in d) = 0 then
    if position(a1 in d) = 0 or position(a2 in d) = 0 or (length(d) - length(replace(d, a3, ''))) / length(a3) <> 1 then
      raise exception 'hi8_leave_crew changed shape: late cancels not added';
    end if;
    d := replace(d, a1, a1 || chr(10) || '  lu  boolean;   -- 0036: asked to reconfirm after a plan change');
    d := replace(d, a2, 'returning member_id, unsure into mid, lu;');
    d := replace(d, a3, a3 || chr(10) ||
      '      insert into public.crew_leaves (crew_id, email, late)   -- 0036: late cancels' || chr(10) ||
      '      values (c.id, em, not coalesce(lu, false) and public.hi8_crew_starts(c) - now() < interval ''3 hours'');');
    execute d;
  end if;
end $$;

-- 2. the stats (0035) with late cancels, and the points ---------------------------------------------------------------
create or replace function public.hi8_rider_stats(p_email text) returns jsonb
language sql stable security definer set search_path = public as $$
  with mine as (
    select c.*, m.getting from public.crews c join public.crew_members m on m.crew_id = c.id
    where lower(m.email) = lower(p_email) and c.status = 'on' and public.hi8_crew_past(c) and not m.no_show)
  select jsonb_build_object(
    'sessions', (select count(*) from mine),
    'spots', (select count(distinct spot) from mine),
    'sports', (select count(distinct sport) from mine),
    'drives', (select count(*) from mine where getting = 'drive'),
    'started', (select count(*) from mine where lower(host_email) = lower(p_email)),
    'no_shows', (select count(*) from public.crews c join public.crew_members m on m.crew_id = c.id
                 where lower(m.email) = lower(p_email) and c.status = 'on' and public.hi8_crew_past(c) and m.no_show),
    'late_cancels', (select count(distinct c.id) from public.crew_leaves l join public.crews c on c.id = l.crew_id
                 where lower(l.email) = lower(p_email) and l.late and c.status = 'on' and public.hi8_crew_past(c)
                   and not exists (select 1 from public.crew_members m where m.crew_id = c.id and lower(m.email) = lower(p_email))),
    'since', (select to_char(min(created_at), 'YYYY-MM') from public.signups where lower(email) = lower(p_email)),
    'top_spot', (select s.name from mine x join public.spots s on s.slug = x.spot group by s.name order by count(*) desc, s.name limit 1));
$$;
revoke execute on function public.hi8_rider_stats(text) from public, anon, authenticated;

create or replace function public.hi8_rider_xp(p_email text) returns int
language sql stable security definer set search_path = public as $$
  with s as (select public.hi8_rider_stats(p_email) as j)
  select greatest(0,
      coalesce((j->>'sessions')::int, 0) * 100 + coalesce((j->>'drives')::int, 0) * 50 + coalesce((j->>'started')::int, 0) * 50
    + greatest(0, coalesce((j->>'sports')::int, 0) - 1) * 150 + greatest(0, coalesce((j->>'spots')::int, 0) - 1) * 25
    - coalesce((j->>'no_shows')::int, 0) * 100 - coalesce((j->>'late_cancels')::int, 0) * 50)::int
  from s;
$$;
revoke execute on function public.hi8_rider_xp(text) from public, anon, authenticated;

-- 3a. LOCALS crews -------------------------------------------------------------------------------------------------------
alter table public.crews add column if not exists locals boolean not null default false;

create or replace function public.hi8_crew_locals(p_key uuid, p_code text, p_on boolean) returns json
language plpgsql security definer set search_path = public as $$
declare
  em text := public.hi8_email(p_key);
  c  public.crews;
begin
  perform public.hi8_limit('edit', p_key::text, 120, interval '10 minutes');
  select * into c from public.crews where code = upper(trim(coalesce(p_code, ''))) for update;
  if not found then raise exception 'no_crew' using errcode = '22023'; end if;
  if lower(c.host_email) <> em then raise exception 'not_host' using errcode = '42501', hint = 'Only the captain sets who can join.'; end if;
  if c.status <> 'on' or public.hi8_crew_ended(c) then raise exception 'crew_done' using errcode = '22023', hint = 'This crew is off or finished.'; end if;
  if coalesce(p_on, false) and c.levels <> 'regular' then
    raise exception 'locals_regular' using errcode = '22023', hint = 'LOCALS is for independent crews: learners join crews run by a captain.';
  end if;
  if c.locals is distinct from coalesce(p_on, false) then
    update public.crews set locals = coalesce(p_on, false), updated_at = now() where id = c.id;
    insert into public.crew_messages (crew_id, email, kind, body)
    values (c.id, null, 'edit', case when coalesce(p_on, false) then 'Open to Locals and up now: riders who have shown up before (300 points)'
                                     else 'Open to every rider your level again' end);
  end if;
  return public.hi8_crew(c.code, p_key);
end $$;
revoke execute on function public.hi8_crew_locals(uuid, text, boolean) from public;
grant execute on function public.hi8_crew_locals(uuid, text, boolean) to anon, authenticated;

-- the crew's card says so. It wraps whatever hi8_crew_card the database has (any version), so it doesn't depend on
-- the exact text of earlier migrations.
do $$
declare src text; extra text := '''locals'', c.locals';
begin
  select prosrc into src from pg_proc where oid = 'public.hi8_crew_card(public.crews)'::regprocedure;
  if position('''locals''' in src) = 0 then
    -- a card from before 0028 (an older file run again later) also gets 0028's spot closures back
    if position('''closed''' in src) = 0 and to_regprocedure('public.hi8_spot_closed(text, text, date)') is not null then
      extra := extra || ', ''closed'', public.hi8_spot_closed(c.city, c.spot, c.day)';
    end if;
    src := regexp_replace(src, ';\s*$', '');
    execute 'create or replace function public.hi8_crew_card(c public.crews) returns jsonb language sql stable security definer set search_path = public as $f$'
      || chr(10) || '  select t.j || jsonb_build_object(' || extra || ') from (' || src || chr(10) || '  ) as t(j);   -- 0036: LOCALS' || chr(10) || '$f$';
  end if;
end $$;
revoke execute on function public.hi8_crew_card(public.crews) from public, anon, authenticated;

-- joining a LOCALS crew: checked on every way into a crew (a trigger, so it doesn't depend on hi8_join_crew's text).
-- The captain and riders already in are always fine.
create or replace function public.hi8_locals_gate() returns trigger
language plpgsql security definer set search_path = public as $$
declare c public.crews;
begin
  select * into c from public.crews where id = new.crew_id;
  if coalesce(c.locals, false) and lower(new.email) <> lower(c.host_email)
     and not exists (select 1 from public.crew_members m where m.crew_id = new.crew_id and lower(m.email) = lower(new.email))
     and public.hi8_rider_xp(new.email) < 300 then
    raise exception 'locals_only' using errcode = '22023', hint = 'This crew is for riders ranked Local and up (300 points). Three rides get you there.';
  end if;
  return new;
end $$;
revoke execute on function public.hi8_locals_gate() from public, anon, authenticated;
drop trigger if exists hi8_locals_gate on public.crew_members;
create trigger hi8_locals_gate before insert on public.crew_members for each row execute function public.hi8_locals_gate();

-- 3b. first call on Crew Trips ---------------------------------------------------------------------------------------------
alter table public.plans add column if not exists first_call_until timestamptz;

-- the list says until when (hi8_plans from 0034)
do $$
declare d text := pg_get_functiondef('public.hi8_plans'::regproc);
  a text := '''trip'', p.trip, ''indoor'', p.indoor,';
begin
  if position('first_call' in d) = 0 then
    if position(a in d) = 0 then
      raise notice 'hi8_plans has another shape: trip cards won''t show the first-call date (the server still enforces it)';
    else
      execute replace(d, a, a || ' ''first_call'', case when p.first_call_until > now() then p.first_call_until end,');
    end if;
  end if;
end $$;

-- I'M IN on a trip in its first call: Senders only. A trigger on plan_leads, so it doesn't depend on
-- hi8_plan_interest's text. Changing the day or group size of an I'M IN you already have is always fine.
create or replace function public.hi8_first_call_gate() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.plans p where p.slug = new.plan and p.first_call_until > now())
     and not exists (select 1 from public.plan_leads l where l.plan = new.plan and lower(l.email) = lower(new.email))
     and public.hi8_rider_xp(new.email) < 1500 then
    raise exception 'first_call' using errcode = '22023', hint = 'First call: Senders (1,500 points) get this trip first. It opens to everyone soon.';
  end if;
  return new;
end $$;
revoke execute on function public.hi8_first_call_gate() from public, anon, authenticated;
drop trigger if exists hi8_first_call_gate on public.plan_leads;
create trigger hi8_first_call_gate before insert on public.plan_leads for each row execute function public.hi8_first_call_gate();

-- 4. page views --------------------------------------------------------------------------------------------------------
do $$
declare d text;
begin
  select pg_get_constraintdef(oid) into d from pg_constraint where conrelid = 'public.events'::regclass and conname = 'events_name_check';
  if d is not null and position('''page''' in d) = 0 then
    if (length(d) - length(replace(d, '])', ''))) / 2 <> 1 then raise exception 'events_name_check changed shape: page not added'; end if;
    alter table public.events drop constraint events_name_check;
    execute 'alter table public.events add constraint events_name_check ' || replace(d, '])', ', ''page''::text])');
  end if;
end $$;

notify pgrst, 'reload schema';
