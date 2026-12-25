# TEST ONLY. 2.50 in a browser: the first lesson page and requests; a start link with a day and hours; the first screen
# names one ride everywhere; "I'm up" answers with a crew that fits; no I'M IN for a crew you're in; readable labels; long
# spot names; the globe and the live map don't hold up the first screen.
import json, os, re, subprocess, urllib.request, urllib.error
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
    req = urllib.request.Request(f'{BASE}/rest/v1/rpc/{fn}', data=json.dumps(body).encode(), method='POST', headers={'apikey': 'sb_publishable_test', 'content-type': 'application/json', 'x-test-ip': f'10.87.0.{ipn[0]}'})
    try:
        with urllib.request.urlopen(req) as r: return json.loads(r.read() or b'null')
    except urllib.error.HTTPError as e: return {'error': e.code, **json.loads(e.read() or b'{}')}

sql("truncate public.signups, public.rider_keys, public.rate_hits, public.crews, public.crew_members, public.outbox, public.ride_asks, public.wind_alerts, public.plan_leads cascade; delete from auth.users;")
sql("update public.plans set active = true where slug like 'first-lesson-%'")
K = {n: rpc('hi8_join', {'p_email': n + '@example.com', 'p_city': 'amsterdam'})['key'] for n in ('ana', 'bo', 'cy', 'di')}
sql("update signups set first_name = initcap(split_part(email, '@', 1)) where email like '%@example.com'")
day = lambda n: sql(f"select hi8_today('amsterdam') + {n}")

with sync_playwright() as p:
    b = p.chromium.launch(); errs = []; n = [0]
    def phone(path='/', key=None, wait=2600, **st):
        n[0] += 1
        c = b.new_context(**p.devices['iPhone 13'], timezone_id='Europe/Amsterdam', extra_http_headers={'x-test-ip': f'10.88.0.{n[0]}'})
        if key: st['me'] = json.dumps({'key': key})
        if st: c.add_init_script(';'.join("if(localStorage.getItem('hi8.%s')==null)localStorage.setItem('hi8.%s',%s)" % (k.replace('__', '.'), k.replace('__', '.'), json.dumps(v)) for k, v in st.items()))
        pg = c.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(BASE + path); pg.wait_for_timeout(wait); return pg
    T = lambda pg, s='#sheet': pg.locator(s).first.inner_text().upper().replace('\n', ' ') if pg.locator(s).count() else ''
    def shot(pg, name):
        if SHOTS: pg.screenshot(path=f'{SHOTS}/{name}.png')
    def ride(t):  # the spot and the hours in a piece of text
        spots = sql("select string_agg(upper(name), '|') from spots where 'kite' = any(sports)")
        s = re.search('(' + spots + ')', t); return s.group(1) if s else None

    print('one ride on the first screen')
    A = phone(); strip, card, dock = T(A, '#wiToday'), T(A, '.homerail .ad'), T(A, '#dockGo')
    check(ride(strip) and ride(strip) == ride(card) == ride(dock), f'the strip, the first card and the button name the same spot: {ride(strip)}')
    d0 = 'TODAY' if 'TODAY' in dock else None
    check((d0 is None) == ('TODAY' not in strip) == ('TODAY' not in card), '...on the same day')
    check(A.locator('.wsx').inner_text().upper().count('START A CREW') == 0 and 'YOUR FIRST LESSON' in T(A, '.wsx'), 'the second START A CREW made room for YOUR FIRST LESSON')
    fs = A.evaluate("parseFloat(getComputedStyle(document.querySelector('#dockGo small')).fontSize)"); fit = A.evaluate("(()=>{const e=document.querySelector('#dockGo small');return e.scrollWidth<=e.clientWidth+1})()")
    check(fs >= 10 and fit, f'the day and spot on the big button: {fs}px (was 8), not cut off')

    dk = b.new_context(viewport={'width': 1440, 'height': 900}, timezone_id='Europe/Amsterdam').new_page(); dk.on('pageerror', lambda e: errs.append(str(e))); dk.goto(BASE + '/'); dk.wait_for_timeout(3200); g = T(dk, '#wiToc .toc'); dk.locator('#wiToc .toc').first.click(); dk.wait_for_timeout(1200); w = T(dk, '#wiCard'); shot(dk, 'desk')
    check(ride(g) == ride(strip) and ride(w) == ride(strip) and 'BEST ' in w, f'on a computer the globe starts with that spot too: {w[:120]}')

    print('the page opens before the globe and the map')
    check(A.evaluate("!!document.querySelector('#wiGlobe svg')") and A.evaluate("!document.querySelector('#map')._map"), 'the globe is there a moment later; the live map is not drawn on RIDE')
    A.locator('.pgbar [data-p=spots]').click(); A.wait_for_timeout(1500)
    check(A.evaluate("!!document.querySelector('#map')._map && !!document.querySelector('#map canvas')") and A.locator('#hours button').count() > 5, 'SPOTS: the live map is there, with its hours')
    A.locator('.pgbar [data-p=trips]').click(); A.wait_for_timeout(700); check('YOUR FIRST LESSON' in T(A, '#wiLesson'), 'TRIPS starts with the first lesson'); shot(A, 'trips')

    print('a start link with a day and hours (the iPhone widget)')
    D3 = day(3); W = phone(f'/?city=amsterdam&spot=ijmuiden&sport=kite&d={D3}&f=11&t=14#start'); t = T(W); shot(W, 'link')
    check('IJMUIDEN' in t and '11–14' in t and 'POST IT' in t, 'opens that spot, that day, 11 to 14, ready to post')
    con = W.evaluate("""()=>{const L=c=>{const v=c.match(/[\\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]};const bg=L(getComputedStyle(document.querySelector('.qsum')).backgroundColor);return [...document.querySelectorAll('.qlines span,.qlines small')].map(e=>(L(getComputedStyle(e).color)+.05)/(bg+.05))}""")
    check(len(con) >= 2 and min(con) > 4.5, f'the labels on the dark card can be read: contrast {min(con):.1f} (was 2.0, 4.5 is the minimum)')
    W.fill('#sfEmail', 'wim@example.com'); W.fill('#sfName', 'Wim'); W.locator('[data-act=sfpost][data-v=drive]').click(); W.wait_for_timeout(2500)
    check(sql("select spot || ' ' || day || ' ' || start_time from crews where host_email = 'wim@example.com'") == f'ijmuiden {D3} 11:00:00', '...and that is the crew that goes up')
    O = phone('/?spot=ijmuiden&sport=kite&d=2020-01-01&f=11&t=14#start'); check('START A CREW' in T(O) and '11–14' not in T(O), 'a day in the past is ignored: the normal start')

    print("I'm up for a ride, with a crew already there")
    sql("delete from crew_members; delete from crews")   # a crew on a day the forecast is for (the link above was a day against it)
    cid = sql("insert into crews (city, sport, spot, day, start_time, end_time, levels, max_riders, meet_hub, meet_time, host_email) values ('amsterdam','kite','muiderberg', hi8_today('amsterdam') + 2, '08:00','12:00','regular',8,'hlm','06:50','bo@example.com') returning id")
    sql(f"insert into crew_members (crew_id, email, level, getting, seats) values ('{cid}', 'bo@example.com', 'regular', 'drive', 3)"); code = sql(f"select code from crews where id = '{cid}'")
    U = phone('/#looking', K['ana'], lv__kite='"regular"'); U.locator('text="ANY DAY THIS WEEK"').click(); U.locator('.sh-foot [data-act=lksave]').click(); U.wait_for_timeout(1500); t = T(U); shot(U, 'up-crew')
    good = 'ALREADY GOING' in t and 'MUIDERBERG' in t
    check(good and "YOU'RE ON THE LIST FOR THIS WEEK" in t and U.locator('.sh-foot [data-act=going]').get_attribute('data-code') == code, 'shows the crew that fits, with I\'M IN, and still puts you on the list')
    U.locator('.sh-foot [data-act=going]').click(); U.wait_for_timeout(2500); check('ANYWAY' in T(U) or "I'M IN" in T(U) or 'GETTING THERE' in T(U), '...one tap opens the join')
    sql("delete from crew_members; delete from crews; delete from ride_asks"); 
    for k in ('bo', 'cy'): rpc('hi8_ask', {'p_key': K[k], 'p_city': 'amsterdam', 'p_sport': 'kite', 'p_days': [day(i) for i in range(0, 7)], 'p_seat': False, 'p_hub': None, 'p_level': 'regular'})
    V = phone('/#looking', K['di'], lv__kite='"regular"'); V.locator('text="ANY DAY THIS WEEK"').click(); V.locator('.sh-foot [data-act=lksave]').click(); V.wait_for_timeout(1500); t = T(V); shot(V, 'up-start')
    check('3 OF YOU WANT' in t and 'START IT' in T(V, '.sh-foot'), 'no crew yet but two others want the same day: says so and offers to start it')
    sql('delete from ride_asks'); X = phone('/#looking', K['di'], lv__kite='"regular"'); X.locator('text="ANY DAY THIS WEEK"').click(); X.locator('.sh-foot [data-act=lksave]').click(); X.wait_for_timeout(1500)
    check("YOU'RE ON THE LIST" in T(X) and 'DONE' in T(X, '.sh-foot'), 'nobody else yet: on the list, done')

    print('a rider who is already in')
    cid = sql(f"insert into crews (city, sport, spot, day, start_time, end_time, levels, max_riders, meet_hub, meet_time, host_email) values ('amsterdam','kite','muiderberg', hi8_today('amsterdam') + 2, '08:00','12:00','regular',8,'hlm','06:50','bo@example.com') returning id")
    sql(f"insert into crew_members (crew_id, email, level, getting, seats) values ('{cid}', 'bo@example.com', 'regular', 'drive', 3)"); mc = sql(f"select code from crews where id = '{cid}'")
    rpc('hi8_join_crew', {'p_key': K['ana'], 'p_code': mc, 'p_level': 'regular', 'p_getting': 'seat', 'p_seats': 0})
    I = phone('/', K['ana'], 3500, lv__kite='"regular"'); shot(I, 'in'); hero, strip, dock = T(I, '#wiCta'), T(I, '#wiToday'), T(I, '#dockGo')
    check('OPEN MY CREW' in dock and I.locator('#next .pass').count() == 1, 'the pass is on top and the button opens the crew: ' + dock)
    check(I.locator('#wiCta').get_attribute('data-code') != mc and "I'M IN · MUIDERBERG" not in hero and 'MUIDERBERG' not in strip, "no I'M IN for the crew you're in: " + hero)
    check(I.locator('.wwhy').is_hidden() and 'DAYS OUT' in T(I, '.wsx'), "signed in: the eight reasons to join are gone, and an independent rider gets DAYS OUT instead of the lesson")
    I.goto(BASE + '/?c=' + mc); I.wait_for_timeout(2500); shot(I, 'pass')
    br = I.evaluate("""()=>[...document.querySelectorAll('#sheet .pass-route b')].map(e=>{const r=document.createRange();const t=e.firstChild;let y=null,broke=false;for(const w of e.textContent.matchAll(/\\S+/g)){r.setStart(t,w.index);r.setEnd(t,w.index+w[0].length);if(r.getClientRects().length>1)broke=true}return [e.textContent,broke,e.scrollWidth<=e.clientWidth+1]})""")
    check(br and not any(x[1] for x in br) and all(x[2] for x in br), f'the names on the pass stay in one piece: {br}')

    print('the first lesson')
    L = phone('/#lesson'); t = T(L); shot(L, 'lesson')
    check('GOOD DAYS TO LEARN' in t and 'KITEZONE' in t and 'AREN\'T OUR PARTNERS' in t and L.locator('.lsc').count() == 4, 'days, schools with their own prices, and that they are not partners')
    mins = [int(x) for x in re.findall(r'(\d+) MIN DRIVE', t)]; check(mins == sorted(mins), f'nearest school first: {mins}')
    check(L.evaluate("[...document.querySelectorAll('.lsc')].every(a=>a.href.startsWith('https://')&&a.rel.includes('noopener')&&a.target==='_blank')"), 'links open the school\'s own site')
    L.locator('.sh-foot [data-act=lsgo]').click(); check('PICK ONE OR MORE MONTHS' in T(L), 'asks for a month first')
    L.locator('text="MARCH"').click(); L.locator('text="APRIL"').click(); L.locator('[data-act=lspeople][data-d="1"]').click(); L.fill('#lsKg', '72'); L.fill('#lsEmail', 'nova@example.com'); L.locator('.sh-foot [data-act=lsgo]').click(); L.wait_for_timeout(1500); shot(L, 'lesson-sent')
    r = sql("select plan || ' | ' || people || ' | ' || note from plan_leads where email = 'nova@example.com'")
    check(r.startswith('first-lesson-amsterdam | 2 | First lesson · when: March or April · 72 kg') and "YOU'RE ON THE LIST" in T(L) and 'MARCH OR APRIL' in T(L), 'the request is saved: ' + r)
    check(int(sql("select count(*) from outbox where kind = 'plan_lead' and body like '%nova@example.com%March or April%'")) == 1, '...and the team gets an email with the month, the group and the weight')
    M = phone('/#lesson', lv__kite='"rookie"'); M.locator('text="MAY"').click(); M.fill('#lsEmail', 'ana@example.com'); M.locator('.sh-foot [data-act=lsgo]').click(); M.wait_for_timeout(1500)
    check(sql("select count(*) from plan_leads where email = 'ana@example.com'") == '1' and '1 OTHER RIDER' in T(M), 'an email we already know works too, and hears that someone else wants to learn')
    check('FIRST LESSON' not in sql("select coalesce(string_agg(title, ','), '') from plans where active and slug not like 'first-lesson-%'").upper() and 'KITE LESSON' not in T(phone('/?p=trips'), '#plans'), 'the lesson is not mixed in with the days out')
    J = phone('/#level', lv__kite='"rookie"'); J.locator('.lshint [data-act=lesson]').click(); J.wait_for_timeout(600); check('YOUR FIRST LESSON' in T(J), 'YOUR LEVEL · LEARNING leads here (it used to open the page where schools sign up)')
    sql("update plans set active = false where slug like 'first-lesson-%'"); Z = phone('/#lesson'); href = Z.locator('.sh-foot a.big').get_attribute('href'); check(href.startswith('mailto:hello@hi8ctane.com') and Z.locator('.lsc').count() == 4, 'before the database part has run: the page works and the button writes us an email')
    sql("update plans set active = true where slug like 'first-lesson-%'")
    Q = phone('/?city=barcelona#lesson'); check("HAVEN'T CHECKED THE SCHOOLS HERE" in T(Q) and Q.locator('.lsc').count() == 0, 'Barcelona: no school listed until one is checked')

    print('the partner page')
    S = phone('/schools/', wait=800); t = S.locator('body').inner_text().upper()
    check('FROM JANUARY 2027' not in t and 'FROM MARCH 2027' in t, 'no promise of a portal in January')
    check(not errs, 'no script errors: ' + ' | '.join(errs)[:300])
    b.close()
print(f'{ok} checks passed')
