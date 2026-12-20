-- Hi8ctane 0038: bouldering as its own sport on the site, with the gyms of Noord-Holland and Barcelona (2.44).
-- Run after 0037. Safe to run again (each gym is added once, by its slug).
--
-- Bouldering is weather-proof, so it has no forecast and no crews of its own yet: each gym is an indoor plan (0034),
-- and I'M IN on it says which day and how many of you. That is how we count who wants to boulder where, before we
-- open bouldering crews. 0034 already has Beest Boulders, Monk (Amsterdam), Sharma Climbing BCN and Bloc District.
-- This adds seven more, from iamsterdam.com's list of Amsterdam bouldering halls and climbinghouse.com (Barcelona).
-- Prices and hours change, so each one points to the gym's own: we don't print a price.
-- No gym yet for Tarifa: the nearest climbing is outdoors (El Bujeo, on the N-340).

insert into public.plans (slug, city, kind, title, place, blurb, price_from, price_note, includes, hours, spot, maps, url, badge, sort, indoor) values
  ('beta-boulders', 'amsterdam', 'boulder', 'Bouldering at Beta', 'Beta Boulders · Zuid',
   'By the Olympic Stadium: a competition wall, a cave and a main room, with a café to sit after. Bring the crew that couldn''t ride today.',
   null, 'Day passes and hire: see the gym''s current rates.',
   '{"Competition wall","Cave wall","Café"}', 'Open all year. Check the gym''s hours before you go.',
   null, 'Beta Boulders, Stadionplein 18, Amsterdam', null, 'CAVE WALL', 23, true),
  ('be-boulder', 'amsterdam', 'boulder', 'Bouldering at Be Boulder', 'Be Boulder · Zuid',
   'Walls designed by Austrian route architects, with new problems set every week. Good for a first time: start on the easy colours together.',
   null, 'Day passes and hire: see the gym''s current rates.',
   '{"New routes weekly","Beginner friendly"}', 'Open all year. Check the gym''s hours before you go.',
   null, 'Be Boulder, Anthony Fokkerweg 75, Amsterdam', null, 'BEGINNERS', 24, true),
  ('beest-het-lab', 'amsterdam', 'boulder', 'Beest Het Lab', 'Beest Boulders Het Lab · Westerpark',
   'Beest''s second hall, in Westerpark, with a terrace for after. Same crew, different walls.',
   null, 'Day passes and hire: see the hall''s current rates.',
   '{"Terrace","Westerpark"}', 'Open all year. Check the hall''s hours before you go.',
   null, 'Beest Boulders Het Lab, Transformatorweg 32, Amsterdam', null, 'TERRACE', 25, true),
  ('mountain-network-ams', 'amsterdam', 'boulder', 'Mountain Network', 'Mountain Network · Bos en Lommer',
   'A 200 m² bouldering hall with Kilter boards next to a 15-metre wall, and outdoor climbing trips when you want real rock.',
   null, 'Day passes and courses: see the gym''s current rates.',
   '{"Kilter boards","15 m wall","Outdoor trips"}', 'Open all year. Check the gym''s hours before you go.',
   null, 'Mountain Network Amsterdam, Erasmusgracht 297, Amsterdam', null, 'KILTER BOARD', 26, true),
  ('de-klimmuur', 'amsterdam', 'boulder', 'De Klimmuur Centrum', 'De Klimmuur · Centrum',
   'Bouldering and roped climbing by the water near Centraal, with a roof that opens in summer and a terrace on the dock.',
   null, 'Day passes and hire: see the gym''s current rates.',
   '{"Boulder + ropes","Roof opens in summer","Waterside terrace"}', 'Open all year. Check the gym''s hours before you go.',
   null, 'De Klimmuur, Dijksgracht 2, Amsterdam', null, 'ROPES TOO', 27, true),
  ('de-fabriek-haarlem', 'amsterdam', 'boulder', 'Bouldering in Haarlem', 'Boulderhal de Fabriek · Haarlem',
   'Haarlem''s bouldering hall, on the way to the coast. Free physio drop-in on Thursday evenings. The rain-day plan for Zandvoort and Wijk aan Zee riders.',
   null, 'Day passes and hire: see the hall''s current rates.',
   '{"Near the coast","Physio drop-in Thu"}', 'Open all year. Check the hall''s hours before you go.',
   null, 'Boulderhal de Fabriek, Ben Viljoenstraat 1, Haarlem', null, 'NEAR THE COAST', 28, true),
  ('climbat-foixarda', 'barcelona', 'boulder', 'Climbat La Foixarda', 'Climbat La Foixarda · Montjuïc',
   'Bouldering, auto-belays and lead walls on the side of Montjuïc, between the size of Bloc District and Sharma. A climbing day for the whole crew.',
   null, 'Day passes and hire: see the gym''s current rates.',
   '{"Boulder + lead","Auto-belay","Montjuïc"}', 'Open all year. Check the gym''s hours before you go.',
   null, 'Climbat La Foixarda, Carrer de la Foixarda 14, Barcelona', null, 'MONTJUÏC', 22, true)
on conflict (slug) do nothing;

-- check: should print 11 (bouldering gyms on the site)
select count(*) as boulder_gyms from public.plans where kind = 'boulder' and active;

notify pgrst, 'reload schema';
