-- 0034 · Words about connection (2.43)
-- Every email Hi8ctane sends goes through hi8_mail. This adds one human line per kind of email, just above the
-- footer, so the messages talk about the people you ride with, not only the plan. Subjects and the rest of each
-- email stay exactly as they are; nothing else changes. Safe to run more than once.

create or replace function public.hi8_mail(p_to text, p_kind text, p_subject text, p_body text, p_crew uuid default null, p_dedupe text default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  line text := case p_kind
    when 'welcome'     then 'We''re all searching for the same thing. Here, it''s the people to ride with: your first crew is one tap away.'
    when 'in'          then 'Say hi in the crew chat before the day. It''s easier to find each other at the car park when you''ve already said hello.'
    when 'joined'      then 'Say hi to them in the chat: a first message makes the day easier for someone new.'
    when 'remind'      then 'Look out for each other at the spot. Everyone was new once.'
    when 'crew_on'     then 'Your crew is going. See you out there.'
    when 'alert_crew'  then 'Riders your level are going. Say I''M IN and go together.'
    when 'spot_crew'   then 'Riders your level are going. Say I''M IN and go together.'
    when 'new_crew'    then 'Riders your level are going. Say I''M IN and go together.'
    when 'ask'         then 'Riders your level are going. Say I''M IN and go together.'
    when 'squad_call'  then 'Your crew is asking. Say I''M IN and go together.'
    when 'wind'        then 'Ride it with someone: see who''s going, or start a crew in one tap.'
    when 'off'         then 'Plans change. Other crews are going, and nobody has to ride alone.'
    when 'fx'          then 'Whatever you decide, decide it together in the crew chat.'
    when 'rate'        then 'Same crew next time? From the crew page it''s one tap.'
    else null end;
begin
  if p_to is null or p_to = 'erased' then return; end if;
  insert into public.outbox (to_email, kind, subject, body, crew_id, dedupe)
  values (lower(p_to), p_kind, left(p_subject, 200),
          p_body || coalesce(E'\n\n' || line, '')
                 || E'\n\n-- \nHi8ctane · never ride alone · ' || coalesce(public.hi8_secret('site_url'), 'https://hi8ctane.com')
                 || E'\nEvery session is your own call. Reply to this email to reach us.',
          p_crew, p_dedupe)
  on conflict (dedupe) do nothing;
end $$;

revoke execute on function public.hi8_mail(text, text, text, text, uuid, text) from public, anon, authenticated;
