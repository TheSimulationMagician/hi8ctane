-- Hi8ctane 0033: the spot chat. Every spot gets a live channel: short messages anyone can read, from riders who are
-- signed in. A rider AT the spot (checked in with a crew there today, or a location within 2 km, compared and never
-- kept, exactly like the on-spot reports of 0030) gets the AT THE SPOT tick on what they write.
--
-- Run it once in Supabase > SQL Editor, AFTER 0001 to 0032. Safe to run again. No data is removed or rewritten.
--
--   * Public read, private riders: the feed never returns names or emails. Each message shows one letter (the
--     rider's name's first letter, as rider cards do outside a crew), the level and the tick. Your own say YOU.
--   * Short: 1 to 280 characters, control characters stripped. At most 12 messages per rider per 10 minutes.
--   * The feed shows the last 48 hours, newest last, at most 40. Messages older than 30 days are deleted as new ones
--     come in.
--   * Report: any signed-in rider can flag a message once. At 2 flags it's hidden for everyone (the team can look:
--     select * from public.spot_messages where hidden order by created_at desc;). Undo: update ... set hidden = false.
--   * Erasing a rider (erase_email) deletes their spot messages.
--   * Off switch: update public.app_settings set value = 'false' where key = 'spot_chat_on'; (the site hides the chat).

create table if not exists public.spot_messages (
  id          bigint generated always as identity primary key,
  spot        text not null references public.spots (slug) on delete cascade,
  email       text not null,
  here        text check (here is null or here in ('checkin', 'location')),
  level       text check (level is null or level in ('rookie', 'regular', 'ripper')),
  body        text not null check (char_length(body) between 1 and 280),
  hidden      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists spot_messages_spot on public.spot_messages (spot, id desc);
create table if not exists public.spot_message_flags (
  message_id  bigint not null references public.spot_messages (id) on delete cascade,
  email       text not null,
  created_at  timestamptz not null default now(),
  primary key (message_id, email)
);
alter table public.spot_messages enable row level security;
alter table public.spot_message_flags enable row level security;
revoke all on public.spot_messages, public.spot_message_flags from anon, authenticated;

insert into public.app_settings (key, value, public) values ('spot_chat_on', 'true', true) on conflict (key) do nothing;

-- the feed: numbers and one letter, never names or emails
create or replace function public.hi8_spot_feed(p_spot text, p_key uuid default null) returns json
language plpgsql security definer set search_path = public as $$
declare me text; c text := (select city from public.spots where slug = p_spot);
begin
  if p_key is not null then begin me := public.hi8_email(p_key); exception when others then me := null; end; end if;
  return (select coalesce(json_agg(json_build_object('id', x.id, 'at', x.created_at, 'body', x.body, 'here', x.here is not null, 'level', x.level,
            'who', case when lower(x.email) = me then 'YOU' else upper(left(coalesce(nullif(trim(public.hi8_name(x.email, c)), ''), 'R'), 1)) end,
            'mine', lower(x.email) = me) order by x.id), '[]'::json)
    from (select * from public.spot_messages m where m.spot = p_spot and not m.hidden and m.created_at > now() - interval '48 hours' order by m.id desc limit 40) x);
end $$;

-- say something at a spot
create or replace function public.hi8_spot_say(p_key uuid, p_spot text, p_body text, p_lat double precision default null, p_lon double precision default null) returns json
language plpgsql security definer set search_path = public as $$
declare
  em  text := public.hi8_email(p_key);
  s   public.spots;
  c   public.crews;
  m   public.crew_members;
  hw  text;
  lv  text;
  b   text := left(trim(regexp_replace(coalesce(p_body, ''), '[[:cntrl:]]', ' ', 'g')), 280);
begin
  if coalesce((select value #>> '{}' from public.app_settings where key = 'spot_chat_on'), 'true') = 'false' then raise exception 'chat_off' using errcode = '42501'; end if;
  perform public.hi8_limit('spotsay', p_key::text, 12, interval '10 minutes');
  select * into s from public.spots where slug = p_spot and active;
  if not found then raise exception 'no_spot' using errcode = '22023'; end if;
  if b = '' then raise exception 'empty' using errcode = '22023'; end if;
  -- at the spot? checked in with a crew here today, or a location within 2 km (compared here, never kept)
  select x.* into c from public.crews x join public.crew_members y on y.crew_id = x.id
    where x.spot = s.slug and x.status = 'on' and x.day = public.hi8_today(x.city) and lower(y.email) = em limit 1;
  if c.id is not null then
    select * into m from public.crew_members where crew_id = c.id and lower(email) = em;
    if public.hi8_is_here(m, c) then hw := 'checkin'; lv := m.level; end if;
  end if;
  if hw is null and p_lat is not null and p_lon is not null and p_lat between -90 and 90 and p_lon between -180 and 180
     and public.hi8_km(p_lat, p_lon, s.lat, s.lon) <= 2.0 then hw := 'location'; end if;
  if lv is null then lv := (select r.level from public.spot_reports r where lower(r.email) = em and r.level is not null order by r.at desc limit 1); end if;
  if lv is not null and lv not in ('rookie', 'regular', 'ripper') then lv := null; end if;
  insert into public.spot_messages (spot, email, here, level, body) values (s.slug, em, hw, lv, b);
  delete from public.spot_messages where spot = s.slug and created_at < now() - interval '30 days';
  return public.hi8_spot_feed(s.slug, p_key);
end $$;

-- flag a message; two flags hide it
create or replace function public.hi8_spot_flag(p_key uuid, p_id bigint) returns json
language plpgsql security definer set search_path = public as $$
declare em text := public.hi8_email(p_key); sp text;
begin
  perform public.hi8_limit('spotflag', p_key::text, 20, interval '1 hour');
  select spot into sp from public.spot_messages where id = p_id;
  if sp is null then raise exception 'no_message' using errcode = '22023'; end if;
  insert into public.spot_message_flags (message_id, email) values (p_id, em) on conflict do nothing;
  update public.spot_messages set hidden = true where id = p_id and (select count(*) from public.spot_message_flags f where f.message_id = p_id) >= 2;
  return public.hi8_spot_feed(sp, p_key);
end $$;

-- erasing a rider deletes their spot messages: one line added to erase_email, once (as 0015 does)
do $$
declare src text;
begin
  select pg_get_functiondef('public.erase_email(text)'::regprocedure) into src;
  if position('spot_messages' in src) = 0 then
    src := replace(src, 'delete from public.outbox where to_email = em;', 'delete from public.spot_messages where lower(email) = em;' || chr(10) || '  delete from public.spot_message_flags where lower(email) = em;' || chr(10) || '  delete from public.outbox where to_email = em;');
    execute src;
  end if;
end $$;

revoke execute on function public.hi8_spot_feed(text, uuid) from public;
revoke execute on function public.hi8_spot_say(uuid, text, text, double precision, double precision) from public;
revoke execute on function public.hi8_spot_flag(uuid, bigint) from public;
grant execute on function public.hi8_spot_feed(text, uuid) to anon, authenticated;
grant execute on function public.hi8_spot_say(uuid, text, text, double precision, double precision) to anon, authenticated;
grant execute on function public.hi8_spot_flag(uuid, bigint) to anon, authenticated;

-- check: should print t | t
select to_regprocedure('public.hi8_spot_say(uuid, text, text, double precision, double precision)') is not null as chat,
       position('spot_messages' in pg_get_functiondef('public.erase_email(text)'::regprocedure)) > 0 as erase;

notify pgrst, 'reload schema';
