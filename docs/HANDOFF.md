# Hi8ctane handoff (11 December 2026)

Everything another Claude session needs to pick up Hi8ctane. The working rules are in `/CLAUDE.md`.

## What it is

Hi8ctane is "the new social app for meeting people to practice action sports together". Riders form same-day crews for a spot, share the car and ride together. The tagline is "You never ride alone."

- **Sports:** kite first, then surf, MTB and MX. Wing, SUP and windsurf are "coming soon". Indoor plans (bouldering, indoor snow, wind tunnel) are for winter.
- **Cities:** Amsterdam / Noord-Holland is the main one, Barcelona is a soft launch, and Tarifa has spot pages.
- **Founder:** Francisco, solo founder, no CTO. Every decision, merge and migration is his.
- **Money:** free for riders during the pilot. The longer-term model (ride fee, membership, partner commissions) is in the business-model docs below. Pricing stays private: never put it on the site.

## Where things stand

**Live on hi8ctane.com:** version 2.40, the "B · Lineup Issue" home page, which merged PRs #64–#70.
- Live map beside the masthead, with an hour slider and a sky that follows the real sunrise and sunset.
- Session cards with the conditions and the best window.
- Spot chat channels, 3-tap start a crew, and rider cards with the riders' GPT selfie cartoons.
- Hi8 TV, a video blog at /tv with one featured video a week, already scheduled through 4 Jan.

**Open PRs:**
- **#72, 2.41:** surf goes live, plus an INDOORS section with six indoor plans. Needs migration `0034_surf_indoor.sql` after merging.
- **#71:** logs why a cartoon drawing failed. The cartoon edge function currently fails at OpenAI: check org verification, billing or the key.
- **#57 and #25:** the iPhone app and widget, on hold while Apple Developer enrolment is sorted.

**Migrations:** Francisco ran up to 0033. 0034 comes with PR #72.

**Under review:** the multi-page split and the globe landing (Design canvas "Hi8ctane multi-page + globe, round 1").
- A graphic designer said the page has too much on it and looks a bit AI-made.
- Proposed pages: Home (globe + today), Crews, one page per Spot, Indoors, TV. "For schools & shops" moves to the footer.

**Next feature, decided:** reputation points inside the app.
- Earned by showing up, hosting, driving and good sessions.
- Lost for no-shows, last-minute cancels and being late.
- Newcomers start neutral, and old mistakes fade.
- Still open: what a high reputation unlocks.
- No-show marking and "showed up X of Y" on rider cards already exist (migrations 0020, 0023, 0024).

## Look and brand

- **Direction:** surf mag × 90s MTV. It has the dotted halftone texture, cartoon-ish but sharp, and illustration rather than photography.
- **Colours:** paper #F3EFE3, ink #111111, hot pink #FF2D78, lime #C8FF3D, sun yellow #FFE14D, mint #8DF5E8, steel blue #2F758B.
- **Join buttons:** bright pink or bright baby blue, never light pink. WhatsApp buttons use brand colours, not WhatsApp green.
- **Type:** Anton for headlines. Space Mono is on the live site; the review canvas proposes Archivo for body text and mono for numbers only.
- **Rider faces:** the riders' own GPT selfie cartoons, in the salty surfer style.
- **Rejected looks:** the 2.8 identity, the square-grid "AI slop" look, an off-white page background, the boarding-pass Session Pass, and the 90s Kawasaki reference.
- **Parked ideas:**
  - A rider passport with spot stamps
  - "Collect your crew" cards
  - The Signal (a live radar of nearby riders)
  - The loud launch-kit colours
  - A Hi8ctane performance drink
  - Merch

## Design and planning history (artifacts in the main account)

These live in the main Claude account. The second account can open one only after Francisco shares it (open it, then Share). Newest first.

**Design canvases and preview pages**
- Hi8ctane multi-page + globe, round 1 (11 Dec): https://claude.ai/artifact/J4Atas1gArh194AoRiuN74
- Hi8 Landing Previews: Wind Issue, Lineup Issue (chosen), Hi8 TV, The Signal (7 Dec): https://claude.ai/artifact/9zghxPuwLpZcNrg519icBh
- Hi8ctane Beta Screens (7 Dec): https://claude.ai/artifact/R9dEAu4u6jHRPdmr465RJW
- Never ride alone: map, app flow, partners, crew trips (4 Dec): https://claude.ai/artifact/Jxta1bjfr36TL1VDt92hdi
- Never ride alone page (3 Dec): https://claude.ai/artifact/WLAm5H5xtiSnPqgv8Yd1JD
- Shared crew card, 8 versions (30 Nov): https://claude.ai/artifact/Tp3RFQFkb6qs7213TVKDF5
- 2.34 Flow (29 Nov): https://claude.ai/artifact/27nqt6t5dCMnTHyHaktQaE
- Card-first (28 Nov): https://claude.ai/artifact/YYtSKziDbvM7y2fKzqLSP4
- Hi8ctane Lab, features being tested (28 Nov): https://claude.ai/artifact/SMM7PxcbZ3zPWQtJJ7aosr
- Cards + the pager pass (26 Nov): https://claude.ai/artifact/HCwUrvUsdQDGmfNN1V7gC9
- Launch kit (26 Nov): https://claude.ai/artifact/JxoTJ6BPw8EJfF2KNFMoXC
- PR #50 Adventure Deck (26 Nov): https://claude.ai/artifact/LuZnCywbw3QTX5ujEXbGzz
- Session Pass, three directions (26 Nov): https://claude.ai/artifact/3STn8XMNKEfDPxXrZM2rrp
- Launch grid (26 Nov): https://claude.ai/artifact/MPQ9uZaEQozQeZTxPCdhMN
- Rider flow pages (24–25 Nov):
  - https://claude.ai/artifact/PNeiDh4u69F2PrNG7ZoTSa
  - https://claude.ai/artifact/Kopvy8gG4y83Y2GNFPaHKM
  - https://claude.ai/artifact/7ZcrDBF9g327vthdzyTEeF
  - https://claude.ai/artifact/4EaiVAa2om8h4EGmjsLJJ1
- Functional to exceptional (25 Nov): https://claude.ai/artifact/Tck6yp3hQN7jjfxwm7XRU3
- Return flows (16 Nov): https://claude.ai/artifact/XgvwvVmSV5w3tx6ZYbbgWq
- Landing rounds (15–16 Nov):
  - 8 landing directions: https://claude.ai/artifact/GYkK6UejfeD27S9FQtVGuv
  - 8 object landings: https://claude.ai/artifact/6MnRB4dHhTomrQ8pmDiAv6
  - 8 landings: https://claude.ai/artifact/Uig47Yagu5sEgSt545dMML
- Home, 3 alternatives (12 Nov): https://claude.ai/artifact/N3nrr13CchHGEFvoLm6a5F
- iPhone widget (11 Nov): https://claude.ai/artifact/Kp4svhoJP5hqE9mXeGHEMh
- Screens v2 (25 Oct): https://claude.ai/artifact/Ua2iBcWmGYxFa8ChuCnCeZ
- Hero explorations (16 Oct): https://claude.ai/artifact/8ZRH2HFQuU8PrXeDQLZSYE
- Screen-by-screen review (13 Oct): https://claude.ai/artifact/DuWEWL9kbo5mUHgNLoMSJ3
- Hi 8ctane, the first page (12 Oct): https://claude.ai/artifact/V37js6Q4y7Y8Vqkk2aaJiM
- Older full designs are in the repo: `design/2.6`, `design/2.7`, `dev-packs/2.4`, `dev-packs/2.5`.

**Plans, audits and reviews**
- Tonight's release, riders who commit, the launch push (9 Dec): https://claude.ai/artifact/85e85jzdUHcy28ZZ529uK7
- Launch review: flow, features, matching (7 Dec): https://claude.ai/artifact/MHKFJWs8bJaLnsUNNhPjeD
- Weekly rhythm: Build, Partners, Community (3 Dec): https://claude.ai/artifact/5fCeavcPjbrq3v5ZtfukDw
- Business model and the next 10 weeks (3 Dec): https://claude.ai/artifact/7WvA33Yg1MXqeNi2cMvhEf
- Money, retention and the 5-second landing (30 Nov): https://claude.ai/artifact/HdnFLF9EfRdq137dKe48tj
- Masterfile (26 Nov): https://claude.ai/artifact/4jwh2fTwrQnutoD1QTxVCP
- Card-first plan (26 Nov): https://claude.ai/artifact/XXYjgyNFcwGymWg3Hi4AjD
- Adventure Deck: more with less (26 Nov): https://claude.ai/artifact/LG54eW2XYQrjbAJ5K2nLo8
- Audit 3: faster, one step ahead, sport cards back (25 Nov): https://claude.ai/artifact/LLhTEiz4MNjXu3N8mPSFCg
- PR #45 fix plan (25 Nov): https://claude.ai/artifact/VsVVe798DvCQooGSVX6KFc
- Readiness audit and P0 plan (24 Nov): https://claude.ai/artifact/H6auB38oph1fUpWmZSZoGV
- Flow audit 2 (18 Nov): https://claude.ai/artifact/5QsBFQDrtfqBsRiFbVUJHk
- UX and conversion audit (15 Nov): https://claude.ai/artifact/H1UuL1GyZnmbdfjLgTvHbV
- Real numbers and pricing (9 Nov, private): https://claude.ai/artifact/Lv4QDETkqhDPJXpyRNBSYF
- Website blueprint (9 Nov): https://claude.ai/artifact/JgSjM641Fth11DsjoYhJRx
- The next 30 days (9 Nov): https://claude.ai/artifact/RYhTTuBaA8i6ykuQ1QJvmp
- 2.8 Barcelona pilot (8 Nov): https://claude.ai/artifact/8yhDqhBj7nyyuU7FrRMJ4M
- 2.7.3 flow review and the YC marketplace case (3 Nov): https://claude.ai/artifact/VN8WCCs6xc7bDWg2sVir8z
- v1 flow review (2 Nov): https://claude.ai/artifact/KcNxwxnx96oazy2HDfd7Sf
- Master plan: kite first (29 Oct): https://claude.ai/artifact/2mLZtSMk295bkj2a3nFnR7
- Audit, launch and funding plan (29 Oct): https://claude.ai/artifact/2BW8cVGa6wHSedo8ZANnF7
- Deploy day checklist (29 Oct): https://claude.ai/artifact/M6V8QKANaRkPGf3kATocYJ
- 2.0 developer deploy pack (20 Oct): https://claude.ai/artifact/2x6vpjxd9y3ZDvcqs8HfxG
- Game plan, Oct 15 – Nov 15: https://claude.ai/artifact/XUzEFVojB1pFwk3Z9o1hFR

**Partners, funding and content**
- Investor deck (29 Nov): https://claude.ai/artifact/9fAqCa4Su8x3tvXHeSuDZu
- Blinkoo meeting deck and prep (29 Nov):
  - Deck: https://claude.ai/artifact/9zmFaFog2vUHirzPNj3QJ8
  - Prep: https://claude.ai/artifact/TpxGTpM9UrA4etHa8Qp3uL
- KTS × Hi8ctane founding partner proposal (16 Nov): https://claude.ai/artifact/6qfT3edAMgPhiAUiQi7bP4
- First push: partners, communities, Instagram (16 Nov): https://claude.ai/artifact/CmMW3U9QJko7o9pZMTQSFD
- YC application (9 Nov), and YC W27 answers (3 Nov):
  - Application: https://claude.ai/artifact/UyeXAQKETywGacyhksyQFT
  - W27 answers: https://claude.ai/artifact/WwawixhCswfMSh4Rua3D7T
- WBSO 2027 draft (9 Nov): https://claude.ai/artifact/5teGgEYzzDNmPFj1Yi9Hvz
- Bike shop proposal, ES (9 Nov): https://claude.ai/artifact/MogUjeTTWAYDUHjnkz4nKP
- MX Martorelles proposal, ES (9 Nov): https://claude.ai/artifact/1RQe8686g7CCGrxVw6TU7M
- Partner programme decks:
  - NL: https://claude.ai/artifact/16he9xkNkLoQLUFQXHa1B2
  - ES: https://claude.ai/artifact/1uqftJkqrXc4sktTHu3nxh
  - EN: https://claude.ai/artifact/T31D4PEX35q1bfRE1s9wA5
- Partner agreement, EN/ES/NL: https://claude.ai/artifact/DHyH2Mm4dKZe3fkZnuWgez
- Partner proposal: rentals, schools, tracks, cable parks: https://claude.ai/artifact/9d3UyKNSoATqPQzG1RpqVy
- Hi8 TV sport briefs, scripts and shot lists (8 Nov): https://claude.ai/artifact/WvUmBBXJ5xgqmztLmTsDS2

## Decisions that still hold

- Changes ship as separate PRs. Francisco tests in his own browser first, then merges with "merge PR N".
- Forecast warnings are advice only: riders can still join.
- A rider who doesn't reconfirm after a session moves loses the seat, with a warning.
- "Looking now" counts are public.
- The button that opens navigation is called GOOGLE MAPS.
- The app should do the organising, "one step ahead of the rider", with less time on screens and more time riding.
- Spot chat channels are a signature feature: riders on the beach correct the forecast.
- Hi8 TV is a blog with a featured video every week or month. Only videos Francisco made or has permission to show.
- The selfie-to-cartoon feature stays.
