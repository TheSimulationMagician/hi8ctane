const { chromium } = require('playwright'); const fs = require('fs');
const lin = (h) => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => console.log('LOG', m.text()));
  await p.goto('file://' + __dirname + '/render.html');
  for (const j of jobs) {
    const P = Object.assign({}, j, { rim: lin(j.rim), face: lin(j.face), chev: j.chev ? lin(j.chev) : [1, 1, 1] });
    const t = Date.now();
    const url = await p.evaluate((P) => window.render(P), P);
    fs.writeFileSync(__dirname + '/' + j.out, Buffer.from(url.split(',')[1], 'base64'));
    console.log(j.out, (Date.now() - t) + 'ms');
  }
  await b.close();
})();
