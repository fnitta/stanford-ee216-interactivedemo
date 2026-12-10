/* app.js — UI, 3D canvas renderer and charts for the crystal lattice demo.
 * No external libraries. 3D is drawn with Canvas 2D: rotate, perspective-project,
 * depth-sort, and split items into "behind the plane" / "in front of the plane". */
(function () {
  'use strict';
  const L = window.Lattice;
  const $ = id => document.getElementById(id);

  const COLORS = {
    sub0: '#338ced', sub1: '#e76624',
    corner: '#338ced', edge: '#e24d8b', face: '#00a888', interior: '#e76624', outside: '#5a5a5a',
    plane: [152, 135, 239], bond: '#8a8a8a', edgeLine: 'rgba(255,255,255,0.28)',
    axisX: '#eb6263', axisY: '#0aac23', axisZ: '#338ced',
  };

  // ---------------- state ----------------
  const state = {
    structure: 'diamond', materialId: 'Si', a: 5.431, M: [28.086, 28.086], el: ['Si', 'Si'],
    custom: false, n: 1, shift: 1, colorMode: 'sublattice', bonds: true, hard: false, spin: false,
    showPlane: true, h: 1, k: 1, l: 1, layerIdx: 0, dim: true, showDir: true,
    yaw: 0, pitch: 0, zoom: 1, dop: 16,
  };
  let atoms = [], pairs = [], planeList = [], tween = null, hoverAtoms = [];

  // ---------------- formatting ----------------
  const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  function sci(x, digits = 3) {
    if (x === 0) return '0';
    const e = Math.floor(Math.log10(Math.abs(x)));
    const m = x / Math.pow(10, e);
    return `${m.toFixed(digits - 1)}×10${String(e).split('').map(c => SUP[c]).join('')}`;
  }
  const fix = (x, d = 3) => Number(x).toFixed(d);
  function millerHTML(h, k, l, open = '(', close = ')') {
    const f = v => (v < 0 ? `<span class="ol">${-v}</span>` : `${v}`);
    return `${open}${f(h)}${f(k)}${f(l)}${close}`;
  }
  function millerText(h, k, l) { return `(${[h, k, l].map(v => (v < 0 ? '-' + -v : v)).join(' ')})`; }
  function fracText(x) {
    if (!isFinite(x)) return '∞';
    for (let q = 1; q <= 12; q++) { const p = Math.round(x * q); if (Math.abs(p / q - x) < 1e-6) return q === 1 ? `${p}` : `${p}/${q}`; }
    return fix(x, 3);
  }

  // ---------------- materials ----------------
  function materialsFor(struct) { return L.MATERIALS.filter(m => m.structure === struct); }
  function fillMaterialSelect() {
    const sel = $('material');
    sel.innerHTML = materialsFor(state.structure).map(m => `<option value="${m.id}">${m.name} — a = ${m.a} Å</option>`).join('')
      + '<option value="custom">Custom a (use slider)</option>';
    sel.value = state.custom ? 'custom' : state.materialId;
  }
  function setMaterial(id) {
    const m = L.MATERIALS.find(x => x.id === id);
    if (!m) return;
    state.structure = m.structure; state.materialId = m.id; state.a = m.a; state.M = m.M; state.el = m.el; state.custom = false;
    $('structure').value = m.structure;
    fillMaterialSelect();
  }
  function currentMaterial() { return L.MATERIALS.find(x => x.id === state.materialId); }

  // ---------------- geometry rebuild ----------------
  function rebuild() {
    const st = L.STRUCTURES[state.structure];
    const shift = st.basis.length === 8 ? state.shift : 1;
    atoms = L.generateAtoms(state.structure, state.n, shift);
    atoms.forEach(a => { a.share = cellClass(a.r); });
    pairs = [];
    if (shift === 1) pairs = L.neighbourPairs(atoms, st.nnFactor);
    buildPlaneList();
  }
  function cellClass(r) {
    if (r.some(x => x < -1e-6 || x > 1 + 1e-6)) return 'outside';
    return L.shareClass(r, 1);
  }

  function reducedHKL() {
    const g = L.gcd3(state.h, state.k, state.l);
    if (!g) return null;
    return [state.h / g, state.k / g, state.l / g];
  }

  // All parallel planes h x + k y + l z = c that contain atoms and cut the visible block.
  function buildPlaneList(preferC) {
    const prevC = planeList[state.layerIdx] ? planeList[state.layerIdx].c : null;
    planeList = [];
    const n = reducedHKL();
    if (!n) return;
    const set = new Map();
    atoms.forEach(a => {
      const c = Math.round(L.dot(n, a.r) * 1e6) / 1e6;
      const key = c.toFixed(6);
      if (!set.has(key)) set.set(key, c);
    });
    if (preferC !== undefined) set.set(preferC.toFixed(6), preferC);
    Array.from(set.values()).sort((x, y) => x - y).forEach(c => {
      const poly = planePolygon(n, c);
      if (poly.length >= 3) planeList.push({ c, poly });
    });
    let target = preferC !== undefined ? preferC : prevC;
    let idx;
    if (target !== null && target !== undefined) {
      idx = planeList.findIndex(p => Math.abs(p.c - target) < 1e-6);
    }
    if (idx === undefined || idx < 0) {
      // default: plane closest to the middle of the block
      const corners = [];
      for (const x of [0, state.n]) for (const y of [0, state.n]) for (const z of [0, state.n]) corners.push(L.dot(n, [x, y, z]));
      const mid = (Math.min(...corners) + Math.max(...corners)) / 2;
      // default: the plane holding the most atoms; ties go to the one nearest the middle of the block
      const count = p => atoms.filter(a => Math.abs(L.dot(n, a.r) - p.c) < 1e-6).length;
      idx = 0; let best = -Infinity;
      planeList.forEach((p, i) => { const sc = count(p) - 1e-3 * Math.abs(p.c - mid); if (sc > best + 1e-9) { best = sc; idx = i; } });
    }
    state.layerIdx = Math.max(0, idx);
    const sl = $('layer');
    sl.max = Math.max(0, planeList.length - 1);
    sl.value = state.layerIdx;
  }

  // Intersect plane n·r = c with the cube [0,N]³ → ordered polygon.
  function planePolygon(n, c) {
    const N = state.n, pts = [];
    const V = [];
    for (const x of [0, N]) for (const y of [0, N]) for (const z of [0, N]) V.push([x, y, z]);
    const E = [];
    for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
      const d = L.sub(V[i], V[j]);
      if (Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) === N) E.push([V[i], V[j]]);
    }
    E.forEach(([P, Q]) => {
      const fp = L.dot(n, P) - c, fq = L.dot(n, Q) - c;
      if (Math.abs(fp) < 1e-9) pts.push(P);
      if (Math.abs(fq) < 1e-9) pts.push(Q);
      if (fp * fq < 0) { const t = fp / (fp - fq); pts.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1]), P[2] + t * (Q[2] - P[2])]); }
    });
    const uniq = [];
    pts.forEach(p => { if (!uniq.some(q => L.norm(L.sub(p, q)) < 1e-6)) uniq.push(p); });
    if (uniq.length < 3) return [];
    const cen = uniq.reduce((s, p) => L.add(s, p), [0, 0, 0]).map(v => v / uniq.length);
    const nn = L.norm(n), nu = n.map(v => v / nn);
    let ref = Math.abs(nu[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    const u = cross(nu, ref), un = L.norm(u), uu = u.map(v => v / un), vv = cross(nu, uu);
    uniq.sort((p, q) => {
      const dp = L.sub(p, cen), dq = L.sub(q, cen);
      return Math.atan2(L.dot(dp, vv), L.dot(dp, uu)) - Math.atan2(L.dot(dq, vv), L.dot(dq, uu));
    });
    // reject degenerate (zero-area) polygons
    let area = 0;
    for (let i = 0; i < uniq.length; i++) {
      const a = L.sub(uniq[i], cen), b = L.sub(uniq[(i + 1) % uniq.length], cen);
      area += L.norm(cross(a, b)) / 2;
    }
    return area > 1e-6 ? uniq : [];
  }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

  // ---------------- camera ----------------
  // World (crystal) x,y,z → render coords (y, z, x): cyclic, so handedness is kept and z points up.
  function toRender(w) { return [w[1], w[2], w[0]]; }
  function rotDir(w) {
    const r = toRender(w);
    const cy = Math.cos(state.yaw), sy = Math.sin(state.yaw), cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
    const x1 = r[0] * cy + r[2] * sy, z1 = -r[0] * sy + r[2] * cy, y1 = r[1];
    return [x1, y1 * cp - z1 * sp, y1 * sp + z1 * cp];
  }
  function rotPt(w) { const h = state.n / 2; return rotDir([w[0] - h, w[1] - h, w[2] - h]); }
  function viewAngles(dWorld) {
    const d = toRender(dWorld);
    const yaw = Math.atan2(-d[0], d[2]);
    const pitch = Math.atan2(d[1], Math.hypot(d[0], d[2]));
    return { yaw, pitch };
  }
  function setView(dWorld, animate = true) {
    const t = viewAngles(dWorld);
    // pick the yaw branch nearest the current one so the tween takes the short way
    while (t.yaw - state.yaw > Math.PI) t.yaw -= 2 * Math.PI;
    while (t.yaw - state.yaw < -Math.PI) t.yaw += 2 * Math.PI;
    if (!animate) { state.yaw = t.yaw; state.pitch = t.pitch; draw(); return; }
    tween = { y0: state.yaw, p0: state.pitch, y1: t.yaw, p1: t.pitch, t0: performance.now(), dur: 550 };
    requestDraw();
  }
  const ISO = [2.2, 1.0, 1.15];

  // ---------------- renderer ----------------
  const canvas = $('view'), ctx = canvas.getContext('2d');
  let W = 0, H = 0, DPR = 1, pending = false;
  function resize() {
    DPR = window.devicePixelRatio || 1;
    const r = canvas.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    draw();
  }
  function requestDraw() { if (!pending) { pending = true; requestAnimationFrame(frame); } }
  function frame(now) {
    pending = false;
    let again = false;
    if (tween) {
      const u = Math.min(1, (now - tween.t0) / tween.dur), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      state.yaw = tween.y0 + (tween.y1 - tween.y0) * e; state.pitch = tween.p0 + (tween.p1 - tween.p0) * e;
      if (u >= 1) tween = null; else again = true;
    }
    if (state.spin && !dragging) { state.yaw += 0.006; again = true; }
    draw();
    if (again) requestDraw();
  }

  function hexToRgb(hex) { const v = parseInt(hex.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
  function shade(rgb, f) { return rgb.map(c => Math.round(f > 0 ? c + (255 - c) * f : c * (1 + f))); }
  const rgbStr = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  function atomColor(a) {
    if (state.colorMode === 'share') return COLORS[a.share];
    return a.sublat === 1 && state.structure !== 'diamond' ? COLORS.sub1
      : a.sublat === 1 ? COLORS.sub1 : COLORS.sub0;
  }

  function draw() {
    if (!W) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const st = L.STRUCTURES[state.structure];
    const N = state.n;
    const S = state.zoom * Math.min(W, H) / (N * 2.25);
    const D = 10 * N;
    const proj = v => { const pf = D / (D - v[2]); return [W / 2 + v[0] * S * pf, H / 2 - v[1] * S * pf, pf]; };

    const nRed = reducedHKL();
    const plane = state.showPlane && nRed && planeList.length ? planeList[state.layerIdx] : null;
    let nv = null, pv = null, camSide = 1;
    if (plane) {
      nv = rotDir(nRed); pv = rotPt(plane.poly[0]);
      camSide = Math.sign(L.dot(nv, L.sub([0, 0, D], pv))) || 1;
    }
    const sideOf = w => (plane ? (Math.sign(L.dot(nRed, w) - plane.c) === camSide ? 1 : (Math.abs(L.dot(nRed, w) - plane.c) < 1e-6 ? 0 : -1)) : 1);

    const far = [], near = [];
    const push = (item, side) => (side < 0 ? far : near).push(item);

    // cell edges
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
      const o = [i, j, k];
      const V = [];
      for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) V.push(L.add(o, [x, y, z]));
      for (let p = 0; p < 8; p++) for (let q = p + 1; q < 8; q++) {
        const d = L.sub(V[p], V[q]);
        if (Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) !== 1) continue;
        const mid = V[p].map((v, t) => (v + V[q][t]) / 2);
        const a = rotPt(V[p]), b = rotPt(V[q]);
        push({ z: (a[2] + b[2]) / 2 - 0.01, kind: 'edge', a, b }, sideOf(mid) || 1);
      }
    }

    // bonds
    const onPlane = a => plane && Math.abs(L.dot(nRed, a.r) - plane.c) < 1e-6;
    if (state.bonds && pairs.length) {
      pairs.forEach(([i, j]) => {
        const A = atoms[i], B = atoms[j];
        const mid = A.r.map((v, t) => (v + B.r[t]) / 2);
        const a = rotPt(A.r), b = rotPt(B.r);
        const faded = plane && state.dim && !(onPlane(A) && onPlane(B));
        push({ z: (a[2] + b[2]) / 2 - 0.02, kind: 'bond', a, b, faded }, sideOf(mid) || (camSide ? 1 : 1));
      });
    }

    // atoms
    const rWorld = state.hard ? st.nnFactor / 2 : Math.max(0.055, Math.min(0.1, st.nnFactor * 0.2));
    hoverAtoms = [];
    atoms.forEach((A, idx) => {
      const v = rotPt(A.r);
      const on = onPlane(A);
      const faded = plane && state.dim && !on;
      push({ z: v[2], kind: 'atom', v, A, idx, on, faded }, on ? 1 : sideOf(A.r));
    });

    const byDepth = (x, y) => x.z - y.z;
    far.sort(byDepth); near.sort(byDepth);
    const drawItem = it => {
      if (it.kind === 'edge') {
        const a = proj(it.a), b = proj(it.b);
        ctx.strokeStyle = COLORS.edgeLine; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      } else if (it.kind === 'bond') {
        const a = proj(it.a), b = proj(it.b);
        ctx.strokeStyle = it.faded ? 'rgba(138,138,138,0.18)' : COLORS.bond;
        ctx.lineWidth = Math.max(1.5, 0.035 * S * (a[2] + b[2]) / 2);
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      } else {
        const p = proj(it.v), r = rWorld * S * p[2];
        const base = hexToRgb(atomColor(it.A));
        ctx.globalAlpha = it.faded ? 0.2 : 1;
        const g = ctx.createRadialGradient(p[0] - r * 0.35, p[1] - r * 0.35, r * 0.08, p[0], p[1], r);
        g.addColorStop(0, rgbStr(shade(base, 0.55))); g.addColorStop(0.55, rgbStr(base)); g.addColorStop(1, rgbStr(shade(base, -0.45)));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fill();
        if (it.on && plane) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke(); }
        ctx.globalAlpha = 1;
        hoverAtoms.push({ x: p[0], y: p[1], r: Math.max(r, 6), z: it.v[2], A: it.A, faded: it.faded });
      }
    };

    far.forEach(drawItem);
    if (plane) {
      const P = plane.poly.map(w => proj(rotPt(w)));
      ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
      ctx.fillStyle = rgbStr(COLORS.plane, 0.26); ctx.fill();
      ctx.strokeStyle = rgbStr(COLORS.plane, 0.95); ctx.lineWidth = 2; ctx.stroke();
    }
    near.forEach(drawItem);

    // crystal axes from the origin + intercept markers
    drawAxes(proj, S);
    if (plane) drawIntercepts(proj, nRed, plane.c);
    if (plane && state.showDir) drawDirection(proj, nRed, plane);
    drawTriad();
  }

  function drawAxes(proj, S) {
    const L0 = state.n + 0.45;
    [[COLORS.axisX, [1, 0, 0], 'x'], [COLORS.axisY, [0, 1, 0], 'y'], [COLORS.axisZ, [0, 0, 1], 'z']].forEach(([col, d, name]) => {
      const a = proj(rotPt([0, 0, 0])), b = proj(rotPt(d.map(v => v * L0)));
      ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = col; ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText(name, b[0] + 4, b[1] - 4);
    });
    const o = proj(rotPt([0, 0, 0]));
    ctx.fillStyle = '#9c9c9c'; ctx.font = '11px system-ui, sans-serif'; ctx.fillText('origin', o[0] + 6, o[1] + 14);
  }

  function drawIntercepts(proj, n, c) {
    const ints = L.intercepts(n[0], n[1], n[2], c);
    const cols = [COLORS.axisX, COLORS.axisY, COLORS.axisZ];
    ints.forEach((t, i) => {
      if (!isFinite(t) || t < -0.01 || t > state.n + 0.45) return;
      const w = [0, 0, 0]; w[i] = t;
      const p = proj(rotPt(w));
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = cols[i]; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p[0], p[1] - 7); ctx.lineTo(p[0] + 7, p[1]); ctx.lineTo(p[0], p[1] + 7); ctx.lineTo(p[0] - 7, p[1]); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#efefef'; ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(`${'xyz'[i]} = ${fracText(t)}a`, p[0] + 9, p[1] + 14);
    });
  }

  function drawDirection(proj, n, plane) {
    const cen = plane.poly.reduce((s, p) => L.add(s, p), [0, 0, 0]).map(v => v / plane.poly.length);
    const nn = L.norm(n), len = 0.55 * Math.max(1, state.n * 0.7);
    const tip = L.add(cen, n.map(v => (v / nn) * len));
    const a = proj(rotPt(cen)), b = proj(rotPt(tip));
    ctx.strokeStyle = '#ffffff'; ctx.fillStyle = '#ffffff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), hl = 11;
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 4) {
      ctx.beginPath(); ctx.moveTo(b[0], b[1]);
      ctx.lineTo(b[0] - hl * Math.cos(ang - 0.4), b[1] - hl * Math.sin(ang - 0.4));
      ctx.lineTo(b[0] - hl * Math.cos(ang + 0.4), b[1] - hl * Math.sin(ang + 0.4)); ctx.closePath(); ctx.fill();
    }
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(`[${n.map(v => (v < 0 ? '-' + -v : v)).join('')}]`, b[0] + 6, b[1] - 6);
  }

  function drawTriad() {
    const ox = 46, oy = H - 46, s = 30;
    [[COLORS.axisX, [1, 0, 0], 'x'], [COLORS.axisY, [0, 1, 0], 'y'], [COLORS.axisZ, [0, 0, 1], 'z']].forEach(([col, d, name]) => {
      const v = rotDir(d);
      ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + v[0] * s, oy - v[1] * s); ctx.stroke();
      ctx.fillStyle = col; ctx.font = '600 12px system-ui, sans-serif';
      ctx.fillText(name, ox + v[0] * (s + 7) - 3, oy - v[1] * (s + 7) + 4);
    });
  }

  // ---------------- interaction ----------------
  let dragging = false, lastX = 0, lastY = 0;
  canvas.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture(e.pointerId); canvas.classList.add('dragging'); tween = null; hideTip(); });
  canvas.addEventListener('pointermove', e => {
    if (dragging) {
      state.yaw += (e.clientX - lastX) * 0.01;
      state.pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, state.pitch + (e.clientY - lastY) * 0.01));
      lastX = e.clientX; lastY = e.clientY; requestDraw();
    } else hover(e);
  });
  const endDrag = () => { dragging = false; canvas.classList.remove('dragging'); if (state.spin) requestDraw(); };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', hideTip);
  canvas.addEventListener('wheel', e => { e.preventDefault(); state.zoom = Math.max(0.4, Math.min(4, state.zoom * Math.exp(-e.deltaY * 0.0012))); requestDraw(); }, { passive: false });

  const tip = $('tooltip');
  function hover(e) {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null;
    hoverAtoms.forEach(h => { if (!h.faded && Math.hypot(h.x - x, h.y - y) <= h.r && (!best || h.z > best.z)) best = h; });
    if (!best) { hideTip(); return; }
    const A = best.A, mat = currentMaterial();
    const elem = state.custom ? `sublattice ${A.sublat === 0 ? 'A' : 'B'}` : (state.el[Math.min(A.sublat, state.el.length - 1)]);
    const shareTxt = A.share === 'outside' ? 'outside cell 0' : `${A.share} atom of cell 0 (counts ${({ corner: '1/8', edge: '1/4', face: '1/2', interior: '1' })[A.share]})`;
    tip.innerHTML = `<b>${elem}</b> at (${A.r.map(v => fracText(v)).join(', ')})·a<br>= (${A.r.map(v => fix(v * state.a, 2)).join(', ')}) Å<br>${shareTxt}`;
    tip.style.display = 'block'; tip.style.left = (e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 12) + 'px';
    void mat;
  }
  function hideTip() { tip.style.display = 'none'; }

  // ---------------- panels ----------------
  function updatePanels() {
    const st = L.STRUCTURES[state.structure];
    const info = L.cellInfo(state.structure);
    const ph = L.physical(state.structure, state.a, state.M);
    const mat = currentMaterial();

    $('aVal').textContent = fix(state.a, 3);
    $('aSlider').value = state.a;
    $('aHint').textContent = state.custom
      ? `Custom lattice constant. Mass density uses the atomic masses of ${mat ? mat.name : 'the last material'}.`
      : `${mat.name}: handbook a = ${mat.a} Å at 300 K.`;
    $('cellsVal').textContent = state.n; $('cellsTot').textContent = state.n ** 3;
    $('shiftBox').style.display = st.basis.length === 8 ? '' : 'none';
    $('shiftVal').textContent = `${fix(state.shift, 2)} × (¼,¼,¼)·a`;

    // legend
    let leg = '';
    if (state.colorMode === 'share') {
      leg = ['corner', 'edge', 'face', 'interior', 'outside'].map(k => `<div><span class="sw" style="background:${COLORS[k]}"></span>${k === 'outside' ? 'other cells' : k}${k === 'outside' ? '' : ' (×' + ({ corner: '⅛', edge: '¼', face: '½', interior: '1' })[k] + ')'}</div>`).join('');
    } else if (st.basis.length === 8) {
      const e0 = state.custom ? 'A' : state.el[0], e1 = state.custom ? 'B' : state.el[1];
      const two = state.structure === 'zincblende';
      leg = `<div><span class="sw" style="background:${COLORS.sub0}"></span>FCC sublattice 1${two ? ` (${e0}, cation)` : ` (${e0})`}</div>
             <div><span class="sw" style="background:${COLORS.sub1}"></span>FCC sublattice 2${two ? ` (${e1}, anion)` : ` (${e1})`}</div>`;
    } else {
      leg = `<div><span class="sw" style="background:${COLORS.sub0}"></span>${state.custom ? 'atom' : state.el[0]}</div>`;
    }
    if (state.showPlane && reducedHKL()) leg += `<div><span class="sw" style="background:rgb(${COLORS.plane})"></span>plane ${millerHTML(state.h, state.k, state.l)} · white ring = atom on plane</div>`;
    $('legend').innerHTML = leg;
    $('viewInfo').innerHTML = `${st.name}<br>a = ${fix(state.a, 3)} Å · ${state.n}×${state.n}×${state.n} cells`;

    // unit cell table
    const bondAngle = st.bonded ? '109.47° (tetrahedral)' : '— (non-directional)';
    const rows = [
      ['Bravais lattice + basis', `${st.bravais === 'FCC' && st.basis.length === 8 ? 'FCC + 2-atom basis' : st.bravais.split(' (')[0]}`],
      ['Atoms per conventional cell', `${info.atomsPerCell}`],
      ['Coordination number', `${info.cn}`],
      ['Nearest-neighbor distance', `${fix(ph.nnDist, 3)} Å`],
      ['Bond angle', bondAngle],
      ['Packing fraction (hard spheres)', `${fix(info.apf, 3)} (${fix(info.apf * 100, 1)}%)`],
      ['Cell volume a³', `${fix(state.a ** 3, 2)} Å³ = ${sci(ph.vCell)} cm³`],
      ['Atomic density n = N/a³', `${sci(ph.nAtoms)} cm⁻³`],
      ['Mass density ρ', `${fix(ph.rho, 3)} g/cm³${!state.custom && mat.rho ? ` (handbook ${mat.rho})` : ''}`],
    ];
    if (!state.custom && mat && mat.Eg !== null) rows.push(['Band gap Eg (300 K, tabulated)', `${mat.Eg} eV, ${mat.gap}`]);
    $('cellTable').innerHTML = rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');

    updatePlanePanel();
    updateCounting();
    updateDoping(ph);
    drawBarChart();
    drawScatter();
    updateTables();
  }

  function updatePlanePanel() {
    const n = reducedHKL();
    const steps = $('millerSteps'), note = $('planeNote');
    if (!n) {
      $('planeTable').innerHTML = '<tr><td>(000) is not a plane</td><td></td></tr>'; steps.innerHTML = ''; note.textContent = ''; $('layerVal').textContent = '—'; return;
    }
    const pl = L.planeLayers(state.structure, state.h, state.k, state.l);
    const aCm = state.a * L.ANGSTROM_TO_CM;
    const d = state.a * pl.dFactor;
    const plane = planeList[state.layerIdx];
    const st = L.STRUCTURES[state.structure];
    const finished = st.basis.length !== 8 || state.shift === 1;

    // layer gaps within one period
    const offs = pl.layers.map(x => x.offset);
    const gaps = offs.map((o, i) => ((i + 1 < offs.length ? offs[i + 1] : offs[0] + 1) - o) * d);
    const uniqGaps = Array.from(new Set(gaps.map(g => g.toFixed(3))));

    let selDensity = null, selCount = 0;
    if (plane) {
      selCount = atoms.filter(a => Math.abs(L.dot(n, a.r) - plane.c) < 1e-6).length;
      if (finished) {
        const f = Math.round(L.frac(plane.c) * 1e6) / 1e6;
        const lay = pl.layers.find(x => Math.abs(x.offset - f) < 1e-6);
        selDensity = lay ? lay.sigmaA2 / (aCm * aCm) : 0;
      }
    }
    const sMax = Math.max(...pl.layers.map(x => x.sigmaA2)) / (aCm * aCm);
    const ang100 = L.angleBetween(n, [1, 0, 0]), ang001 = L.angleBetween(n, [0, 0, 1]);
    const angWafer = Math.min(ang100, ang001, L.angleBetween(n, [0, 1, 0]));

    $('layerVal').textContent = plane ? `${state.layerIdx + 1} of ${planeList.length}  (${n[0]}x ${n[1] >= 0 ? '+' : '−'} ${Math.abs(n[1])}y ${n[2] >= 0 ? '+' : '−'} ${Math.abs(n[2])}z = ${fracText(plane.c)})` : '—';

    const rows = [
      ['Plane family', `${millerHTML(...n)} ⊥ direction ${millerHTML(...n, '[', ']')}`],
      ['Spacing of identical planes d = a/√(h²+k²+l²)', `${fix(d, 3)} Å`],
      ['Distinct atomic layers per period', `${pl.layers.length}`],
      ['Gaps between neighboring layers', uniqGaps.map(g => `${g} Å`).join(', ')],
      ['Atoms on this plane (in view)', `${selCount}`],
      ['Areal density of this layer', selDensity === null ? 'finish the basis shift' : `${sci(selDensity)} cm⁻² = ${fix(selDensity * 1e-14, 2)} atoms/nm²`],
      ['Densest layer in this family', `${sci(sMax)} cm⁻²`],
      ['Angle to nearest {100} face', `${fix(angWafer, 2)}°`],
    ];
    $('planeTable').innerHTML = rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');

    // Miller procedure for the selected plane
    if (plane) {
      const ints = L.intercepts(n[0], n[1], n[2], plane.c);
      if (Math.abs(plane.c) < 1e-9) {
        steps.innerHTML = `<div><b>Miller procedure:</b> this plane passes through the origin, so its intercepts are 0.</div>
          <div>Move the origin, or pick the next parallel plane, to read the intercepts.</div>`;
      } else {
        const rec = ints.map(t => (isFinite(t) ? 1 / t : 0));
        steps.innerHTML = `<div><b>Miller procedure for this plane</b></div>
          <div>1. Intercepts: x = ${fracText(ints[0])}, y = ${fracText(ints[1])}, z = ${fracText(ints[2])} (units of a)</div>
          <div>2. Reciprocals: ${rec.map(fracText).join(', ')}</div>
          <div>3. Clear fractions, reduce → ${millerHTML(...n)}${n.some(v => v < 0) ? ' (bar = negative index)' : ''}</div>`;
      }
    } else steps.innerHTML = '';

    let notes = [];
    const g = L.gcd3(state.h, state.k, state.l);
    if (g > 1) notes.push(`${millerHTML(state.h, state.k, state.l)} shares a common factor ${g}; it is the same family of atomic layers as ${millerHTML(...n)}.`);
    const isFam = (a, b, c) => { const s = [Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2])].sort().join(''); return s === [a, b, c].sort().join(''); };
    if (st.bonded && isFam(1, 1, 1)) notes.push(`The {111} layers pair up: gaps ${uniqGaps.join(' Å and ')} Å. Thin gap = 3 bonds per atom, wide gap = 1 bond per atom. Si cleaves across the wide gap, and KOH etches {111} slowest.`);
    if (state.structure === 'zincblende' && isFam(1, 1, 1)) notes.push(`Each {111} layer holds only ${state.custom ? 'one' : state.el[0] + ' or only ' + state.el[1]} atoms — a polar plane.`);
    if (isFam(1, 1, 1)) notes.push(`(100)∠(111) = 54.74°: the KOH-etch sidewall angle on a (100) Si wafer.`);
    if (!finished) notes.push('Planar densities are for the finished crystal (shift = 1).');
    note.innerHTML = notes.join('<br>');
  }

  function updateCounting() {
    const all = L.generateAtoms(state.structure, 1, 1);
    const cnt = { corner: 0, edge: 0, face: 0, interior: 0 };
    all.forEach(a => cnt[L.shareClass(a.r, 1)]++);
    const w = L.SHARE_WEIGHT, wTxt = { corner: '1/8', edge: '1/4', face: '1/2', interior: '1' };
    const total = Object.keys(cnt).reduce((s, k) => s + cnt[k] * w[k], 0);
    const parts = Object.keys(cnt).filter(k => cnt[k]).map(k => `${cnt[k]} ${k} × ${wTxt[k]}`);
    $('counting').innerHTML = `<h3>Counting atoms in one conventional cell (lecture method)</h3>
      <div class="val" style="font-size:0.95rem">${parts.join(' + ')} = <b>${total}</b> atoms per cell
      &nbsp;→&nbsp; n = ${total} / (${fix(state.a, 3)}×10⁻⁸ cm)³ = <b>${sci(total / Math.pow(state.a * 1e-8, 3))} cm⁻³</b></div>
      <p class="hint">${all.length} atoms touch the drawn cell, but most are shared with neighboring cells. Switch "Color atoms by" to Sharing to see which.</p>`;
  }

  function updateDoping(ph) {
    const N = Math.pow(10, state.dop);
    $('dopVal').textContent = sci(N, 2);
    const ratio = ph.nAtoms / N, spacing = Math.pow(N, -1 / 3); // cm
    const rows = [
      ['Host atoms per dopant', ratio >= 1 ? `1 in ${sci(ratio, 2)}` : 'more dopants than host atoms (unphysical)'],
      ['Dopant fraction', `${sci(N / ph.nAtoms, 2)} (${(N / ph.nAtoms * 1e6).toPrecision(3)} ppm)`],
      ['Mean dopant spacing N^(−1/3)', `${spacing * 1e7 >= 1 ? fix(spacing * 1e7, 1) + ' nm' : fix(spacing * 1e8, 2) + ' Å'} = ${fix(spacing / (state.a * 1e-8), 1)} a`],
    ];
    $('dopTable').innerHTML = rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
  }

  // ---------------- charts (inline SVG) ----------------
  const NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs, text) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text !== undefined) e.textContent = text; return e; }
  function niceTicks(max, count = 5) {
    const raw = max / count, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw);
    const out = []; for (let v = 0; v <= max + 1e-9; v += step) out.push(+v.toFixed(10)); return { ticks: out, top: out[out.length - 1] };
  }
  function attachTip(el, html) {
    el.addEventListener('mousemove', e => { tip.innerHTML = html; tip.style.display = 'block'; tip.style.left = (e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 12) + 'px'; });
    el.addEventListener('mouseleave', hideTip);
  }

  function drawBarChart() {
    const box = $('barChart'); box.innerHTML = '';
    const fams = [[1, 0, 0], [1, 1, 0], [1, 1, 1]];
    const aCm = state.a * 1e-8;
    const data = fams.map(f => {
      const pl = L.planeLayers(state.structure, ...f);
      return { f, v: Math.max(...pl.layers.map(x => x.sigmaA2)) / (aCm * aCm) / 1e14, layers: pl.layers.length, d: state.a * pl.dFactor };
    });
    const cur = reducedHKL();
    const curKey = cur ? cur.map(Math.abs).sort().join('') : '';
    $('barSub').textContent = `${L.STRUCTURES[state.structure].name}, a = ${fix(state.a, 3)} Å. Units: 10¹⁴ atoms/cm². The selected family has an outline.`;
    const Wd = 520, Ht = 260, m = { l: 48, r: 12, t: 22, b: 36 };
    const svg = svgEl('svg', { viewBox: `0 0 ${Wd} ${Ht}`, width: '100%', role: 'img', 'aria-label': 'Planar density bar chart' });
    const { ticks, top } = niceTicks(Math.max(...data.map(d => d.v)) * 1.12);
    const y = v => m.t + (Ht - m.t - m.b) * (1 - v / top);
    ticks.forEach(t => {
      svg.appendChild(svgEl('line', { x1: m.l, x2: Wd - m.r, y1: y(t), y2: y(t), stroke: t === 0 ? '#474747' : '#303030', 'stroke-width': 1 }));
      svg.appendChild(svgEl('text', { x: m.l - 6, y: y(t) + 4, 'text-anchor': 'end' }, String(t)));
    });
    svg.appendChild(svgEl('text', { x: 12, y: (Ht - m.b + m.t) / 2, transform: `rotate(-90 12 ${(Ht - m.b + m.t) / 2})`, 'text-anchor': 'middle' }, 'σ (10¹⁴ cm⁻²)'));
    const bw = 64, slot = (Wd - m.l - m.r) / data.length;
    data.forEach((d, i) => {
      const x = m.l + slot * i + (slot - bw) / 2, yt = y(d.v), yb = y(0), r = Math.min(4, yb - yt);
      const path = `M${x},${yb} V${yt + r} Q${x},${yt} ${x + r},${yt} H${x + bw - r} Q${x + bw},${yt} ${x + bw},${yt + r} V${yb} Z`;
      const isCur = d.f.slice().sort().join('') === curKey;
      const p = svgEl('path', { d: path, fill: 'var(--series-1)', stroke: isCur ? '#ffffff' : 'none', 'stroke-width': isCur ? 2 : 0 });
      svg.appendChild(p);
      svg.appendChild(svgEl('text', { x: x + bw / 2, y: yt - 6, 'text-anchor': 'middle', class: 'ink' }, fix(d.v, 2)));
      svg.appendChild(svgEl('text', { x: x + bw / 2, y: Ht - m.b + 16, 'text-anchor': 'middle', class: 'ink' }, `{${d.f.join('')}}`));
      const hit = svgEl('rect', { x: x - 8, y: m.t, width: bw + 16, height: Ht - m.t - m.b, fill: 'transparent' });
      attachTip(hit, `<b>{${d.f.join('')}}</b><br>densest layer: ${fix(d.v, 3)}×10¹⁴ cm⁻²<br>${d.layers} atomic layer(s) per d = ${fix(d.d, 3)} Å`);
      hit.style.cursor = 'pointer';
      hit.addEventListener('click', () => { [state.h, state.k, state.l] = d.f; syncHKL(); onPlaneChange(); });
      svg.appendChild(hit);
    });
    box.appendChild(svg);
  }

  function drawScatter() {
    const box = $('scatter'); box.innerHTML = '';
    const pts = L.MATERIALS.filter(m => m.Eg !== null);
    const Wd = 520, Ht = 340, m = { l: 48, r: 16, t: 14, b: 40 };
    const x0 = 3.4, x1 = 6.7, y1 = 6;
    const X = v => m.l + (Wd - m.l - m.r) * (v - x0) / (x1 - x0), Y = v => m.t + (Ht - m.t - m.b) * (1 - v / y1);
    const svg = svgEl('svg', { viewBox: `0 0 ${Wd} ${Ht}`, width: '100%', role: 'img', 'aria-label': 'Band gap versus lattice constant' });
    for (let v = 0; v <= y1; v += 1) {
      svg.appendChild(svgEl('line', { x1: m.l, x2: Wd - m.r, y1: Y(v), y2: Y(v), stroke: v === 0 ? '#474747' : '#303030' }));
      svg.appendChild(svgEl('text', { x: m.l - 6, y: Y(v) + 4, 'text-anchor': 'end' }, String(v)));
    }
    for (let v = 3.5; v <= 6.5 + 1e-9; v += 0.5) {
      svg.appendChild(svgEl('line', { x1: X(v), x2: X(v), y1: Ht - m.b, y2: Ht - m.b + 4, stroke: '#474747' }));
      svg.appendChild(svgEl('text', { x: X(v), y: Ht - m.b + 16, 'text-anchor': 'middle' }, v.toFixed(1)));
    }
    svg.appendChild(svgEl('text', { x: (Wd + m.l) / 2, y: Ht - 6, 'text-anchor': 'middle' }, 'Lattice constant a (Å)'));
    svg.appendChild(svgEl('text', { x: 12, y: (Ht - m.b) / 2, transform: `rotate(-90 12 ${(Ht - m.b) / 2})`, 'text-anchor': 'middle' }, 'Band gap Eg (eV)'));
    // current custom a: vertical marker
    if (state.custom) {
      svg.appendChild(svgEl('line', { x1: X(state.a), x2: X(state.a), y1: m.t, y2: Ht - m.b, stroke: '#9c9c9c', 'stroke-dasharray': '4 4' }));
    }
    const labelOffset = { C: [10, 4], Si: [-14, 4, 'end'], Ge: [9, 4], Sn: [0, -11, 'middle'], GaP: [-9, 4, 'end'], AlAs: [9, 4], GaAs: [0, 20, 'middle'], InP: [9, 4], InAs: [9, 4] };
    pts.forEach(p => {
      const cx = X(p.a), cy = Y(p.Eg), col = p.family === 'IV' ? 'var(--series-1)' : 'var(--series-2)';
      const isCur = !state.custom && p.id === state.materialId;
      if (isCur) svg.appendChild(svgEl('circle', { cx, cy, r: 10, fill: 'none', stroke: '#ffffff', 'stroke-width': 2 }));
      svg.appendChild(svgEl('circle', { cx, cy, r: 5.5, fill: col, stroke: '#191919', 'stroke-width': 2 }));
      const o = labelOffset[p.id] || [8, -6];
      svg.appendChild(svgEl('text', { x: cx + o[0], y: cy + o[1], 'text-anchor': o[2] || 'start', class: 'ink' }, p.id === 'Sn' ? 'α-Sn' : p.id));
      const hit = svgEl('circle', { cx, cy, r: 13, fill: 'transparent' });
      hit.style.cursor = 'pointer';
      attachTip(hit, `<b>${p.name}</b><br>a = ${p.a} Å<br>Eg = ${p.Eg} eV (${p.gap})`);
      hit.addEventListener('click', () => { hideTip(); setMaterial(p.id); afterStructureChange(); });
      svg.appendChild(hit);
    });
    box.appendChild(svg);
  }

  function updateTables() {
    const rows = ['sc', 'bcc', 'fcc', 'diamond'].map(k => {
      const st = L.STRUCTURES[k], c = L.cellInfo(k);
      const cur = state.structure === k || (k === 'diamond' && state.structure === 'zincblende');
      const nn = { sc: 'a', bcc: '√3a/2', fcc: 'a/√2', diamond: '√3a/4' }[k];
      return `<tr class="${cur ? 'current' : ''}"><td>${st.name}</td><td>${c.atomsPerCell}</td><td>${c.cn}</td><td>${nn} = ${fix(c.nnFactor, 3)}a</td><td>${fix(c.apf, 3)}</td></tr>`;
    }).join('');
    $('structTable').innerHTML = `<tr><th>Structure</th><th>Atoms / cell</th><th>Coordination</th><th>Nearest neighbor</th><th>Packing fraction</th></tr>${rows}`;
    const mrows = L.MATERIALS.map(m => {
      const ph = L.physical(m.structure, m.a, m.M);
      return `<tr class="${!state.custom && m.id === state.materialId ? 'current' : ''}"><td>${m.name}</td><td>${m.structure}</td><td>${m.a}</td><td>${sci(ph.nAtoms)}</td><td>${fix(ph.rho, 3)}</td><td>${m.rho}</td><td>${m.Eg === null ? '—' : m.Eg}</td></tr>`;
    }).join('');
    $('matTable').innerHTML = `<tr><th>Material</th><th>Structure</th><th>a (Å)</th><th>n (cm⁻³)</th><th>ρ calc (g/cm³)</th><th>ρ handbook</th><th>Eg (eV)</th></tr>${mrows}`;
  }

  // ---------------- wiring ----------------
  function syncHKL() { $('h').value = state.h; $('k').value = state.k; $('l').value = state.l; }
  function afterStructureChange() { rebuild(); updatePanels(); requestDraw(); }
  function onPlaneChange(preferC) { buildPlaneList(preferC); updatePanels(); requestDraw(); }

  $('structure').addEventListener('change', e => {
    state.structure = e.target.value;
    const first = materialsFor(state.structure)[0];
    setMaterial(first.id);
    afterStructureChange();
  });
  $('material').addEventListener('change', e => {
    if (e.target.value === 'custom') { state.custom = true; updatePanels(); return; }
    setMaterial(e.target.value); afterStructureChange();
  });
  $('aSlider').addEventListener('input', e => {
    state.a = parseFloat(e.target.value); state.custom = true; $('material').value = 'custom'; updatePanels(); requestDraw();
  });
  $('cells').addEventListener('input', e => { state.n = parseInt(e.target.value, 10); planeList = []; afterStructureChange(); });
  $('shift').addEventListener('input', e => { state.shift = parseFloat(e.target.value); afterStructureChange(); });
  $('colorMode').addEventListener('change', e => { state.colorMode = e.target.value; updatePanels(); requestDraw(); });
  ['bonds', 'hard', 'dim', 'showDir', 'showPlane'].forEach(id => $(id).addEventListener('change', e => { state[id] = e.target.checked; updatePanels(); requestDraw(); }));
  $('spin').addEventListener('change', e => { state.spin = e.target.checked; requestDraw(); });
  ['h', 'k', 'l'].forEach(id => $(id).addEventListener('input', e => {
    const v = parseInt(e.target.value, 10);
    state[id] = isNaN(v) ? 0 : Math.max(-4, Math.min(4, v));
    planeList = []; onPlaneChange();
  }));
  document.querySelectorAll('[data-hkl]').forEach(b => b.addEventListener('click', () => {
    [state.h, state.k, state.l] = b.dataset.hkl.split(',').map(Number); syncHKL(); planeList = []; onPlaneChange();
  }));
  $('layer').addEventListener('input', e => { state.layerIdx = parseInt(e.target.value, 10); updatePanels(); requestDraw(); });
  document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.view;
    if (v === 'iso') { state.zoom = 1; setView(ISO); return; }
    if (v === 'hkl') { const n = reducedHKL(); if (n) setView(n); return; }
    setView(v.split(',').map(Number));
  }));
  $('dop').addEventListener('input', e => { state.dop = parseFloat(e.target.value); updatePanels(); });

  // Intercepts → Miller indices (lecture procedure)
  function parseIntercept(s) {
    s = String(s).trim().toLowerCase();
    if (s === 'inf' || s === '∞' || s === 'infinity') return { num: 1, den: 0 }; // reciprocal = 0
    let num, den;
    if (s.includes('/')) { const [p, q] = s.split('/').map(Number); num = p; den = q; }
    else {
      const x = Number(s);
      if (!isFinite(x)) return null;
      for (den = 1; den <= 12; den++) { num = Math.round(x * den); if (Math.abs(num / den - x) < 1e-9) break; }
      if (den > 12) return null;
    }
    if (!num || !den || !isFinite(num) || !isFinite(den)) return null;
    return { num, den }; // intercept = num/den → reciprocal = den/num
  }
  $('fromIntercepts').addEventListener('click', () => {
    const out = $('interceptSteps');
    const raw = [$('ix').value, $('iy').value, $('iz').value];
    const P = raw.map(parseIntercept);
    if (P.some(p => p === null)) { out.innerHTML = 'Use numbers (e.g. 1, 2, 1/2, -1) or inf. Zero is not allowed: a plane through the origin has no unique intercepts.'; return; }
    const rec = P.map(p => (p.den === 0 ? { n: 0, d: 1 } : { n: p.den * Math.sign(p.num), d: Math.abs(p.num) }));
    const lcm = (a, b) => a / L.gcd3(a, b, 0) * b;
    const Lc = rec.reduce((acc, r) => lcm(acc, r.d), 1);
    let hkl = rec.map(r => r.n * Lc / r.d);
    const g = L.gcd3(...hkl);
    if (!g) { out.innerHTML = 'All three intercepts at infinity is not a plane.'; return; }
    hkl = hkl.map(v => v / g);
    if (hkl.some(v => Math.abs(v) > 4)) { out.innerHTML = `This gives ${millerHTML(...hkl)}; the viewer supports indices up to ±4.`; return; }
    const finiteIdx = P.findIndex(p => p.den !== 0);
    const c = hkl[finiteIdx] * P[finiteIdx].num / P[finiteIdx].den;
    out.innerHTML = `<div>1. Intercepts: ${raw.map(r => r.trim()).join(', ')}</div>
      <div>2. Reciprocals: ${rec.map(r => (r.n === 0 ? '0' : (r.d === 1 ? r.n : `${r.n}/${r.d}`))).join(', ')}</div>
      <div>3. × ${Lc}${g > 1 ? `, ÷ ${g}` : ''} → whole numbers: <b>${millerHTML(...hkl)}</b></div>`;
    [state.h, state.k, state.l] = hkl; syncHKL();
    const maxC = Math.max(...[0, state.n].flatMap(x => [0, state.n].flatMap(y => [0, state.n].map(z => L.dot(hkl, [x, y, z])))));
    const minC = Math.min(...[0, state.n].flatMap(x => [0, state.n].flatMap(y => [0, state.n].map(z => L.dot(hkl, [x, y, z])))));
    if (c >= maxC || c <= minC) { // plane would miss the drawn block → grow the block
      const need = Math.ceil(Math.max(...P.map(p => (p.den === 0 ? 0 : Math.abs(p.num / p.den))))) + 0;
      state.n = Math.min(3, Math.max(state.n, need)); $('cells').value = state.n; rebuild();
    }
    state.showPlane = true; $('showPlane').checked = true;
    planeList = []; onPlaneChange(c);
  });

  // Optional URL parameters, e.g. index.html?mat=GaAs&n=2&hkl=1,1,1&view=1,1,1&color=share&hard=1&shift=0.5
  function applyURL() {
    const q = new URLSearchParams(location.search);
    if (![...q.keys()].length) return;
    if (q.get('mat')) setMaterial(q.get('mat'));
    if (q.get('n')) { state.n = Math.max(1, Math.min(3, +q.get('n'))); $('cells').value = state.n; }
    if (q.get('shift')) { state.shift = Math.max(0, Math.min(1, +q.get('shift'))); $('shift').value = state.shift; }
    if (q.get('color')) { state.colorMode = q.get('color') === 'share' ? 'share' : 'sublattice'; $('colorMode').value = state.colorMode; }
    if (q.get('hard')) { state.hard = q.get('hard') === '1'; $('hard').checked = state.hard; }
    if (q.get('plane') === '0') { state.showPlane = false; $('showPlane').checked = false; }
    if (q.get('hkl')) { [state.h, state.k, state.l] = q.get('hkl').split(',').map(Number); syncHKL(); }
    planeList = []; rebuild();
    if (q.get('layer')) { state.layerIdx = Math.max(0, Math.min(planeList.length - 1, +q.get('layer'))); $('layer').value = state.layerIdx; }
    if (q.get('view')) { const t = viewAngles(q.get('view').split(',').map(Number)); state.yaw = t.yaw; state.pitch = t.pitch; }
  }

  // ---------------- init ----------------
  function init() {
    fillMaterialSelect();
    $('aSlider').value = state.a;
    rebuild();
    const v = viewAngles(ISO); state.yaw = v.yaw; state.pitch = v.pitch;
    applyURL();
    updatePanels();
    new ResizeObserver(resize).observe(canvas);
    resize();
  }
  init();
})();
