-- Hi8ctane 0041: what the App Store and Google Play ask of an app where riders meet and chat (2.51).
--
-- Run it once in Supabase > SQL Editor, AFTER 0031 (the app's notifications) and 0001 to 0038. Safe to run again.
--
--   1. Delete my account, in the app and on the site (hi8_delete_me): the same as erase_email, asked for by the rider with
--      their own key. Crews they captain that are still to come are called off, and their crew is told.
--   2. Block and report a rider in your crew (hi8_block, hi8_unblock, hi8_blocked): neither sees the other's chat messages,
--      and neither can join a crew the other captains. A report is also an email to the team.
--   3. Android phones: their notification token looks different from an iPhone's (hi8_push_native).

-- ---------------------------------------------------------------------------------------------
-- 1 + 2. Tables. No policies: only the functions below read and write them.
-- ---------------------------------------------------------------------------------------------
create table if not exists public.rider_blocks (
  id         bigint generated always as identity primary key,
  email      text not null,                 -- who blocked
  blocked    text not null,                 -- whom
  created_at timestamptz not null default now(),
  unique (email, blocked),
  check (email <> blocked)
);
create index if not exists rider_blocks_blocked on public.rider_blocks (blocked);
create table if not exists public.rider_reports (
  id         bigint generated always as identity primary key,
  reporter   text,                          -- null once the reporter deleted their account
  about      text not null,
  crew_id    uuid references public.crews (id) on delete set null,
  why        text not null check (why in ('unsafe', 'rude', 'fake', 'other')),
  note       text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  done_at    timestamptz                    -- you set this once it is dealt with
);
alter table public.rider_blocks enable row level security;
alter table public.rider_reports enable row level security;
revoke all on public.rider_blocks, public.rider_reports from anon, authenticated;

create or replace function public.hi8_is_blocked(a text, b text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.rider_blocks x where (x.email = lower(a) and x.blocked = lower(b)) or (x.email = lower(b) and x.blocked = lower(a)));
$$;

-- block a rider of a crew you are both in; with p_why also report them
create or replace function public.hi8_block(p_key uuid, p_code text, p_member uuid, p_why text default null, p_note text default null) returns json
language plpgsql security definer set search_path = public as $$
declare em text := public.hi8_email(p_key); c public.crews; who text; nm text;
begin
  perform public.hi8_limit('block', p_key::text, 20, interval '1 hour');
  select * into c from public.crews where code = upper(trim(coalesce(p_code, '')));
  if not found or not exists (select 1 from public.crew_members where crew_id = c.id and lower(email) = em) then
    raise exception 'not_in_crew' using errcode = '42501', hint = 'You can block riders of a crew you''re in.';
  end if;
  select lower(email) into who from public.crew_members where crew_id = c.id and member_id = p_member;
  if who is null then raise exception 'no_rider' using errcode = '22023', hint = 'That rider already left this crew.'; end if;
  if who = em then raise exception 'thats_you' using errcode = '22023', hint = 'That''s you.'; end if;
  nm := public.hi8_name(who, c.city);
  insert into public.rider_blocks (email, blocked) values (em, who) on conflict do nothing;
  if p_why is not null then
    insert into public.rider_reports (reporter, about, crew_id, why, note)
      values (em, who, c.id, case when p_why in ('unsafe', 'rude', 'fake') then p_why else 'other' end, nullif(left(trim(coalesce(p_note, '')), 500), ''));
    perform public.hi8_mail(coalesce(public.hi8_secret('team_email'), 'hello@hi8ctane.com'), 'rider_report', 'A rider was reported: ' || nm,
      public.hi8_name(em, c.city) || ' (' || em || ') reported ' || nm || ' (' || who || ') in crew ' || c.code || '.' || E'\nWhy: ' || p_why
      || coalesce(E'\nNote: ' || nullif(left(trim(coalesce(p_note, '')), 500), ''), '') || E'\n\nLook at it within 24 hours: the app stores ask for that.', c.id, null);
  end if;
  return json_build_object('ok', true, 'name', nm, 'reported', p_why is not null);
end $$;

create or replace function public.hi8_blocked(p_key uuid) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', b.id, 'name', public.hi8_name(b.blocked, null)) order by b.id desc), '[]'::json)
  from public.rider_blocks b where b.email = public.hi8_email(p_key);
$$;

create or replace function public.hi8_unblock(p_key uuid, p_id bigint) returns json
language plpgsql security definer set search_path = public as $$
declare em text := public.hi8_email(p_key);
begin
  delete from public.rider_blocks where id = p_id and email = em;
  return public.hi8_blocked(p_key);
end $$;

-- a crew's chat, without the messages between two riders where one blocked the other (from 0003)
create or replace function public.hi8_messages(p_key uuid, p_code text, p_after bigint default 0) returns json
language plpgsql security definer set search_path = public as $$
declare
  em text := public.hi8_email(p_key);
  c  public.crews;
begin
  select * into c from public.crews where code = upper(trim(coalesce(p_code, '')));
  if not found then raise exception 'no_crew' using errcode = '22023'; end if;
  if not exists (select 1 from public.crew_members where crew_id = c.id and lower(email) = em) and lower(c.host_email) <> em then
    raise exception 'not_in_crew' using errcode = '42501', hint = 'Join the crew to see its chat.';
  end if;
  return (select coalesce(json_agg(json_build_object(
      'id', x.id, 'kind', x.kind, 'body', x.body, 'at', x.created_at,
      'name', case when x.email is null then null else public.hi8_name(x.email, c.city) end,
      'mine', x.email is not null and lower(x.email) = em) order by x.id), '[]'::json)
    from (select * from public.crew_messages m where m.crew_id = c.id and m.id > coalesce(p_after, 0)
            and (m.email is null or not public.hi8_is_blocked(em, m.email)) order by m.id desc limit 200) x);
end $$;

-- nobody joins a crew whose captain blocked them, or whose captain they blocked
create or replace function public.hi8_on_member_block() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.crews c where c.id = new.crew_id and lower(c.host_email) <> lower(new.email) and public.hi8_is_blocked(c.host_email, new.email)) then
    raise exception 'crew_closed' using errcode = '22023', hint = 'This crew isn''t open to you. Pick another one, or start your own.';
  end if;
  return new;
end $$;
drop trigger if exists crew_members_block on public.crew_members;
create trigger crew_members_block before insert on public.crew_members for each row execute function public.hi8_on_member_block();

-- erasing a rider also deletes their blocks and the reports about them: added to erase_email once (as 0033 and 0037 do)
do $$
declare src text;
begin
  select pg_get_functiondef('public.erase_email(text)'::regprocedure) into src;
  if position('rider_blocks' in src) = 0 then
    if position('delete from public.outbox where to_email = em;' in src) = 0 then raise exception 'erase_email changed shape: add rider_blocks by hand'; end if;
    src := replace(src, 'delete from public.outbox where to_email = em;',
      'delete from public.rider_blocks where em in (email, blocked);' || chr(10) || '  delete from public.rider_reports where about = em;' || chr(10)
      || '  update public.rider_reports set reporter = null where reporter = em;' || chr(10) || '  delete from public.push_native where email = em;' || chr(10)
      || '  delete from public.outbox where to_email = em;');
    execute src;
  end if;
end $$;

-- delete my account: asked for by the rider, on their own phone, with their own key
create or replace function public.hi8_delete_me(p_key uuid) returns json
language plpgsql security definer set search_path = public as $$
declare em text := public.hi8_email(p_key);
begin
  perform public.hi8_limit('delete', p_key::text, 5, interval '1 hour');
  perform public.erase_email(em);
  begin delete from auth.users where lower(email) = em; exception when others then null; end;   -- the sign-in code's own record
  perform public.hi8_mail(em, 'deleted', 'Your Hi8ctane account is deleted',
    E'Your account and what we kept about you is deleted: your name, email, crews, messages, card and alerts.\nWhat a payment needs for our books stays, without your name.\n\nYou can always come back with a new account.', null, null);
  return json_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------------------------------
-- 3. Android phones
-- ---------------------------------------------------------------------------------------------
alter table public.push_native drop constraint if exists push_native_token_check;
alter table public.push_native drop constraint if exists push_native_platform_check;
alter table public.push_native add constraint push_native_platform_check check (platform in ('ios', 'android'));
alter table public.push_native add constraint push_native_token_check
  check (case platform when 'ios' then token ~ '^[0-9a-f]{32,200}$' else token ~ '^[A-Za-z0-9_:.%-]+$' and char_length(token) between 32 and 4096 end);

create or replace function public.hi8_push_native(p_key uuid, p_token text, p_platform text default 'ios', p_env text default 'production') returns json
language plpgsql security definer set search_path = public as $$
declare em text := public.hi8_email(p_key); pf text := case when p_platform = 'android' then 'android' else 'ios' end;
        t text := case when p_platform = 'android' then trim(coalesce(p_token, '')) else lower(trim(coalesce(p_token, ''))) end;   -- Google's tokens tell capitals apart
begin
  perform public.hi8_limit('pushsub', p_key::text, 20, interval '1 hour');
  if (pf = 'ios' and t !~ '^[0-9a-f]{32,200}$') or (pf = 'android' and (t !~ '^[A-Za-z0-9_:.%-]+$' or char_length(t) not between 32 and 4096)) then raise exception 'bad_token' using errcode = '22023'; end if;
  insert into public.push_native (token, email, platform, env) values (t, em, pf, case when p_env = 'sandbox' then 'sandbox' else 'production' end)
  on conflict (token) do update set email = excluded.email, env = excluded.env, platform = excluded.platform, fails = 0;
  delete from public.push_native where email = em and platform = pf and token not in (select token from public.push_native where email = em and platform = pf order by created_at desc limit 3);
  return json_build_object('ok', true);
end $$;

create or replace function public.hi8_push_native_off(p_key uuid, p_token text default null) returns json
language plpgsql security definer set search_path = public as $$
declare em text := public.hi8_email(p_key);
begin
  delete from public.push_native where email = em and (p_token is null or token in (trim(p_token), lower(trim(p_token))));
  return json_build_object('ok', true);
end $$;

create or replace function public.hi8_push_pending(p_limit int default 200) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', q.id, 'title', q.title, 'body', q.body, 'url', q.url, 'tag', q.tag,
    'subs', (select coalesce(json_agg(json_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)), '[]'::json)
             from public.push_subs s where s.email = q.email and s.fails < 5),
    'native', (select coalesce(json_agg(json_build_object('token', n.token, 'env', n.env, 'platform', n.platform)), '[]'::json)
             from public.push_native n where n.email = q.email and n.fails < 5)) order by q.id), '[]'::json)
  from (select * from public.push_queue where sent_at is null and error is null and created_at > now() - interval '6 hours' order by id limit p_limit) q;
$$;

-- ---------------------------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------------------------
revoke execute on function public.hi8_is_blocked(text, text) from public, anon, authenticated;
revoke execute on function public.hi8_on_member_block() from public, anon, authenticated;
revoke execute on function public.erase_email(text) from public, anon, authenticated;
revoke execute on function public.hi8_push_pending(int) from public, anon, authenticated;
revoke execute on function public.hi8_block(uuid, text, uuid, text, text) from public;
revoke execute on function public.hi8_blocked(uuid) from public;
revoke execute on function public.hi8_unblock(uuid, bigint) from public;
revoke execute on function public.hi8_delete_me(uuid) from public;
grant execute on function public.hi8_block(uuid, text, uuid, text, text) to anon, authenticated;
grant execute on function public.hi8_blocked(uuid) to anon, authenticated;
grant execute on function public.hi8_unblock(uuid, bigint) to anon, authenticated;
grant execute on function public.hi8_delete_me(uuid) to anon, authenticated;
grant execute on function public.hi8_push_pending(int) to service_role;

-- reports still to look at:
--   select created_at, about, why, note, reporter from public.rider_reports where done_at is null order by created_at;

-- check: should print t | t | t
select to_regprocedure('public.hi8_delete_me(uuid)') is not null as delete_me,
       to_regclass('public.rider_blocks') is not null as blocks,
       position('rider_blocks' in pg_get_functiondef('public.erase_email(text)'::regprocedure)) > 0 as erase;

notify pgrst, 'reload schema';
