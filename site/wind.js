/*
 * Hi8ctane 2.42 · the Wind Issue: the globe on the front page.
 * A cartoon globe that turns to the spot you pick. The streaks are the real forecast wind at the spots (direction and
 * knots at the hour on the map), coloured like the key: under 9, 9-14, 14-19, 19+ knots. Away from the spots no wind is
 * drawn: nothing made up. The clouds are the forecast cloud cover at the spots. The faces orbiting it are the cartoons of
 * riders going this week who made their card public.
 * 2.46 (globe 7): the world's real wind this hour flows everywhere else (api.world, from FX.world's hourly grid), and
 * spots blowing 15 kt or more wear a slow pink ring. app.js gives it all of that; this file only draws it.
 * The land comes from globe-land.js (loaded on the front page only, after the page is up).
 * Also here: the parts of the clear TV (2.18 C) that never change, and the cover's barcode.
 */
(function () {
  'use strict';
  var SVG = "<svg class=\"wisvg\" viewBox=\"0 0 1280 920\" width=\"100%\" role=\"img\" aria-label=\"The forecast wind at your spots on a cartoon globe, turned to the spot you pick\"><defs><radialGradient id=\"wi_sea\" gradientUnits=\"userSpaceOnUse\" cx=\"790\" cy=\"332\" r=\"429\"><stop offset=\"0\" stop-color=\"#4592AA\"/><stop offset=\".55\" stop-color=\"#2F758B\"/><stop offset=\"1\" stop-color=\"#1C4C63\"/></radialGradient><radialGradient id=\"wi_atm\" gradientUnits=\"userSpaceOnUse\" cx=\"900\" cy=\"452\" r=\"376\"><stop offset=\"0.878\" stop-color=\"#8DF5E8\" stop-opacity=\".75\"/><stop offset=\"1\" stop-color=\"#8DF5E8\" stop-opacity=\"0\"/></radialGradient><radialGradient id=\"wi_spec\" gradientUnits=\"userSpaceOnUse\" cx=\"761\" cy=\"300\" r=\"205\"><stop offset=\"0\" stop-color=\"#FFFFFF\" stop-opacity=\".55\"/><stop offset=\".35\" stop-color=\"#FFFFFF\" stop-opacity=\".16\"/><stop offset=\"1\" stop-color=\"#FFFFFF\" stop-opacity=\"0\"/></radialGradient><radialGradient id=\"wi_night\" gradientUnits=\"userSpaceOnUse\" cx=\"752\" cy=\"287\" r=\"578\"><stop offset=\".5\" stop-color=\"#0B2433\" stop-opacity=\"0\"/><stop offset=\".86\" stop-color=\"#0B2433\" stop-opacity=\".42\"/><stop offset=\"1\" stop-color=\"#0B2433\" stop-opacity=\".6\"/></radialGradient><linearGradient id=\"wi_beam\" x1=\"0\" y1=\"1\" x2=\"0\" y2=\"0\"><stop offset=\"0\" stop-color=\"#FF2D78\" stop-opacity=\".95\"/><stop offset=\"1\" stop-color=\"#FF2D78\" stop-opacity=\"0\"/></linearGradient><pattern id=\"wi_dot\" width=\"6\" height=\"6\" patternUnits=\"userSpaceOnUse\"><circle cx=\"2\" cy=\"2\" r=\".95\" fill=\"#FFFFFF\" fill-opacity=\".2\"/></pattern><pattern id=\"wi_hatch\" width=\"6\" height=\"6\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(35)\"><path d=\"M0 0v6\" stroke=\"#111111\" stroke-opacity=\".1\" stroke-width=\"1.4\"/></pattern><pattern id=\"wi_h1\" width=\"7\" height=\"7\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(20)\"><circle cx=\"3.5\" cy=\"3.5\" r=\"1.0\" fill=\"#111111\"/></pattern><pattern id=\"wi_h2\" width=\"7\" height=\"7\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(20)\"><circle cx=\"3.5\" cy=\"3.5\" r=\"1.7\" fill=\"#111111\"/></pattern><pattern id=\"wi_h3\" width=\"7\" height=\"7\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(20)\"><circle cx=\"3.5\" cy=\"3.5\" r=\"2.5\" fill=\"#111111\"/></pattern><radialGradient id=\"wi_g1\" gradientUnits=\"userSpaceOnUse\" cx=\"775\" cy=\"313\" r=\"512\"><stop offset=\"0\" stop-color=\"#000\"/><stop offset=\"0.6\" stop-color=\"#000\"/><stop offset=\"0.635\" stop-color=\"#FFF\"/><stop offset=\"1\" stop-color=\"#FFF\"/></radialGradient><mask id=\"wi_m1\" maskUnits=\"userSpaceOnUse\" x=\"0\" y=\"0\" width=\"1280\" height=\"920\"><rect width=\"1280\" height=\"920\" fill=\"url(#wi_g1)\"/></mask><radialGradient id=\"wi_g2\" gradientUnits=\"userSpaceOnUse\" cx=\"775\" cy=\"313\" r=\"512\"><stop offset=\"0\" stop-color=\"#000\"/><stop offset=\"0.7\" stop-color=\"#000\"/><stop offset=\"0.735\" stop-color=\"#FFF\"/><stop offset=\"1\" stop-color=\"#FFF\"/></radialGradient><mask id=\"wi_m2\" maskUnits=\"userSpaceOnUse\" x=\"0\" y=\"0\" width=\"1280\" height=\"920\"><rect width=\"1280\" height=\"920\" fill=\"url(#wi_g2)\"/></mask><radialGradient id=\"wi_g3\" gradientUnits=\"userSpaceOnUse\" cx=\"775\" cy=\"313\" r=\"512\"><stop offset=\"0\" stop-color=\"#000\"/><stop offset=\"0.79\" stop-color=\"#000\"/><stop offset=\"0.825\" stop-color=\"#FFF\"/><stop offset=\"1\" stop-color=\"#FFF\"/></radialGradient><mask id=\"wi_m3\" maskUnits=\"userSpaceOnUse\" x=\"0\" y=\"0\" width=\"1280\" height=\"920\"><rect width=\"1280\" height=\"920\" fill=\"url(#wi_g3)\"/></mask><clipPath id=\"wi_c\"><circle cx=\"900\" cy=\"452\" r=\"330\"/></clipPath><path id=\"wi_ring\" d=\"M900 452 m-358 0 a358 358 0 1 1 716 0 a358 358 0 1 1 -716 0\"/></defs><defs><linearGradient id=\"wi_sun\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#FFE14D\"/><stop offset=\".55\" stop-color=\"#FF8F6B\"/><stop offset=\"1\" stop-color=\"#FF2D78\"/></linearGradient><mask id=\"wi_sm\" maskUnits=\"userSpaceOnUse\" x=\"0\" y=\"0\" width=\"1280\" height=\"920\"><rect width=\"1280\" height=\"920\" fill=\"#FFF\"/><rect x=\"0\" y=\"252\" width=\"1280\" height=\"6\" fill=\"#000\"/><rect x=\"0\" y=\"276\" width=\"1280\" height=\"8\" fill=\"#000\"/><rect x=\"0\" y=\"302\" width=\"1280\" height=\"11\" fill=\"#000\"/></mask></defs><circle cx=\"672\" cy=\"228\" r=\"124\" fill=\"url(#wi_sun)\" stroke=\"#111111\" stroke-width=\"4\" mask=\"url(#wi_sm)\"/><path d=\"M508.0 549.7L507.0 540.5L508.4 530.6L512.2 520.3L518.4 509.6L526.9 498.5L537.8 487.1L550.8 475.5L566.1 463.8L583.4 452.0L602.6 440.1L623.7 428.4L646.5 416.8L670.8 405.4L696.6 394.4L723.6 383.6L751.7 373.3L780.7 363.5L810.5 354.2L840.8 345.5L871.5 337.5L902.3 330.2L933.1 323.6L963.8 317.9L994.0 312.9L1023.6 308.8L1052.5 305.6L1080.5 303.3L1107.3 301.9L1132.9 301.5L1157.0 301.9L1179.5 303.3L1200.4 305.6L1219.3 308.8L1236.3 312.9L1251.2 317.9L1264.0 323.7L1274.5 330.2L1282.7 337.6L1288.6 345.6L1292.0 354.3\" fill=\"none\" stroke=\"#1C4C63\" stroke-opacity=\".55\" stroke-width=\"2\" stroke-dasharray=\"3 7\" stroke-linecap=\"round\"/><circle cx=\"900\" cy=\"452\" r=\"376\" fill=\"url(#wi_atm)\"/><ellipse cx=\"920\" cy=\"820\" rx=\"257\" ry=\"22\" fill=\"#1C4C63\" fill-opacity=\".22\"/><circle cx=\"914\" cy=\"468\" r=\"330\" fill=\"#111111\"/><circle cx=\"907\" cy=\"457\" r=\"330\" fill=\"none\" stroke=\"#FF2D78\" stroke-width=\"5\"/><circle cx=\"900\" cy=\"452\" r=\"330\" fill=\"url(#wi_sea)\"/><g clip-path=\"url(#wi_c)\"><rect x=\"570\" y=\"122\" width=\"660\" height=\"660\" fill=\"url(#wi_dot)\"/><path id=\"wiGrat\" d=\"\" fill=\"none\" stroke=\"#FFFFFF\" stroke-opacity=\".16\" stroke-width=\"1\" stroke-dasharray=\"3 4\"/><path id=\"wiLand\" d=\"\" fill=\"#F3EFE3\" stroke=\"#111111\" stroke-width=\"2\" stroke-linejoin=\"round\"/><path id=\"wiLandH\" d=\"\" fill=\"url(#wi_hatch)\"/><rect x=\"570\" y=\"122\" width=\"660\" height=\"660\" fill=\"url(#wi_h1)\" fill-opacity=\".55\" mask=\"url(#wi_m1)\"/><rect x=\"570\" y=\"122\" width=\"660\" height=\"660\" fill=\"url(#wi_h2)\" fill-opacity=\".55\" mask=\"url(#wi_m2)\"/><rect x=\"570\" y=\"122\" width=\"660\" height=\"660\" fill=\"url(#wi_h3)\" fill-opacity=\".55\" mask=\"url(#wi_m3)\"/><path id=\"wiW0\" d=\"\" fill=\"none\" stroke=\"#FFFFFF\" stroke-opacity=\".75\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><path id=\"wiW1a\" d=\"\" fill=\"none\" stroke=\"#111111\" stroke-width=\"4.2\" stroke-linecap=\"round\"/><path id=\"wiW1b\" d=\"\" fill=\"none\" stroke=\"#C8FF3D\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><path id=\"wiW2a\" d=\"\" fill=\"none\" stroke=\"#111111\" stroke-width=\"4.6\" stroke-linecap=\"round\"/><path id=\"wiW2b\" d=\"\" fill=\"none\" stroke=\"#FFE14D\" stroke-width=\"2.5\" stroke-linecap=\"round\"/><path id=\"wiW3a\" d=\"\" fill=\"none\" stroke=\"#111111\" stroke-width=\"5\" stroke-linecap=\"round\"/><path id=\"wiW3b\" d=\"\" fill=\"none\" stroke=\"#FF2D78\" stroke-width=\"2.8\" stroke-linecap=\"round\"/><path id=\"wiCs\" d=\"\" fill=\"#0B2433\" fill-opacity=\".2\"/><path id=\"wiCl\" d=\"\" fill=\"#FFFFFF\" fill-opacity=\".88\"/><circle cx=\"900\" cy=\"452\" r=\"330\" fill=\"url(#wi_night)\"/><circle cx=\"900\" cy=\"452\" r=\"330\" fill=\"url(#wi_spec)\"/><path d=\"M648.5 306.8 A290 290 0 0 1 746.1 205.7\" fill=\"none\" stroke=\"#FFFFFF\" stroke-opacity=\".9\" stroke-width=\"9\" stroke-linecap=\"round\"/><path d=\"M625.4 357.5 A290 290 0 0 1 634.7 333.9\" fill=\"none\" stroke=\"#FFFFFF\" stroke-opacity=\".9\" stroke-width=\"9\" stroke-linecap=\"round\"/></g><circle cx=\"900\" cy=\"452\" r=\"330\" fill=\"none\" stroke=\"#111111\" stroke-width=\"4.5\"/><g id=\"wiRing\"><text font-family=\"Space Mono, monospace\" font-weight=\"700\" font-size=\"13\" letter-spacing=\"3.2\" fill=\"#111111\"><textPath href=\"#wi_ring\">__RING__</textPath></text></g><path d=\"M1292.0 354.3L1293.0 363.5L1291.6 373.4L1287.8 383.7L1281.6 394.4L1273.1 405.5L1262.2 416.9L1249.2 428.5L1233.9 440.2L1216.6 452.0L1197.4 463.9L1176.3 475.6L1153.5 487.2L1129.2 498.6L1103.4 509.6L1076.4 520.4L1048.3 530.7L1019.3 540.5L989.5 549.8L959.2 558.5L928.5 566.5L897.7 573.8L866.9 580.4L836.2 586.1L806.0 591.1L776.4 595.2L747.5 598.4L719.5 600.7L692.7 602.1L667.1 602.5L643.0 602.1L620.5 600.7L599.6 598.4L580.7 595.2L563.7 591.1L548.8 586.1L536.0 580.3L525.5 573.8L517.3 566.4L511.4 558.4L508.0 549.7\" fill=\"none\" stroke=\"#111111\" stroke-opacity=\".7\" stroke-width=\"2.5\" stroke-dasharray=\"3 7\" stroke-linecap=\"round\"/><path id=\"wiBeam\" d=\"\" fill=\"url(#wi_beam)\"/><path id=\"wiLead\" d=\"\" fill=\"none\" stroke=\"#111111\" stroke-width=\"2.5\"/></svg>";

  var W = 1280, H = 920, R = 330, CX = 900, CY = 452, RAD = Math.PI / 180, TAU = 2 * Math.PI;
  var LEAD = -12, TILT = 12, DRIFT = 0.05, TR = 6, NP = 120, NPW = 300;
  var ORX = R + 74, ORY = 118, OCT = Math.cos(-14 * RAD), OST = Math.sin(-14 * RAD);
  var COL = { kite: '#2A6F86', wing: '#5B3F99', surf: '#2297AA', sup: '#2A8C74', mtb: '#1F4FA0', mx: '#5C6B2F', soon: '#9C9686' };
  var ICO = {
    kite: '<path d="M3 11l18-8-8 18-2-8z"/>',
    mtb: '<circle cx="5.5" cy="16" r="3.5"/><circle cx="18.5" cy="16" r="3.5"/><path d="M5.5 16 L9.5 8.5 L15.5 8.5 L18.5 16 M9.5 8.5 L12 16"/>',
    mx: '<circle cx="6" cy="17" r="3.5"/><circle cx="18" cy="17" r="3.5"/><path d="M6 17 L10 11 H16 L18 17"/><path d="M13 11 L15 6 H18"/>',
    surf: '<path d="M3 16 C7 10 12 9 21 10 C16 14 10 17 3 16 Z"/>',
    wing: '<path d="M4 18 C6 9 12 5 20 5 C17 10 15 15 9 19 Z"/>',
    soon: '<circle cx="12" cy="12" r="7"/><path d="M12 8 V12 L15 14"/>'
  };
  function ico(k, px) { return '<svg width="' + px + '" height="' + px + '" viewBox="0 0 24 24" aria-hidden="true" style="display:block"><g fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' + (ICO[k] || ICO.kite) + '</g></svg>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function orient(lon, lat) { return { l0: lon * RAD, sp0: Math.sin(lat * RAD), cp0: Math.cos(lat * RAD) }; }
  function p3(o, lon, lat) { var l = lon * RAD - o.l0, p = lat * RAD, cp = Math.cos(p), sp = Math.sin(p), cl = Math.cos(l); return [cp * Math.sin(l), o.cp0 * sp - o.sp0 * cp * cl, o.sp0 * sp + o.cp0 * cp * cl]; }
  // the land, cut at the edge of the globe and closed along it (the 2.18 cover's drawing)
  function globePath(rings, o) {
    var out = '', XY = function (x, y) { return (CX + x * R).toFixed(1) + ' ' + (CY - y * R).toFixed(1); };
    for (var ri = 0; ri < rings.length; ri++) {
      var r = rings[ri], n = r.length / 2, P = new Array(n), any = false, j;
      for (j = 0; j < n; j++) { P[j] = p3(o, r[2 * j], r[2 * j + 1]); if (P[j][2] > 0) any = true; }
      if (!any) continue;
      var ex = -1; for (j = 0; j < n; j++) { if (P[(j - 1 + n) % n][2] > 0 && P[j][2] <= 0) { ex = j; break; } }
      if (ex < 0) { var d = ''; for (j = 0; j < n; j++) d += (j ? 'L' : 'M') + XY(P[j][0], P[j][1]); out += d + 'Z'; continue; }
      var segs = [], sg = null;
      for (var c = 1; c <= n; c++) {
        var jj = (ex + c) % n, cur = P[jj], prev = P[(jj - 1 + n) % n];
        if ((prev[2] > 0) !== (cur[2] > 0)) {
          var t = prev[2] / (prev[2] - cur[2]), x = prev[0] + (cur[0] - prev[0]) * t, y = prev[1] + (cur[1] - prev[1]) * t, a = Math.atan2(y, x);
          if (cur[2] > 0) sg = { a0: a, d: XY(Math.cos(a), Math.sin(a)) }; else if (sg) { sg.a1 = a; sg.d += 'L' + XY(Math.cos(a), Math.sin(a)); segs.push(sg); sg = null; }
        }
        if (cur[2] > 0 && sg) sg.d += 'L' + XY(cur[0], cur[1]);
      }
      var used = segs.map(function () { return false; });
      for (var s0 = 0; s0 < segs.length; s0++) {
        if (used[s0]) continue; var k = s0; out += 'M' + segs[k].d;
        for (var g = 0; g <= segs.length; g++) {
          used[k] = true; var best = -1, bd = 9;
          for (var m = 0; m < segs.length; m++) { if (used[m] && m !== s0) continue; var dd = ((-(segs[m].a0 - segs[k].a1)) % TAU + TAU) % TAU; if (dd < bd) { bd = dd; best = m; } }
          var st = Math.ceil(bd / 0.08); for (var q = 1; q <= st; q++) { var b = segs[k].a1 - bd * q / st; out += 'L' + XY(Math.cos(b), Math.sin(b)); }
          if (best === s0 || best < 0) break; k = best; out += 'L' + segs[k].d;
        }
        out += 'Z';
      }
    }
    return out;
  }
  function grat(o, step) {
    var d = '';
    var line = function (pts) { var pen = false; pts.forEach(function (q) { var v = p3(o, q[0], q[1]); if (v[2] > 0.02) { d += (pen ? 'L' : 'M') + (CX + v[0] * R).toFixed(1) + ' ' + (CY - v[1] * R).toFixed(1); pen = true; } else pen = false; }); };
    var lo, la, a;
    for (lo = -180; lo < 180; lo += step) { a = []; for (la = -80; la <= 80; la += 4) a.push([lo, la]); line(a); }
    for (la = -60; la <= 60; la += step) { a = []; for (lo = -180; lo <= 180; lo += 4) a.push([lo, la]); line(a); }
    return d;
  }
  function ease(k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function still() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }

  // the wind field: only the real forecast wind at the spots (direction and knots), spread around them and fading
  // with distance; away from the spots there is no wind drawn at all
  function field(winds, lon, lat) {
    var u = 0, v = 0, ws = 0;
    for (var i = 0; i < winds.length; i++) {
      var s = winds[i], dx = (lon - s.lon) * Math.cos(lat * RAD), dy = lat - s.lat, d2 = dx * dx + dy * dy;
      if (d2 > 144) continue;
      var w = 1 / (0.6 + d2), to = (s.dir + 180) * RAD;
      u += Math.sin(to) * s.kt * w; v += Math.cos(to) * s.kt * w; ws += w;
    }
    if (!ws) return null;
    var fade = Math.min(1, ws * 6);
    return [u / ws * fade, v / ws * fade];
  }

  // 2.46 (globe 7): the world's real wind this hour, from the 12-degree grid the worker publishes (FX.world). Near a spot
  // the spot's own forecast wins; everywhere else the grid's wind, interpolated between its four nearest points.
  function worldAt(g, lon, lat) {
    if (!g) return null;
    var fr = (lat - g.lat0) / g.step, fc = (((lon - g.lon0) % 360) + 360) % 360 / g.step;
    if (fr < 0 || fr > g.rows - 1) return null;
    var r0 = Math.floor(fr), c0 = Math.floor(fc) % g.cols, r1 = Math.min(g.rows - 1, r0 + 1), c1 = (c0 + 1) % g.cols, a = fr - r0, b = fc - Math.floor(fc), u = 0, v = 0, ws = 0;
    var Q = [[r0, c0, (1 - a) * (1 - b)], [r0, c1, (1 - a) * b], [r1, c0, a * (1 - b)], [r1, c1, a * b]];
    for (var i = 0; i < 4; i++) {
      var k = Q[i][0] * g.cols + Q[i][1], sp = g.w[k], d = g.d[k]; if (sp == null || d == null || !Q[i][2]) continue;
      var to = (d + 180) * RAD; u += sp * Math.sin(to) * Q[i][2]; v += sp * Math.cos(to) * Q[i][2]; ws += Q[i][2];
    }
    return ws ? [u / ws, v / ws] : null;
  }

  function mount(host, opt) {
    opt = opt || {};
    host.innerHTML = '<div class="wisv">' + SVG.replace('__RING__', '') + '<div class="wilayer" id="wiOrbit" aria-hidden="true"></div><div class="wilayer" id="wiPins"></div>' +
      '<div class="wilayer" aria-hidden="true"><span class="wiol mono" id="wiOL" hidden>● RIDERS GOING THIS WEEK</span></div><div class="wilayer wicl"><div class="wicard" id="wiCard"></div></div></div>';
    var svg = host.querySelector('.wisvg'), $ = function (id) { return host.querySelector('#' + id); };
    var el = { grat: $('wiGrat'), land: $('wiLand'), landH: $('wiLandH'), w0: $('wiW0'), w1a: $('wiW1a'), w1b: $('wiW1b'), w2a: $('wiW2a'), w2b: $('wiW2b'), w3a: $('wiW3a'), w3b: $('wiW3b'),
      cs: $('wiCs'), cl: $('wiCl'), ring: $('wiRing'), beam: $('wiBeam'), lead: $('wiLead'), pins: $('wiPins'), orbit: $('wiOrbit'), card: $('wiCard'), ol: $('wiOL'), text: host.querySelector('textPath') };
    var S = { pins: [], winds: [], clouds: [], faces: [], sel: null, card: '', f: 0, still: still(), v: { lon: 4.6 + LEAD - 40, lat: 40 }, anim: null, P: [], C: [], vb: [0, 0, W, H], vis: true, raf: 0, last: 0, lastO: '' };
    
    function vb() {
      var narrow = host.clientWidth < 720;
      S.vb = narrow ? [520, 62, 760, 790] : [0, 0, W, H];
      svg.setAttribute('viewBox', S.vb.join(' '));
      host.classList.toggle('narrow', narrow);
      var L = host.querySelectorAll('.wilayer'); for (var i = 0; i < L.length; i++) L[i].style.aspectRatio = S.vb[2] + ' / ' + S.vb[3];
      var o = pc(990, 822); el.ol.style.left = o.l; el.ol.style.top = o.t;
    }
    function pc(x, y) { return { l: ((x - S.vb[0]) / S.vb[2] * 100).toFixed(2) + '%', t: ((y - S.vb[1]) / S.vb[3] * 100).toFixed(2) + '%' }; }

    function seed() {
      if (S.world && (!S.winds.length || Math.random() < .8)) { // anywhere on the side facing us
        var o = orient(S.v.lon, S.v.lat);
        for (var t = 0; t < 10; t++) {
          var A = Math.random() * TAU, rr = Math.sqrt(Math.random()) * .97, x = Math.cos(A) * rr, y = Math.sin(A) * rr, z = Math.sqrt(1 - x * x - y * y);
          var la = Math.asin(Math.max(-1, Math.min(1, o.cp0 * y + o.sp0 * z))) / RAD, lo = Math.atan2(x, o.cp0 * z - o.sp0 * y) / RAD + S.v.lon;
          if (la > -58 && la < 70) return [lo, la];
        }
      }
      var w = S.winds; if (!w.length) return [S.v.lon, S.v.lat];
      var s = w[Math.floor(Math.random() * w.length)];
      return [s.lon + (Math.random() - .5) * 12, s.lat + (Math.random() - .5) * 8];
    }
    function mkParticles() { S.P = []; if (!S.winds.length && !S.world) return; for (var i = 0; i < (S.world ? NPW : NP); i++) { var s = seed(); S.P.push({ lon: s[0], lat: s[1], age: Math.floor(Math.random() * 60), tr: [] }); } }
    function mkClouds() {
      S.C = []; var rnd = function (a) { a = Math.sin(a * 12.9898) * 43758.5453; return a - Math.floor(a); };
      S.clouds.forEach(function (c, ci) { var n = Math.round(c.cc / 20); for (var k = 0; k < n; k++) S.C.push({ lon: c.lon + (rnd(ci * 7 + k + 1) - .5) * 9, lat: c.lat + (rnd(ci * 11 + k + 3) - .5) * 5, r: 0.022 + rnd(ci * 3 + k) * 0.026 }); });
    }

    function pinHtml() {
      el.pins.innerHTML = S.pins.map(function (p, i) {
        return '<button type="button" class="wipin" data-i="' + i + '" aria-label="' + esc(p.name + (p.soon ? ', coming soon' : '')) + '" style="background:' + esc(p.col || COL[p.sport] || COL.kite) + '">' + (p.ico || ico(p.soon ? 'soon' : p.sport, 16)) + '<span class="pulse"></span></button>';
      }).join('');
      el.pins.onclick = function (e) { var b = e.target.closest && e.target.closest('.wipin'); if (!b) return; var p = S.pins[Number(b.getAttribute('data-i'))]; if (p && opt.onPick) { S.picked = true; opt.onPick(p.id); } };
    }
    function orbitHtml() {
      el.orbit.innerHTML = S.faces.slice(0, 6).map(function (f, i) {
        return '<div class="wiof" data-i="' + i + '"><span class="wifc"><img src="' + esc(f.img) + '" alt="" loading="lazy"></span><span class="mono wift">' + esc(f.label) + '</span></div>';
      }).join('');
      el.ol.hidden = !S.faces.length;
    }

    function goTo(id, fast) {
      var p = S.pins.filter(function (x) { return x.id === id; })[0]; if (!p) return;
      var dl = ((p.lon - S.v.lon) % 360 + 540) % 360 - 180;
      var to = { lon: S.v.lon + dl + LEAD, lat: Math.max(-40, Math.min(48, p.lat - TILT)) };
      if (fast || S.still) { S.v = to; S.anim = null; } else S.anim = { from: { lon: S.v.lon, lat: S.v.lat }, to: to, t0: S.f, dur: 60 };
    }

    function draw() {
      var o = orient(S.v.lon, S.v.lat), key = S.v.lon.toFixed(2) + ',' + S.v.lat.toFixed(2), f = S.f;
      if (key !== S.lastO) { S.lastO = key; var lp = globePath(window.HI8_LAND || [], o); el.land.setAttribute('d', lp); el.landH.setAttribute('d', lp); el.grat.setAttribute('d', grat(o, 20)); }
      // the streaks: the real wind, coloured by its knots like the legend (<9, 9–14, 14–19, 19+)
      var B = ['', '', '', ''];
      for (var i = 0; i < S.P.length; i++) {
        var p = S.P[i], w = field(S.winds, p.lon, p.lat) || worldAt(S.world, p.lon, p.lat);
        if (!w || p.age > 70 || Math.abs(p.lat) > 80) { var s = seed(); p.lon = s[0]; p.lat = s[1]; p.age = 0; p.tr = []; continue; }
        var sp = Math.hypot(w[0], w[1]);
        if (!S.still) { p.lon += w[0] * 0.03 / Math.max(.25, Math.cos(p.lat * RAD)); p.lat += w[1] * 0.03; p.age++; }
        var q = p3(o, p.lon, p.lat);
        if (q[2] < 0.05) { p.tr = []; continue; }
        p.tr.push((CX + q[0] * R).toFixed(1) + ' ' + (CY - q[1] * R).toFixed(1)); if (p.tr.length > TR) p.tr.shift();
        if (p.tr.length < 2) continue;
        B[sp < 9 ? 0 : sp < 14 ? 1 : sp < 19 ? 2 : 3] += 'M' + p.tr.join('L');
      }
      el.w0.setAttribute('d', B[0]); el.w1a.setAttribute('d', B[1]); el.w1b.setAttribute('d', B[1]); el.w2a.setAttribute('d', B[2]); el.w2b.setAttribute('d', B[2]); el.w3a.setAttribute('d', B[3]); el.w3b.setAttribute('d', B[3]);
      var cl = '', cs = '';
      S.C.forEach(function (c) {
        var q = p3(o, c.lon, c.lat); if (q[2] < 0.08) return;
        var r = (c.r * R * (0.55 + 0.45 * q[2])).toFixed(1), x = CX + q[0] * R, y = CY - q[1] * R, a = 'a' + r + ' ' + r + ' 0 1 0 ';
        cl += 'M' + (x - r).toFixed(1) + ' ' + y.toFixed(1) + a + (2 * r).toFixed(1) + ' 0' + a + '-' + (2 * r).toFixed(1) + ' 0';
        cs += 'M' + (x - r + 9 * q[2]).toFixed(1) + ' ' + (y + 11 * q[2]).toFixed(1) + a + (2 * r).toFixed(1) + ' 0' + a + '-' + (2 * r).toFixed(1) + ' 0';
      });
      el.cl.setAttribute('d', cl); el.cs.setAttribute('d', cs);
      el.ring.setAttribute('transform', 'rotate(' + ((f * 0.12) % 360).toFixed(2) + ' ' + CX + ' ' + CY + ')');
      // the pins, the selected one with its beam, leader line and card
      var btns = el.pins.children, sel = null;
      S.pins.forEach(function (p, i) {
        var q = p3(o, p.lon, p.lat), x = CX + q[0] * R, y = CY - q[1] * R, on = p.id === S.sel, b = btns[i]; if (!b) return;
        var at = pc(x, y); b.style.left = at.l; b.style.top = at.t; b.hidden = q[2] <= 0.1; b.classList.toggle('on', on);
        if (on) sel = { x: x, y: y, z: q[2] };
      });
      var narrow = host.classList.contains('narrow'), show = !!(S.card && (narrow || (sel && sel.z > 0.1 && !S.anim)));
      if (show && sel && sel.z > 0.1 && !narrow) {
        var right = sel.x < 900, ax = right ? sel.x + 64 : sel.x - 64, ay = Math.max(190, sel.y - 70), bh = 120;
        el.beam.setAttribute('d', 'M' + (sel.x - 7).toFixed(1) + ' ' + sel.y.toFixed(1) + 'L' + (sel.x - 15).toFixed(1) + ' ' + (sel.y - bh).toFixed(1) + 'L' + (sel.x + 15).toFixed(1) + ' ' + (sel.y - bh).toFixed(1) + 'L' + (sel.x + 7).toFixed(1) + ' ' + sel.y.toFixed(1) + 'Z');
        el.lead.setAttribute('d', 'M' + sel.x.toFixed(1) + ' ' + sel.y.toFixed(1) + 'L' + ax.toFixed(1) + ' ' + ay.toFixed(1) + 'h' + (right ? 26 : -26));
        var ap = pc(ax, ay); el.card.style.left = ap.l; el.card.style.top = ap.t; el.card.classList.toggle('lf', !right);
      } else { el.beam.setAttribute('d', ''); el.lead.setAttribute('d', ''); }
      el.card.classList.toggle('on', show);
      // the riders going this week, orbiting the globe
      var fc = el.orbit.children;
      for (var k = 0; k < fc.length; k++) {
        var th = (k * 60 + f * 0.32) * RAD, lx = ORX * Math.cos(th), ly = ORY * Math.sin(th), x2 = CX + lx * OCT - ly * OST, y2 = CY + lx * OST + ly * OCT, fr = Math.sin(th) > 0, kk = (Math.sin(th) + 1) / 2, a2 = pc(x2, y2);
        fc[k].style.left = a2.l; fc[k].style.top = a2.t; fc[k].style.zIndex = fr ? 5 : 1; fc[k].style.opacity = fr ? 1 : 0.62;
        fc[k].style.transform = 'translate(-50%,-50%) scale(' + (0.66 + 0.36 * kk).toFixed(2) + ')';
        fc[k].lastChild.style.opacity = fr && kk > 0.72 ? 1 : 0;
      }
    }
    function tick(ts) {
      S.raf = 0;
      if (!S.vis || document.hidden) return;
      if (ts - S.last >= 38) {
        S.last = ts; S.f++;
        var a = S.anim;
        if (a) { var k = Math.min(1, (S.f - a.t0) / a.dur), e = ease(k); S.v = { lon: a.from.lon + (a.to.lon - a.from.lon) * e, lat: a.from.lat + (a.to.lat - a.from.lat) * e }; if (k >= 1) S.anim = null; }
        else S.v = { lon: S.v.lon + DRIFT, lat: S.v.lat };
        if (opt.onTick && S.f % 25 === 0) opt.onTick();
        if (!S.picked && opt.onCycle && S.f % 180 === 0) opt.onCycle();
        draw();
      }
      S.raf = requestAnimationFrame(tick);
    }
    function run() { if (S.still || S.raf) return; S.raf = requestAnimationFrame(tick); }
    try {
      var io = new IntersectionObserver(function (es) { S.vis = es[0].isIntersecting; if (S.vis) run(); }, { threshold: 0.05 }); io.observe(host);
    } catch (e) { S.vis = true; }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) run(); });
    window.addEventListener('resize', function () { vb(); S.lastO = ''; draw(); });
    vb();

    // 2.46: a slow pink ring on a pin whose spots blow 15 kt or more (their real forecast, from the app)
    function gusts() {
      var btns = el.pins.children;
      S.pins.forEach(function (p, i) {
        var b = btns[i]; if (!b) return; var top = 0;
        S.winds.forEach(function (w) { var dx = (w.lon - p.lon) * Math.cos(p.lat * RAD), dy = w.lat - p.lat; if (dx * dx + dy * dy < 4 && w.kt > top) top = w.kt; });
        b.classList.toggle('gust', !p.soon && top >= 15);
      });
    }
    var api = {
      world: function (g) { if (!g || !g.w || !g.d) return; S.world = g; mkParticles(); if (S.still) for (var i = 0; i < TR + 2; i++) { S.still = false; draw(); S.still = true; } draw(); run(); },
      refresh: function () { S.lastO = ''; draw(); },
      pick: function () { S.picked = true; },
      set: function (d) {
        var repin = d.pins && JSON.stringify(d.pins) !== JSON.stringify(S.pins);
        if (d.pins) S.pins = d.pins;
        if (d.ring != null && el.text) el.text.textContent = d.ring;
        if (d.winds && JSON.stringify(d.winds) !== JSON.stringify(S.winds)) { S.winds = d.winds; mkParticles(); if (S.still) for (var i = 0; i < TR + 2; i++) { S.still = false; draw(); S.still = true; } }
        if (d.clouds && JSON.stringify(d.clouds) !== JSON.stringify(S.clouds)) { S.clouds = d.clouds; mkClouds(); }
        if (d.faces && JSON.stringify(d.faces) !== JSON.stringify(S.faces)) { S.faces = d.faces; orbitHtml(); }
        if (repin) pinHtml();
        if (repin || d.winds) gusts();
        if (d.card != null && d.card !== S.card) { S.card = d.card; el.card.innerHTML = d.card; }
        if (d.sel && d.sel !== S.sel) { var first = S.sel == null; S.sel = d.sel; goTo(d.sel, first); }
        draw(); run();
      }
    };
    return api;
  }
  window.HI8_WIND = { mount: mount };
  window.HI8_WIND.BAR = "<div class=\"wibar\"><svg width=\"160\" height=\"84\" viewBox=\"0 0 160 84\" role=\"img\" aria-label=\"Barcode: ISSUE 01, €0,00 · FREE\" style=\"display: block; background: #FFFFFF; border: 2px solid #111111\"><rect x=\"6.0\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"8.6\" y=\"8\" width=\"2.4\" height=\"46\" fill=\"#111111\"/><rect x=\"12.4\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"15.0\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"19.2\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"23.4\" y=\"8\" width=\"3.4\" height=\"46\" fill=\"#111111\"/><rect x=\"28.2\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"30.8\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"33.4\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"37.6\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"41.8\" y=\"8\" width=\"3.4\" height=\"46\" fill=\"#111111\"/><rect x=\"46.6\" y=\"8\" width=\"3.4\" height=\"46\" fill=\"#111111\"/><rect x=\"53.0\" y=\"8\" width=\"2.4\" height=\"46\" fill=\"#111111\"/><rect x=\"56.8\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"61.0\" y=\"8\" width=\"3.4\" height=\"46\" fill=\"#111111\"/><rect x=\"66.6\" y=\"8\" width=\"2.4\" height=\"46\" fill=\"#111111\"/><rect x=\"70.4\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"73.8\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"76.4\" y=\"8\" width=\"3.4\" height=\"46\" fill=\"#111111\"/><rect x=\"81.2\" y=\"8\" width=\"2.4\" height=\"46\" fill=\"#111111\"/><rect x=\"85.8\" y=\"8\" width=\"2.4\" height=\"46\" fill=\"#111111\"/><rect x=\"89.6\" y=\"8\" width=\"3.4\" height=\"46\" fill=\"#111111\"/><rect x=\"96.0\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"99.4\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"103.6\" y=\"8\" width=\"2.4\" height=\"46\" fill=\"#111111\"/><rect x=\"109.0\" y=\"8\" width=\"2.4\" height=\"46\" fill=\"#111111\"/><rect x=\"114.4\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"118.6\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"121.2\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"124.6\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"127.2\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"130.6\" y=\"8\" width=\"2.4\" height=\"46\" fill=\"#111111\"/><rect x=\"135.2\" y=\"8\" width=\"2.4\" height=\"46\" fill=\"#111111\"/><rect x=\"139.0\" y=\"8\" width=\"2.4\" height=\"46\" fill=\"#111111\"/><rect x=\"143.6\" y=\"8\" width=\"1.2\" height=\"46\" fill=\"#111111\"/><rect x=\"147.8\" y=\"8\" width=\"2.4\" height=\"46\" fill=\"#111111\"/><text x=\"8\" y=\"70\" font-family=\"Space Mono, monospace\" font-weight=\"700\" font-size=\"11\" fill=\"#111111\">ISSUE 01</text><text x=\"152\" y=\"70\" text-anchor=\"end\" font-family=\"Space Mono, monospace\" font-weight=\"700\" font-size=\"11\" fill=\"#111111\">€0,00 · FREE</text><text x=\"8\" y=\"80\" font-family=\"Space Mono, monospace\" font-size=\"7\" fill=\"#111111\">8 712345 060126</text></svg></div>";
  window.HI8_WIND.TV = ["<div class=\"wtvbox\">\n<div style=\"position: absolute; right: 0; top: 24px; z-index: 6\"><span style=\"display: inline-block; padding: 7px 14px; background: #FF2D78; color: #FFFFFF; border: 3px solid #111111; box-shadow: 4px 4px 0 #111111; transform: rotate(4deg); font-family: 'Kaushan Script', 'Brush Script MT', cursive; font-size: 28px; line-height: 1.2\">Always on air</span></div>\n<div aria-hidden=\"true\" style=\"position: absolute; left: 40px; bottom: 0; width: 720px; height: 70px; border-radius: 50%; background: rgba(22,58,81,.18)\"></div>\n<div class=\"wtvsc\">\n<div style=\"position: absolute; left: 36px; top: 168px; z-index: 3\"><div style=\"position: relative; width: 600px; height: 450px; perspective: 1700px; perspective-origin: 20% 10%\">\n<div style=\"position: relative; width: 600px; height: 450px; transform-style: preserve-3d; transform: rotateX(-5deg) rotateY(-14deg)\">\n<div aria-hidden=\"true\" style=\"position: absolute; left: 0; top: 0; width: 600px; height: 450px; box-sizing: border-box; border-radius: 22px; background: rgba(70,170,158,.26); border: 2px solid rgba(255,255,255,.5); transform: rotateY(180deg) translateZ(150px)\"></div>\n<div aria-hidden=\"true\" style=\"position: absolute; left: 150px; top: 0; width: 300px; height: 450px; box-sizing: border-box; border-radius: 14px; background: linear-gradient(180deg, rgba(196,248,240,.28), rgba(86,198,185,.36)); border: 2px solid rgba(255,255,255,.65); box-shadow: inset 0 0 0 1.5px rgba(12,90,82,.3); transform: rotateY(-90deg) translateZ(300px)\"></div>\n<div aria-hidden=\"true\" style=\"position: absolute; left: 150px; top: 0; width: 300px; height: 450px; box-sizing: border-box; transform: rotateY(90deg) translateZ(-56px)\"><svg width=\"300\" height=\"450\" viewBox=\"0 0 300 450\" aria-hidden=\"true\" style=\"position: absolute; inset: 0\"><defs><linearGradient id=\"c16_tg\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#0E2A30\" stop-opacity=\".62\"/><stop offset=\"1\" stop-color=\"#0E2A30\" stop-opacity=\".4\"/></linearGradient></defs><path d=\"M2 34 L2 364 C80 364 150 300 228 236 L292 236 L292 162 L228 162 C150 98 80 34 2 34 Z\" fill=\"url(#c16_tg)\" stroke=\"rgba(255,255,255,.45)\" stroke-width=\"2\"/><path d=\"M30 60 C 90 70, 150 120, 220 170\" fill=\"none\" stroke=\"rgba(255,255,255,.35)\" stroke-width=\"5\" stroke-linecap=\"round\"/><rect x=\"226\" y=\"176\" width=\"40\" height=\"46\" rx=\"6\" fill=\"#B87333\" fill-opacity=\".75\" stroke=\"#111111\" stroke-width=\"2\"/><path d=\"M232 182 v34 M240 182 v34 M248 182 v34 M256 182 v34\" stroke=\"#7A4A1E\" stroke-width=\"2\"/></svg></div>\n<div aria-hidden=\"true\" style=\"position: absolute; left: 0; top: 75px; width: 600px; height: 300px; box-sizing: border-box; transform: rotateX(90deg) translateZ(26px)\"><svg width=\"600\" height=\"300\" viewBox=\"0 0 600 300\" aria-hidden=\"true\" style=\"position: absolute; inset: 0\"><defs><linearGradient id=\"c16_tt\" x1=\"0\" y1=\"1\" x2=\"0\" y2=\"0\"><stop offset=\"0\" stop-color=\"#0E2A30\" stop-opacity=\".55\"/><stop offset=\"1\" stop-color=\"#0E2A30\" stop-opacity=\".35\"/></linearGradient></defs><path d=\"M24 298 L464 298 C464 236 330 150 279 72 L279 8 L209 8 L209 72 C158 150 24 236 24 298 Z\" fill=\"url(#c16_tt)\" stroke=\"rgba(255,255,255,.4)\" stroke-width=\"2\"/></svg></div>\n<div aria-hidden=\"true\" style=\"position: absolute; left: 20px; top: 90px; width: 560px; height: 270px; transform: rotateX(90deg) translateZ(-196px)\"><svg width=\"560\" height=\"270\" viewBox=\"0 0 560 270\" aria-hidden=\"true\" style=\"position: absolute; inset: 0\"><rect x=\"2\" y=\"2\" width=\"556\" height=\"266\" rx=\"10\" fill=\"#1F7A6B\" fill-opacity=\".5\" stroke=\"rgba(255,255,255,.4)\" stroke-width=\"2\"/><path d=\"M20 120 H140 V200 H300\" fill=\"none\" stroke=\"#C8FF3D\" stroke-opacity=\".7\" stroke-width=\"2.5\"/><path d=\"M140 60 H230 V140 H420\" fill=\"none\" stroke=\"#C8FF3D\" stroke-opacity=\".7\" stroke-width=\"2.5\"/><path d=\"M300 40 V110 H520\" fill=\"none\" stroke=\"#C8FF3D\" stroke-opacity=\".7\" stroke-width=\"2.5\"/><path d=\"M60 230 H250 V170 H400 V220\" fill=\"none\" stroke=\"#C8FF3D\" stroke-opacity=\".7\" stroke-width=\"2.5\"/><path d=\"M480 30 V240\" fill=\"none\" stroke=\"#C8FF3D\" stroke-opacity=\".7\" stroke-width=\"2.5\"/><rect x=\"60\" y=\"40\" width=\"70\" height=\"34\" rx=\"2\" fill=\"#111111\" fill-opacity=\".75\"/><rect x=\"160\" y=\"60\" width=\"40\" height=\"40\" rx=\"2\" fill=\"#111111\" fill-opacity=\".75\"/><rect x=\"330\" y=\"30\" width=\"90\" height=\"26\" rx=\"2\" fill=\"#111111\" fill-opacity=\".75\"/><rect x=\"420\" y=\"150\" width=\"60\" height=\"40\" rx=\"2\" fill=\"#111111\" fill-opacity=\".75\"/><rect x=\"90\" y=\"170\" width=\"50\" height=\"30\" rx=\"2\" fill=\"#111111\" fill-opacity=\".75\"/><circle cx=\"240\" cy=\"60\" r=\"14\" fill=\"#2F4FA0\" stroke=\"#111111\" stroke-width=\"2\"/><circle cx=\"270\" cy=\"80\" r=\"10\" fill=\"#FF2D78\" stroke=\"#111111\" stroke-width=\"2\"/><circle cx=\"380\" cy=\"120\" r=\"16\" fill=\"#2F4FA0\" stroke=\"#111111\" stroke-width=\"2\"/><circle cx=\"200\" cy=\"190\" r=\"12\" fill=\"#FFE14D\" stroke=\"#111111\" stroke-width=\"2\"/><circle cx=\"470\" cy=\"80\" r=\"10\" fill=\"#FF2D78\" stroke=\"#111111\" stroke-width=\"2\"/></svg></div>\n<div aria-hidden=\"true\" style=\"position: absolute; left: 0; top: 75px; width: 600px; height: 300px; box-sizing: border-box; border-radius: 14px; background: rgba(60,160,148,.3); transform: rotateX(-90deg) translateZ(225px)\"></div>\n<div aria-hidden=\"true\" style=\"position: absolute; left: 150px; top: 0; width: 300px; height: 450px; box-sizing: border-box; border-radius: 14px; background: linear-gradient(180deg, rgba(196,248,240,.28), rgba(86,198,185,.36)); border: 2px solid rgba(255,255,255,.65); box-shadow: inset 0 0 0 1.5px rgba(12,90,82,.3); transform: rotateY(90deg) translateZ(300px)\"><div style=\"position: absolute; left: 40px; right: 40px; top: 60px; height: 120px; background: repeating-linear-gradient(90deg, rgba(14,74,67,.35) 0 6px, transparent 6px 14px); border-radius: 8px\"></div></div>\n<div aria-hidden=\"true\" style=\"position: absolute; left: 0; top: 75px; width: 600px; height: 300px; box-sizing: border-box; border-radius: 14px; background: linear-gradient(0deg, rgba(210,252,246,.36), rgba(150,230,220,.26)); border: 2px solid rgba(255,255,255,.7); transform: rotateX(90deg) translateZ(225px)\"><div style=\"position: absolute; left: 90px; right: 200px; top: 40px; height: 70px; background: repeating-linear-gradient(90deg, rgba(14,74,67,.3) 0 5px, transparent 5px 12px); border-radius: 6px\"></div></div>\n<div aria-hidden=\"true\" style=\"position: absolute; left: 292px; top: -250px; width: 8px; height: 250px; transform-origin: 50% 100%; transform: translateZ(-40px) rotateZ(-30deg)\"><div style=\"position: absolute; left: 1px; top: 0; width: 6px; height: 100%; border-radius: 3px; background: linear-gradient(90deg, #7D8790, #F6F9FB 40%, #A3ADB5 62%, #E3E8EC); box-shadow: 0 0 0 1px rgba(17,17,17,.45)\"></div><div style=\"position: absolute; left: -1px; top: 90px; width: 10px; height: 6px; border-radius: 2px; background: #C9D1D8; box-shadow: 0 0 0 1px rgba(17,17,17,.45)\"></div><div style=\"position: absolute; left: -1px; top: 170px; width: 10px; height: 6px; border-radius: 2px; background: #C9D1D8; box-shadow: 0 0 0 1px rgba(17,17,17,.45)\"></div><div style=\"position: absolute; left: -4px; top: -12px; width: 16px; height: 16px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #FFFFFF, #A3ADB5 60%, #6F7880); box-shadow: 0 0 0 1px rgba(17,17,17,.5)\"></div></div><div aria-hidden=\"true\" style=\"position: absolute; left: 300px; top: -250px; width: 8px; height: 250px; transform-origin: 50% 100%; transform: translateZ(-40px) rotateZ(22deg)\"><div style=\"position: absolute; left: 1px; top: 0; width: 6px; height: 100%; border-radius: 3px; background: linear-gradient(90deg, #7D8790, #F6F9FB 40%, #A3ADB5 62%, #E3E8EC); box-shadow: 0 0 0 1px rgba(17,17,17,.45)\"></div><div style=\"position: absolute; left: -1px; top: 90px; width: 10px; height: 6px; border-radius: 2px; background: #C9D1D8; box-shadow: 0 0 0 1px rgba(17,17,17,.45)\"></div><div style=\"position: absolute; left: -1px; top: 170px; width: 10px; height: 6px; border-radius: 2px; background: #C9D1D8; box-shadow: 0 0 0 1px rgba(17,17,17,.45)\"></div><div style=\"position: absolute; left: -4px; top: -12px; width: 16px; height: 16px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #FFFFFF, #A3ADB5 60%, #6F7880); box-shadow: 0 0 0 1px rgba(17,17,17,.5)\"></div></div>\n<div aria-hidden=\"true\" style=\"position: absolute; left: 286px; top: -14px; width: 28px; height: 14px; border-radius: 14px 14px 0 0; background: radial-gradient(circle at 40% 30%, #FFFFFF, #9AA4AC); box-shadow: 0 0 0 1.5px rgba(17,17,17,.45); transform: translateZ(-40px)\"></div>\n<div style=\"position: absolute; left: 0; top: 0; width: 600px; height: 450px; box-sizing: border-box; border-radius: 26px; background: linear-gradient(160deg, rgba(236,255,252,.5) 0%, rgba(168,238,229,.3) 42%, rgba(102,210,197,.42) 100%); border: 2px solid rgba(255,255,255,.8); box-shadow: inset 0 0 0 2px rgba(12,90,82,.32), inset 0 -34px 44px rgba(12,90,82,.22), inset 0 24px 34px rgba(255,255,255,.35); transform: translateZ(150px)\">\n<div aria-hidden=\"true\" style=\"position: absolute; left: 12px; top: 14px; width: 460px; height: 352px; border-radius: 36px / 30px; background: rgba(14,74,67,.22); box-shadow: inset 0 4px 10px rgba(14,74,67,.35), inset 0 -2px 0 rgba(255,255,255,.5)\"></div>\n<div style=\"position: absolute; left: 26px; top: 28px; width: 432px; height: 324px; overflow: hidden; border-radius: 30px / 24px; background: #000000; box-shadow: 0 0 0 3px #0E3D38, 0 0 0 9px rgba(14,61,56,.28)\">\n<div class=\"wtvscr\" style=\"position: absolute; inset: 0\">",
    "</div>\n<div style=\"position: absolute; inset: 0; pointer-events: none; background: repeating-linear-gradient(0deg, rgba(0,0,0,.18) 0 1px, transparent 1px 3px)\"></div>\n<div style=\"position: absolute; inset: 0; pointer-events: none; border-radius: 30px / 24px; box-shadow: inset 0 0 60px rgba(0,0,0,.55); background: radial-gradient(120% 90% at 26% 8%, rgba(255,255,255,.22), transparent 40%), linear-gradient(115deg, transparent 58%, rgba(255,255,255,.10) 60%, transparent 70%)\"></div>\n</div>\n<div style=\"position: absolute; left: 486px; top: 22px; width: 96px; display: flex; flex-direction: column; align-items: center; gap: 10px\">\n<span style=\"font-family: 'Anton', sans-serif; font-size: 30px; line-height: 1; color: #111111; letter-spacing: .5px\">Hi8</span>\n<span class=\"mono\" style=\"margin-top: -8px; font-size: 7.5px; font-weight: 700; letter-spacing: 1.5px; color: #0E4A43\">CLEAR EDITION</span>",
    "<div aria-hidden=\"true\" style=\"margin-top: 6px; display: grid; grid-template-columns: repeat(8, 5px); gap: 5px\"><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span><span style=\"width: 5px; height: 5px; border-radius: 50%; background: rgba(14,74,67,.55)\"></span></div></div>\n<div style=\"position: absolute; left: 26px; right: 130px; bottom: 26px; display: flex; align-items: center; justify-content: space-between\"><span class=\"mono\" style=\"font-size: 9.5px; font-weight: 700; letter-spacing: 2px; color: #0E4A43\">Hi8 TV · CLEAR EDITION · NEW EVERY __EVERY__</span><span style=\"display: flex; align-items: center; gap: 6px\"><span style=\"width: 9px; height: 9px; border-radius: 50%; background: #FF2D78; box-shadow: 0 0 8px 2px rgba(255,45,120,.8)\"></span><span class=\"mono\" style=\"font-size: 8px; font-weight: 700; color: #0E4A43\">ON</span></span></div>\n<div aria-hidden=\"true\" style=\"position: absolute; inset: 0; border-radius: 26px; pointer-events: none; background: linear-gradient(118deg, rgba(255,255,255,.0) 8%, rgba(255,255,255,.42) 14%, rgba(255,255,255,0) 22%, rgba(255,255,255,0) 70%, rgba(255,255,255,.22) 76%, rgba(255,255,255,0) 84%)\"></div>\n</div>\n</div></div></div>\n</div>\n</div>"];
})();
