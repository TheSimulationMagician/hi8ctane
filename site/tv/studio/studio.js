/*
 * Hi8 TV studio (2.45): a form that writes a post for videos.js. Paste a link, pick a sport, write two lines; the
 * preview is the real card. It changes nothing by itself: the post is copied and pasted into videos.js on GitHub.
 * Titles and channel names come from YouTube's or Vimeo's public oEmbed (only after a link is pasted). Draft kept on
 * this device only.
 */
(function () {
  'use strict';
  var SPORTS = { kite: ['KITE', '#1F7A6B'], wing: ['WING', '#6B3FA0'], surf: ['SURF', '#2BA3B5'], mtb: ['MTB', '#1A4FA0'], mx: ['MX', '#B5532B'],
    wake: ['WAKE', '#2E9B82'], skate: ['SKATE', '#111111'], snow: ['SNOW', '#5A94AB'], other: ['MORE', '#4A4538'] };
  var M3 = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], D3 = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function parse(u) {
    u = String(u || '').trim(); var m;
    if ((m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/))) return { kind: 'yt', id: m[1], url: 'https://www.youtube.com/watch?v=' + m[1] };
    if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/))) return { kind: 'vimeo', id: m[1], url: 'https://vimeo.com/' + m[1] };
    return null;
  }
  function slugify(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'video'; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dt(s) { return new Date(s + 'T12:00:00Z'); }
  function addDays(s, n) { var d = dt(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function dayLabel(s) { var d = dt(s); return D3[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + M3[d.getUTCMonth()]; }
  function js(s) { return "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n') + "'"; }

  var CFG = window.HI8_TV || {}, POSTS = (Array.isArray(CFG) ? CFG : CFG.posts || []).filter(function (p) { return p && p.date; });
  var taken = {}; POSTS.forEach(function (p) { taken[p.date] = p; });
  var today = ymd(new Date());
  var KEY = 'hi8.tv.draft';
  var S = { url: '', sport: '', title: '', cred: 'rider', rider: '', by: '', channel: '', place: '', mins: '', story: '', date: '', auto: {} };
  try { var d0 = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d0) S = Object.assign(S, d0); } catch (e) { /* no storage */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* fine */ } }

  // the next free Mondays (the day a new pick goes up), and today
  function freeMondays(n) {
    var out = [], d = today, k = 0;
    while (((dt(d).getUTCDay() + 6) % 7) !== 0) d = addDays(d, 1);
    while (out.length < n && k++ < 60) { if (!taken[d]) out.push(d); d = addDays(d, 7); }
    return out;
  }
  if (!S.date) S.date = freeMondays(1)[0];

  // ---- the form
  $('sports').innerHTML = Object.keys(SPORTS).map(function (k) {
    return '<button type="button" data-sport="' + k + '" style="--c:' + SPORTS[k][1] + '" aria-pressed="false">' + SPORTS[k][0] + '</button>';
  }).join('');
  function drawDays() {
    var opts = freeMondays(4); if (opts.indexOf(today) < 0 && !taken[today]) opts.unshift(today);
    if (S.date && opts.indexOf(S.date) < 0) opts.push(S.date);
    $('days').innerHTML = opts.map(function (d) {
      return '<button type="button" data-day="' + d + '" aria-pressed="' + (S.date === d) + '"><b>' + (d === today ? 'TODAY' : esc(dayLabel(d))) + '</b><small>' + (d === today ? 'goes up now' : taken[d] ? 'already taken' : 'free') + '</small></button>';
    }).join('');
    $('date').value = S.date || '';
  }
  function fill() {
    ['url', 'title', 'rider', 'by', 'channel', 'place', 'mins', 'story'].forEach(function (k) { if ($(k).value !== S[k]) $(k).value = S[k]; });
    [].forEach.call(document.querySelectorAll('[data-sport]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-sport') === S.sport)); });
    [].forEach.call(document.querySelectorAll('[data-cred]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-cred') === S.cred)); });
    $('credRider').hidden = S.cred !== 'rider'; $('credChan').hidden = S.cred !== 'channel';
    drawDays();
  }

  // ---- title and channel from the video's own page (public oEmbed), only into empty fields
  var looked = '';
  function lookup(p) {
    if (!p || looked === p.url) return; looked = p.url;
    var u = p.kind === 'yt' ? 'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(p.url) : 'https://vimeo.com/api/oembed.json?url=' + encodeURIComponent(p.url);
    $('urlHint').textContent = 'Looking up the title…';
    fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
      if (j.title && (!S.title || S.auto.title === S.title)) { S.title = String(j.title).slice(0, 70); S.auto.title = S.title; }
      if (j.author_name && (!S.channel || S.auto.channel === S.channel)) { S.channel = j.author_name; S.auto.channel = S.channel; if (!S.rider && !S.by) S.cred = 'channel'; }
      $('urlHint').textContent = '✓ Found it. Shorten the title if you like.'; fill(); draw();
    }).catch(function () { $('urlHint').textContent = '✓ Link works. Type the title yourself (the video\'s page didn\'t answer).'; });
  }

  // ---- the post, the preview, the line-up
  function problems() {
    var p = [];
    if (!parse(S.url)) p.push('a YouTube or Vimeo link');
    else if (dupe()) p.push('a different video');
    if (!S.sport) p.push('the sport');
    if (!S.title.trim()) p.push('a title');
    if (S.cred === 'rider' ? !(S.rider.trim() || S.by.trim()) : !S.channel.trim()) p.push('the credit');
    if (!S.story.trim()) p.push('a line on why');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(S.date || '')) p.push('a day');
    return p;
  }
  function dupe() { var v = parse(S.url); return v && POSTS.filter(function (x) { var y = parse(x.url); return y && y.kind === v.kind && y.id === v.id; })[0]; }
  function post() {
    var v = parse(S.url), slug = slugify(S.title), n = 2; while (POSTS.some(function (x) { return slugify(x.slug || x.title) === slug; })) slug = slugify(S.title) + '-' + n++;
    var f = ["date: " + js(S.date), "url: " + js(v.url), "title: " + js(S.title.trim()), "slug: " + js(slug), "sport: " + js(S.sport)];
    if (S.cred === 'rider') { if (S.rider.trim()) f.push('rider: ' + js(S.rider.trim())); if (S.by.trim()) f.push('by: ' + js(S.by.trim())); }
    else f.push('channel: ' + js(S.channel.trim()));
    if (S.place.trim()) f.push('place: ' + js(S.place.trim()));
    if (S.mins.trim()) f.push('mins: ' + js(S.mins.trim()));
    f.push('story: ' + js(S.story.trim()));
    return '    { ' + f.join(', ') + ' },';
  }
  function credit() {
    return (S.cred === 'rider' ? [S.rider ? 'Riding: ' + S.rider : '', S.by ? 'Filmed by ' + S.by : ''] : [S.channel ? 'Video by ' + S.channel : '']).concat([S.place]).filter(Boolean).map(esc).join(' · ');
  }
  function draw() {
    var v = parse(S.url), sp = SPORTS[S.sport] || SPORTS.other, paras = S.story.split(/\n\s*\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    var th = v && v.kind === 'yt' ? '<img src="https://i.ytimg.com/vi/' + esc(v.id) + '/hqdefault.jpg" alt="">' : '<span class="vimeo" style="background-color:' + sp[1] + '"><b>' + esc(v ? sp[0] : 'PASTE A LINK') + '</b></span>';
    $('preview').innerHTML = '<p class="pvk">PREVIEW · ' + (S.date ? (S.date <= today ? 'GOES UP NOW' : 'GOES UP ' + esc(dayLabel(S.date))) : 'NO DAY YET') + '</p>' +
      '<div class="screen"><span class="play">' + th + '<span class="pbtn" aria-hidden="true">▶</span></span></div>' +
      '<div class="now"><div class="kick"><span class="pick">★ VIDEO OF THE WEEK</span></div>' +
      '<div class="meta"><span class="chip" style="background:' + sp[1] + '">' + esc(S.sport ? sp[0] : 'SPORT?') + '</span>' + (S.mins ? '<span class="mins">' + esc(S.mins) + '</span>' : '') + '</div>' +
      '<h2>' + esc(S.title || 'YOUR TITLE') + '</h2><p class="cr">' + (credit() || 'Who rode · who filmed') + '</p>' +
      (paras.length ? paras.map(function (p) { return '<p class="exc">' + esc(p) + '</p>'; }).join('') : '<p class="exc mute">Why it\'s worth watching.</p>') + '</div>';
    var miss = problems();
    $('copy').disabled = !!miss.length;
    $('copy').textContent = miss.length ? 'STILL NEEDS: ' + miss.join(', ').toUpperCase() : 'COPY THE POST';
    $('out').value = miss.length ? '' : post();
    $('count').textContent = S.story.length;
    var dp = dupe(); $('urlHint').hidden = !!dp; $('dupe').hidden = !dp; if (dp) $('dupe').textContent = 'Already on Hi8 TV: "' + dp.title + '" (' + dayLabel(dp.date) + '). Paste another link.';
    var q = POSTS.concat(miss.length ? [] : [{ date: S.date, title: S.title, sport: S.sport, mine: 1 }]).sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 8);
    $('queue').innerHTML = q.map(function (p) {
      var c = (SPORTS[p.sport] || SPORTS.other);
      return '<li class="' + (p.mine ? 'mine' : p.date > today ? 'up' : 'live') + '"><span class="qd">' + esc(dayLabel(p.date)) + '</span><span class="chip" style="background:' + c[1] + '">' + esc(c[0]) + '</span><span class="qt">' + esc(p.title) + '</span><small>' + (p.mine ? 'THIS ONE' : p.date > today ? 'LINED UP' : 'LIVE') + '</small></li>';
    }).join('');
    save();
  }

  // ---- events
  var f = $('f');
  f.addEventListener('submit', function (e) { e.preventDefault(); });
  f.addEventListener('input', function (e) {
    var id = e.target.id;
    if (id === 'date') { S.date = e.target.value; drawDays(); draw(); return; }
    if (id in S) S[id] = e.target.value;
    if (id === 'url') { var p = parse(S.url); $('urlHint').textContent = p ? '✓ ' + (p.kind === 'yt' ? 'YouTube' : 'Vimeo') + ' link' : (S.url ? 'That isn\'t a YouTube or Vimeo link yet.' : 'YouTube (watch, youtu.be, shorts) or Vimeo.'); clearTimeout(f.t); f.t = setTimeout(function () { lookup(p); }, 350); }
    draw();
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-sport],[data-cred],[data-day],#copy,#clear'); if (!t) return;
    if (t.hasAttribute('data-sport')) S.sport = t.getAttribute('data-sport');
    else if (t.hasAttribute('data-cred')) S.cred = t.getAttribute('data-cred');
    else if (t.hasAttribute('data-day')) S.date = t.getAttribute('data-day');
    else if (t.id === 'copy') {
      var txt = $('out').value, ok = function () { t.textContent = 'COPIED ✓ NOW OPEN GITHUB'; t.classList.add('done'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { $('out').select(); });
      else $('out').select();
      return;
    } else if (t.id === 'clear') { S = { url: '', sport: '', title: '', cred: 'rider', rider: '', by: '', channel: '', place: '', mins: '', story: '', date: freeMondays(1)[0], auto: {} }; looked = ''; $('urlHint').textContent = 'YouTube (watch, youtu.be, shorts) or Vimeo.'; }
    fill(); draw();
  });
  fill(); draw();
  if (parse(S.url)) looked = parse(S.url).url;
})();
