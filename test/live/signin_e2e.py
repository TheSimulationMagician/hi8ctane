# TEST ONLY. 2.48: signing in with a 6-digit code from your email, on the screen you're on. SIGN IN on a new phone; a known
# email in every form (join, start, alerts, I'm up, a crew link, the RSVP) asks for the code and then finishes by itself;
# wrong codes, a second code, an email that can't be sent, a page that reloads while you're in the Mail app, a rider who is
# already in the crew, a phone signed out by signing in elsewhere.
import json, os, subprocess, urllib.request, urllib.error
from playwright.sync_api import sync_playwright

BASE = os.environ.get('HI8_BASE', 'http://localhost:8801')
SHOTS = os.environ.get('SHOTS')
PSQL = ['psql', '-h', '127.0.0.1', '-p', '5440', '-U', 'postgres', '-d', 'hi8', '-qAt', '-v', 'ON_ERROR_STOP=1']
ok = 0
def sql(q):
    r = subprocess.run(PSQL + ['-c', q], capture_output=True, text=True)
    if r.returncode: raise SystemExit('SQL failed: ' + r.stderr)
    return r.stdout.strip()
def check(cond, what):
    global ok
    if not cond: raise SystemExit('FAIL: ' + what)
    ok += 1; print('  ok ·', what)
ipn = [0]
def rpc(fn, body):
    ipn[0] += 1
    req = urllib.request.Request(f'{BASE}/rest/v1/rpc/{fn}', data=json.dumps(body).encode(), method='POST', headers={'apikey': 'sb_publishable_test', 'content-type': 'application/json', 'x-test-ip': f'10.77.0.{ipn[0]}'})
    try:
        with urllib.request.urlopen(req) as r: return json.loads(r.read() or b'null')
    except urllib.error.HTTPError as e: return {'error': e.code, **json.loads(e.read() or b'{}')}
def auth(mode='ok', forget=False):
    urllib.request.urlopen(urllib.request.Request(BASE + '/__auth', data=json.dumps({'mode': mode, 'forget': forget}).encode(), method='PUT')).read()
def log(): return json.loads(urllib.request.urlopen(BASE + '/__auth').read())
def code_for(email): return [a['code'] for a in log() if a.get('code') and email in a['body']][-1]

sql("truncate public.signups, public.rider_keys, public.rate_hits, public.crews, public.crew_members, public.outbox, public.ride_asks, public.wind_alerts, public.night_rsvps cascade; delete from auth.users;")
sql("insert into public.app_settings (key, value, public) values ('strict_keys', 'true', false) on conflict (key) do update set value = 'true'")
auth('ok', True)
K = {n: rpc('hi8_join', {'p_email': n + '@example.com', 'p_city': 'amsterdam'})['key'] for n in ('ana', 'bo', 'cy', 'di', 'eve', 'fay', 'gus', 'hal')}
sql("update signups set first_name = initcap(split_part(email, '@', 1)) where email like '%@example.com' and email <> 'hal@example.com'")
def crew(off, host):
    cid = sql(f"insert into crews (city, sport, spot, day, start_time, end_time, levels, max_riders, meet_hub, meet_time, host_email) values ('amsterdam','kite','ijmuiden', hi8_today('amsterdam') + {off}, '13:00','16:00','regular',6,'cs','11:30','{host}@example.com') returning id")
    sql(f"insert into crew_members (crew_id, email, level, getting, seats) values ('{cid}', '{host}@example.com', 'regular', 'drive', 3)")
    return sql(f"select code from crews where id = '{cid}'")
CODE = crew(2, 'bo'); CODE2 = crew(3, 'bo')
inn = lambda email, code=None: sql(f"select m.getting || ':' || m.seats from crew_members m join crews c on c.id = m.crew_id where m.email = '{email}@example.com' and c.code = '{code or CODE}'")

with sync_playwright() as p:
    b = p.chromium.launch(); errs = []; n = [0]
    def phone(path='/', key=None):
        n[0] += 1
        c = b.new_context(**p.devices['iPhone 13'], timezone_id='Europe/Amsterdam', extra_http_headers={'x-test-ip': f'10.78.0.{n[0]}'})
        if key: c.add_init_script("if (!localStorage.getItem('hi8.me') && !localStorage.getItem('hi8.outed')) localStorage.setItem('hi8.me', JSON.stringify({key: '%s'}))" % key)
        pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(BASE + path); pg.wait_for_timeout(1500); return pg
    T = lambda pg: pg.locator('#sheet').inner_text().upper()
    signed = lambda pg: pg.evaluate("!!(JSON.parse(localStorage.getItem('hi8.me') || '{}').key)")
    def shot(pg, name):
        if SHOTS: pg.screenshot(path=f'{SHOTS}/{name}.png')
    def join_form(pg, email, how='seat', name='Someone'):
        pg.locator('.sh-foot [data-act=jfopen], .sh-foot [data-act=quickjoin]').first.click(); pg.wait_for_selector('#jfEmail')
        pg.fill('#jfEmail', email); pg.fill('#jfName', name); pg.locator(f'[data-act=jfget][data-v={how}]').click()

    print('SIGN IN on a new phone')
    A = phone(); check('SIGN IN' in A.locator('#plate').inner_text().upper(), 'a new phone says SIGN IN at the top')
    A.locator('#plate').click(); A.wait_for_selector('#siEmail'); shot(A, 'signin-1-email')
    A.fill('#siEmail', 'nope'); A.locator('text=EMAIL ME A CODE').click(); check("DOESN'T LOOK RIGHT" in T(A), 'a typo in the email is caught before anything is sent')
    A.fill('#siEmail', ' Ana@Example.com '); A.locator('text=EMAIL ME A CODE').click(); A.wait_for_selector('#siCode'); A.wait_for_timeout(500); shot(A, 'signin-2-code')
    check('ANA@EXAMPLE.COM' in T(A) and not signed(A), 'the code screen says where the code went; not signed in yet')
    check(A.locator('#siCode').get_attribute('autocomplete') == 'one-time-code' and A.locator('#siCode').get_attribute('inputmode') == 'numeric', 'the phone can fill the code in, and shows the number keys')
    check('NEW CODE IN' in A.locator('#siAgain').inner_text() and A.locator('#siAgain').is_disabled(), 'another code can be asked for after a minute, and it counts down')
    right = code_for('ana@example.com'); wrong = '111111' if right != '111111' else '222222'
    A.locator('#siCode').press_sequentially(wrong); A.wait_for_selector('.code6 .err'); shot(A, 'signin-3-wrong')
    check("ISN'T RIGHT" in T(A) and not signed(A), 'a wrong code: says so, still not signed in')
    A.locator('#siCode').press_sequentially(right[:3] + ' ' + right[3:]); A.wait_for_function("!!(JSON.parse(localStorage.getItem('hi8.me') || '{}').key)"); A.wait_for_timeout(1500); shot(A, 'signin-4-in')
    check(signed(A) and A.locator('#siCode').count() == 0 and '#' in A.locator('#plate').inner_text(), 'the right code (typed over the wrong one, with a space): signed in on the last digit, her plate is back')
    check(sql("select count(*) from signups where email = 'ana@example.com'") == '1' and sql("select email_verified_at is not null from signups where email = 'ana@example.com'") == 't', '...the same rider, not a second one, and the email counts as checked')
    check(A.evaluate("localStorage.getItem('hi8.signin')") is None, '...nothing about the code stays in the browser')

    print('a phone signed out by signing in elsewhere')
    O = phone('/#me', K['ana']); O.wait_for_timeout(800); O.goto(BASE + '/#me'); O.reload(); O.wait_for_timeout(1500); shot(O, 'signin-5-outed')
    check('SIGNED OUT ON THIS PHONE' in T(O) and O.locator('#siEmail').count() == 1, "Ana's old phone (it only ever typed her email) says why it's signed out, with SIGN IN right there")

    print('joining from a link with an email we know')
    B = phone('/?c=' + CODE); join_form(B, 'cy@example.com'); B.wait_for_selector('#siCode'); B.wait_for_timeout(500); shot(B, 'join-code')
    check('SIGN IN AND JOIN' in T(B) and inn('cy') == '', 'asks for the code on the same screen; not in the crew yet')
    B.locator('#siCode').press_sequentially(code_for('cy@example.com')); B.wait_for_timeout(3500); shot(B, 'join-done')
    check(signed(B) and inn('cy') == 'seat:0' and B.locator('#sheet .pass').count() >= 1, 'the code finishes the join: Cy has the seat, and sees the pass')
    check(sql("select first_name from signups where email = 'cy@example.com'") == 'Cy', "...and the name typed over it doesn't replace the name Cy already had")

    print('the page reloads while you get the code (iPhone does this)')
    R = phone('/?c=' + CODE); join_form(R, 'di@example.com', 'own'); R.wait_for_selector('#siCode'); R.wait_for_timeout(500)
    R.reload(); R.wait_for_timeout(2500)
    check(R.locator('#siCode').count() == 1 and 'DI@EXAMPLE.COM' in T(R), 'back on the page: the code screen is still there')
    R.locator('#siCode').press_sequentially(code_for('di@example.com')); R.wait_for_timeout(3500)
    check(inn('di') == 'own:0', '...and the code still finishes the join, the way they chose')

    print('already in the crew')
    sql(f"insert into crew_members (crew_id, email, level, getting, seats) select id, 'eve@example.com', 'ripper', 'drive', 2 from crews where code = '{CODE}'")
    E = phone('/?c=' + CODE); join_form(E, 'eve@example.com', 'seat'); E.wait_for_selector('#siCode'); E.wait_for_timeout(300); E.locator('#siCode').press_sequentially(code_for('eve@example.com')); E.wait_for_timeout(3000)
    check(inn('eve') == 'drive:2' and signed(E), "Eve was already driving two riders: signing in again doesn't turn her into a passenger")

    print('starting a crew with an email we know')
    F = phone('/?spot=ijmuiden&sport=kite#start'); F.wait_for_selector('#sfEmail'); F.fill('#sfEmail', 'fay@example.com'); F.fill('#sfName', 'Fay'); F.fill('#sfNote', 'Bring a 9'); F.wait_for_timeout(1000)
    F.locator('[data-act=sfwin]').nth(2).click(); F.wait_for_timeout(300)
    spot = F.locator('[data-act=sfspot][aria-pressed=true]').first.get_attribute('data-spot'); day = F.locator('[data-act=sfwin][aria-pressed=true]').get_attribute('data-date')
    F.locator('.sh-foot [data-act=sfpost]').first.click(); F.wait_for_selector('#siCode'); F.wait_for_timeout(400); shot(F, 'start-code')
    F.reload(); F.wait_for_timeout(2500); F.locator('#siCode').press_sequentially(code_for('fay@example.com')); F.wait_for_timeout(4000); shot(F, 'start-done')
    r = sql("select spot || '|' || coalesce(note, '') || '|' || day from crews where host_email = 'fay@example.com'")
    check(r == f'{spot}|Bring a 9|{day}' and 'YOUR CREW IS UP' in T(F), 'even after a reload, the crew goes up with the spot, the day and the note: ' + r)

    print("alerts, I'm up, and a rider without a name")
    G = phone('/#alerts/kite'); G.wait_for_selector('#alEmail'); G.fill('#alEmail', 'gus@example.com'); G.locator('[data-act=alsave]').click(); G.wait_for_selector('#siCode'); G.wait_for_timeout(300); G.locator('#siCode').press_sequentially(code_for('gus@example.com')); G.wait_for_timeout(3000)
    check(sql("select count(*) from wind_alerts where email = 'gus@example.com'") == '1' and 'SAVED' in T(G), 'an alert set with a known email is saved after the code')
    auth('ok', True); L = phone('/#looking'); L.wait_for_selector('#lkEmail'); L.fill('#lkEmail', 'gus@example.com'); L.locator('text="THIS WEEKEND" >> visible=true').last.click(); L.locator('.sh-foot [data-act=lksave]').click(); L.wait_for_selector('#siCode'); L.wait_for_timeout(300); L.locator('#siCode').press_sequentially(code_for('gus@example.com')); L.wait_for_timeout(3000)
    check(int(sql("select count(*) from ride_asks where email = 'gus@example.com'")) >= 1, "I'm up for a ride: on the list after the code")
    H = phone('/?c=' + CODE2); join_form(H, 'hal@example.com', 'own', 'Hal'); H.wait_for_selector('#siCode'); H.wait_for_timeout(300); H.locator('#siCode').press_sequentially(code_for('hal@example.com')); H.wait_for_timeout(3000)
    check(inn('hal', CODE2) == 'own:0' and sql("select first_name from signups where email = 'hal@example.com'") == 'Hal', 'a rider who never gave a name gets the one they just typed')

    print('when the email does not go out')
    auth('refused', True); X = phone('/#me'); X.fill('#siEmail', 'bo@example.com'); X.locator('text=EMAIL ME A CODE').click(); X.wait_for_timeout(1200); shot(X, 'signin-6-noemail')
    check("DIDN'T GO OUT" in T(X) and 'HI@HI8CTANE.COM' in T(X) and X.locator('#pairCode').count() == 1, 'says so honestly, with a way to write to us and the code from another phone')
    check(int(sql("select count(*) from client_errors where message like 'sign-in email failed: email_address_not_authorized%'")) >= 1, '...and we hear about it (no email address in the report)')
    auth('ok'); X.locator('.sh-foot [data-act=sicagain]').click(); X.wait_for_selector('#siCode'); check(True, 'TRY AGAIN works once email works')
    auth('busy', True); Y = phone('/#me'); Y.fill('#siEmail', 'bo@example.com'); Y.locator('text=EMAIL ME A CODE').click(); Y.wait_for_timeout(1200); check('FEW MINUTES' in T(Y), 'too many emails at once: asks to try in a few minutes'); auth('ok')

    print('leaving and coming back')
    Z = phone('/#me'); Z.fill('#siEmail', 'bo@example.com'); Z.locator('text=EMAIL ME A CODE').click(); Z.wait_for_selector('#siCode'); Z.wait_for_timeout(500); c0 = code_for('bo@example.com')
    Z.locator('.sh-top .x').click(); Z.wait_for_timeout(300); Z.locator('#plate').click(); Z.wait_for_selector('#siEmail')
    check(Z.input_value('#siEmail') == 'bo@example.com', 'closed it and opened SIGN IN again: the email is still filled in')
    Z.locator('text=EMAIL ME A CODE').click(); Z.wait_for_selector('#siCode'); Z.wait_for_timeout(500); check('LESS THAN A MINUTE AGO' in T(Z), 'asking twice in a minute: points at the code that already went out')
    Z.locator('text=USE ANOTHER EMAIL').click(); Z.wait_for_selector('#siEmail'); Z.fill('#siEmail', 'bo@example.com'); Z.locator('text=I already have a code').click(); Z.wait_for_selector('#siCode'); Z.locator('#siCode').press_sequentially(c0); Z.wait_for_timeout(2500)
    check(signed(Z), 'I ALREADY HAVE A CODE: the first code signs in, no second email')

    print('the Founding Night RSVP')
    auth('ok', True); sql("delete from night_rsvps")
    N = phone('/B27-Night.dc.html'); N.wait_for_timeout(1200)
    N.locator("text=Every session is my own call").first.click(); N.wait_for_timeout(300); N.fill('#nem', 'bo@example.com'); N.locator("text=/^I'M GOING/").first.click()
    N.wait_for_selector('#siCode', timeout=10000); check(sql("select count(*) from night_rsvps") == '0', 'an RSVP with an email we know: the code first (it used to say you\'re going and save nothing)')
    N.wait_for_timeout(400); N.locator('#siCode').press_sequentially(code_for('bo@example.com')); N.wait_for_url('**/B27-Night*', timeout=10000); N.wait_for_timeout(4000); shot(N, 'night-done')
    check(sql("select count(*) from night_rsvps where email = 'bo@example.com'") == '1', '...then back on the page, and the RSVP is really saved')
    print('the older join page')
    auth('ok', True); J = phone('/B27-Join.dc.html'); J.wait_for_timeout(600); J.locator('input[type=email]').first.fill('cy@example.com'); J.locator('input[type=email]').first.press('Enter')
    J.wait_for_selector('#siCode', timeout=10000); J.wait_for_timeout(300); J.locator('#siCode').press_sequentially(code_for('cy@example.com')); J.wait_for_url('**/B27-Onboard*', timeout=10000); J.wait_for_timeout(500)
    check(signed(J), 'a known email there: the code screen, then on to where it was going')
    check(not errs, 'no script errors on any screen: ' + ' | '.join(errs)[:300])
    b.close()
print(f'{ok} checks passed')
