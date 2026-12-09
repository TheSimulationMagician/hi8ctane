/*
 * Hi8 TV: the video page. The line-up lives in videos.js. Nothing loads from YouTube or Vimeo until someone presses
 * play: before that, a YouTube video shows its thumbnail from i.ytimg.com, a Vimeo video a branded card. Players use
 * youtube-nocookie.com and Vimeo's do-not-track mode.
 */
(function () {
  'use strict';
  var SPORTS = { kite: ['KITE', '#2F758B'], wing: ['WING', '#6B3FA0'], surf: ['SURF', '#2BA3B5'], mtb: ['MTB', '#1A4FA0'], mx: ['MX', '#B5532B'],
    wake: ['WAKE', '#2E9B82'], skate: ['SKATE', '#111111'], snow: ['SNOW', '#5A94AB'], other: ['MORE', '#4A4538'] };
  var APP = { kite: 'kite', mtb: 'mtb', mx: 'mx' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function parse(u) {
    u = String(u || '').trim(); var m;
    if ((m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/))) return { kind: 'yt', id: m[1] };
    if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/))) return { kind: 'vimeo', id: m[1] };
    return null;
  }
  var list = (window.HI8_TV || []).map(function (v, i) { var p = parse(v.url); return p ? Object.assign({ i: i, sport: SPORTS[v.sport] ? v.sport : 'other' }, v, p) : null; }).filter(Boolean);
  var state = { chan: 'all', now: null };
  try { var h = (location.hash || '').replace('#', ''); if (SPORTS[h]) state.chan = h; } catch (e) {}

  function thumb(v, big) {
    if (v.kind === 'yt') return '<img src="https://i.ytimg.com/vi/' + esc(v.id) + '/hqdefault.jpg" alt=""' + (big ? '' : ' loading="lazy"') + '>';
    return '<span class="vimeo" style="background:' + SPORTS[v.sport][1] + '"><b>' + esc(SPORTS[v.sport][0]) + '</b></span>';
  }
  function player(v) {
    var src = v.kind === 'yt' ? 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.id) + '?autoplay=1&rel=0&modestbranding=1&playsinline=1'
      : 'https://player.vimeo.com/video/' + encodeURIComponent(v.id) + '?autoplay=1&dnt=1&title=0&byline=0';
    return '<iframe src="' + src + '" title="' + esc(v.title) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
  }
  function credit(v) { return [v.rider ? 'Riding: ' + v.rider : '', v.by ? 'Filmed by ' + v.by : '', v.place || ''].filter(Boolean).map(esc).join(' · '); }
  function rideLink(v) {
    var sp = APP[v.sport];
    return sp ? '<a class="go" href="../?sport=' + sp + '#join">' + esc(SPORTS[v.sport][0]) + ' CREWS NEAR YOU</a>' : '<a class="go" href="../#join">FIND A CREW</a>';
  }
  function drawStage() {
    var el = document.getElementById('stage');
    var v = state.now || list.filter(function (x) { return x.featured; })[0] || list[0];
    el.classList.toggle('solo', !v);
    if (!v) {
      el.innerHTML = '<div class="screen empty"><div class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
        '<div class="soon"><b>THE FIRST EPISODES DROP SOON</b><p>We are picking the first line-up: kite, surf, MTB and MX. Got a clip? Send it in.</p></div></div>';
      return;
    }
    el.innerHTML = '<div class="screen" id="screen">' + (state.playing ? player(v) : '<button class="play" type="button" data-play="' + v.i + '" aria-label="Play ' + esc(v.title) + '">' + thumb(v, true) + '<span class="pbtn" aria-hidden="true">▶</span></button>') + '</div>' +
      '<div class="now"><span class="chip" style="background:' + SPORTS[v.sport][1] + '">' + esc(SPORTS[v.sport][0]) + '</span>' + (v.mins ? '<span class="mins">' + esc(v.mins) + '</span>' : '') +
      '<h2>' + esc(v.title) + '</h2><p class="cr">' + credit(v) + '</p>' + rideLink(v) + '</div>';
  }
  function drawChans() {
    var el = document.getElementById('chans'), have = {};
    list.forEach(function (v) { have[v.sport] = (have[v.sport] || 0) + 1; });
    var keys = Object.keys(SPORTS).filter(function (k) { return have[k]; });
    if (keys.length < 2) { el.innerHTML = ''; el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = ['all'].concat(keys).map(function (k) {
      return '<button type="button" data-chan="' + k + '" aria-pressed="' + (state.chan === k) + '">' + (k === 'all' ? 'ALL' : esc(SPORTS[k][0])) + '<small>' + (k === 'all' ? list.length : have[k]) + '</small></button>';
    }).join('');
  }
  function drawGrid() {
    var el = document.getElementById('grid'), L = list.filter(function (v) { return state.chan === 'all' || v.sport === state.chan; });
    if (!list.length) {
      el.innerHTML = Object.keys(SPORTS).slice(0, 6).map(function (k) {
        return '<div class="slot"><span class="slotk" style="background:' + SPORTS[k][1] + '">' + esc(SPORTS[k][0]) + ' CHANNEL</span><span>Coming soon</span></div>';
      }).join('');
      return;
    }
    el.innerHTML = L.map(function (v) {
      return '<button class="ep" type="button" data-play="' + v.i + '"><span class="th">' + thumb(v) + (v.mins ? '<span class="mins">' + esc(v.mins) + '</span>' : '') + '</span>' +
        '<span class="chip" style="background:' + SPORTS[v.sport][1] + '">' + esc(SPORTS[v.sport][0]) + '</span><b>' + esc(v.title) + '</b><small>' + credit(v) + '</small></button>';
    }).join('');
  }
  document.addEventListener('click', function (e) {
    var p = e.target.closest('[data-play]');
    if (p) { var v = list.filter(function (x) { return String(x.i) === p.getAttribute('data-play'); })[0]; if (v) { state.now = v; state.playing = true; drawStage(); document.getElementById('stage').scrollIntoView({ behavior: 'smooth', block: 'start' }); } return; }
    var c = e.target.closest('[data-chan]');
    if (c) { state.chan = c.getAttribute('data-chan'); try { history.replaceState(null, '', state.chan === 'all' ? location.pathname : '#' + state.chan); } catch (x) {} drawChans(); drawGrid(); }
  });
  drawStage(); drawChans(); drawGrid();
})();
