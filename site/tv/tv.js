/*
 * Hi8 TV (2.39): the blog. One video at a time is the video of the week (or of the month: videos.js says which), with a
 * few lines on why it's worth watching; every post has its own page (tv/?v=<slug>) to share, and the older ones sit in
 * the archive by month. Posts dated in the future stay hidden until their day, so a month can be lined up at once.
 *
 * Nothing loads from YouTube or Vimeo until someone presses play: before that, a YouTube video shows its thumbnail from
 * i.ytimg.com, a Vimeo video a branded card. Players use youtube-nocookie.com and Vimeo's do-not-track mode.
 * On the test site, ?demo=1 fills the page with posts marked EXAMPLE (no videos) to see the layout.
 */
(function () {
  'use strict';
  var SPORTS = { kite: ['KITE', '#1F7A6B'], wing: ['WING', '#6B3FA0'], surf: ['SURF', '#2BA3B5'], mtb: ['MTB', '#1A4FA0'], mx: ['MX', '#B5532B'],
    wake: ['WAKE', '#2E9B82'], skate: ['SKATE', '#111111'], snow: ['SNOW', '#5A94AB'], other: ['MORE', '#4A4538'] };
  var APP = { kite: 'kite', mtb: 'mtb', mx: 'mx' };
  var MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  var DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function parse(u) {
    u = String(u || '').trim(); var m;
    if ((m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/))) return { kind: 'yt', id: m[1] };
    if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/))) return { kind: 'vimeo', id: m[1] };
    return null;
  }
  function slugify(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'video'; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dt(s) { return new Date(s + 'T12:00:00Z'); }
  function addDays(s, n) { var d = dt(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function dayLabel(s) { var d = dt(s); return DAYS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()].slice(0, 3); }
  function longDate(s) { var d = dt(s); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()].slice(0, 3) + ' ' + d.getUTCFullYear(); }
  // ISO week: [year, week], Monday first
  function isoWeek(s) {
    var d = dt(s), day = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - day + 3);
    var y = d.getUTCFullYear(), j = new Date(Date.UTC(y, 0, 4));
    return [y, 1 + Math.round(((d - j) / 864e5 - 3 + ((j.getUTCDay() + 6) % 7)) / 7)];
  }

  // ---- the line-up
  var today = ymd(new Date());
  var DEMO = /[?&]demo=1\b/.test(location.search) && (/\/preview\//.test(location.pathname) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname));
  var CFG = window.HI8_TV || {}, RAW = Array.isArray(CFG) ? CFG : (CFG.posts || []);
  var EVERY = CFG.every === 'month' ? 'month' : 'week';
  if (DEMO) RAW = [
    { example: true, date: today, title: 'A Levante day', sport: 'kite', place: 'Tarifa', mins: '4:12',
      story: 'This is where the post goes: two or three lines on why this one is worth four minutes. Who rode it, what the wind did, the moment to wait for.\n\nUnder the video, the credits: who rode, who filmed, where. Then one tap to the crews for the same sport.' },
    { example: true, date: addDays(today, -7), title: 'Dune line', sport: 'mtb', place: 'Schoorl', mins: '2:40', story: 'An example post. A short write-up sits here.' },
    { example: true, date: addDays(today, -14), title: 'Winter swell', sport: 'surf', place: 'Zandvoort', mins: '6:05', story: 'An example post. A short write-up sits here.' },
    { example: true, date: addDays(today, -36), title: 'Hard pack', sport: 'mx', place: 'Martorelles', mins: '0:58', story: 'An example post. A short write-up sits here.' },
    { example: true, date: addDays(today, -43), title: 'Flat water, big air', sport: 'kite', place: 'Muiderberg', mins: '3:30', story: 'An example post. A short write-up sits here.' },
    { example: true, date: addDays(today, 7), title: 'Next week', sport: 'kite', story: 'Scheduled: hidden until its day.' }
  ];
  var seen = {};
  var all = RAW.map(function (v, i) {
    var p = v.example ? { kind: 'example', id: '' } : parse(v.url); if (!p) return null;
    var slug = v.slug ? slugify(v.slug) : slugify(v.title); while (seen[slug]) slug += '-2'; seen[slug] = 1;
    return Object.assign({}, v, p, { i: i, slug: slug, sport: SPORTS[v.sport] ? v.sport : 'other', date: /^\d{4}-\d{2}-\d{2}$/.test(v.date || '') ? v.date : null });
  }).filter(Boolean);
  var posts = all.filter(function (v) { return !v.date || v.date <= today; }).sort(function (a, b) { return (b.date || '') < (a.date || '') ? -1 : (b.date || '') > (a.date || '') ? 1 : a.i - b.i; });
  var next = all.filter(function (v) { return v.date && v.date > today; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; })[0] || null;
  // the week (or month) a post belongs to, and its label
  function period(s) { if (!s) return ''; if (EVERY === 'month') return s.slice(0, 7); var w = isoWeek(s); return w[0] + '-W' + w[1]; }
  function periodLabel(s) {
    if (EVERY === 'month') { var d = dt(s); return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); }
    var mon = addDays(s, -((dt(s).getUTCDay() + 6) % 7)), sun = addDays(mon, 6), a = dt(mon), b = dt(sun);
    return 'WEEK ' + isoWeek(s)[1] + ' · ' + a.getUTCDate() + (a.getUTCMonth() !== b.getUTCMonth() ? ' ' + MONTHS[a.getUTCMonth()].slice(0, 3) : '') + '–' + b.getUTCDate() + ' ' + MONTHS[b.getUTCMonth()].slice(0, 3);
  }
  // the newest post of each week (or month) is that period's pick
  var picks = {};
  posts.forEach(function (v) { var k = period(v.date); if (k && !picks[k]) picks[k] = v.slug; });
  function isPick(v) { return !!v.date && picks[period(v.date)] === v.slug; }
  var PICK = EVERY === 'month' ? 'VIDEO OF THE MONTH' : 'VIDEO OF THE WEEK';

  // ---- pieces
  function meta(v) { var m = [v.date ? longDate(v.date) : '', v.mins || ''].filter(Boolean).join(' · '); return '<div class="meta">' + chip(v) + (m ? '<span class="mins">' + esc(m) + '</span>' : '') + '</div>'; }
  function chip(v) { return '<span class="chip" style="background:' + SPORTS[v.sport][1] + '">' + esc(SPORTS[v.sport][0]) + '</span>'; }
  function stamp(v) { return v.example ? '<span class="xmp">EXAMPLE</span>' : ''; }
  function thumb(v, big) {
    if (v.kind === 'yt') return '<img src="https://i.ytimg.com/vi/' + esc(v.id) + '/hqdefault.jpg" alt=""' + (big ? '' : ' loading="lazy"') + '>';
    return '<span class="vimeo" style="background-color:' + SPORTS[v.sport][1] + '"><b>' + esc(SPORTS[v.sport][0]) + '</b></span>';
  }
  function player(v) {
    if (v.kind === 'example') return '<div class="xplay"><b>EXAMPLE POST</b><span>The video plays here.</span></div>';
    var src = v.kind === 'yt' ? 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.id) + '?autoplay=1&rel=0&modestbranding=1&playsinline=1'
      : 'https://player.vimeo.com/video/' + encodeURIComponent(v.id) + '?autoplay=1&dnt=1&title=0&byline=0';
    return '<iframe src="' + src + '" title="' + esc(v.title) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
  }
  function screen(v) {
    return '<div class="screen" data-screen="' + esc(v.slug) + '"><button class="play" type="button" data-play="' + esc(v.slug) + '" aria-label="Play ' + esc(v.title) + '">' + thumb(v, true) +
      '<span class="pbtn" aria-hidden="true">▶</span></button>' + stamp(v) + '</div>';
  }
  // when a player can't play here (the owner turned embedding off, a blocker, a consent wall), the video still opens
  function watchOut(v) {
    if (v.kind === 'example') return '';
    var u = v.kind === 'yt' ? 'https://www.youtube.com/watch?v=' + encodeURIComponent(v.id) : 'https://vimeo.com/' + encodeURIComponent(v.id);
    return '<a class="out" href="' + esc(u) + '" target="_blank" rel="noopener">Won\'t play? Watch it on ' + (v.kind === 'yt' ? 'YouTube' : 'Vimeo') + ' ↗</a>';
  }
  function credit(v) { return [v.rider ? 'Riding: ' + v.rider : '', v.by ? 'Filmed by ' + v.by : '', v.channel ? 'Video by ' + v.channel : '', v.place || ''].filter(Boolean).map(esc).join(' · '); }
  function paras(t) { return String(t || '').split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean); }
  function rideLink(v, cls) {
    var sp = APP[v.sport];
    return sp ? '<a class="go' + (cls ? ' ' + cls : '') + '" href="../?sport=' + sp + '#join">' + esc(SPORTS[v.sport][0]) + ' CREWS NEAR YOU</a>' : '<a class="go' + (cls ? ' ' + cls : '') + '" href="../#join">FIND A CREW</a>';
  }
  function q(slug) { return '?v=' + encodeURIComponent(slug) + (DEMO ? '&demo=1' : ''); }
  function link(v) { return location.origin + location.pathname + '?v=' + encodeURIComponent(v.slug); }
  function share(v) {
    var u = link(v), wa = 'https://wa.me/?text=' + encodeURIComponent(v.title + ' · Hi8 TV ' + u);
    return '<div class="share" role="group" aria-label="Share this video"><button type="button" class="sh" data-copy="' + esc(u) + '">COPY LINK</button>' +
      '<a class="sh" href="' + esc(wa) + '" target="_blank" rel="noopener">WHATSAPP</a>' +
      (navigator.share ? '<button type="button" class="sh" data-share="' + esc(v.slug) + '">SHARE…</button>' : '') + '</div>';
  }
  function kick(v) {
    var latest = posts[0] === v && period(v.date) !== period(today);
    return v.date ? '<span class="pick">★ ' + (isPick(v) ? (latest ? 'THE LATEST ' + (EVERY === 'month' ? 'MONTHLY PICK' : 'WEEKLY PICK') : PICK) : 'ALSO ON HI8 TV') + '</span><span class="per">' + esc(periodLabel(v.date)) + '</span>' : '';
  }
  function card(v) {
    return '<a class="ep" href="' + q(v.slug) + '" data-post="' + esc(v.slug) + '"><span class="th">' + thumb(v) + (v.mins ? '<span class="mins">' + esc(v.mins) + '</span>' : '') + stamp(v) + '</span>' +
      '<span class="epm">' + chip(v) + (v.date ? '<span>' + esc(dayLabel(v.date)) + '</span>' : '') + (isPick(v) ? '<span class="wk">★ ' + esc(EVERY === 'month' ? MONTHS[dt(v.date).getUTCMonth()].slice(0, 3) : 'WEEK ' + isoWeek(v.date)[1]) + '</span>' : '') + '</span>' +
      '<b>' + esc(v.title) + '</b><small>' + credit(v) + '</small></a>';
  }

  // ---- the front page: the pick, the channels, the archive
  var state = { chan: 'all' };
  try { var h0 = (location.hash || '').replace('#', ''); if (SPORTS[h0]) state.chan = h0; } catch (e) { /* no hash */ }
  function drawFeature() {
    var el = $('feature'), v = posts[0];
    el.classList.toggle('solo', !v);
    if (!v) {
      el.innerHTML = '<div class="screen empty"><div class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
        '<div class="soon"><b>THE FIRST ' + PICK + ' DROPS SOON</b><p>We are picking the first ones: kite, surf, MTB and MX. Got a clip? Send it in.</p></div></div>';
      return;
    }
    var p = paras(v.story);
    el.innerHTML = screen(v) + '<div class="now"><div class="kick">' + kick(v) + '</div>' + meta(v) +
      '<h2>' + esc(v.title) + '</h2><p class="cr">' + credit(v) + '</p>' + watchOut(v) + (p[0] ? '<p class="exc">' + esc(p[0]) + '</p>' : '') +
      '<div class="acts"><a class="go" href="' + q(v.slug) + '" data-post="' + esc(v.slug) + '">' + (p.length ? 'READ THE POST' : 'OPEN THE POST') + '</a>' + rideLink(v, 'wh') + '</div>' + share(v) +
      '<p class="nextup"><i aria-hidden="true"></i>' + (next ? 'NEXT VIDEO: <b>' + esc(dayLabel(next.date)) + '</b>' : 'A NEW ONE EVERY ' + (EVERY === 'month' ? 'MONTH' : 'WEEK')) + '</p></div>';
    drawLineup();
  }
  // the line-up: what's coming, as sealed tapes (the day and the channel, never the title: that's the surprise)
  function drawLineup() {
    var el = $('lineup'); if (!el) return;
    var up = all.filter(function (v) { return v.date && v.date > today; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).slice(0, 5);
    el.hidden = !up.length; if (!up.length) { el.innerHTML = ''; return; }
    el.innerHTML = '<h3><span class="rec" aria-hidden="true"></span>ON THE SHELF<small>' + up.length + ' LINED UP</small></h3><div class="tapes">' + up.map(function (v) {
      return '<div class="tape" style="--sp:' + SPORTS[v.sport][1] + '"><span class="spool" aria-hidden="true"></span><span class="lab"><b>' + esc(dayLabel(v.date)) + '</b>' + esc(SPORTS[v.sport][0]) + ' · SEALED</span></div>';
    }).join('') + '</div>';
  }
  function drawChans() {
    var el = $('chans'), have = {};
    posts.forEach(function (v) { have[v.sport] = (have[v.sport] || 0) + 1; });
    var keys = Object.keys(SPORTS).filter(function (k) { return have[k]; });
    if (keys.length < 2) { el.innerHTML = ''; el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = ['all'].concat(keys).map(function (k) {
      return '<button type="button" data-chan="' + k + '" aria-pressed="' + (state.chan === k) + '">' + (k === 'all' ? 'ALL' : esc(SPORTS[k][0])) + '<small>' + (k === 'all' ? posts.length : have[k]) + '</small></button>';
    }).join('');
  }
  function drawArchive() {
    var el = $('archive');
    if (!posts.length) {
      el.innerHTML = '<div class="grid">' + Object.keys(SPORTS).slice(0, 6).map(function (k) {
        return '<div class="slot"><span class="slotk" style="background:' + SPORTS[k][1] + '">' + esc(SPORTS[k][0]) + ' CHANNEL</span><span>Coming soon</span></div>';
      }).join('') + '</div>';
      return;
    }
    var L = posts.slice(1).filter(function (v) { return state.chan === 'all' || v.sport === state.chan; });
    if (state.chan !== 'all' && posts[0].sport === state.chan) L.unshift(posts[0]);
    if (!L.length) { el.innerHTML = '<p class="none">' + (posts.length === 1 ? 'This is the first one. The archive starts here.' : 'Nothing on this channel yet.') + '</p>'; return; }
    var groups = [], by = {};
    L.forEach(function (v) { var k = v.date ? v.date.slice(0, 7) : 'undated'; if (!by[k]) { by[k] = []; groups.push(k); } by[k].push(v); });
    el.innerHTML = groups.map(function (k) {
      var lab = k === 'undated' ? 'MORE' : MONTHS[Number(k.slice(5, 7)) - 1] + ' ' + k.slice(0, 4);
      return '<section class="month" aria-label="' + esc(lab) + '"><h3>' + esc(lab) + '<small>' + by[k].length + ' VIDEO' + (by[k].length > 1 ? 'S' : '') + '</small></h3><div class="grid">' + by[k].map(card).join('') + '</div></section>';
    }).join('');
  }

  // ---- one post: the video, the write-up, share, the crews, older and newer
  function drawPost(v) {
    var i = posts.indexOf(v), newer = i > 0 ? posts[i - 1] : null, older = i >= 0 && i < posts.length - 1 ? posts[i + 1] : null;
    var more = posts.filter(function (x) { return x !== v && x !== newer && x !== older; }).slice(0, 3);
    $('post').innerHTML = '<a class="back" href="./' + (DEMO ? '?demo=1' : '') + '" data-home="1">← ALL VIDEOS</a>' +
      '<div class="kick">' + kick(v) + '</div><h1 class="ph">' + esc(v.title) + '</h1>' +
      meta(v) +
      screen(v) + '<p class="cr big">' + credit(v) + '</p>' + watchOut(v) +
      '<div class="story">' + paras(v.story).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' +
      share(v) + '<div class="ridebox"><b>WATCHED IT? GO RIDE.</b><p>Same-day crews for kite, MTB and MX: the forecast for every spot, riders at your level and a seat in the car. Free.</p>' + rideLink(v) + '</div>' +
      (newer || older ? '<nav class="pn" aria-label="More posts">' + (older ? '<a href="' + q(older.slug) + '" data-post="' + esc(older.slug) + '"><small>← OLDER</small>' + esc(older.title) + '</a>' : '<span></span>') +
        (newer ? '<a class="nw" href="' + q(newer.slug) + '" data-post="' + esc(newer.slug) + '"><small>NEWER →</small>' + esc(newer.title) + '</a>' : '') + '</nav>' : '') +
      (more.length ? '<section class="more"><h3>MORE FROM HI8 TV</h3><div class="grid">' + more.map(card).join('') + '</div></section>' : '');
    document.title = v.title + ' · Hi8 TV';
  }

  // ---- routing: ?v=<slug> is a post, anything else the front page
  function route() {
    var q = (location.search.match(/[?&]v=([^&#]+)/) || [])[1], slug = q ? decodeURIComponent(q) : null;
    var v = slug ? posts.filter(function (x) { return x.slug === slug; })[0] : null;
    var home = !v;
    $('home').hidden = !home; $('post').hidden = home; document.querySelector('.mast').hidden = !home;
    $('gone').hidden = !(slug && !v);
    if (v) drawPost(v);
    else { document.title = 'Hi8 TV · action sports, then go ride'; drawFeature(); drawChans(); drawArchive(); }
  }
  function go(href) {
    try { history.pushState(null, '', href); } catch (e) { location.href = href; return; }
    route(); window.scrollTo(0, 0);
  }
  window.addEventListener('popstate', route);
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var t = e.target.closest('[data-play],[data-post],[data-home],[data-chan],[data-copy],[data-share]'); if (!t) return;
    if (t.hasAttribute('data-play')) {
      var v = posts.filter(function (x) { return x.slug === t.getAttribute('data-play'); })[0], sc = t.closest('.screen');
      if (v && sc) { sc.innerHTML = player(v) + stamp(v); sc.classList.add('on'); }
      return;
    }
    if (t.hasAttribute('data-post')) { e.preventDefault(); go(q(t.getAttribute('data-post'))); return; }
    if (t.hasAttribute('data-home')) { e.preventDefault(); go(location.pathname + (DEMO ? '?demo=1' : '')); return; }
    if (t.hasAttribute('data-chan')) {
      state.chan = t.getAttribute('data-chan');
      try { history.replaceState(null, '', location.pathname + location.search + (state.chan === 'all' ? '' : '#' + state.chan)); } catch (x) { /* fine */ }
      drawChans(); drawArchive(); return;
    }
    if (t.hasAttribute('data-copy')) {
      var u = t.getAttribute('data-copy'), done = function () { t.textContent = 'LINK COPIED ✓'; setTimeout(function () { t.textContent = 'COPY LINK'; }, 2200); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, function () { window.prompt('Copy this link:', u); });
      else window.prompt('Copy this link:', u);
      return;
    }
    if (t.hasAttribute('data-share')) {
      var s = posts.filter(function (x) { return x.slug === t.getAttribute('data-share'); })[0];
      if (s && navigator.share) navigator.share({ title: s.title + ' · Hi8 TV', url: link(s) }).catch(function () { /* closed */ });
    }
  });
  if (DEMO) { var b = $('demo'); if (b) b.hidden = false; }
  var ld = $('lede'); if (ld) ld.textContent = 'Every ' + EVERY + ' we pick one action-sports video worth your time and say why: kite, surf, MTB and MX, with every rider and filmer credited. When one gets you going, the crew is one tap away.';
  route();
})();
