# TEST ONLY. Empty spots: a good window with no crew yet says "I'M IN IF IT GOES" (one tap, open to new crews), the
# count shows on the card for everyone, and a starter's crew reaches those riders first. Plus 0032 on the site: a
# code to sign in on another phone or the home-screen app, and "sign out my other phones".
import json, os, subprocess, urllib.request
from playwright.sync_api import sync_playwright

BASE = os.environ.get('HI8_BASE', 'http://localhost:8801')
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
def rpc(fn, body):
    req = urllib.request.Request(f'{BASE}/rest/v1/rpc/{fn}', data=json.dumps(body).encode(), method='POST', headers={'apikey': 'sb_publishable_test', 'content-type': 'application/json', 'x-test-ip': '10.5.5.5'})
    with urllib.request.urlopen(req) as r: return json.loads(r.read() or b'null')

sql("truncate public.signups, public.rider_keys, public.rate_hits, public.crews, public.crew_members, public.ride_asks, public.pair_codes cascade")
K = {n: rpc('hi8_join', {'p_email': n + '@example.com', 'p_city': 'amsterdam'})['key'] for n in ('ana', 'bo')}

with sync_playwright() as p:
    b = p.chromium.launch(); errs = []
    def phone(key=None, path='/'):
        c = b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Europe/Amsterdam')
        pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE + '/'); pg.wait_for_timeout(200)
        if key: pg.evaluate("k => localStorage.setItem('hi8.me', JSON.stringify({key: k}))", key)
        pg.goto(BASE + path); pg.wait_for_timeout(2500)
        return pg

    print("I'm in if it goes")
    A = phone(K['ana'])
    btn = A.locator('#sessions .ad-if').first
    btn.wait_for(timeout=8000)
    day = btn.get_attribute('data-date'); sport = btn.get_attribute('data-sport')
    check(btn.get_attribute('aria-pressed') == 'false' and "IN IF IT GOES" in btn.inner_text().upper(), f'a good window with no crew: I\'M IN IF IT GOES ({sport}, {day})')
    btn.click(); A.wait_for_timeout(1500)
    check(sql(f"select open_new::text from ride_asks where email = 'ana@example.com' and day = '{day}' and sport = '{sport}'") == 'true', '...one tap: Ana is on the list for that day, open to new crews')
    check(A.locator(f'#sessions .ad-if[data-date="{day}"][aria-pressed=true]').count() >= 1, "...and the card says YOU'RE IN IF IT GOES")
    B = phone(K['bo'])
    card = B.locator(f'#sessions .ad:has(.ad-if[data-date="{day}"])').first
    check('1 RIDER IS IN IF IT GOES' in card.inner_text().upper(), 'Bo sees it on the same card: 1 rider is in if it goes, start it and they hear first')
    A.locator(f'#sessions .ad-if[data-date="{day}"][aria-pressed=true]').first.click(); A.wait_for_timeout(1500)
    check(sql(f"select count(*) from ride_asks where email = 'ana@example.com' and day = '{day}'") == '0', 'tapping it again takes her off the list')
    V = phone()
    V.locator('#sessions .ad-if').first.click(); V.wait_for_timeout(800)
    check('#looking' in V.url and V.locator('[data-act=lksave]').count() == 1, 'not signed in: it opens I\'M UP FOR A RIDE with that day picked (just an email)')

    print('a code for another phone')
    A.goto(BASE + '/#me'); A.wait_for_selector('[data-act=pairmake]', timeout=8000)
    A.locator('[data-act=pairmake]').click(); A.wait_for_selector('.paircode', timeout=8000)
    code = A.inner_text('.paircode').replace('-', '').replace(' ', '').strip()
    check(len(code) == 6, 'ME › MAKE A CODE shows a 6-letter code: ' + code)
    N = phone(None, '/#me'); N.wait_for_selector('#pairCode', timeout=8000)
    N.fill('#pairCode', code[:3].lower() + '-' + code[3:]); N.locator('[data-act=pairclaim]').click(); N.wait_for_timeout(2000)
    nk = N.evaluate("() => (JSON.parse(localStorage.getItem('hi8.me') || '{}')).key")
    check(nk and nk != K['ana'] and sql(f"select email from rider_keys where key = '{nk}'") == 'ana@example.com', 'typed on a new phone: signed in as Ana, no email needed')
    N2 = phone(None, '/#me'); N2.wait_for_selector('#pairCode', timeout=8000)
    N2.fill('#pairCode', code); N2.locator('[data-act=pairclaim]').click(); N2.wait_for_selector('.pair .err', timeout=8000)
    check("DIDN'T WORK" in N2.inner_text('.pair .err').upper(), 'the same code on a third phone: it says it didn\'t work (used once)')

    print('sign out my other phones')
    A.goto(BASE + '/#me'); A.wait_for_selector('[data-act=signoutothers]', timeout=8000)
    A.locator('[data-act=signoutothers]').click(); A.wait_for_timeout(300); A.locator('[data-act=signoutothers]').click(); A.wait_for_timeout(1500)
    check(sql("select count(*) from rider_keys where email = 'ana@example.com'") == '1' and sql(f"select count(*) from rider_keys where key = '{K['ana']}'") == '1', 'two taps: the new phone is signed out, this one stays')
    check(not errs, 'no page errors ' + str(errs[:2]))
    b.close()
print(f'ALL {ok} EMPTY SPOT + SIGN-IN CODE CHECKS PASSED')
