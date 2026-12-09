/*
 * Hi8ctane 2.38 · the front-page globe (the Wind Issue, made calm).
 *
 * A cartoon globe in the surf-mag print: halftone steel-blue sea, cream land with ink outlines, a hard ink shadow and
 * the sunset behind it. Every spot is a square sticker in its sport's colour; tap one and the globe turns to it and a
 * small card says what's on there. Nothing on it is made up: the only wind drawn is the real forecast wind at the
 * spot in focus (its direction and strength, from fx.js); with no forecast there are no streaks.
 *
 *   HI8_GLOBE.mount(el, { spots, onOpen(spot) })   spots: [{ slug, name, lat, lon, sport, city, soon }]
 *   HI8_GLOBE.focus(slug, { line, tone, dir, kt, cta })   turn to a spot; dir/kt draw its wind; line is the card's text
 *
 * Canvas for the globe, real buttons for the spots (keyboard and screen readers). Pauses off screen and in a hidden
 * tab; still under prefers-reduced-motion. Land: Natural Earth 1:110m (globe-land.js).
 */
(function () {
  'use strict';
  var RAD = Math.PI / 180, TAU = 2 * Math.PI;
  var COL = { kite: '#2F758B', wing: '#6B3FA0', surf: '#2BA3B5', sup: '#2E9B82', mtb: '#1A4FA0', mx: '#B5532B', windsurf: '#2F758B' };
  var ICON = {
    kite: '<path d="M4 13 C4 7 10 3 16 4 C20 5 21 8 20 11"/><path d="M4 13 L14 21"/><path d="M20 11 L14 21"/>',
    mtb: '<circle cx="6" cy="16" r="4"/><circle cx="18" cy="16" r="4"/><path d="M6 16 L10 9 H15 L18 16"/><path d="M10 9 L12 16 L15 9"/>',
    mx: '<circle cx="6" cy="17" r="3.5"/><circle cx="18" cy="17" r="3.5"/><path d="M6 17 L10 11 H16 L18 17"/><path d="M13 11 L15 6 H18"/>',
    surf: '<path d="M3 16 C7 10 12 9 21 10 C16 14 10 17 3 16 Z"/>',
    wing: '<path d="M4 18 C6 9 12 5 20 5 C17 10 15 15 9 19 Z"/>',
    sup: '<path d="M4 15 H20"/><path d="M14 5 L10 20"/>',
    windsurf: '<path d="M12 3 V18"/><path d="M12 4 C17 8 18 13 12 17"/><path d="M5 20 H19"/>'
  };
  function orient(lon, lat) { return { l0: lon * RAD, sp0: Math.sin(lat * RAD), cp0: Math.cos(lat * RAD) }; }
  function p3(o, lon, lat) {
    var l = lon * RAD - o.l0, p = lat * RAD, cp = Math.cos(p), sp = Math.sin(p), cl = Math.cos(l);
    return [cp * Math.sin(l), o.cp0 * sp - o.sp0 * cp * cl, o.sp0 * sp + o.cp0 * cp * cl];
  }
  // the coastlines: only what faces us, the pen lifted behind the globe
  function coast(rings, o, R, cx, cy) {
    var d = '';
    for (var i = 0; i < rings.length; i++) {
      var r = rings[i], n = r.length / 2, pen = false;
      for (var j = 0; j <= n; j++) {
        var k = j % n, q = p3(o, r[2 * k], r[2 * k + 1]);
        if (q[2] > 0) { d += (pen ? 'L' : 'M') + (cx + q[0] * R).toFixed(1) + ' ' + (cy - q[1] * R).toFixed(1); pen = true; } else pen = false;
      }
    }
    return d;
  }
  // the land, with the far side pressed onto the rim: robust for any view (2.38)
  function landRim(rings, o, R, cx, cy) {
    var out = [];
    for (var i = 0; i < rings.length; i++) {
      var r = rings[i], n = r.length / 2, any = false, d = '', j, P = new Array(n);
      for (j = 0; j < n; j++) { P[j] = p3(o, r[2 * j], r[2 * j + 1]); if (P[j][2] > 0) any = true; }
      if (!any) continue;
      for (j = 0; j < n; j++) {
        var x = P[j][0], y = P[j][1];
        if (P[j][2] <= 0) { var l = Math.hypot(x, y) || 1; x /= l; y /= l; }
        d += (j ? 'L' : 'M') + (cx + x * R).toFixed(1) + ' ' + (cy - y * R).toFixed(1);
      }
      out.push(d + 'Z');
    }
    return out;
  }
  function gratPath(o, R, cx, cy) {
    var d = '', line = function (pts) { var pen = false; pts.forEach(function (q) { var v = p3(o, q[0], q[1]); if (v[2] > 0.02) { d += (pen ? 'L' : 'M') + (cx + v[0] * R).toFixed(1) + ' ' + (cy - v[1] * R).toFixed(1); pen = true; } else pen = false; }); };
    var lo, la, a;
    for (lo = -180; lo < 180; lo += 20) { a = []; for (la = -80; la <= 80; la += 4) a.push([lo, la]); line(a); }
    for (la = -60; la <= 60; la += 20) { a = []; for (lo = -180; lo <= 180; lo += 4) a.push([lo, la]); line(a); }
    return d;
  }
  function ease(k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var G = null;
  var still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  function mount(el, opts) {
    if (!el || !window.HI8_LAND) return;
    opts = opts || {};
    G = { el: el, spots: (opts.spots || []).slice(), onOpen: opts.onOpen || function () {}, v: { lon: 4.6 - 14, lat: 52.5 - 14 }, anim: null, sel: null, info: null,
      parts: [], on: true, raf: 0, drag: null, last: 0, moved: false, W: 0, H: 0, R: 0, cx: 0, cy: 0, dpr: 1 };
    el.innerHTML = '<canvas class="gcv" aria-hidden="true"></canvas><div class="gpins" role="group" aria-label="Spots on the globe"></div>' +
      '<div class="gcard" id="gcard" hidden></div><p class="gnote" aria-hidden="true">DRAG TO SPIN · TAP A SPOT</p>';
    G.cv = el.querySelector('.gcv'); G.ctx = G.cv.getContext('2d'); G.pins = el.querySelector('.gpins'); G.card = el.querySelector('.gcard');
    G.pins.innerHTML = G.spots.map(function (s, i) {
      return '<button type="button" class="gpin' + (s.soon ? ' soon' : '') + '" data-i="' + i + '" style="background:' + (COL[s.sport] || '#2F758B') + '" aria-label="' + esc(s.name + (s.soon ? ', coming soon' : '')) + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' + (ICON[s.sport] || ICON.kite) + '</g></svg></button>';
    }).join('');
    G.pins.addEventListener('click', function (e) { var b = e.target.closest('.gpin'); if (b) select(Number(b.getAttribute('data-i')), true); });
    G.card.addEventListener('click', function (e) { var b = e.target.closest('[data-gopen]'); if (b && G.sel != null) G.onOpen(G.spots[G.sel], G.info); });
    // drag to spin
    G.cv.addEventListener('pointerdown', function (e) { G.drag = { x: e.clientX, y: e.clientY, lon: G.v.lon, lat: G.v.lat }; G.moved = false; G.anim = null; try { G.cv.setPointerCapture(e.pointerId); } catch (x) {} });
    G.cv.addEventListener('pointermove', function (e) {
      if (!G.drag) return; var dx = e.clientX - G.drag.x, dy = e.clientY - G.drag.y, k = 120 / Math.max(120, G.R);
      if (Math.abs(dx) + Math.abs(dy) > 4) G.moved = true;
      G.v = { lon: G.drag.lon - dx * k, lat: Math.max(-55, Math.min(65, G.drag.lat + dy * k)) }; kick();
    });
    var up = function () { G.drag = null; kick(); };
    G.cv.addEventListener('pointerup', up); G.cv.addEventListener('pointercancel', up);
    if (window.ResizeObserver) new ResizeObserver(function () { size(); draw(); }).observe(el); else window.addEventListener('resize', function () { size(); draw(); });
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { G.on = e[0].isIntersecting; kick(); }).observe(el);
    document.addEventListener('visibilitychange', kick);
    G.dots = dots();
    size(); draw(); kick();
  }
  function dots() { // the halftone of the sea, as a pattern
    var c = document.createElement('canvas'), d = Math.round(7 * (window.devicePixelRatio > 1 ? 2 : 1)); c.width = c.height = d;
    var x = c.getContext('2d'); x.fillStyle = 'rgba(255,255,255,.17)'; x.beginPath(); x.arc(d / 2, d / 2, d * .15, 0, TAU); x.fill();
    return c;
  }
  function size() {
    var w = G.el.clientWidth, h = G.el.clientHeight; if (!w || !h) return;
    G.dpr = Math.min(2, window.devicePixelRatio || 1); G.W = w; G.H = h;
    G.cv.width = Math.round(w * G.dpr); G.cv.height = Math.round(h * G.dpr);
    G.R = Math.min(w * .42, h * .40); G.cx = w * .5; G.cy = h * .5;
  }
  function select(i, byHand) {
    if (!G || i == null || !G.spots[i]) return;
    G.sel = i; G.parts = []; var s = G.spots[i];
    if (byHand) G.info = G.hero && G.hero.i === i ? G.hero.info : null;
    var dl = ((s.lon - G.v.lon) % 360 + 540) % 360 - 180;
    var to = { lon: G.v.lon + dl - 10, lat: Math.max(-40, Math.min(48, s.lat - 12)) };
    if (still) { G.v = to; G.anim = null; } else G.anim = { from: { lon: G.v.lon, lat: G.v.lat }, to: to, t0: performance.now(), dur: 1100 };
    Array.prototype.forEach.call(G.pins.children, function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
    card(); kick();
  }
  function card() {
    var s = G.spots[G.sel]; if (!s) { G.card.hidden = true; return; }
    var inf = G.info || {}, line = inf.line || (s.soon ? 'Coming soon. Get on the list.' : 'Spots, the week\'s wind and the crews');
    G.card.innerHTML = (inf.sub || inf.title ? '<small>' + esc((inf.title ? s.name : (s.soon ? 'COMING SOON' : 'OPEN')).toUpperCase()) + '</small>' : '<small>' + esc(s.soon ? 'COMING SOON' : 'OPEN') + '</small>') +
      '<b>' + esc((inf.title || s.name).toUpperCase()) + '</b><span class="gl gt-' + esc(inf.tone || 'none') + '">' + esc(line) + '</span>' +
      '<button type="button" class="gopen" data-gopen="1">' + esc(inf.cta || (s.soon ? 'GET ON THE LIST' : 'GO TO ' + s.name.toUpperCase())) + '</button>';
    G.card.hidden = false;
  }
  function focus(slug, info) {
    if (!G) return; var i = -1;
    G.spots.forEach(function (s, k) { if (s.slug === slug && i < 0) i = k; });
    if (i < 0) return;
    G.info = info || null; G.hero = { i: i, info: G.info };
    if (info && info.lat != null) { G.spots[i].lat = info.lat; G.spots[i].lon = info.lon; }
    if (G.sel === i && !G.anim) { G.parts = []; card(); kick(); return; }
    select(i, false); G.info = info || null; card();
  }
  function kick() { if (!G || G.raf) return; G.raf = requestAnimationFrame(frame); }
  function frame(now) {
    G.raf = 0;
    var a = G.anim, moving = !!a || !!G.drag;
    if (a) { var k = Math.min(1, (now - a.t0) / a.dur), e = ease(k); G.v = { lon: a.from.lon + (a.to.lon - a.from.lon) * e, lat: a.from.lat + (a.to.lat - a.from.lat) * e }; if (k >= 1) G.anim = null; }
    var windy = G.info && G.info.kt != null && G.info.dir != null && !G.anim;
    // ~30 frames a second while something moves; the slow drift and the wind at 20
    if (moving || now - G.last > (windy ? 33 : 50)) {
      if (!moving && !still && !G.drag && !windy) G.v.lon += 0.04;
      G.last = now; draw(now);
    }
    if (!still && G.on && !document.hidden) kick();
  }
  function draw() {
    var c = G.ctx, W = G.W, H = G.H, R = G.R, cx = G.cx, cy = G.cy; if (!W) return;
    c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); c.clearRect(0, 0, W, H);
    var o = orient(G.v.lon, G.v.lat);
    // the sunset behind, the hard shadow
    var sx = cx - R * .62, sy = cy - R * .58, sg = c.createLinearGradient(0, sy - R * .55, 0, sy + R * .55);
    sg.addColorStop(0, '#FFD27A'); sg.addColorStop(.5, '#F7953F'); sg.addColorStop(1, '#EC6F37');
    c.fillStyle = sg; c.beginPath(); c.arc(sx, sy, R * .55, 0, TAU); c.fill();
    c.fillStyle = '#111111'; c.beginPath(); c.arc(cx + 12, cy + 12, R, 0, TAU); c.fill();
    // the sea
    var og = c.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R);
    og.addColorStop(0, '#4FA0B8'); og.addColorStop(.6, '#2F758B'); og.addColorStop(1, '#1C4C63');
    c.fillStyle = og; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip();
    var pat = c.createPattern(G.dots, 'repeat'); if (pat && pat.setTransform && window.DOMMatrix) pat.setTransform(new DOMMatrix().scale(1 / (G.dots.width / 7)));
    c.fillStyle = pat; c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 1; c.stroke(new Path2D(gratPath(o, R, cx, cy) || 'M0 0'));
    // the land
    // each 30-degree tile filled on its own (one path for all of them lets overlapping rims cancel out), a hairline of
    // the same cream hides the seams between tiles
    c.fillStyle = '#F3EFE3'; c.strokeStyle = '#F3EFE3'; c.lineWidth = .8;
    landRim(window.HI8_LAND_FILL || window.HI8_LAND, o, R, cx, cy).forEach(function (d) { c.fill(new Path2D(d)); });
    c.strokeStyle = '#111111'; c.lineWidth = 1.6; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(new Path2D(coast(window.HI8_LAND, o, R, cx, cy) || 'M0 0'));
    // the real wind at the spot in focus
    wind(o);
    // a soft shade on the night side, the rim
    var shade = c.createRadialGradient(cx - R * .3, cy - R * .35, R * .55, cx, cy, R * 1.02);
    shade.addColorStop(0, 'rgba(17,17,17,0)'); shade.addColorStop(1, 'rgba(17,17,17,.28)');
    c.fillStyle = shade; c.fillRect(cx - R, cy - R, 2 * R, 2 * R);
    c.restore();
    c.strokeStyle = '#111111'; c.lineWidth = 3.5; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
    pins(o);
  }
  function wind(o) {
    var inf = G.info, s = G.spots[G.sel]; if (!inf || inf.kt == null || inf.dir == null || !s || G.anim) return;
    var c = G.ctx, R = G.R, cx = G.cx, cy = G.cy, kt = Math.max(2, Math.min(40, inf.kt));
    var to = (inf.dir + 180) * RAD, u = Math.sin(to), v = Math.cos(to), n = Math.round(30 + kt * 2.2), sp = .006 + kt * .0011;
    while (G.parts.length < n) G.parts.push({ a: Math.random() * TAU, r: Math.sqrt(Math.random()) * 15, age: Math.floor(Math.random() * 40), tr: [] });
    G.parts.length = n;
    c.lineCap = 'round';
    for (var i = 0; i < G.parts.length; i++) {
      var p = G.parts[i];
      if (p.lon == null) { p.lon = s.lon + Math.cos(p.a) * p.r / Math.cos(s.lat * RAD); p.lat = s.lat + Math.sin(p.a) * p.r * .7; }
      if (!still) { p.lon += u * sp * 9 / Math.max(.3, Math.cos(p.lat * RAD)); p.lat += v * sp * 9; p.age++; }
      var dLon = (p.lon - s.lon) * Math.cos(s.lat * RAD), dLat = p.lat - s.lat;
      if (p.age > 46 || dLon * dLon + dLat * dLat > 260) { p.a = Math.random() * TAU; p.r = Math.sqrt(Math.random()) * 15; p.lon = null; p.age = 0; p.tr = []; continue; }
      var q = p3(o, p.lon, p.lat); if (q[2] < .05) { p.tr = []; continue; }
      p.tr.push([cx + q[0] * R, cy - q[1] * R]); if (p.tr.length > 9) p.tr.shift();
      if (p.tr.length < 2) continue;
      var f = Math.min(1, p.age / 8) * Math.min(1, (46 - p.age) / 10);
      c.beginPath(); c.moveTo(p.tr[0][0], p.tr[0][1]); for (var k = 1; k < p.tr.length; k++) c.lineTo(p.tr[k][0], p.tr[k][1]);
      c.strokeStyle = 'rgba(17,17,17,' + (.55 * f).toFixed(2) + ')'; c.lineWidth = 3.6; c.stroke();   // an ink edge: reads on the sea and on the land
      c.strokeStyle = i % 5 === 0 ? 'rgba(200,255,61,' + f.toFixed(2) + ')' : 'rgba(255,255,255,' + f.toFixed(2) + ')'; c.lineWidth = 1.8; c.stroke();
    }
  }
  function pins(o) {
    var W = G.W, H = G.H, R = G.R, cx = G.cx, cy = G.cy, sel = G.sel, cardAt = null;
    Array.prototype.forEach.call(G.pins.children, function (b, i) {
      var s = G.spots[i], q = p3(o, s.lon, s.lat), show = q[2] > .12, x = cx + q[0] * R, y = cy - q[1] * R;
      b.style.display = show ? '' : 'none'; if (!show) { if (i === sel) cardAt = null; return; }
      b.style.left = (x / W * 100).toFixed(2) + '%'; b.style.top = (y / H * 100).toFixed(2) + '%';
      b.style.zIndex = i === sel ? 5 : 3; b.classList.toggle('on', i === sel);
      if (i === sel) cardAt = [x, y];
    });
    if (cardAt && !G.anim) {
      var right = cardAt[0] + 26 + 240 < W - 8;
      G.card.style.left = (cardAt[0] / W * 100).toFixed(2) + '%'; G.card.style.top = (Math.max(H * .12, cardAt[1] - 46) / H * 100).toFixed(2) + '%';
      G.card.classList.toggle('lft', !right); G.card.style.opacity = '1';
    } else G.card.style.opacity = '0';
  }
  window.HI8_GLOBE = { mount: mount, focus: focus, COL: COL };
})();
