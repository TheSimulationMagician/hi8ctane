// Adds a Content-Security-Policy and a framing guard to every page of the live site, at deploy time.
// GitHub Pages can't send security headers, so the policy goes in a <meta> as the first thing in <head>:
//   * scripts only from hi8ctane.com itself, plus the exact inline scripts each page has (by hash): a script someone
//     manages to slip into a crew name or a chat message doesn't run, so it can't read the rider's key;
//   * the site talks only to its Supabase project and Open-Meteo (the world map: its map tiles too);
//   * no plugins, no <base> tricks, forms post only to the site.
// The design-runtime pages (support.js) build their screens with new Function, so those pages also allow eval.
// Hi8 TV (tv/, 2.38) may show YouTube thumbnails and, after a press on play, a YouTube (nocookie) or Vimeo player.
// The front page shows the latest video's thumbnail (it loads tv/videos.js), so i.ytimg.com is allowed there for images.
// 2.42: the front page's clear TV plays the archive after a press on PLAY, so pages that load tv/videos.js may frame the
// same players as Hi8 TV.
// youtube.com is allowed too: the nocookie player hands some videos over to it (consent, age checks, owner limits),
// and a frame the policy refuses shows as "blocked".
// Framing (clickjacking) can't be blocked by a meta tag, so a tiny inline script hides the page when another site
// shows it inside a frame.
// Usage: node scripts/csp.mjs <siteDir> [extra connect source …]   (tests pass their local server)
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

const [dir = 'site', ...extra] = process.argv.slice(2);
const cfg = readFileSync(join(dir, 'config.js'), 'utf8');
const supa = (cfg.match(/supabaseUrl:\s*["'](https:\/\/[a-z0-9-]+\.supabase\.co)/) || [])[1] || 'https://*.supabase.co';
const METEO = ['https://api.open-meteo.com', 'https://marine-api.open-meteo.com', 'https://customer-api.open-meteo.com', 'https://customer-marine-api.open-meteo.com'];
const GUARD = "if(window.top!==window.self){try{if(window.top.location.origin!==location.origin)throw 0}catch(e){document.documentElement.style.visibility='hidden'}}";
const sha = (s) => "'sha256-" + createHash('sha256').update(s, 'utf8').digest('base64') + "'";

function pages(d) {
  return readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? pages(p) : n.endsWith('.html') ? [p] : []; });
}

let n = 0;
for (const f of pages(dir)) {
  let h = readFileSync(f, 'utf8');
  if (/http-equiv=["']Content-Security-Policy/i.test(h) || !/<head>/i.test(h)) continue;
  // inline scripts the browser runs (not the design runtime's text/x-dc blocks, not JSON)
  const inline = [...h.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .filter((m) => !/\ssrc=/i.test(m[1] || '') && !/type=["'](text\/x-dc|application\/(ld\+)?json)["']/i.test(m[1] || ''))
    .map((m) => m[2]);
  const dc = /support\.js/.test(h), world = /maplibre|world\.js/.test(h), mix = /mixcloud/i.test(h), tv = /src="tv\.js(\?[^"]*)?"/.test(h), tvx = tv || /tv\/videos\.js/.test(h);   // the deploy stamps ?v=<version> on scripts
  const csp = [
    "default-src 'self'",
    "script-src 'self' " + [GUARD, ...inline].map(sha).join(' ') + (dc ? " 'unsafe-eval'" : ''),
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: " + supa + (world ? ' https://tiles.openfreemap.org https://s3.amazonaws.com' : '') + (tvx ? ' https://i.ytimg.com' : ''),
    "connect-src 'self' " + [supa, ...METEO, ...(world ? ['https://tiles.openfreemap.org', 'https://s3.amazonaws.com'] : []), ...extra].join(' '),
    "worker-src 'self' blob:",
    'frame-src ' + (mix ? 'https://www.mixcloud.com' : tvx ? 'https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com' : "'none'"),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "manifest-src 'self'",
  ].join('; ');
  const tag = '<meta http-equiv="Content-Security-Policy" content="' + csp + '">\n<script>' + GUARD + '</script>\n';
  // first thing in <head> (after the charset), so it covers everything that loads after it
  h = /<meta charset="utf-8">\n?/i.test(h) ? h.replace(/(<meta charset="utf-8">\n?)/i, '$1' + tag) : h.replace(/<head>\n?/i, '$&' + tag);
  writeFileSync(f, h); n++;
}
console.log('content security policy on ' + n + ' pages (Supabase: ' + supa + ')');
