-- Hi8ctane 0040: the first lesson page (2.50).
--
-- Run it once in Supabase > SQL Editor, AFTER 0001 to 0038. Safe to run again. It does not need 0039 (partners' dates).
--
-- "FIND ME A LESSON" on hi8ctane.com/#lesson uses the plans that already exist: every request is a row in plan_leads and
-- an email to the team (hi8_plan_interest, 0006). This file only adds one plan per region for it. Until it has run, the
-- page still works: the button opens an email to hello@hi8ctane.com instead.
--
-- Read the requests (when, how many, weight are in the note):
--   select created_at, plan, email, people, note from public.plan_leads where plan like 'first-lesson-%' order by created_at desc;

insert into public.plans (slug, city, kind, title, place, blurb, price_note, includes, badge, sort) values
  ('first-lesson-amsterdam', 'amsterdam', 'kite', 'Your first kite lesson', 'A school near you',
   'Say when you want to learn. We look for a school with a place on a good day for learners and write to you. You decide, and you pay the school.',
   'The school''s own price.', '{"With a school","On a good day"}', 'FIRST LESSON', 90),
  ('first-lesson-tarifa', 'tarifa', 'kite', 'Your first kite lesson in Tarifa', 'A school in Tarifa',
   'Say when you''re in Tarifa. We look for a school with a place on a good day for learners and write to you. You decide, and you pay the school.',
   'The school''s own price.', '{"With a school","On a good day"}', 'FIRST LESSON', 90),
  ('first-lesson-barcelona', 'barcelona', 'kite', 'Your first kite lesson near Barcelona', 'A school near Barcelona',
   'Say when you want to learn. We look for a school with a place on a good day for learners and write to you. You decide, and you pay the school.',
   'The school''s own price.', '{"With a school","On a good day"}', 'FIRST LESSON', 90)
on conflict (slug) do nothing;

-- check: should print 3
select count(*) as first_lessons from public.plans where slug like 'first-lesson-%' and active;

notify pgrst, 'reload schema';
