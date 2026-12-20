/* Hi8ctane · a small QR code maker (2.43, for SWAP CARDS). Byte mode, error correction M, versions 1 to 6
   (up to 106 bytes: a hi8ctane.com link needs 30). Picks the mask with the lowest penalty, as the standard says.
   hi8qr(text) returns an SVG string, black squares on white with the 4-square quiet zone. */
(function () {
  var ECC = [0, 10, 16, 26, 18, 24, 16], BLK = [0, 1, 1, 1, 2, 2, 4];   // per version, level M
  function gmul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; }
  function rsDiv(n) { var r = []; for (var i = 0; i < n - 1; i++) r.push(0); r.push(1); var root = 1;
    for (i = 0; i < n; i++) { for (var j = 0; j < n; j++) { r[j] = gmul(r[j], root); if (j + 1 < n) r[j] ^= r[j + 1]; } root = gmul(root, 2); } return r; }
  function rsRem(data, div) { var r = div.map(function () { return 0; });
    data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= gmul(c, f); }); }); return r; }
  function rawMods(v) { var r = (16 * v + 128) * v + 64; if (v >= 2) { var na = Math.floor(v / 7) + 2; r -= (25 * na - 10) * na - 55; } return r; }
  function make(text) {
    var bytes = unescape(encodeURIComponent(text)).split('').map(function (c) { return c.charCodeAt(0); });
    var v = 1; while (v <= 6 && Math.floor(rawMods(v) / 8) - ECC[v] * BLK[v] < bytes.length + 2) v++;
    if (v > 6) throw new Error('too long for the QR');
    var size = v * 4 + 17, cap = Math.floor(rawMods(v) / 8) - ECC[v] * BLK[v];
    // the data bits: mode 0100, an 8-bit length, the bytes, a terminator, then pad bytes
    var bits = []; function put(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    put(4, 4); put(bytes.length, 8); bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    for (var p = 0xEC; bits.length < cap * 8; p ^= 0xEC ^ 0x11) put(p, 8);
    var data = []; for (var i = 0; i < bits.length; i += 8) { var b = 0; for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }
    // blocks, error correction, interleave
    var nb = BLK[v], el = ECC[v], raw = Math.floor(rawMods(v) / 8), nShort = nb - raw % nb, sLen = Math.floor(raw / nb), div = rsDiv(el), blocks = [], k = 0;
    for (i = 0; i < nb; i++) { var dat = data.slice(k, k + sLen - el + (i < nShort ? 0 : 1)); k += dat.length;
      var blk = dat.concat(rsRem(dat, div)); if (i < nShort) blk.splice(dat.length, 0, null); blocks.push(blk); }
    var all = []; for (i = 0; i < blocks[0].length; i++) blocks.forEach(function (bl) { if (bl[i] !== null && bl[i] !== undefined) all.push(bl[i]); });
    // the grid: finders, timing, alignment, format area, dark module
    var M = [], F = []; for (i = 0; i < size; i++) { M.push(new Array(size).fill(false)); F.push(new Array(size).fill(false)); }
    function set(x, y, d) { M[y][x] = d; F[y][x] = true; }
    for (i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var d = Math.max(Math.abs(dx), Math.abs(dy)), x = c[0] + dx, y = c[1] + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4); } });
    if (v >= 2) { var al = [6, size - 7];
      al.forEach(function (ax) { al.forEach(function (ay) { if ((ax === 6 && ay === 6) || (ax === 6 && ay === size - 7) || (ax === size - 7 && ay === 6)) return;
        for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); }); }
    function format(mask) {
      var d = mask, r = d; for (var i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);   // level M is 00
      var bt = ((d << 10) | r) ^ 0x5412, g = function (n) { return ((bt >>> n) & 1) === 1; };
      for (i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8));
      for (i = 9; i < 15; i++) set(14 - i, 8, g(i));
      for (i = 0; i < 8; i++) set(size - 1 - i, 8, g(i));
      for (i = 8; i < 15; i++) set(8, size - 15 + i, g(i));
      set(8, size - 8, true);
    }
    format(0);
    // the codewords, in the zigzag
    var n = 0;
    for (var right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) for (j = 0; j < 2; j++) { var x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
        if (!F[y][x] && n < all.length * 8) { M[y][x] = ((all[n >>> 3] >>> (7 - (n & 7))) & 1) === 1; n++; } } }
    var MASKS = [function (x, y) { return (x + y) % 2 === 0; }, function (x, y) { return y % 2 === 0; }, function (x) { return x % 3 === 0; }, function (x, y) { return (x + y) % 3 === 0; },
      function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; }, function (x, y) { return x * y % 2 + x * y % 3 === 0; },
      function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }];
    function apply(m) { for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) if (!F[y][x] && MASKS[m](x, y)) M[y][x] = !M[y][x]; }
    function penalty() {
      var s = 0, y, x, run, dark = 0;
      for (var pass = 0; pass < 2; pass++) for (y = 0; y < size; y++) { run = 1;
        for (x = 1; x <= size; x++) { var a = pass ? M[x - 1] && M[x - 1][y] : M[y][x - 1], b = x < size ? (pass ? M[x][y] : M[y][x]) : null;
          if (b === a) run++; else { if (run >= 5) s += run - 2; run = 1; } } }
      for (y = 0; y < size - 1; y++) for (x = 0; x < size - 1; x++) { var c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) s += 3; }
      var pat = [true, false, true, true, true, false, true];
      for (y = 0; y < size; y++) for (x = 0; x + 7 <= size; x++) { var h = true, w = true;
        for (var i = 0; i < 7; i++) { if (M[y][x + i] !== pat[i]) h = false; if (M[x + i][y] !== pat[i]) w = false; } if (h) s += 40; if (w) s += 40; }
      for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (M[y][x]) dark++;
      return s + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
    }
    var best = 0, bestP = Infinity;
    for (var m = 0; m < 8; m++) { apply(m); format(m); var pp = penalty(); if (pp < bestP) { bestP = pp; best = m; } apply(m); }
    apply(best); format(best);
    return M;
  }
  window.hi8qr = function (text) {
    var M = make(text), size = M.length, q = 4, d = '';
    for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) if (M[y][x]) d += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z';
    var w = size + q * 2;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + w + '" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="' + w + '" height="' + w + '" fill="#fff"/><path d="' + d + '" fill="#111"/></svg>';
  };
  window.hi8qrMatrix = make;
})();
