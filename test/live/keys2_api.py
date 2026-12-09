# TEST ONLY. 0032: keys that expire after 180 idle days, "sign out my other phones", and a one-time code to sign in
# on another phone (or the home-screen app on iPhone, which keeps its own storage) without an email.
import json, os, subprocess, urllib.request, urllib.error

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
def rpc(fn, body, ip='10.8.8.8'):
    req = urllib.request.Request(f'{BASE}/rest/v1/rpc/{fn}', data=json.dumps(body).encode(), method='POST', headers={'apikey': 'sb_publishable_test', 'content-type': 'application/json', 'x-test-ip': ip})
    try:
        with urllib.request.urlopen(req) as r: return r.status, json.loads(r.read() or b'null')
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b'null')

sql("truncate public.signups, public.rider_keys, public.rate_hits, public.pair_codes cascade")
A = rpc('hi8_join', {'p_email': 'ana@example.com', 'p_city': 'amsterdam'})[1]['key']
B = rpc('hi8_join', {'p_email': 'bo@example.com', 'p_city': 'amsterdam'})[1]['key']

print('a code to sign in on another phone')
st, r = rpc('hi8_pair_make', {'p_key': A})
code = r['code']
check(st == 200 and len(code) == 6 and code.isalnum() and r['minutes'] == 10, 'Ana gets a 6-letter code for 10 minutes: ' + code)
check(not any(ch in code for ch in '01ILO'), '...no letters that look alike (0/O, 1/I/L)')
st, r = rpc('hi8_pair_make', {'p_key': A})
check(sql("select count(*) from pair_codes") == '1' and r['code'] != code, 'asking again replaces it: one code at a time')
code = r['code']
st, r = rpc('hi8_pair_claim', {'p_code': code[:3].lower() + '-' + code[3:].lower(), 'p_city': 'amsterdam'}, ip='10.9.9.9')
A2 = r.get('key')
check(st == 200 and A2 and A2 != A and r['plate'] is not None, 'typed on her other phone (lower case, with a dash): signed in, same plate')
check(rpc('hi8_me', {'p_key': A2})[0] == 200 and sql(f"select how from rider_keys where key = '{A2}'") == 'pair', '...the new key works, made by a code')
st, r = rpc('hi8_pair_claim', {'p_code': code}, ip='10.9.9.9')
check(r.get('error') == 'bad_code' and 'key' not in r, 'the same code twice: refused (used once)')
st, r = rpc('hi8_pair_make', {'p_key': A}); old = r['code']
sql("update pair_codes set made_at = now() - interval '11 minutes'")
st, r = rpc('hi8_pair_claim', {'p_code': old}, ip='10.9.9.10')
check(r.get('error') == 'bad_code', 'a code older than 10 minutes: refused')
st, r = rpc('hi8_pair_make', {'p_key': '00000000-0000-0000-0000-000000000000'})
check(st != 200, 'no code without a real key')
codes = [rpc('hi8_pair_claim', {'p_code': 'ZZZZZ' + str(i)}, ip='10.6.0.1')[0] for i in range(11)]
check(codes[-1] == 429 and codes[:10] == [200] * 10, 'guessing: the 11th try in 10 minutes from one place is stopped (429)')

print('sign out my other phones')
st, r = rpc('hi8_sign_out_others', {'p_key': A2})
check(st == 200 and r['signed_out'] == 1, 'from her new phone, Ana signs out the other one')
check(rpc('hi8_me', {'p_key': A})[0] != 200 and rpc('hi8_me', {'p_key': A2})[0] == 200, '...the old key stops working, this one keeps going')
check(rpc('hi8_me', {'p_key': B})[0] == 200, "...Bo isn't touched")

print('keys that expire')
sql(f"update rider_keys set used_at = now() - interval '200 days' where key = '{B}'")
st, r = rpc('hi8_me', {'p_key': B})
check(st != 200 and 'unknown_key' in json.dumps(r), 'a key unused for 200 days: refused, the site asks to sign in again')
check(sql("select count(*) from signups where email = 'bo@example.com'") == '1' and sql(f"select count(*) from rider_keys where key = '{B}'") == '1', "...nothing of Bo's is deleted")
sql(f"update rider_keys set used_at = now() - interval '170 days' where key = '{A2}'")
check(rpc('hi8_me', {'p_key': A2})[0] == 200, 'a key used 170 days ago still works, and starts its 180 days again')
print(f'ALL {ok} KEY CHECKS PASSED')
