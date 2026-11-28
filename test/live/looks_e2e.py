# TEST ONLY. Looks being tested stay behind ?look=… (28 Nov): round 2 is what everyone sees; 'simple' (round 5, the
# card per sport) and 'tech' (round 3, the C2 open card) only for whoever opens the link; ?look=off goes back.
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get('HI8_BASE', 'http://localhost:8801')
ok = 0
def check(c, what):
    global ok
    if not c: raise SystemExit('FAIL: ' + what)
    ok += 1; print('  ok ·', what)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + '/'); pg.evaluate('localStorage.clear()'); pg.goto(BASE + '/'); pg.wait_for_timeout(2500)
    check(pg.locator('#sessions .ad.k2').count() >= 1 and pg.locator('#sessions .ad.oc').count() == 0, 'everyone: the round-2 card')
    pg.goto(BASE + '/#spot/wijk-aan-zee'); pg.wait_for_timeout(1500)
    check(pg.locator('#sheet .tabs .tab').count() == 7 and pg.locator('#sheet .c2d').count() == 0, '...and the classic spot sheet')
    pg.goto(BASE + '/?look=simple'); pg.wait_for_timeout(2500)
    check(pg.locator('#sessions .ad.oc').count() >= 1 and pg.locator('#sessions .ad.k2').count() == 0, '?look=simple: the card per sport (round 5)')
    pg.goto(BASE + '/'); pg.wait_for_timeout(2000)
    check(pg.locator('#sessions .ad.oc').count() >= 1, '...remembered on this device')
    pg.goto(BASE + '/?look=tech#spot/wijk-aan-zee'); pg.wait_for_timeout(2000)
    check(pg.locator('#sheet .c2d').count() == 7 and pg.locator('#sessions .ad.k2').count() >= 1, '?look=tech: the C2 open card, with the round-2 cards')
    pg.goto(BASE + '/?look=off'); pg.wait_for_timeout(2000)
    check(pg.locator('#sessions .ad.k2').count() >= 1 and pg.locator('#sessions .ad.oc').count() == 0, '?look=off: back to round 2')
    check(not errs, 'no page errors ' + str(errs[:2]))
    b.close()
print(f'ALL {ok} LOOKS CHECKS PASSED')
