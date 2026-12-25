-- 0039 · Low-season dates from schools, camps and stays (2.49)
--
-- Schools, kite houses, camps and rental shops tell Hi8ctane when they have room in the quiet months: beds, lessons,
-- gear or a whole camp, between two dates, for how many people, at what price, with a link to book. That's what the
-- crew trips are built from (Tarifa, Tatajuba, a third hub).
--   * partner_dates: one row per window. Private: nothing shows on the site until Frankie sets approved = true.
--   * hi8_partner_dates(...): the form on /schools/ sends up to 8 windows at once. Rate-limited like hi8_partner.
--   * erase_email also deletes a partner's windows by their contact email.
-- Safe to run twice. The website works the same before this runs: the form then offers to send it by email.

create table if not exists public.partner_dates (
  id        bigint generated always as identity primary key,
  partner   text not null,
  contact   text not null,
  hub       text not null,
  what      text not null check (what in ('beds', 'lessons', 'gear', 'camp', 'other')),
  date_from date not null,
  date_to   date not null,
  places    int  not null check (places between 1 and 200),
  price_eur numeric(8, 2) check (price_eur is null or price_eur between 0 and 20000),
  price_per text check (price_per is null or price_per in ('night', 'day', 'person', 'week', 'package')),
  link      text,
  notes     text,
  approved  boolean not null default false,
  made_at   timestamptz not null default now(),
  check (date_to >= date_from)
);
create index if not exists partner_dates_hub on public.partner_dates (hub, date_from);
alter table public.partner_dates enable row level security;
revoke all on public.partner_dates from anon, authenticated;

create or replace function public.hi8_partner_dates(p_partner text, p_contact text, p_hub text, p_windows jsonb)
returns json
language plpgsql security definer set search_path = public as $$
declare w jsonb; n int := 0; f date; t date; pl int; pr numeric; lk text; wh text; pp text;
begin
  perform public.hi8_limit('partner_dates', public.hi8_client(), 10, interval '1 hour');
  if char_length(trim(coalesce(p_partner, ''))) = 0 or char_length(trim(coalesce(p_contact, ''))) < 3 or char_length(trim(coalesce(p_hub, ''))) = 0 then
    raise exception 'missing_fields' using errcode = '22023', hint = 'Add your name, where you are and a way to reach you.';
  end if;
  if jsonb_typeof(p_windows) is distinct from 'array' or jsonb_array_length(p_windows) = 0 then
    raise exception 'no_dates' using errcode = '22023', hint = 'Add at least one window of dates.';
  end if;
  if jsonb_array_length(p_windows) > 8 then
    raise exception 'too_many' using errcode = '22023', hint = 'Up to 8 windows at once; send the rest after.';
  end if;
  for w in select * from jsonb_array_elements(p_windows) loop
    begin
      f := (w->>'from')::date; t := (w->>'to')::date; pl := (w->>'places')::int;
      pr := nullif(w->>'price', '')::numeric;
    exception when others then
      raise exception 'bad_window' using errcode = '22023', hint = 'Each window needs a start date, an end date and how many places.';
    end;
    wh := coalesce(nullif(w->>'what', ''), 'other');
    if wh not in ('beds', 'lessons', 'gear', 'camp', 'other') then wh := 'other'; end if;
    pp := nullif(w->>'per', '');
    if pp is not null and pp not in ('night', 'day', 'person', 'week', 'package') then pp := null; end if;
    if f is null or t is null or t < f then
      raise exception 'bad_dates' using errcode = '22023', hint = 'The end date has to be on or after the start date.';
    end if;
    if f < current_date - 1 or t > current_date + 730 then
      raise exception 'bad_dates' using errcode = '22023', hint = 'Dates from today up to two years ahead.';
    end if;
    if pl is null or pl < 1 or pl > 200 then
      raise exception 'bad_places' using errcode = '22023', hint = 'Places: between 1 and 200.';
    end if;
    lk := nullif(trim(coalesce(w->>'link', '')), '');
    if lk is not null and lk !~* '^https?://[^\s]+$' then lk := null; end if;
    insert into public.partner_dates (partner, contact, hub, what, date_from, date_to, places, price_eur, price_per, link, notes)
    values (left(trim(p_partner), 80), left(trim(p_contact), 120), left(trim(p_hub), 60), wh, f, t, pl,
            case when pr between 0 and 20000 then round(pr, 2) end, pp, left(lk, 300), left(nullif(trim(coalesce(w->>'notes', '')), ''), 400));
    n := n + 1;
  end loop;
  return json_build_object('ok', true, 'windows', n);
end $$;

revoke execute on function public.hi8_partner_dates(text, text, text, jsonb) from public;
grant execute on function public.hi8_partner_dates(text, text, text, jsonb) to anon, authenticated;

-- erasing an email deletes that partner's windows too: added to erase_email once
do $$
declare src text;
begin
  select pg_get_functiondef('public.erase_email(text)'::regprocedure) into src;
  if position('partner_dates' in src) = 0 then
    if position('delete from public.outbox where to_email = em;' in src) = 0 then raise exception 'erase_email changed shape: partner_dates not added'; end if;
    execute replace(src, 'delete from public.outbox where to_email = em;',
      'delete from public.partner_dates pd where lower(pd.contact) = lower(em);' || chr(10) || '  delete from public.outbox where to_email = em;');
  end if;
end $$;

-- Reading them, from the SQL editor:
--   select hub, what, date_from, date_to, places, price_eur, price_per, partner, contact, link, approved
--     from public.partner_dates order by hub, date_from;
--   update public.partner_dates set approved = true where id = …;   -- once you've spoken to them

-- check: should print t | t
select to_regprocedure('public.hi8_partner_dates(text, text, text, jsonb)') is not null as dates,
       position('partner_dates' in pg_get_functiondef('public.erase_email(text)'::regprocedure)) > 0 as erase;

notify pgrst, 'reload schema';
