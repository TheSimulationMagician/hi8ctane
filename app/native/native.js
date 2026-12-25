/* Hi8ctane, the app: the bridge between the site (bundled in the app) and the phone. Loaded only in the app's copy of the
 * page (scripts/web.sh), before the site's own code. On the website it is never loaded.
 *   - links from messages and emails (hi8ctane.com/?c=…) open here, on the same screen
 *   - native notifications: asked for after your first I'M IN, not at launch; the phone's token goes to the database
 *   - iPhone: the buttons on a notification (I'M IN · A SEAT, NOT NOW, STILL IN, ON / MEH / OFF) answer without a form
 *   - Android: the back button closes what's open first; SHARE opens the phone's own share sheet
 *   - the spot report's location check uses the phone's own question
 */
(function () {
  var C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var B = window.HI8_BUILD || {}, P = C.Plugins || {}, App = P.App, Push = B.push === false ? null : P.PushNotifications, Geo = P.Geolocation, Share = P.Share;
  var OS = C.getPlatform(), N = window.HI8_NATIVE = { app: true, platform: OS, version: B.version || null };
  document.documentElement.classList.add('in-app', 'in-' + OS);
  function each(p) { return p && p.catch ? p.catch(function () {}) : p; }

  // links that open the app: keep the query and the hash, load them in the app's own page
  function openUrl(url) {
    try {
      var u = new URL(url), path = u.pathname.replace(/\/+$/, '');
      if (!/(^|\.)hi8ctane\.com$/.test(u.hostname)) return;
      if (path === '/delete') u.hash = '#delete';
      else if (path && path !== '/index.html') return;                    // privacy, terms, schools: those stay on the site
      var here = location.pathname.replace(/[^/]*$/, ''), next = here + u.search + u.hash;
      if (here + location.search + location.hash === next) return;
      if (u.search === location.search) location.hash = u.hash; else location.href = next;
    } catch (e) { /* not a link we know */ }
  }
  N.open = openUrl;
  if (App) {
    each(App.addListener('appUrlOpen', function (e) { if (e && e.url) openUrl(e.url); }));
    // Android's back button: close the open sheet, else one page back, else leave the app running in the background
    if (OS === 'android') each(App.addListener('backButton', function (e) {
      var x = document.querySelector('.sheet.on .x, .evm .x, .bcard-over .x'); if (x) { x.click(); return; }
      if (e && e.canGoBack && !/^\??$/.test(location.search)) history.back(); else App.minimizeApp();
    }));
  }

  // Android's web view has no share sheet of its own
  if (Share && !navigator.share) navigator.share = function (d) { d = d || {}; return Share.share({ title: d.title, text: d.text, url: d.url, dialogTitle: d.title || 'Share' }); };

  // geolocation: the site calls navigator.geolocation; in the app, the phone asks once
  if (Geo && navigator.geolocation) {
    navigator.geolocation.getCurrentPosition = function (ok, fail, opts) {
      Geo.getCurrentPosition({ enableHighAccuracy: !!(opts && opts.enableHighAccuracy), timeout: Math.max((opts && opts.timeout) || 12000, 12000), maximumAge: (opts && opts.maximumAge) || 0 })
        .then(function (p) { ok({ coords: p.coords, timestamp: p.timestamp }); }, function (e) { if (fail) fail({ code: 1, message: String(e && e.message || e) }); });
    };
  }

  // native notifications. The phone's token is saved with the rider's key (hi8_push_native, 0031 and 0041).
  function key() { try { return (JSON.parse(localStorage.getItem('hi8.me') || '{}') || {}).key || null; } catch (e) { return null; } }
  function saveToken(t) {
    N.token = t;
    if (key() && window.HI8 && HI8.rpc) each(HI8.rpc('hi8_push_native', { p_key: key(), p_token: t, p_platform: OS }));
  }
  N.pushState = function () { return Push ? Push.checkPermissions().then(function (r) { return r.receive; }) : Promise.resolve('denied'); };
  N.pushOn = function () {
    if (!Push) return Promise.reject(new Error('no_push'));
    return Push.requestPermissions().then(function (r) { if (r.receive !== 'granted') throw new Error('denied'); return Push.register(); });
  };
  if (Push) {
    if (OS === 'android') each(Push.createChannel({ id: 'crews', name: 'Crews and forecast', description: 'A crew that fits, your plan for tomorrow, crew messages', importance: 4, visibility: 1, lights: true, lightColor: '#FF2D78' }));
    each(Push.addListener('registration', function (t) { saveToken(t.value); }));
    each(Push.addListener('registrationError', function () { N.token = null; }));
    // a tap on the notification or on one of its buttons
    each(Push.addListener('pushNotificationActionPerformed', function (a) {
      var d = (a && a.notification && a.notification.data) || {}, act = a && a.actionId;
      if (act && act !== 'tap' && window.HI8 && HI8.rpc && key()) {
        HI8.rpc('hi8_push_answer', { p_key: key(), p_ref: d.ref || null, p_answer: act }).then(function (r) {
          if (r && r.url) openUrl(r.url); else if (d.url) openUrl(d.url);
        }, function () { if (d.url) openUrl(d.url); });
        return;
      }
      if (d.url) openUrl(d.url);
    }));
    // already allowed: register again at each start (tokens can change)
    window.addEventListener('load', function () {
      var off = false; try { off = JSON.parse(localStorage.getItem('hi8.pushOff') || 'false'); } catch (e) {}
      each(N.pushState().then(function (s) { if (s === 'granted' && !off) return Push.register(); }));   // turned off in the app: stay off
    });
  }
})();
