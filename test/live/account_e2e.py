# TEST ONLY. 2.51 in a browser, on the local database (0041): delete my account, block and report a rider in a crew,
# and links made inside the app. HI8_BASE = the site (serve.mjs, live), SHOTS = a folder for pictures.
import os, sys, json, subprocess, urllib.request
from playwright.sync_api import sync_playwright
BASE = os.environ.get('HI8_BASE', 'http://localhost:8801'); SHOTS = os.environ.get('SHOTS'); n = 0; errs = []
def check(ok, what):
    global n
    if not ok: print('FAIL:', what); sys.exit(1)
    n += 1; print('  ok ·', what)
def sql(q): return subprocess.run(['psql', '-h', '127.0.0.1', '-p', '5440', '-U', 'postgres', '-d', 'hi8', '-qAt', '-v', 'ON_ERROR_STOP=1', '-c', q], capture_output=True, text=True, check=True).stdout.strip()
def rpc(fn, a):
    r = urllib.request.Request(BASE + '/rest/v1/rpc/' + fn, json.dumps(a).encode(), {'apikey': 'sb_publishable_test', 'content-type': 'application/json', 'x-test-ip': '10.7.7.7'})
    try:
        with urllib.request.urlopen(r) as x: return x.status, json.loads(x.read() or 'null')
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or 'null')
def must(fn, a):
    s, r = rpc(fn, a); assert s == 200, (fn, s, r); return r
sql("truncate signups, rider_keys, rate_hits, crews, crew_members, crew_messages, outbox, push_queue, push_native, rider_blocks, rider_reports, ride_asks restart identity cascade")
sql("delete from auth.users"); K = {}
for w in ('ana', 'bo', 'cy'):
    K[w] = must('hi8_join', {'p_email': w + '@example.com', 'p_city': 'amsterdam'})['key']
    sql(f"update signups set first_name = '{w.capitalize()}' where email = '{w}@example.com'; insert into auth.users (email) values ('{w}@example.com')")
def crew(code, host, others):
    sql(f"insert into crews (city, sport, spot, day, start_time, end_time, levels, max_riders, host_email, code) values ('amsterdam','kite','wijk-aan-zee', hi8_today('amsterdam') + 2, '13:00','17:00', 'all', 6, '{host}@example.com', '{code}')")
    for w in [host] + others: sql(f"insert into crew_members (crew_id, email, level, getting, seats) select id, '{w}@example.com', 'regular', '{'drive' if w == host else 'own'}', {2 if w == host else 0} from crews where code = '{code}'")
crew('ACC001', 'bo', ['ana', 'cy']); crew('ACC002', 'ana', ['cy'])
must('hi8_send', {'p_key': K['bo'], 'p_code': 'ACC001', 'p_body': 'Bo says something rude'}); must('hi8_send', {'p_key': K['cy'], 'p_code': 'ACC001', 'p_body': 'Cy brings coffee'})
with sync_playwright() as p:
    b = p.chromium.launch()
    def phone(who, path, native=False):
        c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, timezone_id='Europe/Amsterdam'); g = c.new_page(); g.on('pageerror', lambda e: errs.append(str(e)))
        init = "if(!sessionStorage.x){sessionStorage.x=1;" + (f"localStorage.setItem('hi8.me',JSON.stringify({{key:'{K[who]}',email:'{who}@example.com',plate:1}}));" if who else '') + "localStorage.setItem('hi8.first46','\"skip\"')}"
        if native: init += "window.Capacitor={isNativePlatform:function(){return true},getPlatform:function(){return 'android'},Plugins:{}};window.HI8_NATIVE={app:true,platform:'android',pushState:function(){return Promise.resolve('prompt')},pushOn:function(){return Promise.resolve()}};"
        c.add_init_script(init); g.goto(BASE + path); g.wait_for_timeout(2600); return g
    def shot(g, name):
        if SHOTS: g.screenshot(path=f'{SHOTS}/{name}.png')
    print('block and report')
    g = phone('ana', '/?c=ACC001'); T = lambda: g.locator('#sheet, .sheet').first.inner_text()
    check('Bo says something rude' in T() and 'Cy brings coffee' in T(), 'Ana reads the chat')
    check(g.locator('.rpt').count() == 2, 'BLOCK OR REPORT stands with the two other riders, not with herself')
    g.locator('.rpt[data-name=Bo]').click(); g.wait_for_timeout(400); check('BLOCK OR REPORT' in T() and 'BO' in T(), 'it opens a page about Bo'); shot(g, 'block')
    g.locator('[data-act=blwhy][data-v=rude]').click(); g.fill('#blNote', 'Shouted at a beginner'); shot(g, 'report'); g.locator('[data-act=blgo]').click(); g.wait_for_timeout(1800)
    check('Cy brings coffee' in T() and 'something rude' not in T(), "back in the crew: Bo's messages are gone, Cy's stay")
    check(sql("select reporter || '|' || about || '|' || why || '|' || note from rider_reports") == 'ana@example.com|bo@example.com|rude|Shouted at a beginner', 'the report is saved')
    check(sql("select count(*) from outbox where kind = 'rider_report' and to_email = 'hello@hi8ctane.com'") == '1', '...and the team gets an email')
    must('hi8_send', {'p_key': K['ana'], 'p_code': 'ACC001', 'p_body': 'Ana is here'})
    check('Ana is here' not in json.dumps(must('hi8_messages', {'p_key': K['bo'], 'p_code': 'ACC001'})), "Bo doesn't see Ana's messages either")
    s, r = rpc('hi8_join_crew', {'p_key': K['bo'], 'p_code': 'ACC002', 'p_level': 'regular', 'p_getting': 'own', 'p_seats': 0, 'p_car_with': None})
    check(s != 200 and "isn't open to you" in json.dumps(r), f"Bo can't join Ana's crew: {r.get('hint')}")
    check(rpc('hi8_block', {'p_key': K['bo'], 'p_code': 'ACC002', 'p_member': sql("select member_id from crew_members where email = 'cy@example.com' limit 1")})[0] != 200, "nobody blocks riders of a crew they're not in")
    g = phone('ana', '/#me'); g.wait_for_timeout(900); g.locator('[data-act=unblock]').scroll_into_view_if_needed(); shot(g, 'me'); check('BLOCKED' in T(), 'ME lists who she blocked')
    g.locator('[data-act=unblock]').click(); g.wait_for_timeout(700); check(sql('select count(*) from rider_blocks') == '0', 'UNBLOCK undoes it')
    print('delete my account')
    g.locator('[data-act=todelete]').click(); g.wait_for_timeout(500); check("CAN'T BE UNDONE" in T() and '2 crews coming up' in T(), 'it says what happens, and that she is in two crews'); shot(g, 'delete')
    g.locator('.sh-foot [data-act=close]').click(); g.wait_for_timeout(500); check('DELETE MY ACCOUNT' in T() and sql("select count(*) from rider_keys where email = 'ana@example.com'") == '1', 'KEEP IT goes back, nothing is gone')
    must('hi8_push_native', {'p_key': K['ana'], 'p_token': 'cX9_ab:APA91b' + 'A' * 120, 'p_platform': 'android'})
    g.locator('[data-act=todelete]').click(); g.wait_for_timeout(400); g.locator('[data-act=delgo]').click(); g.wait_for_timeout(1500)
    left = sql("select (select count(*) from signups where email like 'ana@%') + (select count(*) from rider_keys where email like 'ana@%') + (select count(*) from crew_members where email like 'ana@%') + (select count(*) from crew_messages where email like 'ana@%') + (select count(*) from push_native where email like 'ana@%') + (select count(*) from auth.users where email like 'ana@%') + (select count(*) from rider_reports where reporter like 'ana@%')")
    check(left == '0', 'everything about Ana is gone: sign-up, key, crews, messages, phone, sign-in')
    check(sql("select status from crews where code = 'ACC002'") == 'off', 'the crew she captained is called off')
    check(sql("select count(*) from outbox where to_email = 'cy@example.com' and kind <> 'chat'") != '0', '...and Cy is told')
    check(sql("select count(*) from outbox where to_email = 'ana@example.com'") == '1' and sql("select kind from outbox where to_email = 'ana@example.com'") == 'deleted', 'she gets one last email that says so')
    check(g.evaluate("Object.keys(localStorage).filter(function(k){return /^hi8/.test(k) && /@example/.test(localStorage[k])}).length") == 0 and 'account is deleted' in g.inner_text('.toast'), 'this phone forgot her too')
    g = phone(None, '/#delete'); check('SIGN IN FIRST' in T() and 'Email us' in T(), 'not signed in: it says to sign in, or to email'); shot(g, 'delete-out')
    g.goto(BASE + '/delete/'); g.wait_for_timeout(400); check('DELETE YOUR ACCOUNT' in g.inner_text('h1') and g.locator('a[href="/#delete"]').count() == 1, 'hi8ctane.com/delete explains it (Google Play asks for this page)')
    print('links made in the app')
    g = phone('cy', '/?c=ACC001', True); g.wait_for_timeout(500)
    from urllib.parse import unquote; html = unquote(g.content()); print('    ', g.evaluate('HI8.siteUrl()'), html.count('https://hi8ctane.com/?c=ACC001'), html.count('8801/?c='))
    check(g.evaluate("HI8.siteUrl()") == 'https://hi8ctane.com/' and '8801/?c=' not in html, 'an invite from the app points to hi8ctane.com, not to the phone')
    g = phone('cy', '/?c=ACC001'); check(g.evaluate("HI8.siteUrl()").startswith(BASE), '...and on the website to the site itself')
    b.close()
check(not errs, f'no script errors {errs[:3]}'); print(f'{n} checks passed')
