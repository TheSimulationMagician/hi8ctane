-- Hi8ctane 0034: surf is live, and indoor plans for the days the weather says no (2.41).
--
-- Run it once in Supabase > SQL Editor, AFTER 0001 to 0033. Safe to run again. No data is removed.
-- Run it AFTER the 2.41 website is merged: the older website doesn't rate surf, so surf crews would show "no forecast".
--
--   * Surf moves from "coming soon" to the live sports, so riders can start surf crews (the spots already list surf).
--   * Two new plan kinds: 'boulder' and 'skydive'. Plans get an `indoor` flag; indoor plans show in the
--     "No wind? No waves? Go indoors." section of the home page.
--   * Six indoor plans: Beest Boulders and Monk (Amsterdam), Indoor Skydive Roosendaal (a road trip from Amsterdam),
--     Sharma Climbing BCN, Bloc District and Windoor Realfly (Barcelona). SnowWorld Amsterdam (from 0013) is marked indoor.
--   * Prices: none of the halls publish one we could check, so price_from stays empty and the card says
--     "price on request". Fill them in: Table Editor > plans > price_from, price_note. Hours: check and add the same way.
--
-- What's checked (December 2026): sizes, addresses and courses from iamsterdam.com (Amsterdam halls), the Windoor
-- Realfly site (Cornellà: kit included, train and free parking), dagjeweg.nl (Roosendaal: De Stok 24, an instructor on
-- every flight, at least two flights a booking), and climbinghouse.com (Sharma BCN and Bloc District: sizes, shoe hire).

alter table public.plans drop constraint if exists plans_kind_check;
alter table public.plans add constraint plans_kind_check
  check (kind in ('mx', 'mtb', 'kite', 'wing', 'surf', 'sup', 'wake', 'snow', 'boulder', 'skydive', 'other'));
alter table public.plans add column if not exists indoor boolean not null default false;

insert into public.plans (slug, city, kind, title, place, blurb, price_from, price_note, includes, hours, spot, maps, url, badge, sort, indoor) values
  ('beest-boulders', 'amsterdam', 'boulder', 'Bouldering at Beest', 'Beest Boulders · Bos en Lommer',
   'The biggest bouldering hall in Amsterdam, about 3,400 m², with routes reset every week and a restaurant for after. Bouldering needs no ropes and no partner, so everyone climbs at their own level.',
   null, 'Day passes and hire: see the hall''s current rates.',
   '{"About 3,400 m²","New routes every week","Restaurant"}', 'Open all year. Check the hall''s hours before you go.',
   null, 'Beest Boulders, Willem de Zwijgerlaan 338B, Amsterdam', null, 'RAIN DAY', 20, true),
  ('monk-amsterdam', 'amsterdam', 'boulder', 'First time on the wall', 'Monk Bouldergym · Amsterdam Noord',
   'About 500 m² and 175 boulders in Noord, with a Boulder Fundamentals course if you''ve never climbed. Learn the basics together, then work the easy problems as a crew.',
   null, 'Courses and day passes: see Monk''s current rates.',
   '{"175 boulders","Beginner course","Café"}', 'Open all year. Check Monk''s hours and course dates.',
   null, 'Monk Bouldergym, Aambeeldstraat 26, Amsterdam', null, 'BEGINNERS', 21, true),
  ('roosendaal-skydive', 'amsterdam', 'skydive', 'Fly in a wind tunnel', 'Indoor Skydive Roosendaal · Noord-Brabant',
   'Indoor skydiving in a 4.3-metre wind tunnel, with a short briefing first and an instructor on every flight. It''s about 1 h 45 from Amsterdam, so fill a car and split the drive.',
   null, 'At least two flights a booking: see their current rates.',
   '{"Instructor on every flight","Briefing first","Road trip"}', 'Book a time slot ahead.',
   null, 'Indoor Skydive Roosendaal, De Stok 24, Roosendaal', 'https://indoorskydive.com/', 'ROAD TRIP', 22, true),
  ('sharma-bcn', 'barcelona', 'boulder', 'Bouldering at Sharma', 'Sharma Climbing BCN · Poblenou',
   'About 6,000 m² of walls in Poblenou, with shoe hire and weekly technique sessions. When the sea is flat and the wind stays away, the wall is always on.',
   null, 'Day passes and hire: see the gym''s current rates.',
   '{"About 6,000 m²","Shoe hire","Technique sessions"}', 'Open all year. Check the gym''s hours before you go.',
   null, 'Sharma Climbing BCN, Carrer del Marroc 204, Barcelona', null, 'RAIN DAY', 20, true),
  ('bloc-district', 'barcelona', 'boulder', 'Bloc District', 'Bloc District · Poblenou',
   'About 2,000 m² of bouldering near the beach, with an overhang that has easy problems for beginners. An easy switch when the forecast says no.',
   null, 'Day passes and hire: see the gym''s current rates.',
   '{"About 2,000 m²","Beginner problems","Shoe hire"}', 'Open all year. Check the gym''s hours before you go.',
   null, 'Bloc District, Carrer de Zamora 96, Barcelona', null, 'NEAR THE BEACH', 21, true),
  ('windoor-barcelona', 'barcelona', 'skydive', 'Fly in a wind tunnel', 'Windoor Realfly · Cornellà',
   'A wind tunnel next to the RCD Espanyol stadium, by train from the centre. Jumpsuit, helmet, goggles and earplugs are handed to you. Book a slot online first.',
   null, 'See Windoor''s current rates. Photos and video cost extra.',
   '{"Kit included","Train from the centre","Free parking"}', 'Book a time slot ahead.',
   null, 'Windoor Realfly, Av. Baix Llobregat 100, Cornellà de Llobregat', 'https://www.windoor-realfly.com/', 'FLY', 22, true)
on conflict (slug) do update set city = excluded.city, kind = excluded.kind, title = excluded.title, place = excluded.place, blurb = excluded.blurb,
  price_note = excluded.price_note, includes = excluded.includes, hours = excluded.hours, maps = excluded.maps, url = excluded.url,
  badge = excluded.badge, sort = excluded.sort, indoor = excluded.indoor, updated_at = now();
-- (price_from is left alone on a re-run, so a price you filled in stays)

update public.plans set indoor = true, updated_at = now() where slug = 'snowworld-amsterdam' and not indoor;

-- hi8_plans (from 0010) + indoor
create or replace function public.hi8_plans(p_city text default null, p_key uuid default null) returns json
language plpgsql stable security definer set search_path = public as $$
declare em text;
begin
  if p_key is not null then select lower(email) into em from public.rider_keys where key = p_key; end if;
  return (select coalesce(json_agg(json_build_object(
      'slug', p.slug, 'city', p.city, 'kind', p.kind, 'title', p.title, 'place', p.place, 'blurb', p.blurb,
      'price_from', p.price_from, 'price_note', p.price_note, 'includes', p.includes, 'hours', p.hours,
      'spot', p.spot, 'maps', p.maps, 'url', p.url, 'badge', p.badge, 'trip', p.trip, 'indoor', p.indoor,
      'interested', (select count(*) from public.plan_leads l where l.plan = p.slug and l.created_at > now() - interval '60 days'),
      'mine', (select json_build_object('day', l.day, 'people', l.people) from public.plan_leads l where l.plan = p.slug and l.email = em))
    order by p.sort, p.slug), '[]'::json)
    from public.plans p where p.active and (p_city is null or p.city = p_city));
end $$;
revoke execute on function public.hi8_plans(text, uuid) from public;
grant execute on function public.hi8_plans(text, uuid) to anon, authenticated;

-- surf: from "coming soon" to live, keeping whatever else is in both lists
update public.app_settings set value = value || '["surf"]'::jsonb
where key = 'live_sports' and jsonb_typeof(value) = 'array' and not (value ? 'surf');
update public.app_settings set value = value - 'surf'
where key = 'soon_sports' and jsonb_typeof(value) = 'array' and value ? 'surf';

notify pgrst, 'reload schema';
