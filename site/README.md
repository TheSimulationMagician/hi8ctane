# The live site (2.9: the 2.7 look, crews first)

What runs at hi8ctane.com. Two things to do: **JOIN A CREW** or **START A CREW**. Everything else on the page makes the case for riding together: the forecast, what a seat saves, why a buddy beats riding alone, and days out with others. Nothing is made up: every crew, rider, plan and count comes from Supabase, every forecast from Open-Meteo, and when there's nothing to show, the page says so. GitHub Pages publishes this folder on every change on main (`.github/workflows/pages.yml`).

## The look

The 2.7 identity, kept on purpose: surf mag meets 90s music TV. Cream paper, 3px ink outlines, hard offset shadows (black, pink on the dark blocks), square corners, halftone steel blues, lime and hot pink. Anton for headlines, Archivo Black for labels, Space Mono for data. The ransom-note wordmark cuts one letter each from Archivo Black, Anton, Bowlby One, Special Elite, Shrikhand and Permanent Marker. Verdicts: EPIC pink, GOOD lime, OK yellow, NO GO sand. Buttons are the clipped-corner `.jn` stickers; crews are the `.sc` cards (sport tile, the spot on its halftone, chips, who's going, the seat price).

## 2.18: cartoons (`supabase/migrations/0017_cartoons.sql`, `supabase/functions/cartoon`)

In Me, a rider takes a selfie (or picks a photo), ticks the consent box and taps DRAW ME. The app squares the photo to 1024 px (~200 KB JPEG), the `cartoon` Edge Function sends it to OpenAI's image edit API (`gpt-image-1`, high face fidelity, transparent WebP) with a surf-mag prompt (`PROMPT` in `supabase/functions/_shared/cartoon.js`), stores the cartoon in the Storage bucket `avatars` under a random name and records it. **The selfie is never stored.**

- Shown on the rider's plate (top bar, Me) and to the riders of a crew they're in (WHO'S GOING). Public crew cards keep initials.
- 3 drawings per rider per day; at most `cartoon_daily_max` (100) a day for everyone. At "medium" quality a drawing costs about $0.04-0.07 (check OpenAI's current prices), so the cap is about $5 a day at most.
- REMOVE MY CARTOON deletes the file. Erasing a rider (`erase_email`) queues their file; the function deletes queued files on its next call.
- OpenAI keeps API inputs up to 30 days for abuse checks and doesn't train on them. Say so in the privacy page before switching on.

### Switch cartoons on
1. SQL Editor: run `0017_cartoons.sql` (creates the public `avatars` bucket too).
2. `supabase secrets set OPENAI_API_KEY=sk-...` (an OpenAI project key with a monthly budget limit set in OpenAI's dashboard).
3. `supabase functions deploy cartoon --no-verify-jwt`
4. Off again any time: `update public.app_settings set value = 'false' where key = 'cartoons_on';` (the box disappears from Me).

## 2.17: fixes from the UX & conversion audit (15 Nov 2026)

- **Safety caps on the kite rating** (`FX.CAPS` in `fx.js`): a session can't be GOOD when gusts run 10+ kt or 60%+ over the mean, when the wind is within 30° of straight onshore, when it's cross-offshore, or when fewer than 2 of ECMWF, ICON and GFS agree. Learners are capped harder (NO GO), rippers softer. Every cap shows as a chip (GUSTY, ONSHORE, CROSS-OFF, COLD WATER, MODELS DISAGREE). **The numbers are placeholders: a certified kite instructor signs them off before they're trusted.**
- **Your level** (`#level`, per sport, on this phone): ratings say who they're for ("for an independent rider"); the board legend asks for it. Until a weight is set, kite sizes show as a range (65-95 kg).
- **The board explains itself**: NO GO cells carry a short reason (GUST, ONSH, LITE, OFF…), also read out by screen readers; today's column is LATER once the day is underway and past hours don't count.
- **Join before you create**: a session with nobody going says START IT (not I'M GOING); starting a crew at a spot where one already leaves within 2 hours that day shows that crew first, with JOIN IT; START IT on a session that turns out to have a crew opens that crew. Spot pages list their crews above the forecast and the footer becomes JOIN.
- **Honest when it's empty**: BE THE FIRST CREW instead of LIVE CREWS when a region has none; the empty list offers the week's best window as one tap.
- **Test crews never show** (`crews.is_test`, `0016_audit_fixes.sql`). Flag one: `update public.crews set is_test = true where code = 'ABC123';`
- **The Hi8 Pass**: €16.99 a month, €9.99 for founding riders (kept for good: Stripe keeps a subscription's price; close it with `pass_founding_open` = false). Monthly only. The 15% fee is for life; members pay 10%. Free while the pilot runs. It shows under MORE, in Me and from the seat price on a crew page, with COUNT ME IN (`pass_interest`): `select email, city, source, created_at from public.pass_interest order by created_at desc;`
- **New visitors open on the Netherlands** (the kite launch), wherever their phone is. `?city=barcelona` and the region switch still work.
- Smaller: share messages use the date (MON 16 NOV) instead of TOMORROW; a crew with no driver says NEED A DRIVER instead of YOU SAVE; INDEPENDENT RIDERS instead of RIDE SOLO; one model-agreement wording everywhere; the right model credited per region; savings rounded once; Me opens from a crew link; darker NO GO text and 10.5 px labels; focus moves into sheets and back; a web manifest and home-screen icons.

## The app (`index.html`)

- `index.html` + `app.css` + `app.js`: one responsive page. Phone, top to bottom: the hero (the headline, the sport tiles, JOIN / START), **crews near you** (a swipe rail), live reports, **the live map**, **the week ahead** (kite, MTB and MX x 7 days at the best spot each day), **the best window** (with wind, gusts, kite size, waves, water, rain chance, light and how many models agree), **ride with a buddy** (safer, more fun), **fill the car** (what a seat costs solo vs shared, with the Hi8 fee), **plans**, how we keep it good, Founding Night, other cities, schools, and "see you out there". JOIN / START stay docked at the bottom. Computer: the map fills the left, the page scrolls on the right.
- `map.js`: the live map, drawn by us on a canvas (no map service, no keys). The wind as a colour field and particles flowing with it, hour by hour with a time slider and play; spots as square stickers in the verdict colours, a yellow tag with the crews coming up there, a pulse where a crew is on now. MTB and MX open on the rain layer. Pan, pinch, zoom.
- `geo.js`: coastlines, lakes, borders and rivers from Natural Earth (public domain), clipped to each city's region, plus town names. Rebuild it with `scripts/make_geo.py` if a region changes.
- `fx.js`: the forecast engine. Per spot, hour by hour for **7 days**: Météo-France AROME for Barcelona for the first two days (KNMI HARMONIE for Amsterdam, ICON-D2 for Berlin), then the best global model, with ECMWF, ICON and GFS side by side all week (wind and rain); waves, wave period and water temperature for sea spots; rain chance, cloud, temperatures, sunrise and sunset. Each hour is rated per sport:
  - **kite**: 15-25 kt is the sweet spot; gusts and the wind direction against the beach (onshore, cross-on, side-shore, cross-offshore, offshore = no go; lagoons work in any direction); the kite size for your weight (2.2 x kg / kt, set on Me);
  - **MTB**: rain now, mud from the last 24 hours of rain, heat, cold, storm gusts;
  - **MX**: a little rain before = tacky (the best), lots = mud, dry = hard-pack, dust on hot days.
  The good stretches of each day become windows (up to 4 hours for kite, 5 for MTB and MX). For each window, `FX.agreement` counts how many of ECMWF, ICON and GFS see the same (kite: average wind within 4 kt; MTB/MX: rain or no rain): SURE, LIKELY or UNSURE.
- **The money** (`seatMath` in `app.js`): fuel for the round trip (6.5 L/100 km at €1.95, roads 30% longer than the crow flies) split by the people in the car. Riders add the Hi8 fee on top of their share (`ride_fee_pct`, 15); the driver always gets the full share. While `fee_live` is false (the pilot) the fee is shown crossed out, "free during the pilot", and nothing is charged.
- `fonts/`: Anton, Archivo Black, Space Mono, Bowlby One, Shrikhand (SIL Open Font License), Special Elite and Permanent Marker (Apache 2.0), self-hosted, cut to what's used (`scripts/make_fonts.sh`). No calls to Google Fonts from the app.
- `og.jpg`: the picture WhatsApp and Instagram show when a link is shared.
- Links: `/?c=CODE` a crew (`#chat` scrolls to its chat), `/#join`, `/#start` (`?spot=…&sport=…` preselects), `/#spot/<slug>` a spot's hourly forecast, `/#plan/<slug>` a plan, `/#me`, `/?city=amsterdam`, `/?sport=mtb`, `/?stop=TOKEN` (the stop link in alert emails).
- The 2.7 app screens (`B27-Landing`, `Web`, `Home`, `Map`, `Spot`, `Start`, `Crew`, `Chat`, `Me`) forward to the app, so old links in emails and chats keep working. Founding Night, Schools, City, Get In and onboarding are the 2.7 screens as before. **The radio is off for now**: `B27-Radio` forwards to the app and the radio button is gone from the other screens. `hi8ctane.com/join` opens JOIN A CREW.

## Tarifa, Tatajuba and trips (`supabase/migrations/0010_tarifa_trips.sql`, 2.12)

- Tarifa is a live region: Los Lances, Valdevaqueros (kite, wing), El Palmar (surf), Alcornocales (MTB), with pick-ups in Tarifa town, Algeciras and Cádiz.
- Tatajuba (Ceará, Brazil) is coming soon: "Where next?" on the website takes an email (or the signed-in rider) onto its list (`hi8_waitlist`). See who's on it: `select email, plate, created_at from signups where city = 'tatajuba' order by created_at;`
- Trips: any plan with `trip = true` shows in "Where next?" for every region. Add a partner's trip: Table Editor > plans > Insert row (slug, city = where it happens, kind = kite, title, place, blurb, price_from, trip = true). "I'm in" on a trip lands in `plan_leads` and emails the team, like any plan.
- Trip operators who want in: the "List your trip" card emails hello@hi8ctane.com.

## Smart pick-ups and routes (`supabase/migrations/0009_routes.sql`, 2.11)

- Each rider in a crew can say roughly where they start (rounded to about 1 km, never an address). The app sends it after joining or starting if "where you start" is set.
- A rider who needs a seat (and hasn't paid it) goes to the car that goes least out of its way for them (`hi8_set_from`).
- For every rider, the pick-up (station or town start) that's best for both: a short trip for the rider (counts 1.5x), a small detour for the driver.
- Stops come in the order the driver reaches them, with times worked back from arriving 10 minutes early and lined up with the captain's meeting time, plus a Google Maps route through them (`hi8_car_plan`). Only crew members see it, and only pick-up names and times leave the database.
- Landing (2.11): three versions behind `?v=1`, `?v=2`, default v3: inline set-up, "right now", one list of sessions with JOIN or START IT, a sticky sport and from bar.

## Payments: the wallet and the Hi8 Pass (`supabase/migrations/0008_wallet.sql`, `supabase/functions/`)

- **The wallet:** riders top up €10, €20 or €50 through Stripe Checkout and pay their seats from it, so a €4 seat doesn't carry a card fee of its own (one iDEAL top-up is about €0.29). The wallet holds at most €100.
- **A seat paid in the app** is held until the crew has ridden. Three hours after the crew ends, it moves to the driver's wallet (every hour, `hi8_release_seats`). If the crew is called off, the rider leaves, or the rider changes cars, the money goes straight back.
- **Drivers withdraw** from €5, through Stripe Connect Express: Stripe asks for and keeps their bank details, never us.
- **The Hi8 fee** (`ride_fee_pct`, minimum `fee_min_cents`) is added only when `fee_live` is true, and never for Hi8 Pass members.
- **The Hi8 Pass:** €3.99 a month or €39 a year, a Stripe subscription (SEPA direct debit or card). It's on sale only once the fee is live.
- **Off until you switch it on** (`payments_live` false): the app shows "paying in the app opens soon", and Bizum or payment links work as before.

### Switch payments on

1. Create a Stripe account for the business. In Settings → Payment methods, turn on iDEAL, Bancontact, cards and SEPA Direct Debit, plus Bizum or Wero if Stripe offers them on your account. Turn on Connect (Express) for withdrawals.
2. **Before charging anyone:** confirm with Stripe (or a payments lawyer) that holding riders' top-ups and paying drivers through Connect fits your account. Holding money for others can need a licence. Stripe's marketplace setup is designed for this, but check it for a wallet.
3. In GitHub, Settings → Secrets and variables → Actions, add `SUPABASE_ACCESS_TOKEN`, `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` (start with Stripe's test keys). The "Deploy the Stripe functions" workflow then deploys `stripe-checkout` and `stripe-webhook` and stores the keys in Supabase. The keys never go in `config.js`.
4. Stripe → Developers → Webhooks → Add endpoint `https://ttpryqrjkhlthftdkhju.supabase.co/functions/v1/stripe-webhook`, with the events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted` and `account.updated`. Copy its signing secret into `STRIPE_WEBHOOK_SECRET`.
5. Supabase → SQL Editor: `update public.app_settings set value = 'true' where key = 'payments_live';`. When the fee should be charged: `… where key = 'fee_live';`.
6. The money, any time: `select email, sum(cents) / 100.0 from public.wallet_ledger group by 1;` and `select status, count(*), sum(fee_cents) / 100.0 as fees from public.seat_payments group by 1;`

## Where you start (`supabase/migrations/0007_starts.sql`)

- No more cities opening at 25 riders. A **region** (the Netherlands, Catalonia) has its spots; **crews leave from wherever riders live**.
- A rider sets where they start (their location, rounded to about 1 km, or a town or station from the list). It stays in their browser only. Crews from within about 35 km (or own-way crews within 120 km) show first under CREWS NEAR YOU, and the savings count from there.
- The first crew posted from a new place adds it as a starting point (`hi8_add_start`: within 160 km of the region's spots, kept to about 100 m, reused when one exists within 1.5 km, at most 10 new places an hour per phone). From then on it's on the list for everyone. Places nobody has started a crew from stay hidden.
- The card that replaced "not in your city yet" shows where crews leave from and "start one from <your town>".
- Take a place down: `delete from public.hubs where kind = 'town' and slug = 't-…';` (when no crew uses it).

## Plans (`supabase/migrations/0006_plans.sql`)

- Days out that are better with others: an **MX day at Moto Club Martorelles** (€180 a rider, all in: bike, gear, track, insurance and fuel), a **wakeboard session at BCP Barcelona Cable Park** (Fòrum) and a **first time on a cable at Olimpic Cable Park** (Castelldefels). Prices only where the place publishes them.
- **Add or change a plan** in Supabase, Table Editor, `plans`: slug, city, kind (mx, mtb, kite, wake, other…), title, place, blurb, and optionally price_from, price_note, includes, hours, spot (then the plan gets "start a crew for it"), maps, url, badge, sort. Untick `active` to take one down.
- **"I'm in"**: a day (or any), how many of you and a note; with no account, just an email (a founding plate comes with it). It lands in `plan_leads`, and the team gets an email once emails are on (`team_email` in Vault, else hello@hi8ctane.com). Who's in: `select * from public.plan_leads order by created_at desc;`
- **The ride fee**: `update public.app_settings set value = '12' where key = 'ride_fee_pct';` changes what the page shows. `fee_live` stays false until payments go through Hi8ctane.

## The pilot rules (`supabase/migrations/0005_pilot.sql`)

- **Anyone with a founding plate starts a crew** (no approval). Crews with rookies stay with approved captains. Back to captains only: Supabase, SQL Editor, `update public.app_settings set value = 'false' where key = 'open_posting';`
- **Start and sign up in one go**: email, rider name and the crew, one screen, one tap. Same for joining from a crew link.
- **Duplicates**: the same sport, spot and day starting within 2 hours gets a warning with a JOIN IT button (or post it anyway).
- **Share**: after posting, a WhatsApp message with the spot, time, wind, seats and the link; riders join in one tap with no app to install.
- **At the spot**: on the crew's day, "I'm at the spot" and a quick report (ON / MEH / OFF, the kite you're on, or the ground). The crew sees names and notes; the map and everyone else see the report without names.
- **Alerts**: "email me when someone posts a kite crew in Barcelona" (at most 3 a day, every email has a one-click stop link). People with no account get one with a single email field (and a founding plate).
- **Settle up with Bizum**: drivers add what the car cost and their Bizum number (shown only to the riders in their car) or a payment link.
- **Barcelona spots**: kite at Castelldefels, Sant Pere Pescador, Trabucador and Riumar; MTB at Collserola, Garraf and Sant Llorenç del Munt; MX at Moto Club Martorelles, Rocco's Ranch (Montmeló), ParcMotor Vallgorguina and Bellpuig. Pick-up points: Sants, La Sagrera, Zona Universitària, Gràcia. Every spot has its rules and a place name for directions. Edit them in Table Editor (`spots`, `hubs`); the app has a built-in copy in `hi8.js` for when Supabase can't be reached.
- **Settings the app reads** (`hi8_settings`): `open_posting`, `pilot_city`, `live_sports` (kite, mtb, mx), `soon_sports` (wing, surf, sup show as "coming soon"), `ride_fee_pct` (15) and `fee_live` (false).

## The core loop (2.7.3, still in place)

- **Post in one tap:** a good-day link (`B27-Start.dc.html?spot=wijk-aan-zee&sp=kite`) opens a quick post with the forecast's best window and the captain's own defaults (level, drive or own way, hub). One tap posts it; "Another day, spot or time" opens the full form.
- **Join on one screen:** someone with no account types their email, rider name, level and how they get there on the crew page itself (`hi8_quick_join`): they get a founding plate and a place in the crew at once.
- **Settle up:** drivers add what the car cost and a payment link (Tikkie, Revolut, PayPal, bunq, Wise, Monzo, Rabobank, ING). Everyone in that car sees their share, a pay button and "I've paid"; the driver sees the ticks.
- **Emails** (queued in `outbox`, sent through Resend once its key is in Supabase Vault): to the captain when someone joins or leaves; to the rider "you're in"; called off; a chat digest (at most one per crew every 2 hours); the driver's payment request; a reminder the evening before; a welcome with the plate.
- **Captains:** `select public.approve_captain('their@email.com');` once, and they can start crews in any city.
- **Forecast:** KNMI HARMONIE-AROME 2 km for Amsterdam (the first 2.5 days, then ECMWF), Météo-France AROME for Barcelona, ICON-D2 for Berlin; best_match fills any gaps.
- **Errors** on riders' phones land in `client_errors` (no names or emails).

### Switch the emails on

1. resend.com: add the domain hi8ctane.com and put the DNS records it shows at Squarespace (Domains → hi8ctane.com → DNS). Wait for "Verified".
2. Resend → API Keys → create one ("Sending access").
3. Supabase → SQL Editor: `select vault.create_secret('re_…your key…', 'resend_api_key');`
4. Check: `select kind, to_email, subject, sent_at, error from public.outbox order by id desc limit 20;` Waiting emails from the last 2 days go out within a minute.
5. The sign-in codes go out through Supabase Auth, not through this queue: do "Signing in" below too.

## The first lesson and the fixes of 2.50

**`#lesson`** is for people who have never kited or are still learning: the good days to learn this week, "find me a lesson", and the schools near them. Ways in: the tile on RIDE, the top of TRIPS, YOUR LEVEL, the first-time set-up, "I'm up for a ride", a crew for independent riders and the footer. Before, learners were sent to `schools/`, the page where schools sign up.

- **Run `0040_first_lesson.sql` once** (SQL Editor). Until then the page works and the button writes an email to hello@hi8ctane.com.
- **Requests**: each one is an email to the team and a row: `select created_at, plan, email, people, note from public.plan_leads where plan like 'first-lesson-%' order by created_at desc;` The rider is told a school sees their email only after they say yes: keep it that way.
- **The schools** are typed in by hand in `LSCH` (app.js), with what their own sites say. Read the site again before changing a price and move `LSCH_AT` along. Barcelona is empty until someone checks a school there.
- **Good days to learn** use the learner caps plus `LEARN` (11 to 20 kt, gusts to 25). Placeholders, like the caps: an instructor signs them off.

The same version:

- One best ride on the first screen: the strip, the first card and the big button all use `bestPick()`. Today only counts while you can still get there and ride for 90 minutes (`canMake()`).
- A start link with a day and hours (`?spot=…&d=2026-12-28&f=11&t=14#start`, the iPhone widget) opens that ride, ready to post.
- "I'm up for a ride" answers on the screen: a crew that fits, or the day enough riders want, or "you're on the list".
- No I'M IN for a crew you're already in. Signed in, the reasons to join are gone and the home is shorter.
- The globe starts after the first screen; the live map and its wind grid only on SPOTS.
- Readable labels on the dark start card, the day and spot on the big button at 10.5 px (was 8), long spot names in one piece on the pass.
- `schools/`: no portal promised for January. Requests come by email first, from March 2027.

Tests: `test/live/fixes_e2e.py`.

## Crews (2.7.2)

- **Captains** start crews. Francisco approves them: Supabase, SQL Editor, `select public.approve_captain('their@email.com', 'amsterdam');` (or tick `captain_approved` on their row in `signups`). Riders ask from the start-a-crew page or Me.
- **Anyone with a plate** joins: their level, and how they get there (need a seat, driving with free seats, own way). "Any car" puts them in the car with the most room. The fuel split is an estimate from the hub-to-spot distance.
- **The crew page** shows the meeting point, who's in and the cars only to people in the crew. Everyone else sees the spot, time, level and how many are going.
- **Crew chat**: in the app, the crew only, nobody's phone number shared.
- **Leave** any time; the captain can call it off with a reason.
- **Spots and hubs** live in the `spots` and `hubs` tables (Table Editor); the site has a built-in copy if the database can't be reached.
- **Forecast**: Open-Meteo's free API is for non-commercial use. Once Hi8ctane earns money, take an API plan and add the key (see `hi8.js`, `meteoKey` in `config.js`).

## Real sign-ups (Supabase)

`live.js` makes the sign-up screens real without changing how they look. It reads `config.js`; with the Supabase URL and publishable key filled in:

| Screen | What gets saved |
| --- | --- |
| Get In | Email and city; the real next founding plate shows on the sticker and the header plate. Enter submits; "did you mean gmail.com?" catches typos. If Supabase can't be reached, the sign-up waits in the browser and goes out on the next page |
| Onboarding | Rider name, sports and levels (on NEXT), hub, how far and getting there (before leaving). Starts blank, with the hub and sport picked on the landing already on. "Use my location" finds the real nearest hub |
| Founding Night | The RSVP (session, hub, waiver time, photo consent, which now starts unticked). Without an account it goes through Get In and straight back. Real counts, a real calendar file, a real share link |
| A new city | "I'm in" (with that city's founding plate) and "I'll captain" (sport and days). Real counts; the share link works |
| Schools + rental shops | The form, as well as the email. Asks for the name and contact before opening the email |
| Landing, web page | Remember the hub, sport and how far, for onboarding |

Without a URL and key in `config.js`, `live.js` does nothing and the site is the sample, exactly as before.

### Switch it on

1. Supabase → SQL Editor: run `supabase/migrations/0001_day_zero.sql`, then `0002_live_signups.sql`, `0003_crews.sql`, `0004_core_loop.sql` and `0005_pilot.sql` (or the one-paste file with all five).
2. Project Settings → API Keys: copy the project URL and the **publishable** key into `config.js`. Never the secret key.
3. Push to main. Sign up once on hi8ctane.com and look in Table Editor → `signups`.

### Signing in (2.48): a 6-digit code by email

A new email gets in straight away. An email we already know (a new phone, a cleared browser) gets a 6-digit code, typed on the same screen; then what the rider was doing finishes by itself. Supabase Auth makes, sends and checks the code. **Until steps 1 and 2 are done, only members of your own Supabase team get the email, so it looks fine to you and no rider can get back in.**

1. **Email that reaches riders**: Supabase → Authentication → Emails → SMTP settings: host `smtp.resend.com`, port `465`, user `resend`, password = a Resend API key, sender `crews@hi8ctane.com`, name `Hi8ctane` (verify hi8ctane.com in Resend first).
2. **The code in the email**: Authentication → Emails → Templates: paste `supabase/templates/signin-code.html` in **Magic link or OTP** and in **Confirm sign up**, subject `{{ .Token }} is your Hi8ctane code`. Do this just before 2.48 goes live: older versions of the site expect a link.
3. **Room for a launch night**: with your own SMTP Supabase starts at 30 emails an hour. Raise it in Authentication → Rate Limits before an event.
4. **Check with an email that is not in your Supabase team** (a friend's): sign up on one phone, tap SIGN IN on another.
5. When an email can't go out, the screen says so and it lands in `client_errors` ("sign-in email failed: ..."): `select at, message from public.client_errors where message like 'sign-in email%' order by at desc;`

Signing in on a new phone signs out phones that only ever typed that email (0025); those now say why, with SIGN IN on the same screen.

### Make "CONTINUE WITH GOOGLE" real

- **Google**: create an OAuth client in Google Cloud, add it under Authentication → Sign In / Providers → Google, same URL settings. Then `google: true`.

Google sign-in lands on onboarding, where `live.js` swaps the sign-in for this browser's key (`hi8_claim`) and marks the email as verified.

### How it stays safe with a public key

**Checked 16 Nov 2026 (`test/live/security_api.py`, 25 checks).** Every table (28) has row level security on and no policies; the website's roles hold no table or sequence rights (0018 also makes new tables, sequences and functions start closed). The website can call 49 `hi8_` functions, all `SECURITY DEFINER` with a fixed `search_path`; each works out who you are from your secret key and only touches your own rows. Tested as an attacker: direct reads and writes of every table, server-only functions (erase, wallet, secrets, cartoons, Stripe), a stranger reading or posting in a crew chat, setting herself up as the driver, marking seats paid, made-up keys, SQL and HTML in fields, a forged service token, sign-up spam.

**Check the live database:** paste `supabase/security_check.sql` into Supabase → SQL Editor → Run. It only reads. No rows = locked down; each row names a problem (a table without row level security, a policy or grant open to the website, a view, a function that shouldn't be public, a secret-looking public setting, a Storage policy letting the website upload or delete). Run it after every migration or dashboard change.


The tables are locked (row-level security, no policies, no table rights for the public key). The browser can only call the `hi8_*` functions, which check every value, never return names or emails, and are rate-limited (20 sign-ups per visitor per 10 minutes, counted by a salted hash of the IP). Signing up gives the browser a random key that only changes its own sign-up. Details in the migration.

Tests: `test/live/` (see its README): 55 app checks in a browser, 57 pilot API checks, 63 sign-up checks, 42 crews API checks, 49 core-loop API checks, and 26 forecast-engine checks in `test/unit/`, against Postgres + PostgREST and a stand-in Open-Meteo.

## 2.24 · going live polish (flow audit 2)

- **The home knows you're going.** With a crew today or tomorrow, the hero says YOU'RE GOING with the spot, the pick-up and who's in, and the bottom button becomes OPEN MY CREW. Leave the crew and the home goes back to the forecast.
- **On the day, the crew page starts with what you need there:** I'M AT THE SPOT, the meeting point and the chat; the forecast, the car and the money come after.
- **Joining:** the form, the hours and one I'M GOING at the bottom; the rest of the crew page comes once you're in. "You're in · founding plate #…" sits in the crew page (with EMAIL ME NEW … CREWS), not in a box floating over the home.
- **Starting:** skip "How are you getting there?" and the error shows under that question; any new error in a sheet scrolls into view instead of hiding behind the button.
- **Tap targets:** the top bar and the sport row are 44 px tall; board cells 48 px.
- **Links:** FOR SCHOOLS opens /schools/ (it opened the 2.7 mock-up); the footer adds The world.
- **Alerts worker:** "Next good window" now counts a window that's still running today, from the next hour, if 2 good hours are left.

## 2.32 · the sport cards are back; the app opens at the spot

- **Sport cards on the home.** CREWS GOING is a swipe row of the sport cards again: the sport's logo on its own colour (kite teal, MTB blue, MX olive), the dotted banner, badges, JOIN NOW (one tap to the join form). Best fit first, up to 8, then "+ MORE".
- **No saying it twice.** With the Session Pass on screen, the hero goes back to the forecast (the pass already says you're going).
- **Offline at the spot.** sw.js keeps a copy of the site's own files and serves it when the network fails or takes over 4 s; always the network first, so a deploy is live as soon as the phone can fetch it. Registered for everyone after load (push works as before).


## 2.33 · WHAT'S ON: the cards are the interface

- **One component, the Adventure Card.** A black strip with the sport's logo and name in lime and "HI8 / 01". Below it, the sport's own texture: day and window, the spot (WIJK AAN ZEE.), the day's line (the wind for kite, the conditions for MTB and MX) with the window marked, three numbers (wind, gusts, the drive; or ground, temp, the drive), one line on who's going, and one lime button: the next move.
- **What's on** (hi8ctane.com/join): one swipe row across all sports. Your crews first, then crews going, then each sport's best window with no crew yet (START THIS ONE). The last card: I'M UP FOR A RIDE, or start your own. No tabs, no filters, no extra bar.
- **The home** uses the same card for the sport picked at the top.
- **The 2.5 marks and colours, app-wide:** the white logo straight on the sport's colour. MX is rust #B5532B, MTB #1A4FA0 and wing #6B3FA0, and surf (#2BA3B5) and SUP (#2E9B82) have their own colours.
- Trips, lessons and rentals can reuse the Adventure Card later; the Session Pass and the Crew & Rider Card are the other two components.

## 2.49 · Low-season dates from partners

- `/schools/` now speaks to camps and stays too, with a new section, YOUR QUIET MONTHS, OUR CREWS. A school, kite house, camp or shop sends up to 8 windows at once: what they have (beds, lessons, gear, a full camp), from and to, places, an optional price (per night, day, person, week or package), a booking link and notes.
- Stored privately in `partner_dates` (migration 0039) through `hi8_partner_dates`, rate-limited. Nothing shows on the site until Frankie has spoken to them and sets `approved`. Before 0039 runs, the form offers to send the same by email.
- The crew trips (Tarifa, Tatajuba, a third hub) are built from these windows.

## 2.47 · Hi8 TV as a zine

- The pick is a cut-out: a torn, taped-down screen with a light halftone over the thumbnail, and the title in ransom letters (each word cut from a different page).
- The write-up's first lines sit on a staff pick index card, signed "— the Hi8 team".
- The channels are die-cut stickers in each sport's colour, with the app's line mark and the count on a yellow dot.
- What's lined up shows as SOON ON TAPE: day and sport, titles sealed.
## 2.48 · Signing in with a code

- SIGN IN asks for your email and sends a 6-digit code. Before, there was no way to sign in with an email there.
- Joining, starting a crew, alerts, "I'm up for a ride", a crew link and the Founding Night RSVP: a known email asks for the code on the same screen, then finishes by itself. The code screen survives the page reloading while you're in the Mail app.
- Already in the crew? Signing in again never changes the seat or the car you had.
- Fixed: an RSVP for the Founding Night with a known email said you're going and saved nothing.
- Fixed: a sign-in email that couldn't go out was silent. It now says so and tells us.
- No database change. Set-up: "Signing in" above. Tests: `test/live/signin_e2e.py`.

## 2.51 · Ready for the app stores

- **Run `0031_iphone_push.sql`, then `0041_apps.sql`, once** (SQL Editor). Until then DELETE MY ACCOUNT offers an email and blocking says the site is being updated.
- ME ends with DELETE MY ACCOUNT, right away and for good; hi8ctane.com/delete explains it.
- Each rider under WHO'S GOING has BLOCK OR REPORT. Blocked riders don't see each other's messages and can't join each other's crews; a report also emails the team (`rider_reports`).
- Invites made in the app point to hi8ctane.com (`HI8.siteUrl()`). The apps are in `app/`.

## 2.46 · Globe 7, the three-tap start, story invites and event mode

- **Globe 7 (spot gusts)**: the front-page globe now carries the world's real wind this hour. The alert worker fetches a 12-degree grid from Open-Meteo (one call an hour, in the first run of each hour) and publishes `fx/world.json`. Pages only read that file and never ask Open-Meteo for it themselves. Near a spot the spot's own forecast wins; with no file there's no world wind (nothing made up). Pins whose spots blow 15 kt or more wear a slow pink ring. The globe already turns spot to spot.
- **Three taps, then ride**: the first time a signed-out rider opens JOIN, they pick sport, level and (optionally) where they start from on one screen, then land on what's on for that sport. Stored on the device with the keys the app already reads. SKIP goes straight on.
- **Share as a story**: a 1080×1920 crew invite image (sport colour, spot, day, the real forecast line, who's going, seats, a QR into the crew). It goes to the phone's share sheet (WhatsApp status, Instagram stories), or downloads where sharing files isn't supported.
- **Event mode** (SWAP CARDS): a full-screen QR that keeps the screen on, plus TONIGHT, the riders swapped with in the last 12 hours, refreshing every 20 s. Built for the January and February launch parties.
- Already in place and checked: offline (the service worker keeps the app's files, the last forecast shows with its time) and web push alerts. iPhone push comes with the App Store app (APNs keys once Apple activates the account).

## 2.45 · The WALL logo, and an easier Hi8 TV

- **Bouldering logo**: the WALL icon (a tilted wall with three holds), in the same 24px stroke style as the other sports.
- **Hi8 TV studio** (`tv/studio/`, not indexed): paste a YouTube or Vimeo link. The title and channel fill in from the video's public oEmbed. Pick the sport and a free Monday, then write two lines. The preview is the real card. COPY THE POST, open videos.js on GitHub, paste under `posts: [` and commit. It warns if the video is already on, and keeps the draft on this device only. It writes nothing by itself.
- **Hi8 TV page**: a smaller header so the video is on the first screen. Videos still to come sit ON THE SHELF as sealed tapes (day and sport, never the title). Slow scanlines on the screen, a CRT power-on when you press play, a soft pulse on the play button. All of it is off under reduced motion.

## 2.44 · Cards that turn over, and bouldering

- **Flip, everywhere (one pattern).** A card turns over to its next step, so the action happens on the card:
  - a session: I'M IN (or START A CREW) turns it over to *how are you getting there?* I'LL DRIVE, I NEED A SEAT or
    MEETING THERE, and that tap is the I'M IN (signed in, with your level known: straight in; otherwise the crew page
    opens with your choice already picked);
  - your crew: ⇄ WHO'S GOING shows the riders and the last chat lines, and OPEN THE CREW;
  - the spot check: ⇄ ON THE SPOT? POST A CHECK turns over to STRONGER / AS FORECAST / LIGHTER and I'M HEADING DOWN;
  - a crew trip and every indoor plan or gym: I'M IN turns over to which day and how many of you, then I'M IN;
  - your rider card (2.43): SWAP turns it over to your QR.
  The side you can't see is inert (no tabbing into it); Reduce Motion turns it without the animation.
- **Bouldering (0038).** Its own section on TRIPS: ROCK DAY? BOULDER TOGETHER. Eleven gyms, Noord-Holland (Amsterdam
  and Haarlem) and Barcelona, with a tab per region. No forecast and no crews yet: I'M IN on a gym (day, how many) is
  how we count who wants to boulder where. Seven gyms are new in 0038; prices and hours point to each gym's own.

## 2.43 · Five pages, the 2.42 colours, the ride game and card swaps

- **Five pages instead of one long one.** The front page was 19.4 phone screens. It is now RIDE (the cover, the
  sessions, why riders use Hi8, the 3-tap sign-up: 3.9 screens), SPOTS (the spot channels, the live map, the week
  ahead and the best window: 4.4), CREW (rider cards and the ride game: 4.2), TRIPS (crew trips, days out, indoors:
  3.1) and TV (1.7). Tabs in the header on a desktop, a bar at the bottom on a phone with the one thing to do now in
  the middle. Each page has its own address (`?p=spots`, `?p=crew`, `?p=trips`, `?p=tv`; RIDE is the plain address),
  the back button works, and a link or button to something on another page opens that page first. Nothing was
  removed: the 3-tap start stays built but off the front (every START A CREW opens the short start), and tomorrow's
  call box at the end is gone because the cover and the first session card already say the same.
- **Colours: back to 2.42 (20 Dec 2026).** The 60-30-10 test (sand, ocean, sunset, then apricot) is undone: black
  ink #111, lime #C8FF3D, hot pink #FF2D78, sun yellow #FFE14D, mint #8DF5E8 and the halftone blues and teals, line
  for line as they were before it. What was built after it (pages, cards, the game) uses the same colours. The Charger
  badge has yellow chevrons again.
- **The rider card: the Hi8 rider cam, die-cut (approved 20 Dec).** A camcorder viewfinder (REC, the date, the XP counter,
  a slow zoom) cut out like a sticker, the name in the logo's ransom-note letters, a starburst with the rides, the rank
  badge and the counts as LCD readouts. One design everywhere: the CREW deck, crew sheets, the card you tap open, the editor.
  Tap your own card (or ⇄ SWAP CARDS) and it turns over to your swap QR; tap again to turn it back.
- **Swap cards at events (0037).** CREW page, your card, SWAP CARDS · QR: a QR that lasts the evening, with where you
  are if you like ("Hi8 night Amsterdam"). The riders you meet scan it with their camera (`?m=CODE`) or type its 6
  letters. You're both in RIDERS YOU MET: their card joins your deck and crew collection, you see their next crew and
  join in one tap, and from any crew you're in, TELL THE RIDERS YOU MET emails each of them once. Someone without a
  rider number sees whose QR it is (first name and cartoon) and is added as soon as they join or start a crew. REMOVE
  removes it for both. Showing your QR shares your card and Instagram name, never your email or phone. The QR is made
  on the phone (`site/qr.js`, no outside service).
- **The ride game.** Points come only from real rides (`hi8_rider_stats`, 0035, 0036): 100 a ride, +50 when you
  drove, +50 for a crew you started, +150 for every sport after your first, +25 for every spot after your first;
  -100 for a no-show (the captain marks it) and -50 for leaving in the last 3 hours before a crew that still went
  (not after a plan change, not if it was called off, not if you came back). Never below 0. Ranks and what they open:
  Grom 0 (join and start crews, your card), Local 300 (LOCALS crews), Charger 800 (apply to captain), Sender 1,500
  (first call on new crew trips), Legend 2,500 (the foil card, first invites to Hi8 nights). The server checks LOCALS
  and first call with the same sum (`hi8_rider_xp`). SHOWS UP is rides against no-shows and late cancels.
- **LOCALS crews (0036).** A captain can make an independent crew LOCALS on the crew sheet; riders new to it need the
  Local rank. Its card says LOCALS, and a rider below Local sees SEE THE CREW instead of an I'M IN that would fail.
- **First call on trips (0036).** A trip with `first_call_until` takes I'M IN only from Senders until then; its card
  says FIRST CALL and when it opens to everyone, and the trip sheet says so instead of a form the server would refuse.
- **LEVEL UP THIS WEEK.** Your rank, points, streak, stats, what the next rank opens and the ladder (or how the points
  work, for a visitor), APPLY TO CAPTAIN from Charger up, and three quests from your rides and the real forecast.
- **Rider cards: a 90s surf-contest card, the kind TV cut to before a heat (our own design).** The frame is the rank's
  colour, the same as its 3D badge (sea blues, then the sunset, then foil), with a hibiscus print; the art is a Hawaii
  sunset on a TV screen with palms, the rider's cartoon, the sport's foreground (a wave, peaks, dunes) and the 3D rank
  badge; the name runs in a lower third; rides, spots and drives are the heat scores; then the rank and an XP meter.
  Home spot and years riding only where the card is public or you're in the crew. Nothing on it moves on its own.
- **The five 3D rank badges (`site/3d/`, rendered by `design/3d/`)** on the cards, the HUD, the ladder, the card panel
  and the rank-up message. The chrome 8 and the XP coin of the first test are gone.
- **No decisions to make.** One best ride, the same on the cover, the bar at the bottom and NO PLANNING: a crew going
  in the next few sessions beats an empty window, and the forecast is never against it. A visitor taps I'M IN on it
  and signs up inside the join (name and email); with no crew to join, the cover is the sign-up. Every START A CREW
  opens the short start, filled in with the best window and spot. Ranking up shows your new badge once; the joined
  message says what the ride is worth.
- **Why riders use it**, at the end of RIDE: eight tiles (no planning, never ride alone, someone counts on you, split
  the car, ride a level up, the same faces, doors open, a game you play outside), each a tap to the thing it promises.
- **Counting what works.** Opening a page is counted like the other events (anonymous, `hi8_track('page')`, 0036), so
  we can see which pages riders use. The privacy page says so.
- **Lighter:** a 1,107-line block of `app.css` was in the file twice (98 KB); the first copy is gone. The weekend
  proposal's `.wk` style no longer repaints the week table.

## 2.42 · The Wind Issue: the approved 2.42 mockup, live

- **The front page is the 2.42 mockup** (the 2.18 A cover, the Lineup Issue's sections, then the new ones), with the app's
  real data wherever the mockup had examples. Anything with nothing real to show stays hidden until it has: no example
  crews, riders, trips or numbers. `?hero=lineup` keeps 2.40 B and `?hero=globe` the 2.38 globe, for comparing.
- **The cover (`wind.js`, the land from `globe-land.js`, loaded after the page is up).** The globe turns to the spot you
  pick. Pins: where you are, the best spot for your sport at the hour on the map plus one for another sport; one per other
  open region (their forecast loads from the site's hourly copy); one per region coming next. The streaks are the forecast
  wind at the spots, in its real direction, coloured by knots like the key (<9, 9–14, 14–19, 19+); away from the spots no
  wind is drawn. The clouds are the forecast cloud cover at the spots. The card beside the pin is the real spot: the
  conditions and verdict, the crew going (faces are the riders' public cartoons), the latest spot-chat line and I'M IN /
  START A CREW; another region's pin offers GO TO <REGION>, a region coming next JOIN THE WAITLIST. INSIDE THIS ISSUE lists
  the pins with their numbers; TODAY is the best window today (tomorrow once today's is over) with a countdown and who's
  going. The faces orbiting the globe are public rider cards of riders going this week (hidden when there are none).
  The starburst says how old the forecast is. Phones: the headline, then the globe with its card under it, then TODAY and
  the contents. Motion pauses off-screen and in a hidden tab, and stops under reduced motion.
- **RIDE ONCE. KEEP THE CARD.** Your card and the public cards of riders going this week, fanned like the mockup (it deals
  itself every 6 seconds until you tap one). The numbers on a card are real (rides, spots, drives); YOUR BINDER shows the
  riders you've ridden with and only appears once there's one. The mockup's HIGH FIVE button is left out until it exists.
- **Hi8 TV: TUNE IN. GET OUT.** The clear TV (2.18 C). Its screen shows each post's title card in turn, the posts still to
  come as premieres; PLAY plays the published posts muted on a loop through YouTube's privacy-enhanced player; the
  channel buttons filter by sport. A ticker above it lists what's on and what's coming. `scripts/csp.mjs` now lets pages
  that load `tv/videos.js` frame the same players as Hi8 TV.
- **TRIPS OF THE MONTH:** the partners' trips (plans marked `trip`), hidden while there are none.
- **SEE YOU OUT THERE.** GET YOUR FIRST CALL (sport, region, email) opens the real alert for that sport and region with the
  email filled in; signed in, it opens it straight away. TOMORROW'S CALL is tomorrow's best window, who's going and the
  light (hidden when tomorrow has nothing good). MORE and the live map sit just above it.
- **Copy kept true:** "costs split in the app" reads "the fuel split" (in-app payments aren't on yet); the trips line no
  longer promises we fill seats and split costs; the starburst says the forecast's age instead of "4 MIN AGO"; the orbit
  label reads RIDERS GOING THIS WEEK.

## 2.41 · Surf goes live, and indoor plans for the days the weather says no

- **Surf is a live sport.** `FX.rate('surf', …)` rates each hour from the marine model (wave height and period, swell direction
  against the beach) and the wind (glassy, offshore and clean, or onshore and blown out). Too big for your level caps it, like
  the kite caps: rookie over 1.5 m, regular over 2.5 m, ripper over 4 m (`FX.SURF`, placeholder values a surf coach signs off).
  Cards, the map, the lineup and the week show the waves (`1.2 m · 9 s`) where kite shows the wind. Reports after a surf
  session ask ON / MEH / OFF only (no ground buttons).
- **Switched on by migration 0034**, which moves surf from `soon_sports` to `live_sports`. Until it runs, the website keeps
  surf on "soon" (`surfGate`), so nobody can start a crew the server would refuse.
- **INDOORS** on the home page (B), after Hi8 TV: "No wind? No waves? Go indoors." Indoor plans for the city (bouldering, indoor
  snow, a wind tunnel), the same I'M IN flow as the other plans. When the forecast has nothing good for your sport today or
  tomorrow, the line under the headline says so. A masthead link (INDOORS) appears when there are indoor plans.
- **Migration 0034** adds the plan kinds `boulder` and `skydive`, a `plans.indoor` flag, six indoor plans (Beest Boulders, Monk,
  Indoor Skydive Roosendaal; Sharma Climbing BCN, Bloc District, Windoor Realfly) and marks SnowWorld Amsterdam indoor.
  No prices: fill them in the Table Editor (plans > price_from, price_note).

## 2.40 · B, the whole Lineup Issue, live

- **The front page is the 2.18 Lineup Issue, section by section, with real data** (`?hero=globe` still shows the globe):
  - **The cover:** the issue strip, the masthead bar (CREWS · THE WEEK · LIVE MAP · FOR SCHOOLS & SHOPS), crop and registration marks, the hour's sky and the striped sun, IT'S EPIC / FRI 08:00., JOIN THE CREW, FREE, and the palette strip.
  - **THE LINEUP:** five day tabs and an hour slider you drag above the live map, then the legend.
  - **The spot card:** the spot you tap on the map (or the best one) at that hour, with its best window, who's going, the spot chat's last word and the buttons.
  - **The ping card:** what the real wind alert says about the next good session.
  - **A ticker** of what's really on: crews started, spots that are on, riders' reports.
- **The session cards are the 2.18 cards**, with the conditions and the best window inside (the day's wind line, the window in lime, gusts, kite size, drive; tap for hour by hour). Who's going shows as the riders' own cartoons (drawn from their selfie) where their card is public, and a drawn rider otherwise, next to your YOU? seat. Each card also shows the spot chat's last message, the seats, and one button.
- **SPOT CHANNELS** run on the real spot chat (0033):
  - Every spot's channel and the selected one's feed.
  - Spot checks (STRONGER / AS FORECAST / LIGHTER) from riders within 2 km of the spot, and I'M HEADING DOWN.
  - FORECAST SAID against THE BEACH SAYS.
  - The kite size and the water, waves, rain and sunset.
- **YOUR CREW, 3 TAPS AWAY** opens the real start flow with your sport, day, car and the best window. WE HANDLE THE AWKWARD STUFF lists only what the app really does.
- **RIDER CARDS** shows your card and cartoon, and the open cards of riders going this week.
- **Closing and footer:** SEE YOU OUT THERE, then the footer with the forecast credits.
- **Hi8 TV:** the first video of the week is up (Episode 01).

## 2.39 · two front pages to choose from, the cards one step further, Hi8 TV as a blog

- **Two front pages, both on the test site** (`?hero=lineup`, the default, and `?hero=globe`; a small switch sits in the corner of /preview/ only):
  - **B · the Lineup Issue:** the live map sits beside the masthead in a cream THE LINEUP frame. The headline is the map's verdict at the hour you pick, at the best spot then: IT'S ON / AT 14:00. (IT'S EPIC, IT'S FLAT, IT'S GUSTY, IT'S DARK…). The sky behind is that hour, by that day's real sunrise and sunset; the striped sun rises and sets with it and the stars come out after dark. Drag across the hours with a mouse to scrub the day. On a first visit, if it's off right now, the map opens on the next hour it's on.
  - **A · the Wind Issue:** the globe from 2.38 with IT'S ON. / YOU IN?. Its code (about 200 KB) now loads only on this version.
  - Both use the 2.18 covers' headline: Anton with an ink shadow and a pink misprint, the second line on a holographic marker. The spot chat stays as it was.
- **The session card, one step further:** the verdict as a tilted sticker (★ EPIC), the spot name with the pink misprint, the wind's arrow faint behind it, the session's hours lit in lime on the chart, the numbers ruled apart with the wind's arrow and the kite size (8 M KITE), gusts in pink when they run 8 kt over the wind, empty seats on a crew nobody has started, ★ BEST PICK on the top card, and a card that lifts under a mouse.
- **Hi8 TV is a blog** (`tv/`): one video at a time is the video of the week (or of the month: `every` in `tv/videos.js`), with a few lines on why. Each post has its own page to share (`tv/?v=<slug>`: copy link, WhatsApp, the phone's share sheet), older posts sit in the archive by month with the sport channels, and a post dated in the future stays hidden until its day, so a month can be lined up at once. On the test site, `tv/?demo=1` shows the layout with posts marked EXAMPLE.

## 2.38 · the globe up front, the spot chat, Hi8 TV

- **The globe beside the masthead** (`globe.js`, `globe-land.js`): the Wind Issue from the 2.18 designs, made calm. A cartoon globe in the site's print (halftone steel sea, cream land, ink outlines, the sunset behind) with one sticker per region (the Netherlands, Catalonia, Tarifa; Berlin, Lisbon and Tatajuba faded as coming soon). The open region's sticker sits on the hero's session, and the only wind drawn is that session's real forecast wind. Tap a region: the globe turns to it and one small card says what's on, with one button (OPEN THE SPOT, or GO TO the region). Drag to spin. Still under reduced motion; paused off screen. Land: Natural Earth 1:110m, cut into 30° tiles so every piece fills right at the edge of the globe.
- **The masthead says it in five seconds**: IT'S ON. YOU IN? and "You never ride alone…". The live map is its own section under the page on every screen (THE LIVE MAP ↓ on the globe jumps there).
- **The spot chat** (`supabase/migrations/0033_spot_chat.sql`): every spot page has one calm box: the last two messages and SAY SOMETHING; open, it reads all of the last 48 hours and takes a message (280 characters). Anyone reads it; signed-in riders write. A rider at the spot (checked in with a crew, or a location within 2 km, compared once and never kept, as in 0030) gets ✓ AT THE SPOT. Riders show as one letter and their level, never a name. Two reports hide a message. Off switch: `spot_chat_on`. Tests: `test/sql/spot_chat_test.sql`.
- **Hi8 TV** (`tv/`): videos we love, each with the rider and filmer credited, and a way back to the crews (KITE CREWS NEAR YOU). The line-up is `tv/videos.js`: paste a YouTube or Vimeo link, a title, the sport and the credits. Nothing loads from YouTube or Vimeo until someone presses play (thumbnails from i.ytimg.com, players from youtube-nocookie.com and Vimeo with do-not-track); `scripts/csp.mjs` allows exactly those on that page. Only videos we made or have permission to show.

## 2.34 · the sport card opens into the conditions; the pass and the riders in the same look

- **The Adventure Card is the sport card first:** logo tile, the sport's colour, the verdict and the spot; under it the day, who's going, whether a driver is confirmed, and one button. **CONDITIONS ▾** (or a tap on the card) opens the day's line, wind/gusts/drive (ground/temp/drive for MTB and MX) and why, in place; the swipe position stays.
- **Session Pass:** the black strip with the sport's logo, the route and times on the sport's texture; the boarding-pass perforations are gone (BOARD → LEAVE, REF → HI8).
- **Crew & Rider Card:** everyone in a crew is a small card: cartoon, name, level, sessions, and how they get there (drives · 3 seats, rides with Marta).

## 2.35 · the October map is back; Tarifa fixed; never ride alone

- **The map in the October look:**
  - light dotted water, cream land and a black coast;
  - each spot as its sport's tile, with the wind on a white label (an arrow where the wind blows, 21KTS G29) and the verdict as a colour square;
  - pink squares and a count where riders are going;
  - the region on a pink brush-script sticker (Noord-Holland, Tarifa, Catalunya);
  - white tabs with pink for the day you're on, and a cream time bar. `?map=wind` brings back the wind colours.
- **Tarifa fixed:** the map had no coastline for Tarifa, so spots floated on a blank map. geo.js now has the Strait (Natural Earth 10m, public domain), from Cádiz to Tangier and Gibraltar.
- **The header says what Hi8ctane is:** NEVER RIDE ALONE. MEET YOUR CREW. "Hi8ctane is the social app for action sports." Same look.
- Font: Kaushan Script (SIL Open Font License), subset to Latin letters, for the region sticker.
