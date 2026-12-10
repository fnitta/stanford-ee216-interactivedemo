/* MOS capacitor demo: UI and drawing. Depends on mosphysics.js (window.MOS). */
(function () {
  'use strict';
  var M = window.MOS, K = M.K;
  var $ = function (id) { return document.getElementById(id); };
  var DEFAULTS = { na: 17, diel: 'SiO2', tox: 10, phim: 4.10, qf: 0, vg: 0, noox: false };
  var tab = 'charge';
  var L = 70, R = 740;                                  // shared plot x-limits (px)
  var COL = { ox: '#7f77dd', si: '#d85a30', blue: '#2d6cc0', ink: '#1d2430', muted: '#5b6575',
              grid: '#e6e9ed', metal: '#c9ced6', oxFill: '#e7e3f8', dep: '#e3eefb', green: '#2f6f68' };

  // ---------- formatting ----------
  function sup(n) { var m = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
    return String(n).split('').map(function (c) { return m[c] || c; }).join(''); }
  function sci(x, d) {
    if (!isFinite(x)) return '—';
    if (x === 0) return '0';
    var e = Math.floor(Math.log10(Math.abs(x))), m = x / Math.pow(10, e);
    if (Math.abs(m) >= 9.995) { m /= 10; e += 1; }
    return m.toFixed(d === undefined ? 1 : d) + '×10' + sup(e);
  }
  function f(x, d) { return isFinite(x) ? x.toFixed(d === undefined ? 2 : d) : '—'; }
  function sg(x, d) { return (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(d === undefined ? 2 : d); }

  // ---------- inputs ----------
  function params() {
    return { NA: Math.pow(10, +$('na').value), diel: $('diel').value, toxNm: +$('tox').value,
             phiM: +$('phim').value, Qf: +$('qf').value, noOx: $('noox').checked };
  }
  function setInputs(o) {
    if (o.na !== undefined) $('na').value = o.na;
    if (o.diel !== undefined) $('diel').value = o.diel;
    if (o.tox !== undefined) $('tox').value = o.tox;
    if (o.phim !== undefined) $('phim').value = o.phim;
    if (o.qf !== undefined) $('qf').value = o.qf;
    if (o.vg !== undefined) $('vg').value = Math.max(-3, Math.min(3, Math.round(o.vg * 100) / 100));
    if (o.noox !== undefined) $('noox').checked = o.noox;
  }

  // ---------- reference ranges (fixed while V changes, so the plots don't rescale) ----------
  function refs(p, b) {
    var a = M.state(p, -3, b), c = M.state(p, 3, b);
    var QG = Math.max(Math.abs(a.QG), Math.abs(c.QG), 1e-12);
    var E = Math.max(Math.abs(a.Eox), Math.abs(c.Eox), Math.abs(a.Es0), Math.abs(c.Es0), 1);
    var pm = function (V) { return V - b.PhiMS; };
    var xmax = Math.max(1.4 * b.xdmax * 1e7, p.noOx ? 1.12 * c.xd * 1e7 : 0, 30);
    return { QG: QG, E: E * 1.12, phiLo: Math.min(pm(-3), 0) - 0.15,
             phiHi: Math.max(pm(3), 2 * b.phif) + 0.15, xmaxNm: xmax };
  }

  // ---------- shared x geometry (metal | dielectric | Si) ----------
  function geom(p, rf) {
    var xm = 110, W = R - xm, tox = p.noOx ? 0 : p.toxNm, oxPx, scale, toScale = true;
    if (p.noOx) { oxPx = 0; scale = W / rf.xmaxNm; }
    else {
      scale = W / (rf.xmaxNm + tox); oxPx = tox * scale;
      if (oxPx < 26) { oxPx = 26; scale = (W - oxPx) / rf.xmaxNm; toScale = false; }
    }
    var x0 = xm + oxPx;
    return { xm: xm, x0: x0, scale: scale, toScale: toScale, tox: tox,
             X: function (nm) { return nm < 0 ? x0 + nm * (oxPx / Math.max(tox, 1e-9)) : x0 + nm * scale; } };
  }

  // ---------- svg helpers ----------
  function line(x1, y1, x2, y2, c, w, dash, extra) {
    return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) +
      '" stroke="' + c + '" stroke-width="' + (w || 1) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + (extra || '') + '/>';
  }
  function rect(x, y, w, h, fill, extra) {
    if (h < 0) { y += h; h = -h; }
    return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + Math.max(w, 0).toFixed(1) + '" height="' + Math.max(h, 0).toFixed(1) + '" fill="' + fill + '"' + (extra || '') + '/>';
  }
  function text(x, y, s, opt) {
    opt = opt || {};
    return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="' + (opt.size || 12) + '" fill="' + (opt.c || COL.ink) +
      '" text-anchor="' + (opt.a || 'start') + '"' + (opt.w ? ' font-weight="' + opt.w + '"' : '') + '>' + s + '</text>';
  }
  function path(pts, c, w, dash) {
    var d = pts.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ');
    return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 2) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' stroke-linejoin="round"/>';
  }
  var ARROW = '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2d6cc0"/></marker></defs>';

  function niceStep(range, n) {
    var raw = range / n, e = Math.pow(10, Math.floor(Math.log10(raw))), r = raw / e;
    return (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * e;
  }

  // Profile-chart frame: regions, axes, x ticks. Returns y mapper.
  function frame(p, g, s, yLo, yHi, ylabel, yfmt) {
    var T = 24, B = 290, Y = function (v) { return B - (v - yLo) / (yHi - yLo) * (B - T); };
    var o = '';
    o += rect(L, T, g.xm - L, B - T, '#eef0f3');
    if (!p.noOx) o += rect(g.xm, T, g.x0 - g.xm, B - T, COL.oxFill);
    if (s.xd > 0) o += rect(g.x0, T, g.X(s.xd * 1e7) - g.x0, B - T, COL.dep);
    var st = niceStep(yHi - yLo, 5);
    for (var v = Math.ceil(yLo / st) * st; v <= yHi + 1e-12; v += st) {
      o += line(L, Y(v), R, Y(v), COL.grid, 1);
      o += text(L - 6, Y(v) + 4, yfmt(v), { a: 'end', size: 11, c: COL.muted });
    }
    if (yLo < 0 && yHi > 0) o += line(L, Y(0), R, Y(0), '#9aa3ad', 1);
    o += line(L, B, R, B, '#9aa3ad', 1);
    o += text(L - 52, T - 8, ylabel, { size: 12, c: COL.muted });
    o += text((L + g.xm) / 2, T + 14, 'metal', { a: 'middle', size: 11, c: COL.muted });
    if (!p.noOx) o += text((g.xm + g.x0) / 2, T + 14, 'ox', { a: 'middle', size: 11, c: COL.muted });
    // x ticks (Si depth)
    var rf = refs(p, M.base(p)), stx = niceStep(rf.xmaxNm, 5);
    for (var x = 0; x <= rf.xmaxNm + 1e-9; x += stx) {
      o += line(g.X(x), B, g.X(x), B + 4, '#9aa3ad', 1);
      o += text(g.X(x), B + 16, String(Math.round(x)), { a: 'middle', size: 11, c: COL.muted });
    }
    if (!p.noOx) o += text(g.xm, B + 16, '−x' + '<tspan baseline-shift="sub" font-size="9">ox</tspan>', { a: 'middle', size: 11, c: COL.muted });
    o += text((g.x0 + R) / 2, B + 34, 'depth into the structure x (nm)' + (g.toScale ? '' : ' · dielectric widened for visibility'), { a: 'middle', size: 12, c: COL.muted });
    if (s.xd > 0) o += line(g.X(s.xd * 1e7), T, g.X(s.xd * 1e7), B, '#7d8a99', 1, '3 3');
    return { Y: Y, T: T, B: B, o: o };
  }

  // ---------- device cross-section ----------
  function drawDevice(p, b, s, rf, g) {
    var T = 32, B = 172, o = ARROW, xd = g.X(s.xd * 1e7);
    o += rect(L, T, g.xm - L, B - T, COL.metal);
    if (!p.noOx) o += rect(g.xm, T, g.x0 - g.xm, B - T, COL.oxFill);
    o += rect(g.x0, T, R - g.x0, B - T, '#f5f7fa', ' stroke="#cfd5dc"');
    if (s.xd > 0) o += rect(g.x0, T, xd - g.x0, B - T, COL.dep);
    o += text((L + g.xm) / 2, T - 10, 'gate', { a: 'middle', size: 12, c: COL.muted });
    if (!p.noOx) o += text((g.xm + g.x0) / 2, T - 10, b.d.name, { a: 'middle', size: 12, c: COL.muted });
    if (s.xd > 0) o += text((g.x0 + xd) / 2, T - 10, 'depleted', { a: 'middle', size: 12, c: COL.blue });
    o += text((Math.max(xd, g.x0) + R) / 2, T - 10, 'neutral p-Si (holes cancel acceptors)', { a: 'middle', size: 12, c: COL.muted });
    o += text(R, B + 22, 'substrate grounded →', { a: 'end', size: 11, c: COL.muted });
    var rows = [48, 72, 96, 120, 144];
    // neutral bulk: ion + hole pairs
    for (var x = Math.max(xd, g.x0) + 12; x < R - 6; x += 24) {
      rows.forEach(function (r) {
        o += '<circle cx="' + x.toFixed(1) + '" cy="' + r + '" r="5" fill="none" stroke="#2d6cc0" stroke-width="0.8"/>' + text(x, r + 4, '−', { a: 'middle', size: 11, c: COL.blue });
        o += '<circle cx="' + (x + 10).toFixed(1) + '" cy="' + (r + 7) + '" r="2.4" fill="' + COL.si + '"/>';
      });
    }
    // depletion: bare acceptors
    var ionCols = [];
    for (var xi = g.x0 + 9; xi < xd - 4; xi += 18) ionCols.push(xi);
    ionCols.forEach(function (cx) { rows.forEach(function (r) {
      o += '<circle cx="' + cx.toFixed(1) + '" cy="' + r + '" r="5" fill="none" stroke="#2d6cc0" stroke-width="0.8"/>' + text(cx, r + 4, '−', { a: 'middle', size: 11, c: COL.blue });
    }); });

    // field lines: pair + sources with − sinks, left to right
    var unit = rf.QG / 16, n = function (Q) { return Math.round(Math.abs(Q) / unit); };
    var src = [], snk = [];
    var gateY = function (k, N) { return T + 10 + (k + 0.5) * (B - T - 20) / Math.max(N, 1); };
    var nG = n(s.QG), nF = n(b.QfC), nI = n(s.Qinv), nA = n(s.Qacc);
    var gx = g.xm - 7, fx = g.x0 - (p.noOx ? 0 : 4), sx = g.x0 + 4;
    var k;
    if (s.QG > 0) for (k = 0; k < nG; k++) src.push([gx, gateY(k, nG), 'gate']);
    if (s.QG < 0) for (k = 0; k < nG; k++) snk.push([gx, gateY(k, nG), 'gate']);
    if (b.QfC > 0) for (k = 0; k < nF; k++) src.push([fx, gateY(k, nF), 'qf']);
    if (b.QfC < 0) for (k = 0; k < nF; k++) snk.push([fx, gateY(k, nF), 'qf']);
    for (k = 0; k < nA; k++) src.push([sx, gateY(k, nA), 'acc']);
    for (k = 0; k < nI; k++) snk.push([sx, gateY(k, nI), 'inv']);
    var nD = Math.max(src.length - snk.length, 0);
    for (k = 0; k < nD; k++) snk.push([g.X(s.xd * 1e7 * (k + 0.5) / nD), rows[k % 5], 'ion']);
    while (src.length > snk.length) src.pop();
    while (snk.length > src.length) snk.pop();
    var byXY = function (a, c) { return (a[0] - c[0]) || (a[1] - c[1]); };
    src.sort(byXY); snk.sort(byXY);
    for (k = 0; k < src.length; k++) {
      var a = src[k], c = snk[k].slice(), dx = c[0] - a[0];
      if (c[2] === 'ion') c[1] = rows.reduce(function (best, r) { return Math.abs(r - a[1]) < Math.abs(best - a[1]) ? r : best; }, rows[0]);
      if (Math.abs(dx) < 2) continue;
      var ex = c[0] - (c[2] === 'ion' ? 6 * Math.sign(dx) : 0);
      o += line(a[0], a[1], ex, c[1], COL.blue, 0.9, null, ' opacity="0.6" marker-end="url(#ah)"');
    }
    // charges drawn on top
    var gq = function (y, sgn) { return text(gx, y + 4, sgn > 0 ? '+' : '−', { a: 'middle', size: 13, c: sgn > 0 ? COL.si : COL.blue, w: 700 }); };
    for (k = 0; k < nG; k++) o += gq(gateY(k, nG), s.QG);
    if (!p.noOx) for (k = 0; k < nF; k++) o += text(fx, gateY(k, nF) + 4, b.QfC > 0 ? '+' : '−', { a: 'middle', size: 11, c: '#8a4b00', w: 700 });
    for (k = 0; k < nA; k++) o += '<circle cx="' + (sx).toFixed(1) + '" cy="' + gateY(k, nA).toFixed(1) + '" r="2.6" fill="' + COL.si + '"/>';
    for (k = 0; k < nI; k++) o += '<circle cx="' + (sx).toFixed(1) + '" cy="' + gateY(k, nI).toFixed(1) + '" r="2.6" fill="' + COL.blue + '"/>';
    var legend = [];
    if (s.Qinv > 0) legend.push('blue dots at surface: inversion electrons');
    if (s.Qacc > 0) legend.push('orange dots at surface: accumulated holes');
    if (b.QfC !== 0 && !p.noOx) legend.push('brown marks: fixed charge Q' + '<tspan baseline-shift="sub" font-size="8">f</tspan>');
    o += text(L, B + 22, legend.join(' · '), { size: 11, c: COL.muted });
    $('dev').innerHTML = o;
  }

  // ---------- charts ----------
  function chartCharge(p, b, s, rf, g) {
    var NA = p.NA, fr = frame(p, g, s, -1.7 * NA, 1.7 * NA, 'ρ/q (cm⁻³)', function (v) {
      return Math.abs(v) < 1 ? '0' : (v > 0 ? '+' : '−') + sci(Math.abs(v), 1); });
    var Y = fr.Y, o = fr.o, x0 = g.x0, xd = g.X(s.xd * 1e7), H = 1.45 * NA;
    o += rect(x0, Y(0), xd - x0, Y(-NA) - Y(0), 'rgba(45,108,192,0.35)', ' stroke="#2d6cc0" stroke-width="0.8"');
    if (s.xd > 0) o += text((x0 + xd) / 2, Y(-NA / 2) + 4, '−qN' + '<tspan baseline-shift="sub" font-size="9">A</tspan>' + ' (fixed acceptors)', { a: 'middle', size: 12, c: '#1e4f8f' });
    var sheet = function (x, Q, col, lbl) {
      if (Math.abs(Q) < 1e-14) return '';
      var h = Q > 0 ? H : -H;
      return rect(x - 1.5, Y(0), 3, Y(h) - Y(0), col) + text(x + 5, Y(h * 0.92) + (Q > 0 ? 0 : 10), lbl, { size: 11, c: col });
    };
    o += sheet(g.xm - 2, s.QG, s.QG > 0 ? COL.si : COL.blue, 'gate ' + sg(s.QG / K.q / 1e11, 1) + '×10¹¹');
    if (!p.noOx && b.QfC !== 0) o += sheet(x0 - 1, b.QfC, '#8a4b00', 'Q' + '<tspan baseline-shift="sub" font-size="8">f</tspan>');
    if (s.Qinv > 0) o += sheet(x0 + 3, -s.Qinv, COL.blue, 'inversion −' + (s.Qinv / K.q / 1e11).toFixed(1) + '×10¹¹');
    if (s.Qacc > 0) o += sheet(x0 + 3, s.Qacc, COL.si, 'holes +' + (s.Qacc / K.q / 1e11).toFixed(1) + '×10¹¹');
    o += text(R, fr.T - 8, 'sheets are drawn as spikes; labels give charge per area in cm⁻²', { a: 'end', size: 11, c: COL.muted });
    return o;
  }

  function chartField(p, b, s, rf, g) {
    var E = rf.E / 1e6, fr = frame(p, g, s, -E, E, 'ℰ (MV/cm)', function (v) { return v.toFixed(2); });
    var Y = fr.Y, o = fr.o, MV = 1e-6, x0 = g.x0, xd = g.X(s.xd * 1e7), sh = 4;
    var pts = [[L, Y(0)], [g.xm, Y(0)]];
    if (!p.noOx) { pts.push([g.xm, Y(s.Eox * MV)]); pts.push([x0, Y(s.Eox * MV)]); }
    pts.push([x0, Y(s.Es0 * MV)]);
    if (s.Qinv > 0 || s.Qacc > 0) pts.push([x0 + sh, Y(s.Esd * MV)]);
    if (s.xd > 0) pts.push([xd, Y(0)]); else pts.push([x0 + sh, Y(0)]);
    pts.push([R, Y(0)]);
    o += path(pts, COL.blue, 2.2);
    if (!p.noOx) o += text((g.xm + x0) / 2, Y(s.Eox * MV) + (s.Eox >= 0 ? -8 : 16), 'ℰox ' + (s.Eox * MV).toFixed(2), { a: 'middle', size: 12, c: COL.blue, w: 600 });
    o += text(x0 + 8, Y(s.Es0 * MV) + (s.Es0 >= 0 ? -8 : 16), 'ℰs ' + (s.Es0 * MV).toFixed(2), { size: 12, c: COL.blue, w: 600 });
    o += text(R, fr.T - 8, '+ means the field points from the gate into the Si', { a: 'end', size: 11, c: COL.muted });
    return o;
  }

  function chartPotential(p, b, s, rf, g) {
    var fr = frame(p, g, s, rf.phiLo, rf.phiHi, 'φ (V), bulk = 0', function (v) { return v.toFixed(1); });
    var Y = fr.Y, o = fr.o, x0 = g.x0, pm = s.phis + s.phiox;
    var pts = [[L, Y(pm)], [g.xm, Y(pm)]];
    if (!p.noOx) pts.push([x0, Y(s.phis)]);
    for (var i = 0; i <= 40; i++) { var x = s.xd * i / 40; pts.push([g.X(x * 1e7), Y(M.phiSi(p, s, x))]); }
    pts.push([R, Y(0)]);
    o += path(pts, COL.si, 2.2);
    if (!p.noOx) o += text((g.xm + x0) / 2, Y(pm) + (pm >= s.phis ? -10 : 18), 'φox ' + sg(s.phiox), { a: 'middle', size: 12, c: COL.ox, w: 600 });
    o += text(x0 + (p.noOx ? 40 : 8), Y(s.phis) + (p.noOx ? 22 : -8), 'φs ' + f(s.phis), { size: 12, c: COL.si, w: 600 });
    o += text(L + 4, Y(pm) + (pm >= 0 ? -8 : 16), 'gate: V − Φ' + '<tspan baseline-shift="sub" font-size="9">MS</tspan>' + '/q = ' + f(pm), { size: 11, c: COL.muted });
    return o;
  }

  function chartBands(p, b, s, rf, g) {
    var lo = -3.6, hi = 3.9;
    var fr = frame(p, g, s, lo, hi, 'E (eV), E' + '<tspan baseline-shift="sub" font-size="9">F,Si</tspan>' + ' = 0', function (v) { return v.toFixed(0); });
    var Y = fr.Y, o = '<defs><clipPath id="cp"><rect x="' + L + '" y="' + fr.T + '" width="' + (R - L) + '" height="' + (fr.B - fr.T) + '"/></clipPath></defs>' + fr.o;
    var x0 = g.x0, half = K.EgSi / 2, Ei = function (x) { return b.phif - M.phiSi(p, s, x); };
    var EFm = -s.V, Ec0 = Ei(0) + half;
    var c = '<g clip-path="url(#cp)">';
    c += rect(L, Y(EFm), g.xm - L, fr.B - Y(EFm), 'rgba(110,118,130,0.35)');
    c += line(L, Y(EFm), g.xm, Y(EFm), COL.ink, 1.5, '5 3');
    if (!p.noOx) {
      var cbG = EFm + p.phiM - b.d.chi, cbS = Ec0 + K.chiSi - b.d.chi;
      c += line(g.xm, Y(cbG), x0, Y(cbS), COL.ox, 2);
      c += line(g.xm, Y(cbG - b.d.Eg), x0, Y(cbS - b.d.Eg), COL.ox, 2);
      c += line(g.xm, Y(cbG), g.xm, Y(cbG - b.d.Eg), COL.ox, 1);
      c += line(x0, Y(cbS), x0, Y(cbS - b.d.Eg), COL.ox, 1);
    }
    var mk = function (off) { var pts = []; for (var i = 0; i <= 40; i++) { var x = s.xd * i / 40; pts.push([g.X(x * 1e7), Y(Ei(x) + off)]); } pts.push([R, Y(b.phif + off)]); return pts; };
    c += path(mk(half), COL.ink, 2);
    c += path(mk(-half), COL.ink, 2);
    c += path(mk(0), '#7d8a99', 1.4, '2 3');
    c += line(x0, Y(0), R, Y(0), COL.green, 1.6, '6 3');
    c += '</g>';
    o += c;
    o += text(R - 4, Y(b.phif + half) - 5, 'E' + '<tspan baseline-shift="sub" font-size="9">C</tspan>', { a: 'end', size: 12 });
    o += text(R - 4, Y(b.phif) - 5, 'E' + '<tspan baseline-shift="sub" font-size="9">i</tspan>', { a: 'end', size: 12, c: COL.muted });
    o += text(R - 30, Y(0) - 5, 'E' + '<tspan baseline-shift="sub" font-size="9">F</tspan>', { a: 'end', size: 12, c: COL.green });
    o += text(R - 4, Y(b.phif - half) + 14, 'E' + '<tspan baseline-shift="sub" font-size="9">V</tspan>', { a: 'end', size: 12 });
    if (EFm > lo && EFm < hi) o += text(L + 4, Y(EFm) - 5, 'E' + '<tspan baseline-shift="sub" font-size="9">F,m</tspan>' + ' = −qV', { size: 11 });
    var surfType = Ei(0) < -0.002 ? 'surface n-type (E' + '<tspan baseline-shift="sub" font-size="8">i</tspan>' + ' below E' + '<tspan baseline-shift="sub" font-size="8">F</tspan>' + ')' :
                   Ei(0) < b.phif - 0.002 ? 'surface less p-type than bulk' : 'surface p-type';
    o += text(R, fr.T - 8, 'band bending qφs = ' + f(s.phis) + ' eV · ' + surfType, { a: 'end', size: 11, c: COL.muted });
    return o;
  }

  function chartCV(p, b, s, rf) {
    var o = '', T = 24, B = 290, VL = -3, VR = 3;
    var Xv = function (V) { return L + (V - VL) / (VR - VL) * (R - L); };
    var hf = [], lf = [], cmax;
    var nf = function (C) { return C * 1e9; };
    if (p.noOx) {
      var cap = K.es / Math.sqrt(2 * K.es * 0.1 / (K.q * p.NA));
      cmax = nf(cap) * 1.1;
    } else cmax = nf(b.Cox) * 1.15;
    var Y = function (c) { return B - Math.min(c, cmax) / cmax * (B - T); };
    var st = niceStep(cmax, 5);
    for (var c = 0; c <= cmax + 1e-9; c += st) { o += line(L, Y(c), R, Y(c), COL.grid, 1); o += text(L - 6, Y(c) + 4, String(Math.round(c)), { a: 'end', size: 11, c: COL.muted }); }
    for (var v = -3; v <= 3; v += 1) { o += line(Xv(v), B, Xv(v), B + 4, '#9aa3ad', 1); o += text(Xv(v), B + 16, String(v), { a: 'middle', size: 11, c: COL.muted }); }
    o += line(L, B, R, B, '#9aa3ad', 1);
    o += text(L - 52, T - 8, 'C (nF/cm²)', { size: 12, c: COL.muted });
    o += text((L + R) / 2, B + 34, 'gate voltage V (V)', { a: 'middle', size: 12, c: COL.muted });
    for (var V = VL; V <= VR + 1e-9; V += 0.01) {
      var st2 = M.state(p, V, b);
      if (p.noOx) { if (st2.xd > 0) hf.push([Xv(V), Y(nf(K.es / st2.xd))]); }
      else { hf.push([Xv(V), Y(nf(st2.CHF))]); lf.push([Xv(V), Y(nf(st2.CLF))]); }
    }
    if (!p.noOx) {
      o += line(L, Y(nf(b.Cox)), R, Y(nf(b.Cox)), '#9aa3ad', 1, '2 3');
      o += text(L + 4, Y(nf(b.Cox)) - 5, 'C' + '<tspan baseline-shift="sub" font-size="9">ox</tspan>' + ' = ' + nf(b.Cox).toFixed(0), { size: 11, c: COL.muted });
      if (b.VFB > VL && b.VFB < VR) { o += line(Xv(b.VFB), T, Xv(b.VFB), B, '#9aa3ad', 1, '3 3'); o += text(Xv(b.VFB), T + 12, 'V' + '<tspan baseline-shift="sub" font-size="9">FB</tspan>', { a: 'middle', size: 11, c: COL.muted }); }
      if (b.VT > VL && b.VT < VR) { o += line(Xv(b.VT), T, Xv(b.VT), B, '#9aa3ad', 1, '3 3'); o += text(Xv(b.VT), T + 12, 'V' + '<tspan baseline-shift="sub" font-size="9">T</tspan>', { a: 'middle', size: 11, c: COL.muted }); }
      o += path(lf, '#e3a07f', 4);
      o += path(hf, COL.blue, 2);
      if (b.VFB > VL && b.VFB < VR) { o += '<circle cx="' + Xv(b.VFB).toFixed(1) + '" cy="' + Y(nf(b.CFB)).toFixed(1) + '" r="4" fill="#fff" stroke="' + COL.ink + '"/>'; o += text(Xv(b.VFB) + 12, Y(nf(b.CFB)) + 4, 'real curve passes C' + '<tspan baseline-shift="sub" font-size="9">FB</tspan>', { size: 11, c: COL.muted }); }
      o += text(R, Y(nf(b.Cox)) + 16, 'LF (thick orange)', { a: 'end', size: 11, c: '#b0643c' });
      o += text(R, Y(nf(b.Cmin)) - 6, 'HF (blue): C' + '<tspan baseline-shift="sub" font-size="9">min</tspan>' + ' = ' + nf(b.Cmin).toFixed(0), { a: 'end', size: 11, c: COL.blue });
      o += '<circle cx="' + Xv(s.V).toFixed(1) + '" cy="' + Y(nf(s.CHF)).toFixed(1) + '" r="5" fill="' + COL.blue + '"/>';
      o += '<circle cx="' + Xv(s.V).toFixed(1) + '" cy="' + Y(nf(s.CLF)).toFixed(1) + '" r="5" fill="none" stroke="#b0643c" stroke-width="2"/>';
    } else {
      o += path(hf, COL.blue, 2);
      if (s.xd > 0) o += '<circle cx="' + Xv(s.V).toFixed(1) + '" cy="' + Y(nf(K.es / s.xd)).toFixed(1) + '" r="5" fill="' + COL.blue + '"/>';
      o += text(R, T + 12, 'no oxide: C = ε' + '<tspan baseline-shift="sub" font-size="9">s</tspan>' + '/x' + '<tspan baseline-shift="sub" font-size="9">d</tspan>' + ' (Schottky depletion capacitance)', { a: 'end', size: 11, c: COL.muted });
    }
    return o;
  }

  // ---------- "what to look for" ----------
  function lookText(p, b, s) {
    var reg = s.regime, r = '';
    var regLine = {
      accumulation: 'You are in <b>accumulation</b>: the gate is below V<sub>FB</sub>, so it pulls holes into a thin sheet at the surface. The silicon bands barely bend (φ<sub>s</sub> ≈ 0), so all of V − Φ<sub>MS</sub>/q drops across the dielectric.',
      depletion: 'You are in <b>depletion</b>: the gate pushes holes away and exposes fixed acceptors. Raise V<sub>G</sub> and watch x<sub>d</sub> grow and the voltage split shift toward the silicon.',
      'flat band': 'You are at <b>flat band</b>: no charge anywhere, no field, flat bands.',
      inversion: 'You are in <b>inversion</b>: φ<sub>s</sub> has reached 2φ<sub>f</sub>, so the surface is as n-type as the bulk is p-type. x<sub>d</sub> and φ<sub>s</sub> are frozen; every extra volt drops across the oxide and adds electrons, Q<sub>inv</sub> = C<sub>ox</sub>(V − V<sub>T</sub>).',
      schottky: 'No dielectric: the metal touches the silicon, so <b>all</b> of the voltage bends the silicon bands (φ<sub>s</sub> = V − Φ<sub>MS</sub>/q). Compare x<sub>d</sub> with the oxide case at the same V<sub>G</sub>: it is larger because nothing is lost across an oxide.',
      flat: 'No dielectric, and the gate is at or below Φ<sub>MS</sub>/q: the contact is not depleted. This mode only models the depleted (reverse-biased) Schottky case.'
    }[reg] || '';
    var tabLine = {
      charge: 'Charge: the gate sheet and the silicon charge always balance. In depletion the silicon charge is a box of height N<sub>A</sub> whose width grows; in inversion the box stops growing and a thin electron sheet carries the rest.',
      field: 'Field: it is flat in the dielectric (no charge there), drops by ε<sub>s</sub>/ε<sub>ox</sub> at the interface (×3 for SiO₂, much less for HfO₂), then falls linearly to zero at x<sub>d</sub> as field lines end on acceptors. Positive Q<sub>f</sub> adds its own step at the interface.',
      potential: 'Potential: a straight line across the dielectric (height φ<sub>ox</sub>) and a parabola in the silicon (height φ<sub>s</sub>). Together they equal V − Φ<sub>MS</sub>/q. The silicon part is the same parabola as in a Schottky contact; tick "Remove the dielectric" to see the straight segment vanish.',
      bands: 'Bands: they follow −qφ, so a positive gate bends them down. When E<sub>i</sub> at the surface drops below E<sub>F</sub>, the surface has inverted. E<sub>F</sub> stays flat in the silicon because the dielectric blocks current.',
      cv: 'C–V: the dielectric and depletion capacitances in series. C = C<sub>ox</sub> in accumulation, falls through depletion, and in inversion either returns to C<sub>ox</sub> (low frequency) or stays at C<sub>min</sub> (high frequency). Thinner or high-κ dielectrics raise C<sub>ox</sub>; positive Q<sub>f</sub> slides the whole curve left.'
    }[tab];
    r = '<b>Look for:</b> ' + regLine + '<br>' + tabLine;
    if (!p.noOx) {
      var fracSi = (s.phis + s.phiox) !== 0 ? s.phis / (s.phis + s.phiox) : 0;
      if (reg === 'depletion' || reg === 'inversion')
        r += '<br><b>Why:</b> the dielectric (C<sub>ox</sub> = ' + (b.Cox * 1e9).toFixed(0) + ' nF/cm²) and the depletion region act like series capacitors carrying the same charge, so the smaller one takes the larger share of the voltage. Right now the silicon gets ' + Math.round(100 * fracSi) + '%.';
    }
    return r;
  }

  // ---------- metrics ----------
  function metrics(p, b, s) {
    var regColors = { accumulation: ['#fde8d8', '#8a3b12'], depletion: ['#e3eefb', '#1e4f8f'], inversion: ['#dff2ea', '#1d6b4f'],
                      'flat band': ['#eceff2', '#3a4250'], schottky: ['#efe9fb', '#4b3e9e'], flat: ['#eceff2', '#3a4250'] };
    var rc = regColors[s.regime] || ['#eee', '#333'];
    var regName = { schottky: 'Schottky (depleted)', flat: 'not depleted' }[s.regime] || s.regime;
    $('m-reg').innerHTML = '<span class="badge" style="background:' + rc[0] + ';color:' + rc[1] + '">' + regName + '</span>';
    $('m-reg-s').innerHTML = p.noOx ? 'V − Φ<sub>MS</sub>/q = ' + f(s.V - b.PhiMS) + ' V' :
      (s.regime === 'inversion' ? 'V − V<sub>T</sub> = ' + f(s.V - b.VT) + ' V' : 'V − V<sub>FB</sub> = ' + f(s.V - b.VFB) + ' V');
    $('m-vfb').innerHTML = f(b.VFB) + ' <small>V</small>';
    $('m-vfb-s').innerHTML = 'Φ<sub>MS</sub>/q ' + f(b.PhiMS) + (p.noOx ? '' : ', −Q<sub>f</sub>/C<sub>ox</sub> ' + sg(-b.QfC / b.Cox));
    $('m-vt').innerHTML = p.noOx ? '—' : f(b.VT) + ' <small>V</small>';
    $('m-vt-s').innerHTML = p.noOx ? 'no inversion clamp without an oxide' : '2φ<sub>f</sub> ' + f(2 * b.phif) + ' + qN<sub>A</sub>x<sub>d,max</sub>/C<sub>ox</sub> ' + f(b.Qdmax / b.Cox);
    $('m-xd').innerHTML = (s.xd * 1e7).toFixed(0) + ' <small>nm</small>';
    $('m-xd-s').innerHTML = 'x<sub>d,max</sub> = ' + (b.xdmax * 1e7).toFixed(0) + ' nm';
    $('m-phis').innerHTML = f(s.phis) + ' <small>V</small>';
    $('m-phis-s').innerHTML = 'φ<sub>f</sub> = ' + f(b.phif, 3) + ' V, threshold at 2φ<sub>f</sub>';
    $('m-e').innerHTML = (p.noOx ? '—' : (s.Eox * 1e-6).toFixed(2)) + ' / ' + (s.Es0 * 1e-6).toFixed(2) + ' <small>MV/cm</small>';
    $('m-e-s').innerHTML = p.noOx ? 'no dielectric' : (Math.abs(s.Es0) > 1 ? 'ratio ' + (s.Eox / s.Es0).toFixed(1) + '× (ε<sub>s</sub>/ε<sub>ox</sub> = ' + (K.ks / b.d.k).toFixed(2) + ')' : 'ε<sub>s</sub>/ε<sub>ox</sub> = ' + (K.ks / b.d.k).toFixed(2));
    if (s.Qinv > 0) { $('m-q-l').innerHTML = 'Inversion electrons Q<sub>inv</sub>/q'; $('m-q').innerHTML = sci(s.Qinv / K.q) + ' <small>cm⁻²</small>'; $('m-q-s').innerHTML = '= C<sub>ox</sub>(V − V<sub>T</sub>)/q'; }
    else if (s.Qacc > 0) { $('m-q-l').innerHTML = 'Accumulated holes Q<sub>acc</sub>/q'; $('m-q').innerHTML = sci(s.Qacc / K.q) + ' <small>cm⁻²</small>'; $('m-q-s').innerHTML = '= C<sub>ox</sub>(V<sub>FB</sub> − V)/q'; }
    else { $('m-q-l').innerHTML = 'Depletion charge qN<sub>A</sub>x<sub>d</sub>/q'; $('m-q').innerHTML = sci(s.Qdep / K.q) + ' <small>cm⁻²</small>'; $('m-q-s').innerHTML = 'no mobile sheet yet'; }
    if (p.noOx) { $('m-c').innerHTML = (s.xd > 0 ? (K.es / s.xd * 1e9).toFixed(0) : '—') + ' <small>nF/cm²</small>'; $('m-c-s').innerHTML = 'C = ε<sub>s</sub>/x<sub>d</sub>'; }
    else { $('m-c').innerHTML = (s.CHF * 1e9).toFixed(0) + ' / ' + (s.CLF * 1e9).toFixed(0) + ' <small>nF/cm²</small>'; $('m-c-s').innerHTML = 'C<sub>ox</sub> = ' + (b.Cox * 1e9).toFixed(0) + ', C<sub>min</sub> = ' + (b.Cmin * 1e9).toFixed(0); }
    // voltage split bar
    var tot = s.phis + s.phiox, ox = Math.abs(s.phiox), si = Math.abs(s.phis), sum = ox + si;
    if (p.noOx) {
      $('split-lbl').innerHTML = 'No dielectric: all of V − Φ<sub>MS</sub>/q = ' + f(s.V - b.PhiMS) + ' V goes into the silicon' + (s.regime === 'flat' ? ' (not depleted here)' : '');
      $('bar-ox').style.width = '0%'; $('bar-si').style.width = '100%'; $('bar-ox').textContent = ''; $('bar-si').textContent = 'silicon φs = ' + f(s.phis) + ' V';
    } else if (sum < 1e-3) {
      $('split-lbl').innerHTML = 'At flat band, V − Φ<sub>MS</sub>/q ≈ ' + f(tot) + ' V: nothing to split';
      $('bar-ox').style.width = '50%'; $('bar-si').style.width = '50%'; $('bar-ox').textContent = ''; $('bar-si').textContent = '';
    } else {
      $('split-lbl').innerHTML = 'Gate voltage beyond the work-function offset, V − Φ<sub>MS</sub>/q = ' + f(tot) + ' V, splits into:';
      $('bar-ox').style.width = (100 * ox / sum) + '%'; $('bar-si').style.width = (100 * si / sum) + '%';
      $('bar-ox').textContent = ox / sum > 0.18 ? 'dielectric φox = ' + sg(s.phiox) + ' V' : '';
      $('bar-si').textContent = si / sum > 0.18 ? 'silicon φs = ' + f(s.phis) + ' V' : '';
    }
  }

  // ---------- CSV ----------
  var lastCSV = '';
  function buildCSV(p, b, s) {
    var rows = ['# MOS capacitor demo export', '# NA_cm3=' + p.NA.toExponential(3) + ', dielectric=' + p.diel + ', tox_nm=' + p.toxNm + ', phiM_eV=' + p.phiM +
      ', Qf_cm2=' + (p.Qf * 1e11).toExponential(2) + ', V=' + s.V + ', noOx=' + p.noOx,
      '# VFB_V=' + b.VFB.toFixed(4) + ', VT_V=' + (isFinite(b.VT) ? b.VT.toFixed(4) : 'NA') + ', regime=' + s.regime + ', xd_nm=' + (s.xd * 1e7).toFixed(2) +
      ', phis_V=' + s.phis.toFixed(4) + ', phiox_V=' + s.phiox.toFixed(4)];
    if (tab === 'cv') {
      rows.push('V_V,C_HF_nF_cm2,C_LF_nF_cm2');
      for (var V = -3; V <= 3.0001; V += 0.05) { var t = M.state(p, V, b);
        rows.push(V.toFixed(2) + ',' + (p.noOx ? (t.xd > 0 ? K.es / t.xd * 1e9 : '') : t.CHF * 1e9) + ',' + (p.noOx ? '' : t.CLF * 1e9)); }
    } else {
      rows.push('# sheet charges (cm^-2): gate=' + (s.QG / K.q).toExponential(3) + ', inversion=' + (-s.Qinv / K.q).toExponential(3) + ', accumulation=' + (s.Qacc / K.q).toExponential(3) + ', Qf=' + (b.QfC / K.q).toExponential(3));
      rows.push('x_nm,rho_over_q_cm3,E_V_per_cm,phi_V,Ec_eV,Ei_eV,Ev_eV');
      var rf = refs(p, b), tox = p.noOx ? 0 : p.toxNm;
      for (var i = 0; i <= 200; i++) {
        var xn = -tox + (rf.xmaxNm + tox) * i / 200, x = xn * 1e-7, rho, E, phi;
        if (xn < 0) { rho = 0; E = s.Eox; phi = s.phis + s.phiox * (-xn / tox); }
        else { rho = x < s.xd ? -p.NA : 0; E = x < s.xd ? K.q * p.NA * (s.xd - x) / K.es : 0; phi = M.phiSi(p, s, x); }
        var Ei = xn < 0 ? NaN : b.phif - phi;
        rows.push(xn.toFixed(3) + ',' + rho + ',' + E.toExponential(4) + ',' + phi.toFixed(5) + ',' + (isNaN(Ei) ? '' : (Ei + K.EgSi / 2).toFixed(4)) + ',' + (isNaN(Ei) ? '' : Ei.toFixed(4)) + ',' + (isNaN(Ei) ? '' : (Ei - K.EgSi / 2).toFixed(4)));
      }
    }
    lastCSV = rows.join('\n');
  }

  // ---------- main update ----------
  function update() {
    var p = params(), b = M.base(p), V = +$('vg').value, s = M.state(p, V, b), rf = refs(p, b), g = geom(p, rf);
    $('na-v').textContent = sci(p.NA, 1) + ' cm⁻³';
    $('tox-v').textContent = p.toxNm.toFixed(1) + ' nm';
    $('eot').innerHTML = 'EOT = ' + (p.toxNm * 3.9 / b.d.k).toFixed(2) + ' nm of SiO₂ · C<sub>ox</sub> = ' + (b.d.k * K.eps0 / (p.toxNm * 1e-7) * 1e9).toFixed(0) + ' nF/cm²' + (p.noOx ? ' (ignored: no dielectric)' : '');
    $('phim-v').textContent = p.phiM.toFixed(2) + ' eV';
    $('qf-v').textContent = (p.Qf >= 0 ? '+' : '−') + Math.abs(p.Qf).toFixed(1) + '×10¹¹ cm⁻²';
    $('vg-v').textContent = (V >= 0 ? '+' : '−') + Math.abs(V).toFixed(2) + ' V';
    ['diel', 'tox', 'qf'].forEach(function (id) { $(id).disabled = p.noOx; });
    metrics(p, b, s);
    drawDevice(p, b, s, rf, g);
    var titles = { charge: 'Charge density across the structure', field: 'Electric field across the structure', potential: 'Electrostatic potential (bulk Si = 0)', bands: 'Energy band diagram', cv: 'Capacitance vs. gate voltage' };
    $('chart-title').textContent = titles[tab];
    var o = tab === 'charge' ? chartCharge(p, b, s, rf, g) : tab === 'field' ? chartField(p, b, s, rf, g) :
            tab === 'potential' ? chartPotential(p, b, s, rf, g) : tab === 'bands' ? chartBands(p, b, s, rf, g) : chartCV(p, b, s, rf);
    $('chart').innerHTML = ARROW + o;
    $('look').innerHTML = lookText(p, b, s);
    $('foot-l').innerHTML = '300 K · p-type Si · ' + (p.noOx ? 'metal on Si (no dielectric)' : b.d.name + ', κ = ' + b.d.k) + ' · depletion approximation';
    buildCSV(p, b, s);
  }

  // ---------- events ----------
  ['na', 'tox', 'phim', 'qf', 'vg'].forEach(function (id) { $(id).addEventListener('input', update); });
  ['diel', 'noox'].forEach(function (id) { $(id).addEventListener('change', update); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-phim]'), function (btn) {
    btn.addEventListener('click', function () { setInputs({ phim: btn.getAttribute('data-phim') }); update(); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (btn) {
    btn.addEventListener('click', function () {
      tab = btn.getAttribute('data-tab');
      Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (x) { x.classList.toggle('on', x === btn); });
      update();
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-case]'), function (btn) {
    btn.addEventListener('click', function () {
      var c = btn.getAttribute('data-case'), p = params(), b;
      if (c !== 'sch') setInputs({ noox: false });
      p = params(); b = M.base(p);
      if (c === 'eq') setInputs({ vg: 0 });
      if (c === 'fb') setInputs({ vg: b.VFB });
      if (c === 'th') setInputs({ vg: b.VT + 0.005 });
      if (c === 'inv') setInputs({ vg: b.VT + 1.2 });
      if (c === 'thick') setInputs({ diel: 'SiO2', tox: 50, vg: 1.5 });
      if (c === 'hik') { var eot = p.diel === 'SiO2' ? p.toxNm : p.toxNm * 3.9 / M.DIELECTRICS[p.diel].k; setInputs({ diel: 'HfO2', tox: Math.min(50, Math.round(eot * 20 / 3.9 * 2) / 2) }); }
      if (c === 'qf') setInputs({ qf: 5 });
      if (c === 'sch') setInputs({ noox: true, vg: 1.0 });
      update();
    });
  });
  $('reset').addEventListener('click', function () {
    setInputs(DEFAULTS); tab = 'charge';
    Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (x) { x.classList.toggle('on', x.getAttribute('data-tab') === 'charge'); });
    update();
  });
  $('csv').addEventListener('click', function (e) {
    e.preventDefault();
    var blob = new Blob([lastCSV], { type: 'text/csv' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'mos_demo_' + tab + '.csv';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });

  update();
})();
