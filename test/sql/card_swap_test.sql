-- 0037 card swap: QR codes, riders you met, the call, forget and erase. Run on a database with 0001 to 0037
-- (see test/live/README.md); it cleans up after itself. Every check raises an error when it fails.
begin;
insert into public.signups (city, first_name, email, plate, consent_updates, source, sports) values
  ('amsterdam', 'Swapa', 'swapa@test.hi8', 911, false, 'test', '{kite}'),
  ('amsterdam', 'Swapb', 'swapb@test.hi8', 912, false, 'test', '{kite,surf}'),
  ('amsterdam', 'Swapc', 'swapc@test.hi8', 913, false, 'test', '{mtb}');
insert into public.rider_keys (key, email) values
  ('00000000-0000-4000-8000-0000000000c1', 'swapa@test.hi8'),
  ('00000000-0000-4000-8000-0000000000c2', 'swapb@test.hi8'),
  ('00000000-0000-4000-8000-0000000000c3', 'swapc@test.hi8');
insert into public.crews (code, city, sport, spot, day, start_time, host_email, status, levels)
values ('SWAP01', 'amsterdam', 'kite', 'wijk-aan-zee', current_date + 2, '10:00', 'swapb@test.hi8', 'on', 'regular');
insert into public.crew_members (crew_id, email, level, getting) select id, 'swapb@test.hi8', 'regular', 'own' from public.crews where code = 'SWAP01';

do $$
declare ka uuid := '00000000-0000-4000-8000-0000000000c1'; kb uuid := '00000000-0000-4000-8000-0000000000c2'; kc uuid := '00000000-0000-4000-8000-0000000000c3';
  q json; q2 json; r json; m json; n int;
begin
  q := public.hi8_swap_make(ka, 'Hi8 night Amsterdam');
  if length(q->>'code') <> 6 then raise exception 'code: %', q; end if;
  q2 := public.hi8_swap_make(ka, 'Hi8 night Amsterdam');
  if q2->>'code' <> q->>'code' then raise exception 'same evening should keep the same code'; end if;
  begin perform public.hi8_swap_make(ka, 'see www.spam.com'); raise exception 'link in event accepted'; exception when sqlstate '22023' then null; end;
  -- peek before sign-in: first name, no email
  r := public.hi8_swap_peek(q->>'code');
  if r->>'name' is null or r::text ilike '%swapa@%' then raise exception 'peek: %', r; end if;
  if public.hi8_swap_peek('ZZZZZZ')->>'error' <> 'bad_swap' then raise exception 'bad code should answer bad_swap'; end if;
  -- own QR
  if public.hi8_swap(ka, q->>'code')->>'error' <> 'own_swap' then raise exception 'own swap'; end if;
  -- b and c scan a's QR (lowercase and a space still work)
  r := public.hi8_swap(kb, lower(q->>'code'));
  if not (r->>'new')::boolean or r->'card'->>'name' is null or r::text ilike '%@test.hi8%' then raise exception 'swap b: %', r; end if;
  if (public.hi8_swap(kb, q->>'code')->>'new')::boolean then raise exception 'second scan should not be new'; end if;
  perform public.hi8_swap(kc, substr(q->>'code', 1, 3) || ' ' || substr(q->>'code', 4));
  select count(*) into n from public.riders_met where 'swapa@test.hi8' in (a, b);
  if n <> 2 then raise exception 'met rows: %', n; end if;
  -- a sees both, with b's next crew; b sees a
  m := public.hi8_met(ka);
  if json_array_length(m) <> 2 then raise exception 'a met: %', m; end if;
  if (select count(*) from json_array_elements(m) e where json_array_length(e->'next') = 1 and e->'next'->0->>'code' = 'SWAP01') <> 1 then raise exception 'b''s next crew missing: %', m; end if;
  if (select e->>'event' from json_array_elements(m) e limit 1) <> 'Hi8 night Amsterdam' then raise exception 'event missing'; end if;
  if json_array_length(public.hi8_met(kb)) <> 1 then raise exception 'b should see a'; end if;
  -- b calls the riders met to SWAP01: a gets one email, once
  r := public.hi8_met_call(kb, 'SWAP01');
  if (r->>'told')::int <> 1 then raise exception 'call: %', r; end if;
  perform public.hi8_met_call(kb, 'SWAP01');
  select count(*) into n from public.outbox where kind = 'met_call' and to_email = 'swapa@test.hi8';
  if n <> 1 then raise exception 'call emails: %', n; end if;
  begin perform public.hi8_met_call(kc, 'SWAP01'); raise exception 'not a member called'; exception when sqlstate '42501' then null; end;
  -- c forgets a: gone for both
  perform public.hi8_met_forget(kc, (select id from public.riders_met where a = 'swapa@test.hi8' and b = 'swapc@test.hi8'));
  if json_array_length(public.hi8_met(ka)) <> 1 then raise exception 'forget should remove for both'; end if;
  -- erase a: codes and met rows go
  perform public.erase_email('swapa@test.hi8');
  if exists (select 1 from public.riders_met where 'swapa@test.hi8' in (a, b)) or exists (select 1 from public.swap_codes where email = 'swapa@test.hi8') then raise exception 'erase left rows'; end if;
  raise notice 'card swap: 14 checks passed';
end $$;

-- what anon may call
do $$ begin
  if has_function_privilege('anon', 'public.hi8_met_card(text)', 'execute') or has_function_privilege('anon', 'public.hi8_swap_owner(text)', 'execute') then raise exception 'server-only function open to anon'; end if;
  if not has_function_privilege('anon', 'public.hi8_swap(uuid, text)', 'execute') then raise exception 'hi8_swap closed'; end if;
  if has_table_privilege('anon', 'public.riders_met', 'select') or has_table_privilege('anon', 'public.swap_codes', 'select') then raise exception 'tables open to anon'; end if;
  raise notice 'card swap access: ok';
end $$;
rollback;
