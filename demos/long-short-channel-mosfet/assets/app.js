// An n-MOSFET from off to on. Off, electrons leak over the source barrier, and a short channel
// and a high drain voltage pull that barrier down. On, the gate removes the barrier and an
// inversion layer carries the current. Every number comes from the 2-D solution in poisson2d.js,
// which runs in a background worker so the sliders stay responsive.

const $ = id => document.getElementById(id);
const colors = { teal: '#006c67', violet: '#6a4dad', orange: '#c0582b', gray: '#7b8a96', blue: '#7fb3d5' };
const MU_N = 250;   // channel electron mobility, cm^2/V s
const PHI_M = 4.05; // n+ poly gate work function, eV
const VSAT = 1e7;   // electron saturation velocity, cm/s (Lecture 10, p. 4)

const controls = [
  { id: 'logL', name: 'L', label: 'Channel length L', min: Math.log10(20), max: Math.log10(20) + 2.7 + 1e-9, step: 0.005,
    fmt: v => fmtNm(10 ** v), hint: 'Shorter L lets the source and drain pull the barrier down. Barrier effects start below about 200 nm. Velocity saturation reaches past 1 µm.' },
  { id: 'VDS', name: 'V_{DS}', label: 'Drain voltage V_{DS}', min: 0.05, max: 1.5, step: 0.01,
    fmt: v => `${v.toFixed(2)} V`, hint: 'Pulls the drain end of the band down and widens the drain depletion. Orange line = V_{DSsat}, triode to its left, saturation to its right.' },
  { id: 'VGS', name: 'V_{GS}', label: 'Gate voltage V_{GS}', min: -1, max: 1, step: 0.01,
    fmt: v => `${fmtV(v, 2)} V`, hint: 'Purple line = V_{T}, off to its left, on to its right. Below V_{T} the gate sets the barrier height. Above V_{T} the barrier is gone and it pulls in the channel.' },
  { id: 'toxNm', name: 'x_{ox}', label: 'Oxide thickness x_{ox}', min: 1, max: 10, step: 0.1,
    fmt: v => `${v.toFixed(1)} nm`, hint: 'Thinner oxide puts the gate closer, so it holds the barrier more firmly.' },
  { id: 'logNa', name: 'N_{A}', label: 'Body doping N_{A}', min: 17, max: 18.5, step: 0.05,
    fmt: v => `${sci(10 ** v, 1)} cm^{−3}`, hint: 'Heavier doping thins the depletion regions, so the source and drain reach less far. It also raises V_{T}.' },
];

const defaults = { logL: 2, VDS: 1, VGS: 0, toxNm: 3, logNa: 18 };
const steps = [
  ['1. Off, long channel, L = 1 µm', { ...defaults, logL: 3 }],
  ['2. Shrink it to L = 50 nm', { ...defaults, logL: Math.log10(50) }],
  ['3. Drop V_{DS} to 50 mV', { ...defaults, logL: Math.log10(50), VDS: 0.05 }],
  ['4. Fix it with a thinner oxide', { ...defaults, logL: Math.log10(50), toxNm: 1.5, logNa: 18.5 }],
  ['5. Turn it on, L = 1 µm', { ...defaults, logL: 3, VGS: 1.2 }],
  ['6. Turn on the 50 nm transistor', { ...defaults, logL: Math.log10(50), VGS: 1.2 }],
];

let state = { ...defaults };
let step = -1;
let lastKnob = null;
let base = null;       // result before the current knob drag started
let res = null;        // latest result at V_DS
let low = null;        // latest result at 50 mV
let frame = null;
let lastCsv = null;

function rich(text) {
  return String(text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/_\{([^}]*)\}/g, '<sub>$1</sub>')
    .replace(/\^\{([^}]*)\}/g, '<sup>$1</sup>')
    .replace(/&lt;(\/?)(strong|em)>/g, '<$1$2>')
    .replace(/&lt;br>/g, '<br>');
}
// Plain text with $...$ LaTeX pieces. Falls back to the plain markup if KaTeX did not load.
function richTex(text) {
  return String(text).split(/\$([^$]+)\$/).map((part, i) => {
    if (i % 2 === 0) return rich(part);
    if (typeof katex === 'undefined') return rich(part);
    return katex.renderToString(part, { throwOnError: false, output: 'html' });
  }).join('');
}

function sci(x, digits = 2) {
  const [m, e] = x.toExponential(digits).split('e');
  return `${m} × 10^{${Number(e)}}`.replace('-', '−');
}
function fmtV(v, d = 3) { return v.toFixed(d).replace('-', '−'); }
function fmtNm(nm) { return nm >= 999.5 ? `${(nm / 1000).toPrecision(3)} µm` : `${nm.toPrecision(3)} nm`; }
function fmtI(uA) {
  const units = [[1e3, 'mA/µm'], [1, 'µA/µm'], [1e-3, 'nA/µm'], [1e-6, 'pA/µm']];
  for (const [scale, unit] of units) if (Math.abs(uA) >= scale) return `${(uA / scale).toPrecision(3)} ${unit}`;
  return `${(uA / 1e-9).toPrecision(3)} fA/µm`;
}
function times(r) { return r < 1000 ? (r < 10 ? r.toFixed(1) : r.toFixed(0)) : sci(r, 1); }
function oneIn(barrier) { return times(Math.exp(barrier / KT)); }

function vgsRange(dev) {
  const hi = Math.floor((dev.VT + 1) * 100) / 100;
  const lo = Math.ceil(Math.max(dev.VFB + 0.1, dev.VT - 1) * 100) / 100;
  return [lo, hi];
}
// On means the surface is inverted at the barrier top: as many electrons there as the body has holes.
// That is the course definition of V_T (MOS capacitors, p. 5) applied to the 2-D solution.
const isOn = r => r.inverted;

// Surface electron density at the barrier top, and the lowest barrier over all depths.
function inspect(raw, Na, L) {
  const { sol } = raw;
  const { nx, xs, ys, psi } = sol;
  const iS = sol.grid.nOx;
  let jTop = -1;
  for (let j = 0; j < ys.length; j++) {
    if (ys[j] < 0 || ys[j] > L) continue;
    if (jTop < 0 || psi[j * nx + iS] < psi[jTop * nx + iS]) jTop = j;
  }
  const nTopSurf = raw.n[jTop * nx + iS];
  // Electrons can cross at any depth. Each depth row has its own barrier (its lowest psi along y);
  // the one that leaks most is the row with the smallest barrier.
  let best = -Infinity;
  let iBest = iS;
  let jBest = jTop;
  for (let i = iS; i < nx - 1; i++) {
    let m = Infinity;
    let jm = -1;
    for (let j = 0; j < ys.length; j++) {
      if (ys[j] < 0 || ys[j] > L) continue;
      if (psi[j * nx + i] < m) { m = psi[j * nx + i]; jm = j; }
    }
    if (m > best + 1e-6) { best = m; iBest = i; jBest = jm; }
  }
  return { nTopSurf, jTop, barrierPath: sol.psiN - best, depthPath: xs[iBest], yPath: ys[jBest] };
}

// V_T of this 2-D transistor at the present V_DS: the gate voltage where the surface electron density
// at the barrier top reaches N_A. Found from the V_GS sweep in panel 4.
// V_T values already found, by device and V_DS. V_T does not depend on V_GS.
const vtKnown = new Map();
// While the V_GS sweep for a new slider position is still solving, interpolate V_T between the nearest
// known values along the knob being dragged, so V_OV and the V_DSsat line stay on screen.
function vtFallback(st, VDS) {
  const exact = vtKnown.get([st.logL, st.toxNm, st.logNa, VDS].map(v => +v.toFixed(4)).join('|'));
  if (exact) return { status: 'ok', vt: exact.vt, approx: true };
  const k = lastKnob && lastKnob !== 'VGS' ? lastKnob : 'VDS';
  const x = knobOf(st, VDS, k);
  let lo = null;
  let hi = null;
  for (const e of vtKnown.values()) {
    const ok = ['logL', 'VDS', 'toxNm', 'logNa'].every(q => q === k || Math.abs(knobOf(e.st, e.VDS, q) - knobOf(st, VDS, q)) < 1e-9);
    if (!ok) continue;
    const v = knobOf(e.st, e.VDS, k);
    if (v <= x && (!lo || v > lo.v)) lo = { v, vt: e.vt };
    if (v >= x && (!hi || v < hi.v)) hi = { v, vt: e.vt };
  }
  if (!lo && !hi) return { status: 'pending' };
  if (lo && hi && hi.v > lo.v) return { status: 'ok', vt: lo.vt + (hi.vt - lo.vt) * (x - lo.v) / (hi.v - lo.v), approx: true };
  return { status: 'ok', vt: (lo || hi).vt, approx: true };
}

function vtOfThis(st, VDS) {
  const dev = mosDevice({ logNa: st.logNa, toxNm: st.toxNm, phiM: PHI_M, qf10: 0 });
  const L = 10 ** st.logL * 1e-7;
  const [lo, hi] = vgsRange(dev);
  const pts = [];
  for (const v of vgsSweep(lo, hi)) {
    const raw = cache.get(jobKey({ ...st, VGS: v }, VDS));
    if (!raw) return vtFallback(st, VDS);
    pts.push({ v, f: Math.log(inspect(raw, dev.Na, L).nTopSurf / dev.Na) });
  }
  // The operating point itself is a data point too, so V_OV and the on/off label always agree.
  const here = cache.get(jobKey(st, VDS));
  if (here && !pts.some(p => Math.abs(p.v - st.VGS) < 1e-9)) {
    pts.push({ v: st.VGS, f: Math.log(inspect(here, dev.Na, L).nTopSurf / dev.Na) });
    pts.sort((a, b) => a.v - b.v);
  }
  if (pts[0].f >= 0) return { status: 'below', vt: lo };
  for (let i = 0; i < pts.length - 1; i++) {
    if (pts[i].f < 0 && pts[i + 1].f >= 0) {
      const vt = pts[i].v + (pts[i + 1].v - pts[i].v) * -pts[i].f / (pts[i + 1].f - pts[i].f);
      vtKnown.set([st.logL, st.toxNm, st.logNa, VDS].map(v => +v.toFixed(4)).join('|'), { st: { ...st }, VDS, vt });
      return { status: 'ok', vt };
    }
  }
  return { status: 'above', vt: hi };
}

// Long-channel reference at the same L (Pao-Sah): I/W = (mu/L) * integral of |Q_inv(V)| dV from 0 to V_DS,
// with Q_inv from the exact 1-D MOS capacitor at channel potential V. No short-channel effects and no
// velocity saturation. Below threshold it reduces to the diffusion current of Long channel II, p. 13.
function longChannelCurrent(dev, VGS, VDS, L) {
  const A = Math.sqrt(2 * EPS_SI * Q * KT * dev.Na);
  const qinv = V => {
    const ratio = (dev.n0 / dev.Na) * Math.exp(-V / KT);
    const parts = psi => {
      const b = psi / KT;
      return [Math.max(Math.exp(-b) + b - 1, 0), Math.max(ratio * (Math.exp(b) - b - 1), 0)];
    };
    let lo = 0;
    let hi = 2 * dev.phiF + V + 1.5;
    for (let i = 0; i < 60; i++) {
      const m = (lo + hi) / 2;
      const [fb, fe] = parts(m);
      if (dev.VFB + m + A * Math.sqrt(fb + fe) / dev.Cox < VGS) lo = m; else hi = m;
    }
    const [fb, fe] = parts((lo + hi) / 2);
    return A * fe / (Math.sqrt(fb + fe) + Math.sqrt(fb));
  };
  const n = 120;
  let sum = 0;
  for (let i = 0; i <= n; i++) sum += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * qinv(VDS * i / n);
  return MU_N / L * sum * VDS / (3 * n) * 100; // uA/um
}

// ---- Solver jobs, run in a background worker. ----
const solverParams = (st, VDS) => {
  const dev = mosDevice({ logNa: st.logNa, toxNm: st.toxNm, phiM: PHI_M, qf10: 0 });
  return { Na: dev.Na, tox: dev.tox, L: 10 ** st.logL * 1e-7, VGS: st.VGS, VDS, gateOffset: CHI_SI + EG_SI / 2 - PHI_M };
};
const jobKey = (st, VDS) => [st.logL, st.VGS, st.toxNm, st.logNa, VDS].map(v => +v.toFixed(4)).join('|');
const cache = new Map();
const meta = new Map(); // job key -> { st, VDS }, so the preview can find solved neighbours
const inflight = new Set();
// Background workers, so the solve you are waiting for never queues behind anything else:
// lane 0 runs the operating point, lane 1 the I_D-V_DS sweep, lane 2 the I_D-V_GS sweep,
// lane 3 the 50 mV twin and the step comparisons. With 6 or more cores, lane 4 runs sweeps along L,
// x_ox and N_A, which give the drag preview something to blend. No background job starts while the
// operating point is still solving, so it gets the cores to itself.
const LANES = (navigator.hardwareConcurrency || 4) >= 6 ? 5 : 4;
const laneOf = slot => {
  if (slot === 'main') return 0;
  if (slot === 'ivd') return 1;
  if (slot === 'ivg') return 2;
  if (slot.startsWith('k_')) return LANES > 4 ? 4 : 3;
  return 3;
};
let mainKey = null;
const lanes = [];
let workerSrc = null;
try {
  const consts = { Q, EPS0, EPS_SI, EPS_OX, KT, NI, XJ, ND_SD };
  const fns = [gradedGrid, makeGrid, mapY, locate, remapPsi, remapField, solveMosfet2D, setupMosfet2D, newtonMosfet2D, bern, electronSolve, columnCurrent, simulateMosfet];
  workerSrc = URL.createObjectURL(new Blob([
    Object.entries(consts).map(([k, v]) => `const ${k} = ${v};`).join('\n') + '\nlet setupMemo = null;\n' +
    fns.map(f => f.toString()).join('\n') + `
const warmBySlot = {};
onmessage = e => {
  const { key, slot, params, mu, vsat } = e.data;
  const r = simulateMosfet(params, warmBySlot[slot], mu, vsat);
  warmBySlot[slot] = r;
  postMessage({ key, r });
};`], { type: 'text/javascript' }));
} catch (err) {
  workerSrc = null;
}
for (let i = 0; i < LANES; i++) {
  const lane = { worker: null, busy: false, queue: [], warm: {} };
  if (workerSrc) {
    try {
      lane.worker = new Worker(workerSrc);
      lane.worker.onmessage = e => finish(lane, e.data.key, e.data.r);
      lane.worker.onerror = () => { lane.worker = null; lane.busy = false; pump(lane); };
    } catch (err) {
      lane.worker = null;
    }
  }
  lanes.push(lane);
}
function request(jobs) {
  for (const lane of lanes) lane.queue = [];
  for (const j of jobs) {
    if (cache.has(j.key) || inflight.has(j.key)) continue;
    lanes[laneOf(j.slot)].queue.push(j);
  }
  lanes.forEach(pump);
}
function pump(lane) {
  if (lane.busy || !lane.queue.length) return;
  if (lane !== lanes[0] && mainKey && !cache.has(mainKey)) return;
  const job = lane.queue.shift();
  lane.busy = true;
  inflight.add(job.key);
  const msg = { key: job.key, slot: job.slot, params: job.params, mu: MU_N, vsat: job.vsat || VSAT };
  if (lane.worker) lane.worker.postMessage(msg);
  else {
    setTimeout(() => {
      const r = simulateMosfet(msg.params, lane.warm[msg.slot], MU_N, VSAT);
      lane.warm[msg.slot] = r;
      finish(lane, msg.key, r);
    }, 0);
  }
}
function finish(lane, key, r) {
  inflight.delete(key);
  cache.set(key, r);
  if (cache.size > 300) cache.delete(cache.keys().next().value);
  lane.busy = false;
  render();
  lanes.forEach(pump);
}

// Turn a raw solution into the numbers the page shows.
const derived = new Map();
function result(st, VDS) {
  const key = jobKey(st, VDS);
  const raw = cache.get(key);
  if (!raw) return null;
  if (derived.has(key) && derived.get(key).raw === raw) return derived.get(key);
  const r = derive(raw, st, VDS);
  derived.set(key, r);
  if (derived.size > 40) derived.delete(derived.keys().next().value);
  return r;
}
function derive(raw, st, VDS) {
  const dev = mosDevice({ logNa: st.logNa, toxNm: st.toxNm, phiM: PHI_M, qf10: 0 });
  const L = 10 ** st.logL * 1e-7;
  const { sol } = raw;
  const phiN = raw.phiNs;
  const chan = sol.surface.filter(s => s.y >= 0 && s.y <= L);
  const top = chan.reduce((a, b) => (b.psi < a.psi ? b : a));
  const ins = inspect(raw, dev.Na, L);
  const barrierSurf = sol.psiN - top.psi;
  const barrier = Math.min(barrierSurf, ins.barrierPath);
  const phiL = dev.solvePsi(st.VGS);
  const barrierLong = sol.psiN + dev.phiF - phiL;
  const sheet = Array.from(sol.ys, (y, j) => ({ y, n: raw.ns[j] })).filter(p => p.y >= 0 && p.y <= L);
  // Sheet density near the source, past the electrons that spill out of the n+ region.
  const yS = Math.min(0.2 * L, 20e-7);
  const nTop = sheet.reduce((a, b) => (Math.abs(b.y - yS) < Math.abs(a.y - yS) ? b : a)).n;
  const r = {
    raw, st: { ...st }, VDS, dev, L, sol, phiN, barrier, barrierSurf, barrierLong, yTop: top.y, sheet, nTop,
    inverted: ins.nTopSurf >= dev.Na, nTopSurf: ins.nTopSurf, depthPath: ins.depthPath, yPath: ins.yPath,
    I: raw.I * 100, Ilong: longChannelCurrent(dev, st.VGS, VDS, L), phiL, preview: !!raw.preview,
  };
  return r;
}

// ---- Drag preview. ----
// A full solve takes a few hundred ms. While it runs, the page shows a blend of the two solved states
// nearest to the slider position along the knob being dragged (I-V sweep points, knob sweeps, and earlier
// drag positions), mapped onto this state's grid. The exact solve replaces it the moment it arrives.
const KNOBS = ['logL', 'VDS', 'VGS', 'toxNm', 'logNa'];
const knobOf = (st, VDS, k) => (k === 'VDS' ? VDS : st[k]);
function bracket(k, matchAll) {
  const x = knobOf(state, state.VDS, k);
  let lo = null;
  let hi = null;
  for (const [key, m] of meta) {
    if (!matchAll(m)) continue;
    const raw = cache.get(key);
    if (!raw) continue;
    const v = knobOf(m.st, m.VDS, k);
    if (v <= x && (!lo || v > lo.v)) lo = { v, raw, m };
    if (v >= x && (!hi || v < hi.v)) hi = { v, raw, m };
  }
  return { x, lo, hi };
}
const sameBut = (m, k, skip = []) => KNOBS.every(q => q === k || skip.includes(q) || Math.abs(knobOf(m.st, m.VDS, q) - knobOf(state, state.VDS, q)) < 1e-9);
let previewMemo = null;
function previewResult() {
  const k = lastKnob;
  if (!k) return null;
  const { x, lo, hi } = bracket(k, m => sameBut(m, k));
  if (!lo && !hi) return null;
  const memoKey = `${jobKey(state, state.VDS)}|${lo && lo.v}|${hi && hi.v}`;
  if (previewMemo && previewMemo.key === memoKey) return previewMemo.r;
  const A = lo || hi;
  const B = lo && hi && hi.v > lo.v ? hi : null;
  const w = B ? (x - lo.v) / (hi.v - lo.v) : 0;
  const raw = blendRaw(A.raw, B && B.raw, w, solverParams(state, state.VDS));
  const r = derive(raw, state, state.VDS);
  previewMemo = { key: memoKey, r };
  return r;
}
function blendRaw(A, B, w, params) {
  const g = makeGrid({ Na: params.Na, tox: params.tox, L: params.L });
  const nx = g.xs.length;
  const ny = g.ys.length;
  const N = nx * ny;
  const onGrid = (R, field) => (R.sol.L === params.L && R.sol.Na === params.Na && R.sol.nx === nx && R.sol.ny === ny && R.sol.xs[0] === g.xs[0]
    ? field : remapField(R.sol, field, g.xs, g.ys, params.L));
  const logN = R => onGrid(R, Float64Array.from(R.n, v => Math.log(Math.max(v, 1e-30))));
  const mix = (a, b, f = v => v) => (b ? Float64Array.from(a, (v, k) => f((1 - w) * v + w * b[k])) : Float64Array.from(a, f));
  const psi = mix(onGrid(A, A.sol.psi), B && onGrid(B, B.sol.psi));
  const n = mix(logN(A), B && logN(B), Math.exp);
  const phiN = mix(onGrid(A, A.phiN), B && onGrid(B, B.phiN));
  const iS = g.nOx;
  const phiNs = new Float64Array(ny);
  const ns = new Float64Array(ny);
  for (let j = 0; j < ny; j++) {
    phiNs[j] = phiN[j * nx + iS];
    let t = 0;
    for (let i = iS; i < nx - 1; i++) t += 0.5 * (n[j * nx + i] + n[j * nx + i + 1]) * (g.xs[i + 1] - g.xs[i]);
    ns[j] = t;
  }
  const logI = R => Math.log(Math.max(R.I, 1e-40));
  const I = Math.exp(B ? (1 - w) * logI(A) + w * logI(B) : logI(A));
  const sol = {
    grid: g, psi, VDS: params.VDS, nx, ny, xs: g.xs, ys: g.ys, Na: params.Na, L: params.L, converged: true,
    surface: Array.from(g.ys, (y, j) => ({ y, psi: psi[j * nx + iS] })),
    psiN: KT * Math.log(ND_SD / NI), psiP: -KT * Math.log(params.Na / NI),
  };
  return { sol, I, phiN, phiNs, n, ns, VDS: params.VDS, preview: true };
}
const job = (st, VDS, slot) => {
  const key = jobKey(st, VDS);
  if (!meta.has(key)) meta.set(key, { st: { ...st }, VDS });
  return { key, slot, params: solverParams(st, VDS) };
};

function buildControls() {
  steps.forEach(([name, values], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = rich(name);
    b.addEventListener('click', () => { state = { ...values }; step = i; lastKnob = null; schedule(); });
    $('presets').append(b);
  });
  for (const c of controls) {
    const wrap = document.createElement('div');
    wrap.className = 'control';
    wrap.innerHTML = `
      <div class="control-head">
        <label for="${c.id}">${rich(c.label)}</label>
        <span id="${c.id}-value" class="control-value"></span>
      </div>
      <div class="range-wrap"><input id="${c.id}" type="range" min="${c.min}" max="${c.max}" step="${c.step}"><span id="${c.id}-mark" class="range-mark" hidden></span></div>
      <div class="range-limits"><span id="${c.id}-min"></span><span id="${c.id}-max"></span></div>
      <p class="control-hint">${rich(c.hint)}</p>`;
    $('control-fields').append(wrap);
    $(c.id).addEventListener('input', e => {
      if (lastKnob !== c.id) { base = res && { ...res, value: state[c.id] }; lastKnob = c.id; }
      state[c.id] = e.target.valueAsNumber;
      step = -1;
      schedule();
    });
  }
  $('reset').addEventListener('click', () => { state = { ...defaults }; step = -1; lastKnob = null; base = null; schedule(); });
  $('csv').addEventListener('click', downloadCsv);
}

function schedule() {
  if (frame) return;
  frame = requestAnimationFrame(() => { frame = null; update(); });
}

function setControl(c, minText, maxText, min, max) {
  const input = $(c.id);
  if (min !== undefined) { input.min = min; input.max = max; }
  input.value = state[c.id];
  $(`${c.id}-value`).innerHTML = rich(c.fmt(state[c.id]));
  $(`${c.id}-min`).innerHTML = rich(minText);
  $(`${c.id}-max`).innerHTML = rich(maxText);
}

function update() {
  const dev = mosDevice({ logNa: state.logNa, toxNm: state.toxNm, phiM: PHI_M, qf10: 0 });
  const [lo, hi] = vgsRange(dev);
  state.VGS = Math.min(hi, Math.max(lo, state.VGS));
  const [cL, cD, cG, cO, cN] = controls;
  setControl(cL, '20 nm', '10 µm');
  setControl(cD, '0.05 V', '1.5 V');
  setControl(cG, `${fmtV(lo, 2)} V`, `${fmtV(hi, 2)} V`, lo, hi);

  setControl(cO, '1 nm', '10 nm');
  setControl(cN, '10^{17}', '3 × 10^{18}');
  [...$('presets').children].forEach((b, i) => b.classList.toggle('active', i === step));

  const jobs = [job(state, state.VDS, 'main')];
  mainKey = jobs[0].key;
  if (state.VDS !== 0.05) jobs.push(job(state, 0.05, 'low'));
  if (step === 2) jobs.push(job(state, 1, 'ref'));
  if (step === 3) jobs.push(job(steps[1][1], 1, 'ref'));
  if (step === 5) jobs.push(job(steps[4][1], 1, 'ref'));
  // Steps 5 and 6 also solve once with velocity saturation off, to separate it from the other effects.
  if (step === 4 || step === 5) jobs.push({ ...job(state, state.VDS, 'novsat'), key: jobKey(state, state.VDS) + '|nv', vsat: 1e30 });
  for (const v of vdsSweep()) jobs.push(job(state, v, 'ivd'));
  for (const v of vgsSweep(lo, hi)) jobs.push(job({ ...state, VGS: v }, state.VDS, 'ivg'));
  // Sweeps along L, x_ox and N_A for the drag preview, nearest points first.
  const knobSweep = (k, pts) => [...pts].sort((a, b) => Math.abs(a - state[k]) - Math.abs(b - state[k]))
    .forEach(v => jobs.push(job({ ...state, [k]: v }, state.VDS, 'k_' + k)));
  if (LANES > 4) {
    knobSweep('logL', Array.from({ length: 17 }, (_, i) => controls[0].min + (controls[0].max - controls[0].min) * i / 16));
    knobSweep('toxNm', [1, 1.5, 2, 3, 4.5, 6.5, 10]);
    knobSweep('logNa', Array.from({ length: 7 }, (_, i) => controls[4].min + (controls[4].max - controls[4].min) * i / 6));
  }
  request(jobs);
  render();
}

// I-V sweeps. Each point is a full 2-D solve, so they fill in one by one after the main solve.
const vdsSweep = () => [0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.65, 0.8, 1.0, 1.25, 1.5];
function vgsSweep(lo, hi) {
  const n = 14;
  return Array.from({ length: n + 1 }, (_, i) => Math.round((lo + (hi - lo) * i / n) * 100) / 100);
}
const longMemo = new Map();
const longTimers = {};
// The long-channel curves take about 50 ms, so they are computed when the sliders go quiet,
// and the plot redraws once they are ready. Until then it shows the 2-D curve alone.
function longCurve(kind, st, xs) {
  const k = kind + JSON.stringify(st);
  if (longMemo.has(k)) return longMemo.get(k);
  clearTimeout(longTimers[kind]);
  longTimers[kind] = setTimeout(() => {
    const dev = mosDevice({ logNa: st.logNa, toxNm: st.toxNm, phiM: PHI_M, qf10: 0 });
    const L = 10 ** st.logL * 1e-7;
    longMemo.set(k, xs.map(x => ({ x, y: kind === 'd' ? longChannelCurrent(dev, st.VGS, x, L) : longChannelCurrent(dev, x, st.VDS, L) })));
    if (longMemo.size > 30) longMemo.delete(longMemo.keys().next().value);
    if (res) drawIV();
  }, 150);
  return [];
}

function render() {
  let main = result(state, state.VDS);
  $('busy').classList.toggle('on', !main);
  if (!main) main = previewResult();
  if (!main) return;
  res = main;
  const dev = res.dev;
  low = state.VDS === 0.05 ? res : (isOn(res) ? null : result(state, 0.05));
  draw();
}

function draw() {
  const vt = vtOfThis(state, state.VDS);
  const on = isOn(res);
  let tag = 'finding V_{T}…';
  if (vt.status === 'ok') tag = `V_{T} = ${fmtV(vt.vt, 2)} V`;
  else if (vt.status === 'below') tag = 'never turns off';
  $('VGS-value').innerHTML = rich(`${fmtV(state.VGS, 2)} V`) +
    ` <span class="vov vov-vt">${rich(tag)}</span>`;
  // Line on the V_GS slider at this transistor's V_T: off to the left, on to the right.
  const gMark = $('VGS-mark');
  const gIn = $('VGS');
  const gMin = +gIn.min;
  const gMax = +gIn.max;
  if (vt.status === 'ok' && vt.vt > gMin && vt.vt < gMax) {
    gMark.hidden = false;
    gMark.style.left = `calc(8px + ${((vt.vt - gMin) / (gMax - gMin)).toFixed(4)} * (100% - 16px))`;
    gMark.title = `V_T = ${vt.vt.toFixed(2)} V: off below, on above`;
    gMark.classList.toggle('stale', !!vt.approx);
  } else if (vt.status === 'pending' && !gMark.hidden) {
    gMark.classList.add('stale');
  } else if (vt.status !== 'pending') {
    gMark.hidden = true;
  }
  drawStepNote();
  drawRegion();
  drawMetrics();
  drawDevice();
  drawBands();
  drawBudget();
  drawIV();
  $('state-summary').innerHTML = rich(
    `Long-channel V_{T} = ${fmtV(res.dev.VT)} V, V_{FB} = ${fmtV(res.dev.VFB)} V, ` +
    `2-D grid ${res.sol.nx} × ${res.sol.ny} points, ${res.raw.loops} Poisson and current passes, ${res.raw.newton} Newton steps`);
}

function drawStepNote() {
  const r = res;
  const drop = (Math.max(0, r.barrierLong - r.barrier) * 1e3).toFixed(0);
  const wait = '…';
  let html;
  if (step === 0) {
    html = `<strong>Step 1. Off, long channel.</strong> Barrier ${r.barrier.toFixed(3)} eV. Only 1 in ${oneIn(r.barrier)} source electrons gets over, so it barely leaks. ` +
      'Drag V_{DS}. Only the band next to the drain moves.';
  } else if (step === 1) {
    html = `<strong>Step 2. 20 times shorter.</strong> Source and drain depletion now cover much of the channel. Barrier drops ${drop} meV. Leakage is ${times(r.I / r.Ilong)} times the long-channel value.`;
  } else if (step === 2) {
    const at1 = result(state, 1);
    html = `<strong>Step 3. Drain at 50 mV.</strong> ` +
      (at1 ? `The barrier comes back up ${((r.barrier - at1.barrier) * 1e3).toFixed(0)} meV. That part was DIBL. ` : wait + ' ') +
      `The other ${drop} meV stays lost even with no drain voltage. That is V_{T} roll-off.`;
  } else if (step === 3) {
    const s2 = result(steps[1][1], 1);
    html = `<strong>Step 4. Oxide 3 nm → 1.5 nm.</strong> ` +
      (s2 ? `Barrier loss shrinks from ${((s2.barrierLong - s2.barrier) * 1e3).toFixed(0)} to ${drop} meV. Leakage is ${times(s2.I / r.I)} times lower. ` : wait + ' ') +
      'N_{A} is raised so V_{T} stays near 0.4 V. This is why oxides shrink with L.';
  } else if (step === 4) {
    const nv = cache.get(jobKey(state, state.VDS) + '|nv');
    html = `<strong>Step 5. On, long channel.</strong> The green inversion layer thins toward the drain (pinch-off). ` +
      `I_{D}/W = ${fmtI(r.I)}, close to the long-channel ${fmtI(r.Ilong)}. ` +
      (nv ? `Velocity saturation takes ${((1 - r.I / (nv.I * 100)) * 100).toFixed(0)}% off. The 2-D extras, mostly channel-length modulation, had added ${((nv.I * 100 / r.Ilong - 1) * 100).toFixed(0)}%.` : wait);
  } else if (step === 5) {
    const s5 = result(steps[4][1], 1);
    const nv6 = cache.get(jobKey(state, state.VDS) + '|nv');
    html = `<strong>Step 6. On, 50 nm.</strong> Long-channel theory predicts ${fmtI(r.Ilong)}, 20 times step 5. ` +
      `The 2-D solution gives ${fmtI(r.I)}${s5 ? `, only ${(r.I / s5.I).toFixed(1)} times step 5` : ''}. ` +
      (nv6 ? `Velocity saturation cut it ${((1 - r.I / (nv6.I * 100)) * 100).toFixed(0)}%, from ${fmtI(nv6.I * 100)}.` : wait);
  } else if (lastKnob && base) {
    const c = controls.find(k => k.id === lastKnob);
    const dB = (res.barrier - base.barrier) * 1e3;
    const ratio = res.I / base.I;
    const was = c.fmt(base.value);
    const now = c.fmt(state[c.id]);
    const bothOff = !isOn(res) && !isOn(base);
    const fold = `${ratio > 1 ? 'up' : 'down'} ${times(ratio > 1 ? ratio : 1 / ratio)} times`;
    html = was === now ? `Back where you started on ${c.name}.`
      : `<strong>${c.name} ${was} → ${now}.</strong> ` +
        (bothOff
          ? (Math.abs(dB) < 0.5 ? 'Barrier and leakage barely moved. ' : `Barrier ${dB < 0 ? 'down' : 'up'} ${Math.abs(dB).toFixed(0)} meV, leakage ${fold}. `)
          : (Math.abs(ratio - 1) < 0.005 ? 'Current about the same. ' : `Current ${fold}, to ${fmtI(res.I)}. `)) +
        c.hint;
  } else {
    html = 'Click step 1 on the left, or move any knob. This box says what changed.';
  }
  $('step-note').innerHTML = rich(html);
}

// Operating region, by the course rules. Off below V_T. Above it, linear (triode) while V_DS < V_DSsat and
// saturation past it. Long Channel MOSFETs p. 15 gives V_DSsat = V_GS - V_T. With velocity saturation,
// Lecture 10 p. 5 has I_D = mu C_ox (W/L)(V_OV - V_DS/2) V_DS / (1 + V_DS/(E_c L)), and V_DSsat < V_GS - V_T.
// Setting dI_D/dV_DS = 0 there gives V_DSsat = E_c L (sqrt(1 + 2 V_OV/(E_c L)) - 1).
function operatingRegion(r) {
  const vt = vtOfThis(state, state.VDS);
  const on = isOn(r);
  if (!on) return { region: 'off', vt };
  if (vt.status !== 'ok') return { region: 'on', vt };
  const vov = Math.max(0, state.VGS - vt.vt);
  const EcL = VSAT / MU_N * r.L;
  const vdsat = EcL * (Math.sqrt(1 + 2 * vov / EcL) - 1);
  return { region: state.VDS < vdsat ? 'triode' : 'sat', vt, vov, vdsat, EcL };
}

// What limits the current in saturation. The course drain-end charge is C_ox(V_OV - V_DSsat)/q
// (Lecture 10, p. 5). When that is a small part of C_ox V_OV the channel pinches off (long channel).
// When it is not, the electrons hit v_sat first and the channel stays open to the drain.
function satKind(o, r) {
  const nDrain = r.dev.Cox * (o.vov - o.vdsat) / Q;
  const nSource = r.dev.Cox * o.vov / Q;
  const at = f => { const p = r.sheet.reduce((b, q) => (Math.abs(q.y - f * r.L) < Math.abs(b.y - f * r.L) ? q : b)); return p.n; };
  return { pinch: nDrain < 0.25 * nSource, nDrain, frac: nDrain / nSource, n2D: at(0.9) };
}

function drawRegion() {
  const r = res;
  const o = operatingRegion(r);
  const names = [['off', 'Off (subthreshold)'], ['triode', 'Triode (linear)'], ['sat', 'Saturation']];
  const active = o.region === 'on' ? null : o.region;
  const pills = names.map(([k, label]) => `<span class="region-pill${k === active ? ' region-' + k : ''}">${label}</span>`).join('');
  const vtTxt = o.vt.status === 'ok' ? `V_{T} = ${fmtV(o.vt.vt, 2)} V` : 'V_{T}';
  // A short condition line, then the explanation.
  let cond;
  let why;
  const g = `V_{GS} = ${fmtV(state.VGS, 2)} V`;
  if (o.region === 'off') {
    cond = `${g} is below ${vtTxt}`;
    why = 'No channel. The only current is electrons diffusing over the source barrier.';
  } else if (o.region === 'on') {
    cond = 'Inverted at every gate voltage on the slider';
    why = 'The gate cannot turn this transistor off.';
  } else {
    cond = o.region === 'triode'
      ? `${g} > ${vtTxt}, V_{DS} = ${state.VDS.toFixed(2)} V < V_{DSsat} = ${o.vdsat.toFixed(2)} V`
      : `${g} > ${vtTxt}, V_{DS} = ${state.VDS.toFixed(2)} V ≥ V_{DSsat} = ${o.vdsat.toFixed(2)} V`;
    why = o.region === 'triode'
      ? 'The channel reaches the drain and acts like a resistor.'
      : satKind(o, r).pinch
        ? 'The drain end pinches off, so more V_{DS} adds little current.'
        : 'The electrons hit v_{sat}. The channel stays open, but the current stops rising.';
    why += ` V_{DSsat} sits below V_{GS} − V_{T} = ${fmtV(o.vov, 2)} V because of velocity saturation.`;
  }
  // Line on the V_DS slider at V_DSsat: triode to the left, saturation to the right.
  const mark = $('VDS-mark');
  const c = controls.find(k => k.id === 'VDS');
  if (o.vdsat !== undefined && o.vdsat > c.min && o.vdsat < c.max) {
    const f = (o.vdsat - c.min) / (c.max - c.min);
    mark.hidden = false;
    mark.style.left = `calc(8px + ${f.toFixed(4)} * (100% - 16px))`;
    mark.title = `V_DSsat = ${o.vdsat.toFixed(2)} V: triode below, saturation above`;
    mark.classList.remove('stale');
  } else if (o.region === 'on' && !mark.hidden) {
    // V_T at this new state is still solving: keep the last line, faded, until it arrives.
    mark.classList.add('stale');
  } else {
    mark.hidden = true;
  }
  if (o.vdsat !== undefined) {
    $('VDS-value').innerHTML = rich(`${state.VDS.toFixed(2)} V`) +
      ` <span class="vov vov-dsat">${rich(`V_{DSsat} = ${o.vdsat.toFixed(2)} V`)}</span>`;
  }
  const regionName = { off: 'Off', triode: 'Triode', sat: 'Saturation', on: 'On' }[o.region];
  $('nav-region').innerHTML = `<span class="nav-pill nav-${o.region}">${regionName}</span><span>${rich(`I_{D}/W = ${fmtI(r.I)}`)}</span>`;
  $('region').innerHTML = `<div class="region-top"><div class="region-label">Operating region</div><div class="region-pills">${pills}</div><p class="region-cond region-cond-${o.region}">${rich(cond)}</p></div>` +
    `<p class="region-why">${rich(why)}</p>`;
}

function drawMetrics() {
  const r = res;
  const on = isOn(r);
  const dibl = low ? ((low.barrier - r.barrier) * 1e3).toFixed(0) : '…';
  const vt = vtOfThis(state, state.VDS);
  const lc = `long channel: ${fmtV(r.dev.VT, 3)} V`;
  let vtCard;
  if (vt.status === 'ok') vtCard = ['Threshold voltage V_{T}', fmtV(vt.vt, 3), 'V', lc];
  else if (vt.status === 'below') vtCard = ['Threshold voltage V_{T}', `< ${fmtV(vt.vt, 2)}`, 'V', `never turns off. ${lc}`];
  else if (vt.status === 'above') vtCard = ['Threshold voltage V_{T}', `> ${fmtV(vt.vt, 2)}`, 'V', lc];
  else vtCard = ['Threshold voltage V_{T}', '…', '', lc];
  const bar = Math.max(0, r.barrier);
  // Barrier cards only mean something when off. Once the surface inverts the barrier is a few kT.
  const metrics = on
    ? [
      vtCard,
      ['On current I_{D}/W', ...fmtI(r.I).split(' '), `long channel: ${fmtI(r.Ilong)}`],
      ['Channel electrons at source', sci(r.nTop, 1), 'cm^{−2}', state.VGS > r.dev.VT ? `C_{ox}(V_{GS} − V_{T})/q = ${sci(r.dev.Cox * (state.VGS - r.dev.VT) / Q, 1)}` : 'long channel: none'],
    ]
    : [
      vtCard,
      ['Source barrier', bar.toFixed(3), 'eV', `long channel: ${r.barrierLong.toFixed(3)} eV`],
      ['Electrons over barrier', bar < 2 * KT ? 'most' : `1 in ${oneIn(bar)}`, '', `long channel: 1 in ${oneIn(r.barrierLong)}`],
      ['Leakage I_{D}/W', ...fmtI(r.I).split(' '), `long channel: ${fmtI(r.Ilong)}`],
      ['DIBL', dibl, 'meV', 'barrier lost vs 50 mV on drain'],
    ];
  // Each number sits in the panel it belongs to.
  const where = on ? ['iv', 'budget', 'device'] : ['iv', 'bands', 'bands', 'budget', 'budget'];
  const stat = ([label, value, unit, sub]) => `<div class="stat"><span class="stat-label">${rich(label)}</span>` +
    `<span class="stat-value">${rich(value)} <small>${rich(unit)}</small></span><span class="stat-sub">${rich(sub)}</span></div>`;
  for (const panel of ['device', 'bands', 'budget', 'iv']) {
    const box = $(`stats-${panel}`);
    const html = metrics.filter((m, i) => where[i] === panel).map(stat).join('');
    box.innerHTML = html;
    box.hidden = !html;
  }
  const key = (panel, text) => { const el = $(`key-${panel}`); el.hidden = !text; el.innerHTML = text ? `<strong>Notice.</strong> ${rich(text)}` : ''; };
  key('device', panelKeys.device);
  key('bands', panelKeys.bands);
  key('budget', on ? panelKeys.budgetOn : panelKeys.budgetOff);
}

// Shared horizontal mapping with drawPlot (viewBox 760 wide, plot from 78 to 738).
function xRange() {
  const { ys } = res.sol;
  return [ys[0] * 1e7, ys[ys.length - 1] * 1e7];
}

function drawDevice() {
  const r = res;
  const { sol } = r;
  const { xs, ys, nx, ny, psi } = sol;
  const Lnm = r.L * 1e7;
  const [a, b] = xRange();
  const W = 760;
  const H = 320;
  const x0 = 78;
  const x1 = 738;
  const fx = nm => x0 + (x1 - x0) * (nm - a) / (b - a);
  const gateTop = 40;
  const gateBot = 88;
  const oxPx = 3 + state.toxNm * 1.6;
  const ys0 = gateBot + oxPx;
  const bottom = H - 30;
  const Vt = KT;
  const nOx = sol.grid.nOx;

  // Depth of the drawing: past the deepest depleted node, so the whole depletion region shows.
  let deepest = XJ * 1e7 + 10;
  for (let j = 0; j < ny; j++) for (let i = nOx; i < nx; i++) {
    const k = j * nx + i;
    const nplus = xs[i] <= XJ + 1e-12 && (ys[j] <= 0 || ys[j] >= r.L);
    const ne = r.raw.n[k];
    const d = nplus ? ne < ND_SD / 2 : psi[k] > sol.psiP + Vt * Math.LN2 && ne < r.dev.Na / 2;
    if (d) deepest = Math.max(deepest, xs[i] * 1e7);
  }
  const depth = Math.min(sol.grid.D * 1e7, deepest * 1.7);
  const fy = nm => ys0 + (bottom - ys0) * Math.min(nm, depth) / depth;

  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'MOSFET cross-section' });
  // The silicon is a color map of the solved carrier densities, interpolated smoothly between grid nodes.
  // Holes: cream where p = N_A (neutral body), fading to purple as the field pushes them out (depleted).
  // Electrons: blue laid over that, with opacity rising from n = N_A/30 to n = N_A on a log scale.
  // The same rule colors the n+ source and drain, the inversion layer, and any punch-through path.
  const scale = 2;
  const cw = Math.round((x1 - x0) * scale);
  const ch = Math.round((bottom - ys0) * scale);
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(cw, ch);
  const logN = new Float64Array(nx * ny);
  const pRel = new Float64Array(nx * ny);
  for (let k = 0; k < nx * ny; k++) {
    logN[k] = Math.log10(Math.max(r.raw.n[k], 1)) - Math.log10(r.dev.Na);
    pRel[k] = Math.min(1, NI * Math.exp(-psi[k] / Vt) / r.dev.Na);
  }
  const xsSi = Array.from(xs).slice(nOx);
  const colJ = [];
  for (let px = 0; px < cw; px++) colJ.push(locate(ys, (a + (b - a) * (px + 0.5) / cw) * 1e-7));
  const rowI = [];
  for (let py = 0; py < ch; py++) {
    const [ii, t] = locate(xsSi, depth * (py + 0.5) / ch * 1e-7);
    rowI.push([ii + nOx, t]);
  }
  const cream = [243, 239, 226];
  const purple = [185, 168, 227];
  const blue = [74, 134, 192];
  for (let py = 0; py < ch; py++) {
    const [ii, tx] = rowI[py];
    for (let px = 0; px < cw; px++) {
      const [jj, ty] = colJ[px];
      const k00 = jj * nx + ii;
      const k01 = k00 + 1;
      const k10 = k00 + nx;
      const k11 = k10 + 1;
      const lerp = f => (1 - ty) * ((1 - tx) * f[k00] + tx * f[k01]) + ty * ((1 - tx) * f[k10] + tx * f[k11]);
      const h = lerp(pRel);
      const e = Math.min(1, Math.max(0, (lerp(logN) + 1.5) / 1.5));
      const o = (py * cw + px) * 4;
      for (let c = 0; c < 3; c++) {
        const base = purple[c] + (cream[c] - purple[c]) * h;
        img.data[o + c] = base + (blue[c] - base) * e;
      }
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  svg.append(svgEl('image', { href: canvas.toDataURL(), x: x0, y: ys0, width: x1 - x0, height: bottom - ys0, preserveAspectRatio: 'none' }));
  svg.append(svgEl('rect', { x: x0, y: ys0, width: x1 - x0, height: bottom - ys0, fill: 'none', stroke: '#b9c7cf' }));
  // Where the n+ doping ends (the metallurgical junction), as a thin dashed outline.
  const jy = fy(XJ * 1e7);
  for (const d of [`M${x0},${jy} H${fx(0)} V${ys0}`, `M${x1},${jy} H${fx(Lnm)} V${ys0}`]) {
    svg.append(svgEl('path', { d, fill: 'none', stroke: '#ffffff', 'stroke-width': 1, 'stroke-dasharray': '3 3', 'stroke-opacity': 0.85 }));
  }
  const inv = r.sheet.filter(p => p.y >= 0 && p.y <= r.L);
  // A real inversion layer is 2 to 3 nm thick, about 1 pixel at this depth scale. When the surface is inverted,
  // a strip on top shows it, with its thickness set by the electrons per area n_s(y) instead of to scale.
  const nRef = r.dev.Cox * 1.0 / Q;
  const hInv = n => Math.min(21, 16 * n / nRef);
  const strip = isOn(r) && inv.some(p => hInv(p.n) > 0.6);
  if (strip) {
    const pts = inv.map(p => `${fx(p.y * 1e7)},${ys0 + hInv(p.n)}`);
    svg.append(svgEl('polygon', { points: `${fx(0)},${ys0} ${pts.join(' ')} ${fx(Lnm)},${ys0}`, fill: '#17803d', 'fill-opacity': 0.95 }));
  }
  // Oxide and gate.
  svg.append(svgEl('rect', { x: fx(0), y: gateBot, width: fx(Lnm) - fx(0), height: oxPx, fill: '#f0d98c' }));
  svg.append(svgEl('rect', { x: fx(0), y: gateTop, width: fx(Lnm) - fx(0), height: gateBot - gateTop, fill: '#9aa6af', rx: 3 }));
  if (!isOn(r)) svg.append(svgEl('circle', { cx: fx(r.yTop * 1e7), cy: ys0 + 1, r: 5, fill: colors.violet, stroke: '#fff', 'stroke-width': 2 }));

  const text = (x, y, str, cls, anchor = 'middle') => svg.append(svgEl('text', { x, y, class: cls, 'text-anchor': anchor }, str));
  const gateMid = (fx(0) + fx(Lnm)) / 2;
  text(gateMid, (gateTop + gateBot) / 2 + 5, `gate, V_{GS} = ${fmtV(state.VGS, 2)} V`, 'dev-label dev-on-dark');
  text((x0 + fx(0)) / 2, gateTop + 16, 'source, 0 V', 'dev-term');
  text((fx(Lnm) + x1) / 2, gateTop + 16, `drain, ${state.VDS.toFixed(2)} V`, 'dev-term');
  text((x0 + fx(0)) / 2, ys0 + (fy(XJ * 1e7) - ys0) / 2 + 5, 'n^{+}', 'dev-label');
  text((fx(Lnm) + x1) / 2, ys0 + (fy(XJ * 1e7) - ys0) / 2 + 5, 'n^{+}', 'dev-label');
  text(fx(0) - 6, gateBot + oxPx / 2 + 4, `oxide ${state.toxNm.toFixed(1)} nm`, 'dev-small', 'end');
  text(x1 - 8, bottom - 10, `p-type body, N_{A} = ${sci(r.dev.Na, 1)} cm^{−3}`, 'dev-label', 'end');
  const ly = 18;
  svg.append(svgEl('line', { x1: fx(0), x2: fx(Lnm), y1: ly, y2: ly, stroke: '#142d3c', 'stroke-width': 1.2 }));
  svg.append(svgEl('line', { x1: fx(0), x2: fx(0), y1: ly - 5, y2: ly + 5, stroke: '#142d3c' }));
  svg.append(svgEl('line', { x1: fx(Lnm), x2: fx(Lnm), y1: ly - 5, y2: ly + 5, stroke: '#142d3c' }));
  svg.append(svgEl('rect', { x: gateMid - 44, y: ly - 9, width: 88, height: 18, fill: '#fff' }));
  text(gateMid, ly + 4, `L = ${fmtNm(Lnm)}`, 'dev-term');
  svg.append(svgEl('rect', { x: x0 + 8, y: bottom - 40, width: 14, height: 12, fill: '#b9a8e3' }));
  text(x0 + 28, bottom - 30, 'depleted (holes pushed out)', 'dev-small', 'start');
  svg.append(svgEl('rect', { x: x0 + 8, y: bottom - 19, width: 14, height: 12, fill: '#4a86c0' }));
  text(x0 + 28, bottom - 9, 'free electrons (fade out N_{A} → N_{A}/30)', 'dev-small', 'start');
  if (strip) {
    svg.append(svgEl('rect', { x: x0 + 8, y: bottom - 61, width: 14, height: 12, fill: '#17803d' }));
    text(x0 + 28, bottom - 51, 'inversion layer (thickness = electrons per area, not to scale)', 'dev-small', 'start');
  } else if (!isOn(r)) {
    svg.append(svgEl('circle', { cx: x0 + 15, cy: bottom - 55, r: 5, fill: colors.violet }));
    text(x0 + 28, bottom - 51, 'barrier top (the hump in panel 2)', 'dev-small', 'start');
  }
  svg.append(svgEl('text', { x: (x0 + x1) / 2, y: H - 8, class: 'dev-small', 'text-anchor': 'middle' },
    'Same horizontal scale as panel 2'));
  const box = $('plot-device');
  box.innerHTML = '';
  box.append(svg);

  // Near the drain the gate sits far below the drain voltage and pushes electrons off the surface,
  // so the leakage stream runs below it. Measure that at 85% of the way to the drain.
  const [jD] = locate(ys, 0.85 * r.L);
  let nPk = 0;
  let xPk = 0;
  for (let i = nOx; i < nx && xs[i] < XJ; i++) if (r.raw.n[jD * nx + i] > nPk) { nPk = r.raw.n[jD * nx + i]; xPk = xs[i]; }
  const nSurfD = r.raw.n[jD * nx + nOx];
  const dive = !isOn(r) && xPk > 2e-7 && nPk > 3 * nSurfD && nPk > r.dev.Na / 30
    ? `The blue streak ${(xPk * 1e7).toFixed(0)} nm under the surface near the drain is leakage, not inversion. The gate sits ${fmtV(state.VDS - state.VGS, 2)} V below the drain and pushes electrons off the surface there. `
    : '';
  const punch = !isOn(r) && r.depthPath > 3e-7 && r.barrierSurf - r.barrier > 0.01
    ? `Punch-through. The lowest path runs ${(r.depthPath * 1e7).toFixed(0)} nm under the surface, where the gate has less control. `
    : '';
  let note;
  if (isOn(r)) {
    const o = operatingRegion(r);
    const k = o.vdsat !== undefined && o.region === 'sat' ? satKind(o, r) : null;
    note = (state.VGS < r.dev.VT ? `A long channel would be off here (V_{T} = ${fmtV(r.dev.VT, 2)} V). Roll-off and DIBL lowered this one's V_{T}. ` : '') +
      (k && !k.pinch
        ? 'The green channel thins but never pinches off, because the electrons hit v_{sat} first. Make L long to see it pinch.'
        : state.VDS > 0.3
          ? 'The green channel thins toward the drain, where V_{GS} − V(y) is smallest (pinch-off). Lower V_{DS} and it evens out.'
          : 'The green channel is even end to end. Raise V_{DS} and it thins toward the drain.');
  } else {
    note = punch + dive + (r.L < 150e-7
      ? 'Source and drain depletion (purple) covers much of the channel, so the gate has lost control. '
      : 'Source and drain depletion is a thin sliver at each end, so the gate controls the channel. ') +
      'Raise V_{DS} and the drain depletion grows.';
  }
  $('note-device').innerHTML = rich(note);
}

function drawBands() {
  const r = res;
  const [a, b] = xRange();
  const Lnm = r.L * 1e7;
  const Ec = s => EG_SI / 2 - s.psi;
  const line = r.sol.surface.map(s => ({ x: s.y * 1e7, y: Ec(s) }));
  const EcS = EG_SI / 2 - r.sol.psiN;
  const top = EcS + r.barrier;
  const longTop = EcS + r.barrierLong;
  const efn = r.sol.ys.map((y, j) => ({ x: y * 1e7, y: -r.phiN[j] }));
  const series = [
    { name: `E_{C}, V_{DS} = ${state.VDS.toFixed(2)} V`, data: line, color: colors.teal, width: 3 },
    { name: 'E_{Fn}, electron quasi-Fermi level', data: efn, color: colors.orange, width: 2, dash: '7 4' },
  ];
  if (!isOn(r)) {
    series.push(
      { name: 'barrier top of a long channel', data: [{ x: 0, y: longTop }, { x: Lnm, y: longTop }], color: colors.gray, dash: '6 5', width: 2 },
      { name: 'barrier top', data: [{ x: a, y: top }, { x: r.yTop * 1e7, y: top }], color: colors.violet, dash: '2 4', width: 1.5, hideLegend: true, hideHover: true });
  }
  if (low && low !== r) {
    series.splice(1, 0, { name: 'E_{C}, V_{DS} = 50 mV', data: low.sol.surface.map(s => ({ x: s.y * 1e7, y: Ec(s) })), color: '#8fc7c3', width: 2, dash: '4 3' });
  }
  drawPlot($('plot-bands'), {
    title: 'Conduction band along the surface',
    xMin: a, xMax: b, yMin: EcS - state.VDS - 0.3, yMax: Math.max(longTop, top, EcS + 0.2) + 0.4,
    xLabel: 'Position from source to drain (nm)',
    yLabel: 'Electron energy E_{C} (eV)',
    bands: [
      { x0: a, x1: 0, fill: '#e6f0f7', label: 'source' },
      { x0: Lnm, x1: b, fill: '#e6f0f7', label: 'drain' },
    ],
    series,
    markers: isOn(r) ? [] : [{ x: r.yTop * 1e7, y: top, color: colors.violet }],
    legend: { pos: 'tr', column: true },
    hoverXName: 'position (nm)',
    formatX: x => x.toPrecision(4),
    formatY: y => `${y.toFixed(3)} eV`,
  });
  $('note-bands').innerHTML = rich(isOn(r)
    ? 'No hump left. The gate pulled the band down to the source level. The slope of the orange dashed line (E_{Fn}) drives the current. Near the drain E_{C} pulls away from it, and the channel thins.'
    : `Electrons must climb the hump to reach the drain. ` +
      (r.barrierLong - r.barrier > 0.003 ? `Its top is ${((r.barrierLong - r.barrier) * 1e3).toFixed(0)} meV below a long channel (gray dashed). ` : 'Its top is at the long-channel height (gray dashed). ') +
      (low && low !== r ? 'The light dashed curve has 50 mV on the drain. The gap between the tops is DIBL.' : ''));
  lastCsv = {
    name: 'surface_conduction_band.csv',
    headers: ['position_nm', 'Ec_eV', 'EFn_eV'],
    rows: line.map((p, j) => [p.x, p.y, efn[j].y]),
  };
}

function drawBudget() {
  const r = res;
  $('title-budget').textContent = isOn(r)
    ? '3. On current vs a long channel'
    : '3. Where the barrier went';
  if (isOn(r)) { drawOnCurrent(); return; }
  const W = 760;
  const H = 250;
  const x0 = 210;
  const scale = 470 / Math.max(r.barrierLong, 0.15);
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Barrier budget' });
  const text = (x, y, str, cls, anchor = 'start') => svg.append(svgEl('text', { x, y, class: cls, 'text-anchor': anchor }, str));
  const barRow = (y, label, parts) => {
    text(x0 - 10, y + 17, label, 'dev-term', 'end');
    let x = x0;
    for (const [v, fill, inner] of parts) {
      const w = Math.max(0, v * scale);
      svg.append(svgEl('rect', { x, y, width: w, height: 26, fill, rx: 2 }));
      if (inner && w > 60) text(x + w / 2, y + 17, inner, 'dev-small dev-bar-text', 'middle');
      x += w;
    }
  };
  const roll = low ? Math.max(0, r.barrierLong - low.barrier) : null;
  const dibl = low ? Math.max(0, low.barrier - r.barrier) : null;
  barRow(16, 'Long channel', [[r.barrierLong, '#b7c1c8', `${r.barrierLong.toFixed(3)} eV`]]);
  const lostParts = low
    ? [[roll, '#f2c9a8', `−${(roll * 1e3).toFixed(0)} meV`], [dibl, '#cbbfe8', `−${(dibl * 1e3).toFixed(0)} meV`]]
    : [[r.barrierLong - r.barrier, '#e3e7ea', '']];
  barRow(56, 'This transistor', [[r.barrier, colors.teal, `${r.barrier.toFixed(3)} eV`], ...lostParts]);
  const ky = 104;
  svg.append(svgEl('rect', { x: x0, y: ky, width: 14, height: 12, fill: '#f2c9a8' }));
  text(x0 + 20, ky + 10, 'roll-off (lost to the junctions, even at 50 mV)', 'dev-small');
  svg.append(svgEl('rect', { x: x0, y: ky + 18, width: 14, height: 12, fill: '#cbbfe8' }));
  text(x0 + 20, ky + 28, 'DIBL (lost to the drain voltage)', 'dev-small');

  // Leakage on a log scale.
  const lo = Math.floor(Math.log10(Math.min(r.I, r.Ilong))) - 1;
  const hi = Math.ceil(Math.log10(Math.max(r.I, r.Ilong))) + 1;
  const lx = v => x0 + 470 * (Math.log10(v) - lo) / (hi - lo);
  const leak = (y, label, v, fill) => {
    text(x0 - 10, y + 15, label, 'dev-term', 'end');
    svg.append(svgEl('rect', { x: x0, y, width: lx(v) - x0, height: 22, fill, rx: 2 }));
    text(lx(v) + 6, y + 15, fmtI(v), 'dev-term');
  };
  text(x0 - 10, 168, 'Leakage I_{D}/W', 'dev-small', 'end');
  text(x0, 168, `log scale, ${hi - lo} decades across`, 'dev-small');
  leak(176, 'Long channel', r.Ilong, '#b7c1c8');
  leak(206, 'This transistor', r.I, colors.teal);
  const box = $('plot-budget');
  box.innerHTML = '';
  box.append(svg);

  const lost = Math.max(0, r.barrierLong - r.barrier) * 1e3;
  $('note-budget').innerHTML = rich(lost < 2
    ? `No barrier lost. Leakage is still ${times(r.I / r.Ilong)} times the long-channel value, because the band is already low next to each junction, so the channel acts slightly shorter than L.`
    : (low ? `Lost ${lost.toFixed(0)} meV = ${(roll * 1e3).toFixed(0)} roll-off + ${(dibl * 1e3).toFixed(0)} DIBL. ` : `Lost ${lost.toFixed(0)} meV. `) +
      `Every 60 meV lost lets about 10 times more electrons over. Leakage vs a long channel: ${times(r.I / r.Ilong)} times.`);
}

function drawOnCurrent() {
  const r = res;
  const W = 760;
  const H = 130;
  const x0 = 300;
  const span = 340;
  const max = Math.max(r.I, r.Ilong);
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'On current comparison' });
  const text = (x, y, str, cls, anchor = 'start') => svg.append(svgEl('text', { x, y, class: cls, 'text-anchor': anchor }, str));
  const bar = (y, label, v, fill) => {
    text(x0 - 10, y + 18, label, 'dev-term', 'end');
    const w = span * v / max;
    svg.append(svgEl('rect', { x: x0, y, width: w, height: 28, fill, rx: 2 }));
    text(x0 + w + 6, y + 18, fmtI(v), 'dev-term');
  };
  text(x0, 14, 'I_{D}/W', 'dev-small');
  bar(24, 'Long channel', r.Ilong, '#b7c1c8');
  bar(66, 'This transistor', r.I, colors.teal);
  const box = $('plot-budget');
  box.innerHTML = '';
  box.append(svg);
  const Ec = VSAT / MU_N;
  const ratio = r.I / r.Ilong;
  const field = state.VDS / (r.L * 1e4);
  $('note-budget').innerHTML = rich(`This transistor gives ${(ratio * 100).toFixed(0)}% of the long-channel current. ` +
    (ratio < 0.97
      ? (field > Ec / 1e4
        ? `Average field V_{DS}/L = ${field.toFixed(1)} V/µm is above E_{c} = ${(Ec / 1e4).toFixed(0)} V/µm, so the electrons hit v_{sat}. `
        : `Average field V_{DS}/L = ${field.toFixed(1)} V/µm is below E_{c} = ${(Ec / 1e4).toFixed(0)} V/µm, but it peaks near the drain, where velocity saturation still costs current. `)
      : '') +
    'Shrink L. The gray bar grows as 1/L, and the teal bar falls behind.');
}

function drawIV() {
  const r = res;
  const dev = r.dev;
  const VT = dev.VT;
  const [lo, hi] = vgsRange(dev);
  // I_D vs V_DS at this V_GS.
  const dPts = vdsSweep().map(v => ({ x: v, raw: cache.get(jobKey(state, v)) })).filter(p => p.raw).map(p => ({ x: p.x, y: p.raw.I * 100 }));
  const dLong = longCurve('d', state, Array.from({ length: 31 }, (_, i) => 0.05 * i + 1e-4));
  const dMaxRaw = Math.max(r.I, ...dPts.map(p => p.y), ...dLong.map(p => p.y)) * 1.12;
  const [sc, unit] = [[1e3, 'mA/µm'], [1, 'µA/µm'], [1e-3, 'nA/µm'], [1e-6, 'pA/µm'], [1e-9, 'fA/µm']].find(([k]) => dMaxRaw >= k) || [1e-9, 'fA/µm'];
  const scl = pts => pts.map(p => ({ ...p, y: p.y / sc }));
  const dMax = dMaxRaw / sc;
  const on = isOn(r);
  const vtInfo = vtOfThis(state, state.VDS);
  const VTe = vtInfo.status === 'ok' ? vtInfo.vt : VT;
  const vdsat = state.VGS - VTe;
  const reg = operatingRegion(r);
  const dBands = reg.vdsat !== undefined
    ? [{ x0: 0, x1: Math.min(1.5, reg.vdsat), fill: '#eef3fa', label: 'triode' }, { x0: Math.min(1.5, reg.vdsat), x1: 1.5, fill: '#f6f1e6', label: 'saturation' }]
    : reg.region === 'off' ? [{ x0: 0, x1: 1.5, fill: '#f1eef6', label: 'off: V_{GS} < V_{T}, subthreshold' }] : [];
  const dV = [];
  if (reg.vdsat !== undefined && reg.vdsat < 1.5) dV.push({ x: reg.vdsat, label: 'V_{DSsat}', color: colors.orange, bottom: true, left: true });
  if (on && vdsat < 1.5) dV.push({ x: vdsat, label: 'V_{GS} − V_{T}', color: colors.violet, bottom: true });
  drawPlot($('plot-ivd'), {
    title: 'I_D vs V_DS',
    xMin: 0, xMax: 1.5, yMin: 0, yMax: dMax,
    xLabel: 'Drain voltage V_{DS} (V)', yLabel: `I_{D}/W (${unit})`,
    bands: dBands,
    vlines: dV,
    series: [
      { name: 'long-channel theory (exact charge)', data: scl(dLong), color: '#9aa6af', dash: '6 5', width: 2 },
      { name: '2-D solution', data: scl([{ x: 0, y: 0 }, ...dPts]), color: colors.teal, width: 3 },
    ],
    markers: [...scl(dPts).map(p => ({ x: p.x, y: p.y, color: colors.teal, r: 3 })), { x: state.VDS, y: r.I / sc, color: colors.orange }],
    legend: { pos: 'br', column: true },
    hoverXName: 'V_DS (V)',
    formatX: x => x.toFixed(2),
    formatY: y => fmtI(y * sc),
  });
  // I_D vs V_GS at this V_DS, log scale.
  const gPts = vgsSweep(lo, hi).map(v => ({ x: v, raw: cache.get(jobKey({ ...state, VGS: v }, state.VDS)) })).filter(p => p.raw).map(p => ({ x: p.x, y: p.raw.I * 100 }));
  const gLong = longCurve('g', state, Array.from({ length: 41 }, (_, i) => lo + (hi - lo) * i / 40));
  const vtcc = vtInfo.status === 'ok' ? vtInfo.vt : null;
  let swing = null;
  // Swing from the points between 0.4 V and 0.1 V below the long-channel V_T.
  const sub = gPts.filter(p => p.x < VT - 0.1 && p.x > VT - 0.45);
  if (sub.length >= 2) {
    const a = sub[0];
    const b = sub[sub.length - 1];
    swing = (b.x - a.x) / Math.log10(b.y / a.y) * 1e3;
  }
  const all = [...gPts, ...gLong].map(p => p.y).filter(y => y > 0);
  const gMin = all.length ? 10 ** Math.floor(Math.log10(Math.min(...all))) : 1e-9;
  const gMax = all.length ? 10 ** Math.ceil(Math.log10(Math.max(...all)) + 0.3) : 1e3;
  // The two V_T lines are named in the legend instead of on the plot, so no label can sit on a curve.
  const vl = [{ x: VT, color: '#7b8a96' }];
  if (vtcc !== null) vl.push({ x: vtcc, color: colors.violet });
  drawPlot($('plot-ivg'), {
    title: 'I_D vs V_GS',
    xMin: lo, xMax: hi, yMin: gMin, yMax: gMax, yLog: true,
    bands: vtcc !== null ? [{ x0: lo, x1: vtcc, fill: '#f1eef6', label: 'off' }, { x0: vtcc, x1: hi, fill: '#eef3fa', label: 'on' }] : [],
    xLabel: 'Gate voltage V_{GS} (V)', yLabel: 'I_{D}/W (µA/µm, log)',
    vlines: vl,
    series: [
      { name: 'long-channel theory (exact charge)', data: gLong, color: '#9aa6af', dash: '6 5', width: 2 },
      { name: '2-D solution', data: gPts, color: colors.teal, width: 3 },
      { name: 'long-channel V_{T}', data: [], color: '#7b8a96', dash: '4 4', width: 1.6 },
      ...(vtcc !== null ? [{ name: 'V_{T} of this transistor', data: [], color: colors.violet, dash: '4 4', width: 1.6 }] : []),
    ],
    markers: [...gPts.map(p => ({ x: p.x, y: p.y, color: colors.teal, r: 3 })), { x: state.VGS, y: r.I, color: colors.orange }],
    legend: { pos: 'br', column: true },
    hoverXName: 'V_GS (V)',
    formatX: x => x.toFixed(2),
    formatY: y => fmtI(y),
  });
  const doneD = dPts.length === vdsSweep().length;
  const doneG = gPts.length === vgsSweep(lo, hi).length;
  const parts = [];
  const nD = dPts.length;
  const tilt = nD >= 2 && dPts[nD - 1].x >= 1.4 ? dPts[nD - 1].y / dPts[nD - 2].y - 1 : 0;
  parts.push(`<strong>Top.</strong> ` + (on
    ? `Linear, then saturates at V_{DSsat}${reg.vdsat !== undefined ? ` = ${reg.vdsat.toFixed(2)} V (orange)` : ''}, before V_{GS} − V_{T} = ${vdsat.toFixed(2)} V (purple), because of velocity saturation. The shorter L, the bigger the gap.` +
      (tilt > 0.015 ? ` In saturation it tilts up ${(tilt * 100).toFixed(0)}% (channel-length modulation and DIBL).` : '')
    : 'No channel. A long channel levels off after about 0.1 V. A short one keeps rising (DIBL).'));
  parts.push(`<strong>Bottom.</strong> ` +
    (vtcc !== null
      ? `V_{T} = ${fmtV(vtcc, 3)} V (purple, surface electrons = N_{A}) vs ${fmtV(VT, 3)} V long channel (gray)` + (vtcc < VT - 0.05 ? `, ${((VT - vtcc) * 1e3).toFixed(0)} mV lower from roll-off and DIBL. ` : '. ')
      : vtInfo.status === 'below' ? 'No V_{T} on the slider. The gate cannot turn it off. ' : '') +
    (swing !== null ? `Swing ${swing.toFixed(0)} mV/dec vs ${(dev.swingCourse * 1e3).toFixed(0)} mV/dec long channel${swing > dev.swingCourse * 1e3 * 1.15 ? '. Worse, because the source and drain share control of the barrier' : ''}.` : ''));
  parts.push(`Orange dot = you. Teal = 2-D solution. Gray dashed = long-channel theory.${doneD && doneG ? '' : ' <em>Filling in…</em>'}`);
  $('note-iv').innerHTML = parts.map(t => `<p>${rich(t)}</p>`).join('');
}

function downloadCsv() {
  if (!lastCsv) return;
  const meta = { L_nm: 10 ** state.logL, VDS_V: state.VDS, VGS_V: state.VGS, tox_nm: state.toxNm, Na_cm3: 10 ** state.logNa };
  const lines = Object.entries(meta).map(([k, v]) => `# ${k} = ${v}`);
  lines.push(lastCsv.headers.join(','));
  for (const row of lastCsv.rows) lines.push(row.map(v => Number(v).toPrecision(8)).join(','));
  const el = document.createElement('a');
  el.href = URL.createObjectURL(new Blob([lines.join('\n') + '\n'], { type: 'text/csv' }));
  el.download = lastCsv.name;
  el.click();
  URL.revokeObjectURL(el.href);
}

buildControls();
$('demo-description').innerHTML = demoDescription
  .map(({ label, text }) => `<div class="desc-item"><h3>${rich(label)}</h3><p>${richTex(text)}</p></div>`).join('');
update();
