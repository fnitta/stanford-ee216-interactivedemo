// UI for the MOS capacitor C–V demo. Physics lives in model.js.
'use strict';

const $ = (id) => document.getElementById(id);
const COLORS = { LF: '#006c67', HF: '#6a4dad', DD: '#b35900', ink: '#142d3c', muted: '#526777', ref: '#93a3ad' };

const DEFAULTS = {
  type: 'p',
  gate: 'npoly',
  logN: 17,
  logXox: 1,        // 10 nm
  nf: 0,            // ×10^11 cm^-2
  probe: null,      // V; null → auto (V_T + 1 V toward inversion)
};

const SLIDERS = [
  { id: 'logN', label: 'Substrate doping N', min: 15, max: 18, step: 0.01, hint: 'Log scale · N_A for p-type, N_D for n-type.' },
  { id: 'logXox', label: 'Oxide thickness x_ox', min: Math.log10(2), max: Math.log10(50), step: 0.005, hint: 'Log scale · SiO₂, ε_ox = 3.9ε₀.' },
  { id: 'nf', label: 'Fixed oxide charge N_f', min: -10, max: 10, step: 0.1, hint: 'Positive = +q per site at the Si/SiO₂ interface (×10¹¹ cm⁻²).' },
  { id: 'probe', label: 'Probe gate voltage V_G', min: -5, max: 5, step: 0.01, hint: 'Or click / drag on the plot. Sets the band diagram and the readouts.' },
];

const PRESETS = [
  ['Baseline NMOS cap', { ...DEFAULTS }],
  ['Thin oxide (3 nm)', { ...DEFAULTS, logXox: Math.log10(3) }],
  ['Light doping 10¹⁵', { ...DEFAULTS, logN: 15 }],
  ['+5×10¹¹ cm⁻² oxide charge', { ...DEFAULTS, nf: 5 }],
  ['Al gate (lecture)', { ...DEFAULTS, gate: 'al', logN: 16 }],
  ['PMOS cap (n-Si, p⁺ gate)', { ...DEFAULTS, type: 'n', gate: 'ppoly' }],
];

const MODES = [
  ['C–V', 'cv'],
  ['Surface potential', 'psi'],
  ['Inversion charge', 'qinv'],
  ['Band diagram', 'bands'],
];

let state = { ...DEFAULTS };
let mode = 'cv';
let show = { LF: true, HF: true, DD: true };
let reference = null;
let view = null;
let announceTimer;

// ---------- formatting ----------
function sci(x, d = 2) {
  if (x === 0) return '0';
  const [m, e] = x.toExponential(d).split('e');
  const sup = { '-': '⁻', '+': '', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  return `${m} × 10${e.split('').map((c) => sup[c]).join('')}`;
}
const signed = (x, d = 2) => (x < 0 ? '−' : '') + Math.abs(x).toFixed(d);

function params(st) {
  return {
    type: st.type,
    N: 10 ** st.logN,
    xoxNm: 10 ** st.logXox,
    phiM: GATES[st.gate].phiM,
    Nf: st.nf * 1e11,
  };
}

function axisRange(models) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const m of models) {
    lo = Math.min(lo, m.VFB, m.VT);
    hi = Math.max(hi, m.VFB, m.VT);
  }
  lo = Math.floor((lo - 1.5) * 2) / 2;
  hi = Math.ceil((hi + 1.5) * 2) / 2;
  return [lo, hi];
}

// ---------- UI construction ----------
function segButton(container, html, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = html;
  b.addEventListener('click', onClick);
  container.append(b);
  return b;
}

const typeButtons = {};
const gateButtons = {};
const modeButtons = {};

function build() {
  typeButtons.p = segButton($('type-buttons'), 'p-type<small>NMOS body</small>', () => { state.type = 'p'; state.probe = null; update(); });
  typeButtons.n = segButton($('type-buttons'), 'n-type<small>PMOS body</small>', () => { state.type = 'n'; state.probe = null; update(); });
  for (const [key, g] of Object.entries(GATES)) {
    gateButtons[key] = segButton($('gate-buttons'), `${g.label}<small>${g.phiM.toFixed(2)} eV</small>`, () => { state.gate = key; update(); });
  }

  for (const c of SLIDERS) {
    const w = document.createElement('div');
    w.className = 'control';
    w.innerHTML = `
      <div class="control-head">
        <label for="${c.id}">${c.label}</label>
        <span id="${c.id}-value" class="control-value"></span>
      </div>
      <input id="${c.id}" type="range" min="${c.min}" max="${c.max}" step="${c.step}" aria-describedby="${c.id}-hint">
      <div class="range-limits"><span id="${c.id}-min"></span><span id="${c.id}-max"></span></div>
      <p id="${c.id}-hint" class="control-hint">${c.hint}</p>`;
    $('slider-fields').append(w);
    $(c.id).addEventListener('input', (e) => {
      state[c.id] = e.target.valueAsNumber;
      update();
    });
  }

  for (const [name, values] of PRESETS) {
    segButton($('presets'), name, () => { state = { ...values }; update(); });
  }
  for (const [name, key] of MODES) {
    modeButtons[key] = segButton($('plot-modes'), name, () => { mode = key; update(); });
  }

  $('reset').addEventListener('click', () => {
    state = { ...DEFAULTS };
    mode = 'cv';
    show = { LF: true, HF: true, DD: true };
    reference = null;
    update();
  });
  $('hold').addEventListener('click', () => { reference = { ...state, probe: view.probe }; update(); });
  $('clear-ref').addEventListener('click', () => { reference = null; update(); });
  $('csv').addEventListener('click', downloadCsv);

  const desc = $('demo-description');
  for (const { label, text, list } of demoDescription) {
    const p = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = `${label}. `;
    p.append(strong, text ?? '');
    desc.append(p);
    if (list) {
      const ul = document.createElement('ul');
      for (const item of list) {
        const li = document.createElement('li');
        li.textContent = item;
        ul.append(li);
      }
      desc.append(ul);
    }
  }
}

function renderToggles() {
  const box = $('curve-toggles');
  if (mode !== 'cv') {
    box.innerHTML = mode === 'bands'
      ? '<span>Energies relative to E<sub>F</sub> = 0 in the silicon; x = 0 is the Si/SiO₂ interface.</span>'
      : '<span>Click or drag on the plot to move the probe V<sub>G</sub>.</span>';
    return;
  }
  const names = { LF: 'Low frequency (quasi-static)', HF: 'High frequency, slow sweep', DD: 'Deep depletion (fast sweep)' };
  box.innerHTML = Object.keys(names).map((k) => `
    <label><input type="checkbox" data-k="${k}" ${show[k] ? 'checked' : ''}>
    <span class="swatch" style="background:${COLORS[k]}"></span>${names[k]}</label>`).join('');
  box.querySelectorAll('input').forEach((el) => el.addEventListener('change', () => { show[el.dataset.k] = el.checked; update(); }));
}

// ---------- main update ----------
function update() {
  const m = makeMos(params(state));
  const mRef = reference ? makeMos(params(reference)) : null;
  const [vMin, vMax] = axisRange(mRef ? [m, mRef] : [m]);
  const auto = m.VT + m.s * 1.0;
  let probe = state.probe ?? auto;
  probe = Math.min(vMax, Math.max(vMin, probe));
  const sweep = m.sweep(vMin, vMax, 401);
  const sweepRef = mRef ? mRef.sweep(vMin, vMax, 401) : null;
  const P = m.at(probe);
  view = { m, mRef, vMin, vMax, probe, sweep, sweepRef, P };

  // controls
  typeButtons.p.setAttribute('aria-pressed', String(state.type === 'p'));
  typeButtons.n.setAttribute('aria-pressed', String(state.type === 'n'));
  for (const k in gateButtons) gateButtons[k].setAttribute('aria-pressed', String(state.gate === k));
  for (const k in modeButtons) modeButtons[k].setAttribute('aria-pressed', String(mode === k));
  const disp = {
    logN: [`${sci(10 ** state.logN, 1)} cm⁻³`, '10¹⁵', '10¹⁸ cm⁻³'],
    logXox: [`${(10 ** state.logXox).toFixed(1)} nm`, '2 nm', '50 nm'],
    nf: [`${state.nf === 0 ? '0' : sci(state.nf * 1e11, 1)} cm⁻²`, '−10¹²', '+10¹² cm⁻²'],
    probe: [`${signed(probe, 2)} V`, `${signed(vMin, 1)} V`, `${signed(vMax, 1)} V`],
  };
  for (const c of SLIDERS) {
    const el = $(c.id);
    if (c.id === 'probe') { el.min = vMin; el.max = vMax; }
    el.value = c.id === 'probe' ? probe : state[c.id];
    el.setAttribute('aria-valuetext', disp[c.id][0]);
    $(`${c.id}-value`).textContent = disp[c.id][0];
    $(`${c.id}-min`).textContent = disp[c.id][1];
    $(`${c.id}-max`).textContent = disp[c.id][2];
  }
  $('clear-ref').hidden = !reference;
  $('hold').textContent = reference ? 'Replace reference' : 'Hold as reference';

  // metrics
  const metrics = [
    ['Oxide capacitance C_ox', (m.Cox * 1e9).toFixed(1), 'nF/cm²', 'ε_ox / x_ox'],
    ['Flat-band voltage V_FB', signed(m.VFB, 3), 'V', 'Φ_MS/q − qN_f/C_ox'],
    ['Threshold voltage V_T', signed(m.VT, 3), 'V', `${m.s > 0 ? '+' : '−'} 2φ_f ${m.s > 0 ? '+' : '−'} Q_d,max/C_ox (depletion approx.)`],
    ['HF minimum C_min/C_ox', m.at(m.VT + m.s * 2).CHF / m.Cox < 1 ? (m.at(m.VT + m.s * 2).CHF / m.Cox).toFixed(3) : '—', '', `Depletion approx.: ${(m.CminDA / m.Cox).toFixed(3)}`],
    [`At V_G = ${signed(probe, 2)} V`, P.region, '', `φ_s = ${signed(P.phiS, 3)} V · C_HF/C_ox = ${(P.CHF / m.Cox).toFixed(3)} · C_LF/C_ox = ${(P.CLF / m.Cox).toFixed(3)}`],
  ];
  $('metrics').innerHTML = metrics.map(([l, v, u, n], i) => `
    <div class="metric${i === 4 ? ' highlight' : ''}">
      <div class="metric-label">${l}</div>
      <div class="metric-value">${v} <span>${u}</span></div>
      <div class="metric-note">${n}</div>
    </div>`).join('');

  renderToggles();
  const plot = buildPlot();
  $('plot-title').textContent = plot.title;
  $('plot-note').textContent = plot.note;
  drawPlot($('plot'), plot.options, plot.clickable ? (x) => { state.probe = Math.round(x * 100) / 100; update(); } : null);
  view.csv = plot.csv;

  const g = GATES[state.gate];
  $('state-summary').textContent = `${state.type}-Si · N = ${sci(10 ** state.logN, 1)} cm⁻³ · x_ox = ${(10 ** state.logXox).toFixed(1)} nm · ${g.label} gate · N_f = ${state.nf === 0 ? '0' : sci(state.nf * 1e11, 1)} cm⁻² · T = 300 K`;

  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => {
    $('live-summary').textContent = `V_FB ${signed(m.VFB, 2)} volts, V_T ${signed(m.VT, 2)} volts. At probe ${signed(probe, 2)} volts: ${P.region}.`;
  }, 300);
}

function refLabel() {
  const r = reference;
  return `Reference: ${r.type}-Si, ${sci(10 ** r.logN, 0)} cm⁻³, ${(10 ** r.logXox).toFixed(1)} nm, ${GATES[r.gate].label}, N_f ${r.nf === 0 ? '0' : sci(r.nf * 1e11, 0)}`;
}

function buildPlot() {
  const { m, mRef, vMin, vMax, probe, sweep, sweepRef, P } = view;
  const xLabel = 'Gate voltage V_G (V)';
  const markers = [
    { x: m.VFB, label: `V_FB = ${signed(m.VFB, 2)} V`, color: COLORS.muted },
    { x: m.VT, label: `V_T = ${signed(m.VT, 2)} V`, color: COLORS.ink },
  ];

  if (mode === 'cv') {
    const series = [];
    const keys = { LF: 'CLF', HF: 'CHF', DD: 'CDD' };
    const names = { LF: 'Low frequency', HF: 'High frequency', DD: 'Deep depletion' };
    if (sweepRef) {
      let first = true;
      for (const k of ['LF', 'HF', 'DD']) {
        if (!show[k]) continue;
        series.push({ name: refLabel(), legend: first, data: sweepRef.map((p) => ({ x: p.VG, y: p[keys[k]] / mRef.Cox })), color: COLORS.ref, dash: '6 5', width: 2 });
        first = false;
      }
    }
    for (const k of ['DD', 'HF', 'LF']) {
      if (show[k]) series.push({ name: names[k], legend: false, data: sweep.map((p) => ({ x: p.VG, y: p[keys[k]] / m.Cox })), color: COLORS[k] });
    }
    return {
      title: 'Normalized capacitance vs gate voltage',
      note: 'All three curves agree in accumulation and depletion. They split only after inversion begins, because the AC response then depends on whether minority carriers can be generated fast enough. The x-axis spans V_FB and V_T with 1.5 V of margin and rescales when they move.',
      clickable: true,
      options: {
        xMin: vMin, xMax: vMax, yMin: 0, yMax: 1.08, xLabel, yLabel: 'C / C_ox',
        series, vlines: markers, probeX: probe,
        hlines: [{ y: m.CfbTotal / m.Cox, label: `C_FB/C_ox = ${(m.CfbTotal / m.Cox).toFixed(3)}`, color: COLORS.muted }],
        dots: [show.LF && { x: probe, y: P.CLF / m.Cox, color: COLORS.LF }, show.HF && { x: probe, y: P.CHF / m.Cox, color: COLORS.HF }, show.DD && { x: probe, y: P.CDD / m.Cox, color: COLORS.DD }].filter(Boolean),
        title: 'MOS C–V curves', description: `V_FB ${m.VFB.toFixed(3)} V, V_T ${m.VT.toFixed(3)} V.`,
      },
      csv: {
        headers: ['VG_V', 'C_LF_over_Cox', 'C_HF_over_Cox', 'C_DD_over_Cox'],
        rows: sweep.map((p) => [p.VG, p.CLF / m.Cox, p.CHF / m.Cox, p.CDD / m.Cox]),
      },
    };
  }

  if (mode === 'psi') {
    const s = m.s;
    const lim = [s > 0 ? -0.35 : -(2 * m.phiF + 0.6), s > 0 ? 2 * m.phiF + 0.6 : 0.35];
    const series = [];
    if (sweepRef) series.push({ name: refLabel(), data: sweepRef.map((p) => ({ x: p.VG, y: p.phiS })), color: COLORS.ref, dash: '6 5', width: 2 });
    series.push({ name: 'Deep depletion (no inversion layer)', data: sweep.map((p) => ({ x: p.VG, y: p.phiSDD })), color: COLORS.DD });
    series.push({ name: 'Equilibrium (LF and slow-sweep HF)', data: sweep.map((p) => ({ x: p.VG, y: p.phiS })), color: COLORS.LF });
    return {
      title: 'Surface potential (band bending) vs gate voltage',
      note: 'Below V_T almost all extra gate voltage bends the bands. Past 2φ_f the inversion charge grows exponentially with φ_s, so φ_s pins a few kT/q above 2φ_f and the extra voltage drops across the oxide. Without an inversion layer (deep depletion), φ_s keeps rising.',
      clickable: true,
      options: {
        xMin: vMin, xMax: vMax, yMin: lim[0], yMax: lim[1], xLabel, yLabel: 'Surface potential φ_s (V)',
        series, vlines: markers, probeX: probe,
        hlines: [
          { y: s * 2 * m.phiF, label: `${s > 0 ? '' : '−'}2φ_f = ${signed(s * 2 * m.phiF, 3)} V (strong inversion)`, color: COLORS.ink },
          { y: s * m.phiF, label: `${s > 0 ? '' : '−'}φ_f (surface intrinsic)`, color: COLORS.muted },
          { y: 0, label: 'flat band', color: COLORS.muted },
        ],
        dots: [{ x: probe, y: P.phiS, color: COLORS.LF }],
        title: 'Surface potential', description: `φ_f = ${m.phiF.toFixed(3)} V.`,
      },
      csv: { headers: ['VG_V', 'phi_s_equilibrium_V', 'phi_s_deep_depletion_V'], rows: sweep.map((p) => [p.VG, p.phiS, p.phiSDD]) },
    };
  }

  if (mode === 'qinv') {
    const series = [];
    const carrier = m.s > 0 ? 'electrons' : 'holes';
    if (sweepRef) series.push({ name: refLabel(), data: sweepRef.map((p) => ({ x: p.VG, y: p.ninv })), color: COLORS.ref, dash: '6 5', width: 2 });
    series.push({ name: 'Lecture: C_ox|V_G − V_T|/q', data: sweep.filter((p) => m.s * (p.VG - m.VT) > 0).map((p) => ({ x: p.VG, y: m.Cox * Math.abs(p.VG - m.VT) / PHYS.q })), color: COLORS.HF, dash: '7 5' });
    series.push({ name: `Model: inversion-layer ${carrier}`, data: sweep.map((p) => ({ x: p.VG, y: p.ninv })), color: COLORS.LF });
    return {
      title: `Inversion-layer ${carrier} per unit area vs gate voltage`,
      note: `Below V_T the minority sheet density rises exponentially (about one decade per ${(Math.LN10 * PHYS.Vt * 1000).toFixed(0)} mV of band bending). Above V_T it grows linearly, close to the lecture result Q_inv ≈ −C_ox(V_G − V_T). It stays slightly below that line because φ_s keeps creeping above 2φ_f.`,
      clickable: true,
      options: {
        xMin: vMin, xMax: vMax, yMin: 1e4, yMax: 1e14, yLog: true, xLabel, yLabel: `Inversion ${carrier} |Q_inv|/q (cm⁻²)`,
        series, vlines: markers, probeX: probe, dots: [{ x: probe, y: P.ninv, color: COLORS.LF }],
        title: 'Inversion charge', description: '',
      },
      csv: { headers: ['VG_V', 'n_inv_cm-2', 'lecture_Cox_VG_minus_VT_over_q_cm-2'], rows: sweep.map((p) => [p.VG, p.ninv, m.s * (p.VG - m.VT) > 0 ? m.Cox * Math.abs(p.VG - m.VT) / PHYS.q : 0]) },
    };
  }

  // bands
  const own = m.bands(probe);
  const refProbe = mRef ? Math.min(vMax, Math.max(vMin, reference.probe ?? probe)) : null;
  const xMax = Math.max(own[own.length - 1].xNm, mRef ? mRef.bands(refProbe).slice(-1)[0].xNm : 0);
  const b = mRef ? m.bands(probe, 240, xMax) : own;
  const series = [];
  if (mRef) {
    const br = mRef.bands(refProbe, 240, xMax);
    series.push({ name: `${refLabel()} at ${signed(refProbe, 2)} V (E_C, E_V)`, data: br.map((p) => ({ x: p.xNm, y: p.Ec })), color: COLORS.ref, dash: '6 5', width: 2 });
    series.push({ name: '', legend: false, data: br.map((p) => ({ x: p.xNm, y: p.Ev })), color: COLORS.ref, dash: '6 5', width: 2 });
  }
  series.push({ name: 'E_C', data: b.map((p) => ({ x: p.xNm, y: p.Ec })), color: COLORS.ink });
  series.push({ name: 'E_i', data: b.map((p) => ({ x: p.xNm, y: p.Ei })), color: COLORS.muted, dash: '4 4', width: 1.6 });
  series.push({ name: 'E_V', data: b.map((p) => ({ x: p.xNm, y: p.Ev })), color: COLORS.ink });
  series.push({ name: 'E_F', data: b.map((p) => ({ x: p.xNm, y: 0 })), color: COLORS.LF, dash: '8 4', width: 2 });
  const xd = Math.sqrt(2 * PHYS.epsSi * PHYS.eps0 * Math.max(Math.abs(P.psi), 1e-9) / (PHYS.q * m.input.N)) * 1e7;
  return {
    title: `Silicon band diagram at V_G = ${signed(probe, 2)} V (${P.region.toLowerCase()})`,
    note: 'In inversion, the band edge of the minority carrier comes within a few kT of E_F at the surface. In accumulation, the majority-carrier band edge moves toward E_F instead. The depth axis rescales with the depletion width. Move the probe V_G or switch plots and come back.',
    clickable: false,
    options: {
      xMin: 0, xMax, yMin: -1.4, yMax: 1.4, xLabel: 'Depth from Si/SiO₂ interface x (nm)', yLabel: 'Energy relative to E_F (eV)',
      series,
      vlines: P.psi > 2 * PHYS.Vt && xd < xMax ? [{ x: xd, label: `x_d ≈ ${xd.toFixed(0)} nm`, color: COLORS.muted }] : [],
      title: 'Band diagram', description: `Surface potential ${P.phiS.toFixed(3)} V.`,
    },
    csv: { headers: ['x_nm', 'Ec_eV', 'Ei_eV', 'Ev_eV'], rows: b.map((p) => [p.xNm, p.Ec, p.Ei, p.Ev]) },
  };
}

function downloadCsv() {
  const { csv } = view;
  const p = params(state);
  const meta = [
    `# MOS capacitor C-V demo (EE 216), plot = ${mode}`,
    `# type=${p.type}, N_cm-3=${p.N.toExponential(4)}, xox_nm=${p.xoxNm.toFixed(3)}, phiM_eV=${p.phiM}, Nf_cm-2=${p.Nf.toExponential(3)}, T_K=300`,
    `# VFB_V=${view.m.VFB.toFixed(6)}, VT_V=${view.m.VT.toFixed(6)}, Cox_F_cm-2=${view.m.Cox.toExponential(6)}, probe_VG_V=${view.probe.toFixed(3)}`,
  ];
  const text = [...meta, csv.headers.join(','), ...csv.rows.map((r) => r.map((v) => (typeof v === 'number' ? v.toPrecision(7) : v)).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `mos-cv-${mode}.csv`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.addEventListener('DOMContentLoaded', () => {
  if (new URLSearchParams(location.search).get('embed') === '1') document.body.classList.add('embedded');
  build();
  update();
});
