# Tests for the live site (`site/` + `supabase/migrations/`)

They run the real thing locally: Postgres 16 with both migrations, PostgREST (the same REST server Supabase uses) in front of it, and a headless Chromium clicking through the screens.

- `app_e2e.py`: 107 checks on the app in a browser (2.13 home: the sessions first, four at a time, each with one button, I'M GOING; right now at the spots; how it works in three lines; the map, the week, safety and the split, plans, where next and the coming sports folded under MORE; one I'M GOING at the bottom on the next session; I'M GOING on a session with a crew opens the join form, how you get there first; on a session with nobody yet, one question and the post, with the choice remembered; the region from the rider's time zone): the 2.7 look (logo, headline, tiles), the live map, the week ahead and the best window, ride with a buddy, the savings with the 15% fee (free in the pilot), plans and "I'm in", the full START A CREW form and JOIN A CREW for people with no account, the WhatsApp message, the duplicate warning, the chat, settling up with Bizum, checking in and reporting, alerts and their stop link, Me, the 7-day spot tables, old links forwarding, the desktop layout, and Open-Meteo being down.
- `pilot_api.py`: 57 checks on 0005: open posting and its switch, rookie crews for captains only, coming-soon sports, duplicates, start-and-sign-up in one go, alerts (at most 3 a day, the stop link), Bizum only for your car, check-ins and reports, the live map feed without names, rate limits, erase.
- `plans_api.py`: 26 checks on 0006: the ride fee setting, the Martorelles MX spot, plans and their counts, "I'm in" with or without an account, updates not counted twice, the team email, switched-off plans, rate limits, erase.
- `starts_api.py`: 19 checks on 0007: regions, starting points riders add (validation, reuse within 1.5 km, about 100 m precision), hidden until a crew leaves from them, crews from them, the rate limit, the MX day at €180.
- `wallet_api.py`: 26 checks on 0008: the wallet off and on, only the service role credits it, paying a seat (held, twice refused, not enough money says how much), the fee (pilot, live, waived by the Pass), refunds (left, called off), release to the driver the day after (once), withdrawals (all out first, back on failure, from €5), erase keeps the books anonymised.
- `looks_api.py` (7 checks, 0014): who's looking now and today, per region, counted once per visitor, tables closed.
- `../unit/alerts_test.mjs` (48 checks, 0019 + 0021 + `supabase/functions/_shared/alerts.js` through `scripts/alerts.mjs`): wind alerts at each rider's own conditions, push subscriptions, watchers, "only if 3 of us", moving a crew, profiles, phones and no-shows, "how was it" the day after; then the worker against the stand-in forecast and a fake push service: one alert per rider and day (email with a stop link and List-Unsubscribe, push encrypted and VAPID-signed), "forecast dropped", "how was it?" by phone or email, gone phones forgotten, the web push keys made once, erase; the shared forecast published once per region and not again within 25 minutes.
- `../unit/alerts_fn_test.mjs` (6 checks, 0021, run with `node --experimental-strip-types`): the Edge Function "alerts" that pg_cron starts: refused without the cron secret (403), one run at a time, a real run that publishes the shared forecast to Storage.
- `alerts_e2e.py` (19 checks, 2.23 in a browser): the alert sheet and its weekly preview, the push guide on Android and iPhone, one-tap I'M GOING for a returning rider, IF 2 MORE, the forecast dropping on a crew and moving it, "how was it" and the card stamp, the rider profile on the crew page.
- `cards_api.py` (24 checks, 0020 + 0022, 2.24): rider cards and who sees what: outside the crew one letter, no names, cartoons or Instagram; signed in, how often you rode together; a closed card; no-shows don't count as rides; no emails.
- `match_api.py` (21 checks, 0023, 2.29): riders you've ridden with per coming crew (a number), "I'm looking" (days, a seat from where, level; numbers only for others), told once when a crew fits (level, room, a seat), not told when already in a crew, erase.
- `match_e2e.py` (15 checks, 2.29 in a browser): the crew that fits you first and why, "I'm looking" without an account, the captain seeing who's looking when starting a crew, stop looking from Me.
- `plan_api.py` (29 checks, 0024, 2.30): stages and rechecks (back on is told; going doubtful is left to "forecast dropped"), a move makes the crew unsure until STILL IN, the captain's pin (near the spot, crew only), drop-outs tell the driver / the riders in that car, the captain handing over (next in line, pass it on, anyone takes it, nobody in time = called off), no-shows on the card.
- `plan_e2e.py` (15 checks, 2.30 in a browser): YOUR NEXT SESSION (stage, lift, meeting point), the captain's pin from the phone's location, STILL IN?, handing it over and KEEP IT ON.
- `key_api.py` (15 checks, 0025, 2.31 P0-1): a new email gets a key at once; a known email gets none (needs_link) in the join form, joining from a crew link, starting a crew and turning on alerts; nothing is joined or keyed on the rider's behalf; signing in with the link removes the typed-email keys; `strict_keys` off restores the old behaviour at once.
- `signin_e2e.py` (31 checks, 2.48 in a browser): signing in with the 6-digit code from SIGN IN, joining, starting a crew, alerts, I'm up, the RSVP and the old join page; a wrong code, a second code, no email, a reload while getting the code, already in the crew, a phone signed out elsewhere.
- `p0_e2e.py` (25 checks, 2.31 in a browser): no overbooking with 12 simultaneous joins; a known email asks Supabase for a sign-in link and gets no key; the readiness line and one next action (captain, rider, outsider); Google directions to the pick-up and the exact pin, Apple Maps on iPhone, copy coordinates; the calendar entry in UTC across the 28 Mar 2027 clock change, with pin, fixed UID and CANCELLED; RUN IT AGAIN publishes the same set-up; anonymous counts without emails.
- `spot_truth_api.py` (27 checks, 0030): on-spot reports only from the spot (checked in with a crew, or a location within 2 km, compared and never kept), one report per rider per 20 minutes, what fits each sport, the last 3 hours as numbers only; open to new riders (opt-in for riders, a captain can close a crew; the proposal counts new riders).
- `spot_truth_e2e.py` (14 checks, 0030 in a browser): AT THE SPOT NOW on the open card, the LIVE strip on today's cards, reporting from the beach and refused from 22 km, OPEN TO NEW RIDERS? for a rider and a captain.
- `card_e2e.py` (11 checks, 2.26): making your rider card from a crew page ("your card is empty"), choosing who sees it, what riders deciding to join then see, and a card kept to the crew.
- `map_e2e.py` (13 checks, 2.25): the map with a thumb: one finger scrolls the page, two move the map, the day chips say how good each day is, hour buttons, a spot card under the map with the window and I'M GOING, the mouse on a computer.
- `mycrew_api.py` (21 checks, 0015): keep a crew, join it by link, call it for the next session (one email each, once), the rider card and log, starred spots and their emails, erasing a rider.
- `where_api.py` (14 checks, with the six Amsterdam kite spots of 0012): 13 checks on 0010: Tarifa open with pick-ups in Tarifa, Algeciras and Cádiz and its spot notes, starting from a nearby town, the Tatajuba list (email, key, twice is once, open regions and bad emails refused), trips back from every region and "I'm in" on a trip.
- `bcn_mtb_pilot.py`: the first Barcelona pilot start to finish: an MTB trail crew at Collserola from Sants, a seat, the chat, check-in and the trail report (8 checks).
- `routes_api.py`: 14 checks on 0009: only crew members set where they start, too far refused, kept to about 1 km, the best car for a rider who needs a seat, the best pick-up per rider, stops in order with times before the start, a Google Maps route, nobody's start leaks, paid seats stay put.
- `../unit/money_test.mjs`: 23 checks on the Stripe functions against the real database and a fake Stripe: signatures, top-up checkout and webhook (once), unpaid not credited, the €100 cap, the Pass subscription on and off, withdrawals through Connect.
- `../unit/fx_test.mjs`: 31 checks on the forecast engine (`site/fx.js`): kite, MTB and MX ratings, shore classes, kite size, windows, a week ahead, a day's numbers (rain chance, cloud, waves, water, light), model agreement, the map grid.
- `e2e.py`: 64 checks. hi8ctane.com/tarifa opens the app in Tarifa; The old landing link → Get In → onboarding; the Founding Night RSVP without an account (Get In, then straight back); "I'm in" and "I'll captain" for a new city (Lisbon); the schools form; a sign-up made offline that goes out on the next page; the email-link sign-in; and that the website can't read tables, call internal functions, skip the waiver or flood the list.
- `crews_api.py`: 42 checks on the crews functions in 0003: captains only, seats and cars, full crews, leaving, calling off, chat for members only, erase.
- `core_api.py`: 49 checks on 0004: captains in any city, the one-go join, settling up and payment links, every email the outbox queues, sending through Resend (pg_net stubbed), error reports, access.
- `security_api.py`: 25 checks as an attacker with only the publishable key: every table refused directly, row level security everywhere, no grants or usable sequences, pinned search paths, server-only functions closed, a stranger against a crew (chat, driver, paid, leave), no emails in public lists, SQL and HTML in fields (in a browser), a forged token, sign-up spam, and `supabase/security_check.sql` finds nothing.
- `account_e2e.py` (23 checks, 0041, 2.51 in a browser): delete my account, block and report a rider, links made in the app point to hi8ctane.com
- `fixes_e2e.py` (33 checks, 0040, 2.50 in a browser): one ride on the first screen, the live map only on SPOTS, a start link with a day and hours, "I'm up" answering with a crew or a day to start, a rider who is already in, the first lesson page and its requests, the partner page.
- `cartoon_e2e.py`: 19 checks on cartoons (2.18) in a browser: Me → a selfie or a photo, squared and shrunk before sending, the consent box, drawing, the cartoon on the plate and in the crew (not on public cards), one file per rider, outsiders see it only once the rider picks "riders deciding to join", 3 a day, remove, a too-small photo. serve.mjs runs the real cartoon function with a fake OpenAI and Storage in memory.
- `../unit/cartoon_test.mjs`: 28 checks on the cartoon function against the real database: bad or huge images, no consent, no key, what goes to OpenAI, the selfie never stored, replace and delete, the per-rider and daily caps, OpenAI refusing or down, the switch, who can see a cartoon, remove and erase.
- `../sql/ride_game_test.sql` (0035, 2.43): points only from rides that went ahead (no-shows, called-off and future crews don't count), sports, spots, drives and crews started; the streak of weeks in a row from last week when you haven't ridden this week; a rider with no rides; the website can't call the game directly.
- `../sql/ride_rules_test.sql` (0036, 2.43): late cancels (in the last 3 hours, the crew still went; not early, not after a plan change, not when called off, not when you came back) and the points with penalties, never below 0; LOCALS crews (only the captain switches it, only on independent crews, riders under 300 points can't join, the captain and riders already in can); first call on trips (Senders only until it ends); page views are counted; the website can't read the points or the leaves.
- `../sql/card_swap_test.sql` (0037, 2.43): your QR's code stays the same all evening and refuses links as the event name; before sign-in the peek shows a first name, never an email; your own QR is refused; a scan puts both riders in each other's RIDERS YOU MET (once), with where you met and their next crew; TELL THE RIDERS YOU MET emails each once per crew, members only; REMOVE removes it for both; erasing a rider deletes their codes and swaps; the website can't read the tables.
- `pixdiff.py`: screenshots every screen from two servers and compares them pixel for pixel. Used to prove the screens look exactly as designed with live.js in place.
- `serve.mjs`: serves `site/` like GitHub Pages and stands in for Supabase's gateway (`/rest/v1` → PostgREST, `/auth/v1` recorded). In `live` mode it serves a test `config.js`.
- `supabase_like.sql`: the roles and the bit of `auth.users` a fresh Supabase project has.

## Run them

```
# Postgres 16 on port 5440, a database "hi8" with the Supabase roles and both migrations
createdb -h 127.0.0.1 -p 5440 -U postgres hi8
psql -h 127.0.0.1 -p 5440 -U postgres -d hi8 -f test/live/supabase_like.sql
psql -h 127.0.0.1 -p 5440 -U postgres -d hi8 -f supabase/migrations/0001_day_zero.sql
psql -h 127.0.0.1 -p 5440 -U postgres -d hi8 -f supabase/migrations/0002_live_signups.sql
psql -h 127.0.0.1 -p 5440 -U postgres -d hi8 -f supabase/migrations/0003_crews.sql
psql -h 127.0.0.1 -p 5440 -U postgres -d hi8 -f supabase/migrations/0004_core_loop.sql
psql -h 127.0.0.1 -p 5440 -U postgres -d hi8 -f supabase/migrations/0005_pilot.sql
psql -h 127.0.0.1 -p 5440 -U postgres -d hi8 -f supabase/migrations/0006_plans.sql
psql -h 127.0.0.1 -p 5440 -U postgres -d hi8 -f supabase/migrations/0007_starts.sql
psql -h 127.0.0.1 -p 5440 -U postgres -d hi8 -f supabase/migrations/0008_wallet.sql

# PostgREST 12 (static binary from github.com/PostgREST/postgrest/releases)
postgrest test/live/postgrest.conf &

# the site, with Supabase switched on (8801) and as it ships with an empty config.js (8802)
node test/live/serve.mjs site 8801 live &
node test/live/serve.mjs site 8802 off &

pip install playwright pillow && playwright install chromium   # crews_api/core_api run in captains-only mode, pilot_api and app_e2e with open posting
python3 test/live/e2e.py                      # wipes the test database's tables first
python3 test/live/crews_api.py && python3 test/live/core_api.py && python3 test/live/pilot_api.py && python3 test/live/plans_api.py && python3 test/live/starts_api.py && python3 test/live/wallet_api.py && python3 test/live/routes_api.py && python3 test/live/where_api.py && node test/unit/money_test.mjs && node test/unit/cartoon_test.mjs && python3 test/live/cartoon_e2e.py && python3 test/live/security_api.py
python3 test/live/app_e2e.py                  # serve.mjs also stands in for Open-Meteo
node test/unit/fx_test.mjs                    # needs serve.mjs on 8801
sh scripts/build.sh <copy of site>            # the shrunk site the deploy publishes: serve it and rerun app_e2e.py with HI8_BASE
python3 test/live/pixdiff.py 8802 <port of another copy of the site> out/
```
