-- Hi8ctane 0035: the ride game (2.43). Run after 0034.
--
-- Points, ranks and streaks come only from real rides: the crews you were in that went ahead (status 'on', the day has
-- passed, and you weren't marked a no-show). Nothing new is stored and nothing is written: this only reads what the
-- crews already hold.
--   * hi8_rider_stats (from 0024) also says how many different sports you've ridden ('sports'). It already counted your
--     rides, spots, drives, the crews you started and your no-shows. Other riders see these numbers only on a card made
--     public, or inside a crew you share (as before).
--   * hi8_rider_game(email), server-only: the sports you've ridden, your streak (weeks in a row with a ride, counted
--     from this week or, if you haven't ridden yet this week, from last week), rides this week, your last ride.
--   * hi8_rider_profile (from 0020) returns it as 'game', so only you see your own streak and sports.
-- The website works the same before this runs: the game then shows rides, spots and drives without streaks.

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
    'since', (select to_char(min(created_at), 'YYYY-MM') from public.signups where lower(email) = lower(p_email)),
    'top_spot', (select s.name from mine x join public.spots s on s.slug = x.spot group by s.name order by count(*) desc, s.name limit 1));
$$;

create or replace function public.hi8_rider_game(p_email text) returns jsonb
language sql stable security definer set search_path = public as $$
  with mine as (
    select c.day, c.sport from public.crews c join public.crew_members m on m.crew_id = c.id
    where lower(m.email) = lower(p_email) and c.status = 'on' and public.hi8_crew_past(c) and not m.no_show),
  wk as (select distinct date_trunc('week', day)::date as w from mine),
  anchor as (
    select case when exists (select 1 from wk where w = date_trunc('week', current_date)::date)
                then date_trunc('week', current_date)::date
                else (date_trunc('week', current_date) - interval '7 days')::date end as a),
  run as (select w, row_number() over (order by w desc) as n from wk)
  select jsonb_build_object(
    'sports', coalesce((select jsonb_agg(distinct sport) from mine), '[]'::jsonb),
    'weeks', (select count(*) from run, anchor where run.w = anchor.a - ((run.n - 1) * 7)::int),
    'this_week', (select count(*) from mine where day >= date_trunc('week', current_date)::date),
    'last_ride', (select max(day) from mine));
$$;

-- the rider's own profile (from 0020), now with the game
create or replace function public.hi8_rider_profile(p_key uuid, p_save boolean default false, p_years int default null, p_home_spot text default null,
  p_insta text default null, p_tagline text default null, p_card_public boolean default null) returns json
language plpgsql security definer set search_path = public as $$
declare
  em text := public.hi8_email(p_key);
  ig text := nullif(regexp_replace(trim(coalesce(p_insta, '')), '^@|^https?://(www\.)?instagram\.com/|/$', '', 'g'), '');
  tl text := nullif(left(regexp_replace(trim(coalesce(p_tagline, '')), '[[:cntrl:]]', '', 'g'), 70), '');
begin
  if p_save then
    perform public.hi8_limit('profile', p_key::text, 20, interval '10 minutes');
    if p_years is not null and (p_years < 0 or p_years > 60) then raise exception 'bad_years' using errcode = '22023', hint = 'Years riding: 0 to 60.'; end if;
    if p_home_spot is not null and not exists (select 1 from public.spots where slug = p_home_spot) then raise exception 'no_spot' using errcode = '22023'; end if;
    if ig is not null and ig !~ '^[A-Za-z0-9._]{1,30}$' then raise exception 'bad_insta' using errcode = '22023', hint = 'Just the Instagram name, like hi8ctane.'; end if;
    if tl ~* '(https?://|www\.|[a-z0-9-]+\.(com|nl|es|net|org|me|io|app|co|ly|link|gg)(/|\M)|@[a-z0-9_.]{2,}|\+?[0-9][0-9 ]{7,})' then raise exception 'bad_tagline' using errcode = '22023', hint = 'No links, handles or numbers in your line: Instagram has its own box.'; end if;
    update public.signups set years_riding = p_years, home_spot = p_home_spot, insta = ig, tagline = tl,
      card_public = coalesce(p_card_public, card_public) where lower(email) = em;
  end if;
  return (select json_build_object('years', s.years_riding, 'home_spot', s.home_spot, 'insta', s.insta, 'tagline', s.tagline,
            'card_public', s.card_public, 'rode', public.hi8_rode(em), 'stats', public.hi8_rider_stats(em), 'game', public.hi8_rider_game(em))
          from public.signups s where lower(s.email) = em order by s.created_at limit 1);
end $$;

revoke execute on function public.hi8_rider_stats(text) from public, anon, authenticated;
revoke execute on function public.hi8_rider_game(text) from public, anon, authenticated;
revoke execute on function public.hi8_rider_profile(uuid, boolean, int, text, text, text, boolean) from public;
grant execute on function public.hi8_rider_profile(uuid, boolean, int, text, text, text, boolean) to anon, authenticated;

notify pgrst, 'reload schema';
