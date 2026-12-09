-- TEST ONLY. 0033, the spot chat, against a database with 0001-0033 (psql -v ON_ERROR_STOP=0 -f this file; each line says what it shows).
insert into public.signups (email, first_name, city) values ('t1@example.com', 'Marta', 'amsterdam'), ('t2@example.com', 'Leo', 'amsterdam'), ('t3@example.com', 'Kim', 'amsterdam') on conflict do nothing;
insert into public.rider_keys (key, email) values ('a1a1a1a1-0000-4000-8000-000000000001', 't1@example.com'), ('a1a1a1a1-0000-4000-8000-000000000002', 't2@example.com'), ('a1a1a1a1-0000-4000-8000-000000000003', 't3@example.com') on conflict do nothing;
select 'feed starts empty: ' || (public.hi8_spot_feed('wijk-aan-zee', null)::text = '[]');
select 'from home, no tick: ' || ((public.hi8_spot_say('a1a1a1a1-0000-4000-8000-000000000001', 'wijk-aan-zee', 'Is the parking full?') -> -1) ->> 'here' = 'false');
select 'from the beach (300 m), a tick: ' || ((public.hi8_spot_say('a1a1a1a1-0000-4000-8000-000000000002', 'wijk-aan-zee', 'Way more than forecast', 52.4985, 4.585) -> -1) ->> 'here' = 'true');
select 'from 15 km away, no tick: ' || ((public.hi8_spot_say('a1a1a1a1-0000-4000-8000-000000000003', 'wijk-aan-zee', 'From Amsterdam', 52.37, 4.89) -> -1) ->> 'here' = 'false');
select 'no names or emails in the feed: ' || (public.hi8_spot_feed('wijk-aan-zee', null)::text !~* 'marta|leo|kim|example');
select 'one letter for others, YOU for me: ' || (select string_agg(x->>'who', ',' order by (x->>'id')::int) from json_array_elements(public.hi8_spot_feed('wijk-aan-zee', 'a1a1a1a1-0000-4000-8000-000000000001')) x);
select 'one flag keeps it: ' || (json_array_length(public.hi8_spot_flag('a1a1a1a1-0000-4000-8000-000000000002', (select id from public.spot_messages where email = 't3@example.com' limit 1))) = 3);
select 'two flags hide it: ' || (json_array_length(public.hi8_spot_flag('a1a1a1a1-0000-4000-8000-000000000001', (select id from public.spot_messages where email = 't3@example.com' limit 1))) = 2);
select public.erase_email('t2@example.com') is not null;
select 'erasing a rider deletes their messages: ' || not exists (select 1 from public.spot_messages where email = 't2@example.com');
set role anon;
select 'the website can read the feed: ' || (json_array_length(public.hi8_spot_feed('wijk-aan-zee', null)) >= 1);
select 'expected error next (the table is closed to the website):'; select count(*) from public.spot_messages;
