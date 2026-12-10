// Schottky vs. ohmic contact demo: controls, plots and carrier animation.
// All physics lives in model.js; this file only draws and animates it.
(function () {
  const $ = (id) => document.getElementById(id);
  const C = {
    ink: '#142d3c', muted: '#526777', teal: '#006c67', violet: '#6a4dad',
    grid: '#d9e2e6', axis: '#8c9ea7', metal: '#dfe6ea', metalEdge: '#9fb0b8',
    depletion: '#eaf3f0', fermi: '#b25a00', vacuum: '#7a8a93',
  };
  const DEFAULTS = { material: 'Si', type: 'n', logN: 16, phiM: 5.15, pinning: 1, bias: 0 };
  const PRESETS = [
    ['Pinned Schottky (n-Si)', { material: 'Si', type: 'n', logN: 16, phiM: 5.15, pinning: 1, bias: 0 }],
    ['Ideal theory (no pinning)', { material: 'Si', type: 'n', logN: 16, phiM: 4.33, pinning: 0, bias: 0 }],
    ['Heavy doping: tunneling', { material: 'Si', type: 'n', logN: 20, phiM: 5.15, pinning: 1, bias: 0 }],
    ['Forward bias', { material: 'Si', type: 'n', logN: 16, phiM: 5.15, pinning: 1, bias: 0.45 }],
    ['Ni on n-Ge', { material: 'Ge', type: 'n', logN: 16, phiM: 5.15, pinning: 1, bias: 0 }],
    ['Ni on p-Ge', { material: 'Ge', type: 'p', logN: 16, phiM: 5.15, pinning: 1, bias: 0 }],
  ];
  const SLIDERS = [
    { id: 'logN', label: 'Doping N', min: 15, max: 20.3, step: 0.05,
      hint: 'Log scale, cm⁻³. Donors for n-type, acceptors for p-type.' },
    { id: 'phiM', label: 'Metal work function Φ_M', min: 3.8, max: 5.7, step: 0.01,
      hint: 'eV. Al 4.28, Ti 4.33, Mo 4.6, Au 5.1, Ni 5.15, Pt 5.65.' },
    { id: 'bias', label: 'Applied bias V', min: -1, max: 0.5, step: 0.01,
      hint: 'Positive = forward: lowers the barrier seen by majority carriers in the semiconductor.' },
  ];
  const MODES = [
    ['Bands', 'bands'], ['Vacuum level', 'vacuum'], ['I–V', 'iv'],
  ];
  const VERDICT_SHORT = { 'Ohmic': 'Ohmic', 'Weakly rectifying': 'Leaky Schottky', 'Rectifying (Schottky)': 'Schottky' };

  let state = { ...DEFAULTS };
  let mode = 'bands';
  let model, verdict, view;
  const cache = { iv: new Map(), rho: new Map() };
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let animate = !reduceMotion;

  // ---------- formatting ----------
  const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  const sup = (n) => String(n).split('').map((ch) => SUP[ch] ?? ch).join('');
  function sci(x, digits = 1) {
    if (!Number.isFinite(x)) return '—';
    if (x === 0) return '0';
    let exp = Math.floor(Math.log10(Math.abs(x)));
    let mant = Number((x / 10 ** exp).toFixed(digits));
    if (Math.abs(mant) >= 10) { mant /= 10; exp += 1; }
    if (Math.abs(mant - 1) < 1e-9) return `10${sup(exp)}`;
    return `${mant.toFixed(digits)} × 10${sup(exp)}`;
  }
  function odds(p) {
    if (p >= 0.5) return 'most';
    if (p < 1e-30) return 'fewer than 1 in 10³⁰';
    if (p >= 0.01) return `${(p * 100).toFixed(p >= 0.1 ? 0 : 1)}%`;
    return `1 in ${sci(1 / p, 0).replace('1 × ', '')}`;
  }
  const esc = (t) => String(t).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const fmtEV = (v) => `${v.toFixed(3)} eV`;
  function lengthText(nm) {
    if (nm >= 1000) return [(nm / 1000).toFixed(3), 'µm'];
    if (nm >= 10) return [nm.toFixed(1), 'nm'];
    return [nm.toFixed(2), 'nm'];
  }
  function fieldText(vPerCm) {
    if (vPerCm >= 1e6) return `${(vPerCm / 1e6).toFixed(2)} MV/cm`;
    return `${(vPerCm / 1e3).toFixed(1)} kV/cm`;
  }
  const carrier = () => (state.type === 'n' ? 'electron' : 'hole');

  // ---------- controls ----------
  function addButton(container, text, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.addEventListener('click', onClick);
    container.append(b);
    return b;
  }
  const choiceButtons = { material: new Map(), type: new Map(), pinning: new Map(), mode: new Map() };
  function buildControls() {
    for (const [value, text] of [['Si', 'Silicon'], ['Ge', 'Germanium']]) {
      choiceButtons.material.set(value, addButton($('material-choice'), text, () => { state.material = value; update(); }));
    }
    for (const [value, text] of [['n', 'n-type'], ['p', 'p-type']]) {
      choiceButtons.type.set(value, addButton($('type-choice'), text, () => { state.type = value; update(); }));
    }
    for (const [value, text] of [[0, 'Ideal'], [1, 'Pinned']]) {
      choiceButtons.pinning.set(value, addButton($('pinning-choice'), text, () => { state.pinning = value; update(); }));
    }
    const fields = $('control-fields');
    for (const { id, label, min, max, step, hint } of SLIDERS) {
      const wrap = document.createElement('div');
      wrap.className = 'control';
      wrap.innerHTML = `
        <div class="control-head">
          <label for="${id}">${esc(label)}</label>
          <span id="${id}-value" class="control-value"></span>
        </div>
        <input id="${id}" type="range" min="${min}" max="${max}" step="${step}" aria-describedby="${id}-hint">
        <div class="range-limits"><span id="${id}-min"></span><span id="${id}-max"></span></div>
        <p id="${id}-hint" class="control-hint">${esc(hint)}</p>`;
      fields.append(wrap);
      $(id).addEventListener('input', (ev) => { state[id] = ev.target.valueAsNumber; schedule(); });
    }
    for (const [name, values] of PRESETS) addButton($('presets'), name, () => { state = { ...values }; update(); });
    for (const [name, m] of MODES) {
      choiceButtons.mode.set(m, addButton($('plot-modes'), name, () => { mode = m; update(); }));
    }
    $('reset').addEventListener('click', () => { state = { ...DEFAULTS }; mode = 'bands'; update(); });
    $('csv').addEventListener('click', downloadCsv);
    $('motion').addEventListener('click', () => {
      animate = !animate;
      $('motion').textContent = animate ? 'Pause animation' : 'Play animation';
      if (animate) startLoop();
    });
    $('motion').textContent = animate ? 'Pause animation' : 'Play animation';
  }

  function buildDescription() {
    const box = $('demo-description');
    const make = (tag, textContent, className) => {
      const el = document.createElement(tag);
      if (textContent !== undefined) el.textContent = textContent;
      if (className) el.className = className;
      return el;
    };
    for (const { label, text, blocks } of demoDescription) {
      if (!blocks) {
        const p = make('p');
        p.append(make('strong', `${label}. `), text);
        box.append(p);
        continue;
      }
      // Structured section (the full hand check): a heading, then paragraphs,
      // preformatted steps, a comparison table and a list.
      box.append(make('h3', label, 'description-subhead'));
      for (const b of blocks) {
        if (b.type === 'p') {
          const p = make('p');
          if (b.strong) p.append(make('strong', `${b.strong} `));
          if (b.text) p.append(b.text);
          box.append(p);
        } else if (b.type === 'pre') {
          box.append(make('pre', b.text, 'check-steps'));
        } else if (b.type === 'table') {
          const wrap = make('div', undefined, 'table-wrap');
          const table = make('table', undefined, 'check-table');
          const [head, ...body] = b.rows;
          const thead = make('thead');
          const hr = make('tr');
          for (const c of head) hr.append(make('th', c));
          thead.append(hr);
          const tbody = make('tbody');
          for (const row of body) {
            const tr = make('tr');
            for (const c of row) tr.append(make('td', c.replaceAll('"', '“').replace(/“([^“]*)“/g, '“$1”')));
            tbody.append(tr);
          }
          table.append(thead, tbody);
          wrap.append(table);
          box.append(wrap);
        } else if (b.type === 'list') {
          const ul = make('ul', undefined, 'check-list');
          for (const item of b.items) ul.append(make('li', item));
          box.append(ul);
        }
      }
    }
  }

  let pending = 0;
  function schedule() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(update);
  }

  // ---------- SVG helpers ----------
  function frame({ width, height, left, right, top, bottom }) {
    return { width, height, left, right, top, bottom, gw: width - left - right, gh: bottom - top };
  }
  const line = (x1, y1, x2, y2, stroke, extra = '') =>
    `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="${stroke}" ${extra}/>`;
  const text = (x, y, value, { anchor = 'start', size = 12.5, color = C.muted, weight = 400, extra = '' } = {}) =>
    `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${color}" ${extra}>${esc(value)}</text>`;
  const path = (pts, stroke, extra = '') =>
    `<path d="${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ')}" fill="none" stroke="${stroke}" ${extra}/>`;
  function vArrow(x, y1, y2, color, label, side = 'right') {
    if (Math.abs(y2 - y1) < 6) return '';
    const dir = y2 > y1 ? 1 : -1;
    const head = (yy, d) => `<path d="M${x - 4},${yy - 6 * d} L${x},${yy} L${x + 4},${yy - 6 * d}" fill="none" stroke="${color}" stroke-width="1.5"/>`;
    const lx = side === 'right' ? x + 7 : x - 7;
    return line(x, y1, x, y2, color, 'stroke-width="1.5"') + head(y2, dir) + head(y1, -dir)
      + text(lx, (y1 + y2) / 2 + 4, label, { anchor: side === 'right' ? 'start' : 'end', color, size: 12.5, weight: 600,
        extra: 'stroke="white" stroke-width="3.5" paint-order="stroke" stroke-linejoin="round"' });
  }
  function niceStep(span, target) {
    const raw = span / target;
    const p = 10 ** Math.floor(Math.log10(raw));
    for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw) return m * p;
    return 10 * p;
  }
  function plotWidth() {
    const w = Math.round($('plot').clientWidth) || 760;
    return Math.max(300, Math.min(780, w));
  }

  // ---------- band diagram (shared by Bands and Vacuum views) ----------
  function bandGeometry(c, withVacuum) {
    const width = plotWidth();
    const height = Math.round(width * 390 / 760);
    const narrow = width < 520;
    const f = frame({ width, height, left: narrow ? 46 : 58, right: narrow ? 46 : 62, top: 18, bottom: height - 44 });
    const xdNm = c.xd * 1e7;
    const xMax = c.depleted ? Math.max(2.2 * xdNm, 6) : Math.max(10 * c.debye * 1e7, 8);
    const metalFrac = 0.17;
    const x0 = f.left + metalFrac * f.gw;
    const scale = (f.gw * (1 - metalFrac)) / xMax;
    const xPix = (nm) => x0 + nm * scale;
    const metalNm = (x0 - f.left) / scale;

    const flip = c.type === 'n' ? 1 : -1; // majority energy → electron energy
    const EG = c.mat.EG;
    const ec = (nm) => (c.type === 'n' ? c.U(nm * 1e-7) : -c.U(nm * 1e-7) + EG);
    const ev = (nm) => ec(nm) - EG;
    const efS = flip * c.bias;
    const ecs = [ec(0), ec(xMax), 0, efS];
    const evs = [ev(0), ev(xMax)];
    let yLo = Math.min(...evs, 0, efS) - 0.12;
    let yHi = Math.max(...ecs) + 0.12;
    if (withVacuum) yHi = Math.max(c.phiM, ec(0) + c.mat.chi, ec(xMax) + c.mat.chi) + 0.25;
    const yPix = (E) => f.top + (yHi - E) / (yHi - yLo) * f.gh;
    return { f, xdNm, xMax, x0, xPix, metalNm, flip, ec, ev, efS, yLo, yHi, yPix, narrow };
  }

  function drawBands(c, withVacuum) {
    const g = bandGeometry(c, withVacuum);
    const { f, xPix, yPix, x0, ec, ev, efS, xMax, xdNm, narrow } = g;
    const s = [];
    s.push(`<svg viewBox="0 0 ${f.width} ${f.height}" role="img" aria-labelledby="plot-svg-title plot-svg-desc">`);
    s.push(`<title id="plot-svg-title">${esc(withVacuum ? 'Band diagram with vacuum level' : 'Equilibrium band diagram of the contact')}</title>`);
    s.push(`<desc id="plot-svg-desc">${esc(describeBands(c))}</desc>`);
    s.push(`<defs><clipPath id="band-clip"><rect x="${f.left}" y="${f.top}" width="${f.gw}" height="${f.gh}"/></clipPath></defs>`);

    // Energy grid and ticks
    const step = niceStep(g.yHi - g.yLo, withVacuum ? 6 : 5);
    for (let E = Math.ceil(g.yLo / step) * step; E <= g.yHi + 1e-9; E += step) {
      const y = yPix(E);
      s.push(line(f.left, y, f.left + f.gw, y, C.grid, 'stroke-dasharray="3 4"'));
      s.push(text(f.left - 8, y + 4, Number(E.toFixed(2)).toString(), { anchor: 'end' }));
    }
    s.push(text(f.left - (narrow ? 36 : 46), f.top + f.gh / 2, 'Energy relative to metal E_F (eV)',
      { anchor: 'middle', extra: `transform="rotate(-90 ${f.left - (narrow ? 36 : 46)} ${f.top + f.gh / 2})"` }));

    s.push('<g clip-path="url(#band-clip)">');
    // Metal: filled up to its Fermi level
    s.push(`<rect x="${f.left}" y="${yPix(0)}" width="${x0 - f.left}" height="${f.bottom - yPix(0)}" fill="${C.metal}"/>`);
    // Depletion shading
    if (c.depleted) s.push(`<rect x="${x0}" y="${f.top}" width="${xPix(xdNm) - x0}" height="${f.gh}" fill="${C.depletion}"/>`);
    s.push(line(x0, f.top, x0, f.bottom, C.metalEdge, 'stroke-width="1.5"'));

    // Bands
    const N = 260;
    const ecPts = [], evPts = [], e0Pts = [];
    for (let i = 0; i <= N; i++) {
      const nm = (xMax * i) / N;
      ecPts.push([xPix(nm), yPix(ec(nm))]);
      evPts.push([xPix(nm), yPix(ev(nm))]);
      e0Pts.push([xPix(nm), yPix(ec(nm) + c.mat.chi)]);
    }
    s.push(path(ecPts, C.ink, 'stroke-width="2.6" stroke-linejoin="round"'));
    s.push(path(evPts, C.ink, 'stroke-width="2.6" stroke-linejoin="round"'));

    // Fermi levels: one flat line in equilibrium; under bias, the semiconductor
    // E_F is drawn only in the neutral region (lecture p.8).
    s.push(line(f.left, yPix(0), x0, yPix(0), C.fermi, 'stroke-width="2"'));
    if (Math.abs(c.bias) < 1e-9) {
      s.push(line(x0, yPix(0), xPix(xMax), yPix(0), C.fermi, 'stroke-width="2" stroke-dasharray="7 5"'));
    } else {
      const startNm = c.depleted ? xdNm : 0;
      s.push(line(xPix(startNm), yPix(efS), xPix(xMax), yPix(efS), C.fermi, 'stroke-width="2" stroke-dasharray="7 5"'));
    }

    if (withVacuum) {
      s.push(line(f.left, yPix(c.phiM), x0, yPix(c.phiM), C.vacuum, 'stroke-width="2"'));
      s.push(path(e0Pts, C.vacuum, 'stroke-width="2"'));
      const e0Interface = ec(0) + c.mat.chi;
      if (Math.abs(c.phiM - e0Interface) > 0.015) {
        s.push(line(x0, yPix(c.phiM), x0, yPix(e0Interface), C.violet, 'stroke-width="3"'));
      }
    }

    // E_CNL marker when pinning is on
    if (c.pinning >= 0.05) {
      const eCnl = ev(0) + c.mat.cnlAboveEv;
      s.push(line(x0 - 10, yPix(eCnl), x0 + 10, yPix(eCnl), C.violet, 'stroke-width="2.4"'));
    }
    // Lecture p.14 uses one tunneling probability Θ for a triangular barrier.
    // Fill the barrier with violet, darker for larger Θ (nothing below Θ = 10⁻⁶),
    // and draw the triangle that Θ assumes: from qφ_B at x = 0 down to E_F,m at L = φ_B/ℰ_max.
    if (c.depleted) {
      const alpha = Math.max(0, Math.min(1, 1 + Math.log10(Math.max(c.theta, 1e-300)) / 6)) * 0.32;
      if (alpha > 0.01) {
        const pts = [];
        for (let i = 0; i <= 80; i++) { const nm = (xdNm * i) / 80; pts.push([xPix(nm), yPix(g.flip * c.U(nm * 1e-7))]); }
        pts.push([xPix(xdNm), yPix(g.flip * c.edgeBulk)], [x0, yPix(g.flip * c.edgeBulk)]);
        s.push(`<path d="${pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(2)},${py.toFixed(2)}`).join(' ')} Z" fill="${C.violet}" fill-opacity="${alpha.toFixed(3)}"/>`);
      }
      const L = c.triangleWidth * 1e7;
      if (L > 0 && L <= 1.2 * xdNm) {
        s.push(line(x0, yPix(g.flip * c.phiB), xPix(L), yPix(0), C.violet, 'stroke-width="2" stroke-dasharray="4 4"'));
      }
    }
    s.push('<g id="particles"></g>');
    s.push('</g>');

    // Labels outside the clip
    const rx = f.left + f.gw + 6;
    s.push(text(rx, yPix(ec(xMax)) + 4, 'E_C', { color: C.ink, weight: 600 }));
    s.push(text(rx, yPix(ev(xMax)) + 4, 'E_V', { color: C.ink, weight: 600 }));
    const nearest = [ec(xMax), ev(xMax)].reduce((a, b) => (Math.abs(yPix(b) - yPix(efS)) < Math.abs(yPix(a) - yPix(efS)) ? b : a));
    const gap = yPix(efS) - yPix(nearest);
    const efLabelY = Math.abs(gap) < 15 ? yPix(efS) + (gap >= 0 ? 16 : -8) : yPix(efS) + 4;
    s.push(text(rx, efLabelY, Math.abs(c.bias) < 1e-9 ? 'E_F' : 'E_F,s', { color: C.fermi, weight: 600 }));
    s.push(text(f.left + 6, yPix(0) - 6, Math.abs(c.bias) < 1e-9 ? 'Metal' : 'Metal E_F', { color: C.ink, weight: 600 }));
    if (c.pinning >= 0.05 && !narrow) {
      s.push(text(x0 - 6, yPix(ev(0) + c.mat.cnlAboveEv) + 17, 'E_CNL', { anchor: 'end', color: C.violet, weight: 600 }));
    }

    // Barrier annotations
    const edgeAtInterface = c.type === 'n' ? ec(0) : ev(0);
    s.push(vArrow(x0 + 8, yPix(0), yPix(edgeAtInterface), C.teal, `qφ_B = ${c.phiB.toFixed(2)} eV`, 'right'));
    if (c.depleted && c.band > 0.02) {
      const ax = xPix(Math.min(xMax * 0.86, Math.max(xdNm * 1.25, xMax * 0.62)));
      const bulkEdge = c.type === 'n' ? ec(xMax) : ev(xMax);
      s.push(line(x0, yPix(edgeAtInterface), ax + 4, yPix(edgeAtInterface), C.muted, 'stroke-dasharray="2 4"'));
      s.push(vArrow(ax, yPix(bulkEdge), yPix(edgeAtInterface), C.ink, `q(φ_bi − V) = ${c.band.toFixed(2)} eV`, 'left'));
    }
    // Bulk E_C − E_F (n-type) or E_F − E_V (p-type), from E_C − E_F = kT ln(N_C/N).
    {
      const bx = xPix(xMax * 0.74);
      const label = edgeFermiLabel(c);
      const [ya, yb] = c.type === 'n' ? [yPix(ec(xMax)), yPix(efS)] : [yPix(efS), yPix(ev(xMax))];
      // Too short to label clearly (e.g. the zoomed-out vacuum view): the value is listed under the plot.
      if (Math.abs(yb - ya) >= 16) s.push(vArrow(bx, ya, yb, C.fermi, label, narrow ? 'left' : 'right'));
    }
    if (withVacuum) {
      s.push(vArrow(f.left + (x0 - f.left) * 0.42, yPix(0), yPix(c.phiM), C.vacuum, `Φ_M = ${c.phiM.toFixed(2)}`, 'right'));
      const bx = xPix(xMax * 0.96);
      s.push(vArrow(bx, yPix(ec(xMax)), yPix(ec(xMax) + c.mat.chi), C.vacuum, `χ = ${c.mat.chi.toFixed(2)}`, 'left'));
      s.push(text(rx, yPix(ec(xMax) + c.mat.chi) + 4, 'E₀', { color: C.vacuum, weight: 600 }));
      const dip = c.interfaceDipole;
      if (Math.abs(dip) > 0.015) {
        s.push(text(x0 + 8, (yPix(c.phiM) + yPix(ec(0) + c.mat.chi)) / 2 + 4, `Interface dipole Δ = ${dip.toFixed(2)} eV`,
          { color: C.violet, weight: 600 }));
      }
    }

    // x axis
    s.push(line(f.left, f.bottom, f.left + f.gw, f.bottom, C.axis));
    const xs = niceStep(xMax, narrow ? 3 : 5);
    for (let v = 0; v <= xMax + 1e-9; v += xs) {
      const px = xPix(v);
      s.push(line(px, f.bottom, px, f.bottom + 5, C.axis));
      s.push(text(px, f.bottom + 19, Number(v.toPrecision(3)).toString(), { anchor: 'middle' }));
    }
    s.push(text(x0 + (f.left + f.gw - x0) / 2, f.height - 6, 'Distance into the semiconductor x (nm)', { anchor: 'middle', size: 13 }));
    if (c.depleted && xPix(xdNm) - x0 > 40) {
      s.push(text((x0 + xPix(xdNm)) / 2, withVacuum ? f.bottom - 8 : f.top + 14, `x_d = ${lengthText(xdNm).join(' ')}`, { anchor: 'middle', color: C.ink, weight: 600 }));
    }
    s.push('</svg>');
    return { svg: s.join(''), geometry: g };
  }

  function edgeFermiLabel(c) {
    return c.type === 'n' ? `E_C − E_F = ${c.xi.toFixed(3)} eV` : `E_F − E_V = ${c.xi.toFixed(3)} eV`;
  }

  function describeBands(c) {
    return `${c.type}-type ${c.material}. Barrier from the metal ${c.phiB.toFixed(3)} eV. ` +
      (c.depleted ? `Band bending ${c.band.toFixed(3)} eV over a depletion width of ${(c.xd * 1e7).toFixed(2)} nm.`
        : 'No depletion region; the bands bend toward the metal.');
  }

  // ---------- log-scale line plots (I–V and ρc) ----------
  function drawLogPlot({ xLabel, yLabel, xMin, xMax, xTickFn, series, marker, bands = [], yClamp }) {
    const width = plotWidth();
    const height = Math.round(width * 390 / 760);
    const narrow = width < 520;
    const f = frame({ width, height, left: narrow ? 58 : 70, right: 18, top: 34, bottom: height - 46 });
    const ys = series.flatMap((s) => s.data.map((p) => p[1])).filter(Number.isFinite);
    let yLo = Math.floor(Math.max(Math.min(...ys), yClamp[0]));
    let yHi = Math.ceil(Math.min(Math.max(...ys), yClamp[1]));
    if (yHi - yLo < 2) { yHi += 1; yLo -= 1; }
    const xPix = (v) => f.left + (v - xMin) / (xMax - xMin) * f.gw;
    const yPix = (v) => f.top + (yHi - v) / (yHi - yLo) * f.gh;
    const s = [`<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(yLabel + ' versus ' + xLabel)}">`];
    s.push(`<defs><clipPath id="log-clip"><rect x="${f.left}" y="${f.top}" width="${f.gw}" height="${f.gh}"/></clipPath></defs>`);
    for (const b of bands) {
      const x1 = xPix(Math.max(b.x0, xMin)), x2 = xPix(Math.min(b.x1, xMax));
      if (x2 - x1 <= 0) continue;
      s.push(`<rect x="${x1}" y="${f.top}" width="${x2 - x1}" height="${f.gh}" fill="${b.fill}"/>`);
      if (x2 - x1 > 70) s.push(text((x1 + x2) / 2, f.bottom - 9, b.label, { anchor: 'middle', size: 11.5 }));
    }
    const yStep = Math.max(1, Math.ceil((yHi - yLo) / 7));
    for (let v = yLo; v <= yHi; v += yStep) {
      const y = yPix(v);
      s.push(line(f.left, y, f.left + f.gw, y, C.grid, 'stroke-dasharray="3 4"'));
      s.push(text(f.left - 8, y + 4, `10${sup(v)}`, { anchor: 'end' }));
    }
    s.push(line(f.left, f.bottom, f.left + f.gw, f.bottom, C.axis));
    for (const [v, label] of xTickFn(narrow)) {
      const x = xPix(v);
      s.push(line(x, f.bottom, x, f.bottom + 5, C.axis));
      s.push(text(x, f.bottom + 19, label, { anchor: 'middle' }));
    }
    s.push(text(f.left + f.gw / 2, height - 6, xLabel, { anchor: 'middle', size: 13 }));
    s.push(text(f.left, 14, yLabel, { size: 12.5 }));
    s.push('<g clip-path="url(#log-clip)">');
    for (const ser of series) {
      const pts = ser.data.filter((p) => Number.isFinite(p[1])).map(([x, y]) => [xPix(x), yPix(Math.max(Math.min(y, yHi + 2), yLo - 2))]);
      s.push(path(pts, ser.color, `stroke-width="${ser.dashed ? 2 : 3}" ${ser.dashed ? 'stroke-dasharray="7 5"' : ''} stroke-linejoin="round"`));
    }
    if (marker && Number.isFinite(marker[1])) {
      s.push(`<circle cx="${xPix(marker[0])}" cy="${yPix(Math.min(Math.max(marker[1], yLo), yHi))}" r="5.5" fill="${C.teal}" stroke="white" stroke-width="2"/>`);
    }
    s.push('</g>');
    // legend
    let lx = f.left + f.gw;
    for (const ser of [...series].reverse()) {
      const w = ser.name.length * 6.4 + 34;
      lx -= w;
      s.push(line(lx, 10, lx + 20, 10, ser.color, `stroke-width="3" ${ser.dashed ? 'stroke-dasharray="5 3"' : ''}`));
      s.push(text(lx + 26, 14, ser.name, { color: C.ink, size: 12 }));
    }
    s.push('</svg>');
    return s.join('');
  }

  function ivData() {
    const key = JSON.stringify({ ...state, bias: 0 });
    if (cache.iv.has(key)) return cache.iv.get(key);
    const total = [], te = [];
    for (let i = 0; i <= 60; i++) {
      const V = -1 + i * 0.025;
      const c = buildContact({ ...state, bias: V });
      total.push([V, c.currentAt(V)]);
      te.push([V, c.thermionicLecture(V)]);
    }
    const data = { total, te };
    cache.iv.set(key, data);
    return data;
  }

  function rhoData() {
    const { material, type, phiM, pinning } = state;
    const key = JSON.stringify({ material, type, phiM, pinning });
    if (cache.rho.has(key)) return cache.rho.get(key);
    const rows = [];
    for (let i = 0; i <= 53; i++) {
      const logN = 15 + i * 0.1;
      const c = buildContact({ material, type, logN, phiM, pinning, bias: 0 });
      const g = c.zeroBiasConductance();
      rows.push({ logN, rho: g.rhoC, rhoTE: c.rhoTE, rhoFE: c.rhoFE, mech: mechanismOf(g) });
    }
    cache.rho.set(key, rows);
    return rows;
  }

  // ---------- carrier animation ----------
  // Carriers approach the interface from both sides. Semiconductor carriers are
  // drawn from the density of states × occupancy; metal carriers from near the
  // metal Fermi level. Each approach crosses over the barrier, tunnels through it
  // with the model's T(E), or turns back.
  const anim = {
    particles: [], trails: [], geometry: null, contact: null, cdfSemi: null, cdfMetal: null,
    tally: { over: 0, through: 0, back: 0 }, raf: 0, last: 0, clock: 0,
  };
  // Tunneling events are shown at T(E)^(1/3), so a 1-in-400 event becomes about
  // 1 in 7 and is visible on screen. The ordering between cases is kept, and the
  // odds printed under the plot are the real, unboosted values.
  const TUNNEL_BOOST = 1 / 3;
  const SEMI_COUNT = 34;
  const METAL_COUNT = 14;

  function buildCdf(lo, hi, weight) {
    const n = 240;
    const out = [];
    let acc = 0;
    for (let i = 0; i < n; i++) {
      const e = lo + ((i + 0.5) / n) * (hi - lo);
      acc += Math.max(weight(e), 0);
      out.push([e, acc]);
    }
    return acc > 0 ? out.map(([e, a]) => [e, a / acc]) : out.map(([e], i) => [e, (i + 1) / n]);
  }

  function resetAnimation(c, geometry) {
    anim.contact = c;
    anim.geometry = geometry;
    anim.tally = { over: 0, through: 0, back: 0 };
    anim.trails = [];
    const lo = c.edgeBulk;
    anim.cdfSemi = buildCdf(lo, Math.max(lo, c.bias) + 9 * KT,
      (e) => Math.sqrt(e - lo) / (1 + Math.exp((e - c.bias) / KT)));
    // Metal carriers that matter sit within a few kT of the metal Fermi level: −df/dE.
    anim.cdfMetal = buildCdf(-6 * KT, 6 * KT, (e) => { const f = 1 / (1 + Math.exp(e / KT)); return f * (1 - f); });
    anim.particles = [
      ...Array.from({ length: SEMI_COUNT }, () => spawn('semi', true)),
      ...Array.from({ length: METAL_COUNT }, () => spawn('metal', true)),
    ];
    drawParticles();
  }

  function sample(cdf) {
    const r = Math.random();
    let i = 0;
    while (i < cdf.length - 1 && cdf[i][1] < r) i++;
    return cdf[i][0];
  }

  function spawn(side, initial) {
    const { xMax, xdNm, metalNm } = anim.geometry;
    if (side === 'metal') {
      const x = initial ? -metalNm * Math.random() : -metalNm;
      return { side, x, e: sample(anim.cdfMetal), dir: 1, kind: 'free' };
    }
    const start = anim.contact.depleted ? xdNm : 0;
    const x = initial ? start + Math.random() * (xMax - start) : xMax;
    return { side, x, e: sample(anim.cdfSemi), dir: initial && Math.random() < 0.4 ? 1 : -1, kind: 'free' };
  }

  function canEnterSemiconductor(c, e) { return e >= c.edgeBulk; }

  function step(dt) {
    const c = anim.contact;
    const { xMax, metalNm } = anim.geometry;
    const speed = xMax / 2.6;     // display speed only
    const tunnelSpeed = speed * 0.9; // slow enough to watch the crossing
    anim.clock += dt;
    anim.trails = anim.trails.filter((t) => anim.clock - t.t0 < 1.6);
    for (let i = 0; i < anim.particles.length; i++) {
      const p = anim.particles[i];
      if (p.kind === 'tunnel') {
        p.x += p.dir * tunnelSpeed * dt;
        const done = p.dir < 0 ? p.x <= p.to : p.x >= p.to;
        p.trailNow = p.x;
        if (done) {
          p.x = p.to;
          anim.trails.push({ x1: p.from, x2: p.to, e: p.e, t0: anim.clock });
          p.kind = 'crossed'; p.via = 'through';
        }
        continue;
      }
      p.x += p.dir * speed * dt;
      if (p.kind === 'crossed') {
        if (p.x < -metalNm || p.x > xMax) anim.particles[i] = spawn(p.side, false);
        continue;
      }
      if (p.side === 'semi') {
        if (p.dir > 0) { if (p.x > xMax) anim.particles[i] = spawn('semi', false); continue; }
        const xt = c.turningPoint(p.e) * 1e7;
        if (p.x > xt) continue;
        if (p.e >= c.phiB || !c.depleted) {
          p.kind = 'crossed'; p.via = 'over'; anim.tally.over++;
        } else if (Math.random() < c.transmission(p.e) ** TUNNEL_BOOST) {
          Object.assign(p, { kind: 'tunnel', from: xt, to: 0, x: xt });
          anim.tally.through++;
        } else {
          p.dir = 1; p.x = xt; p.bounced = true; anim.tally.back++;
        }
      } else {
        if (p.dir < 0) { if (p.x < -metalNm) anim.particles[i] = spawn('metal', false); continue; }
        if (p.x < 0) continue;
        p.x = 0;
        if (canEnterSemiconductor(c, p.e) && (p.e >= c.phiB || !c.depleted)) {
          p.kind = 'crossed'; p.via = 'over'; anim.tally.over++;
        } else if (canEnterSemiconductor(c, p.e) && Math.random() < c.transmission(p.e) ** TUNNEL_BOOST) {
          Object.assign(p, { kind: 'tunnel', from: 0, to: c.turningPoint(p.e) * 1e7, dir: 1 });
          anim.tally.through++;
        } else {
          p.dir = -1; p.bounced = true; anim.tally.back++;
        }
      }
    }
  }

  function drawParticles() {
    const layer = document.getElementById('particles');
    if (!layer || !anim.geometry) return;
    const { xPix, yPix, flip } = anim.geometry;
    const hole = anim.contact.type === 'p';
    const out = [];
    // Fading trails left by recent tunneling events
    for (const t of anim.trails) {
      const age = (anim.clock - t.t0) / 1.6;
      const y = yPix(flip * t.e);
      out.push(`<line x1="${xPix(t.x1).toFixed(1)}" y1="${y.toFixed(1)}" x2="${xPix(t.x2).toFixed(1)}" y2="${y.toFixed(1)}" stroke="${C.violet}" stroke-width="3.5" stroke-dasharray="6 4" stroke-linecap="round" opacity="${(1 - age).toFixed(2)}"/>`);
    }
    for (const p of anim.particles) {
      const E = flip * p.e;
      const cx = xPix(p.x), cy = yPix(E);
      if (p.kind === 'tunnel') {
        out.push(`<line x1="${xPix(p.from).toFixed(1)}" y1="${cy.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${cy.toFixed(1)}" stroke="white" stroke-width="6" stroke-linecap="round"/>`);
        out.push(`<line x1="${xPix(p.from).toFixed(1)}" y1="${cy.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${cy.toFixed(1)}" stroke="${C.violet}" stroke-width="3.5" stroke-dasharray="6 4" stroke-linecap="round"/>`);
        out.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="12" fill="${C.violet}" fill-opacity="0.25"/>`);
        out.push(hole
          ? `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6.5" fill="white" stroke="${C.violet}" stroke-width="3"/>`
          : `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6.5" fill="${C.violet}" stroke="white" stroke-width="2"/>`);
        continue;
      }
      let color = C.ink;
      let r = 4.2;
      if (p.kind === 'crossed') { color = p.via === 'through' ? C.violet : C.teal; r = p.via === 'through' ? 5.2 : 4.2; }
      else if (p.bounced) color = '#90a2ab';
      if (p.kind === 'crossed' && p.via === 'through') {
        out.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="9" fill="${C.violet}" fill-opacity="0.16"/>`);
      }
      out.push(hole
        ? `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="white" stroke="${color}" stroke-width="2"/>`
        : `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="${color}"/>`);
    }
    layer.innerHTML = out.join('');
    renderTally();
  }

  function renderTally() {
    const t = anim.tally;
    const el = document.getElementById('odds-tally');
    if (el) el.textContent = `Animation tally, both directions: ${t.over} over, ${t.through} tunneled, ${t.back} turned back`;
  }

  function loop(now) {
    if (!animate || mode !== 'bands') { anim.raf = 0; return; }
    const dt = Math.min(0.05, (now - (anim.last || now)) / 1000);
    anim.last = now;
    step(dt);
    drawParticles();
    anim.raf = requestAnimationFrame(loop);
  }
  function startLoop() {
    if (anim.raf || !animate || mode !== 'bands') return;
    anim.last = 0;
    anim.raf = requestAnimationFrame(loop);
  }

  // ---------- main update ----------
  function update() {
    model = buildContact(state);
    verdict = classify(model);

    for (const [v, b] of choiceButtons.material) b.setAttribute('aria-pressed', String(v === state.material));
    for (const [v, b] of choiceButtons.type) b.setAttribute('aria-pressed', String(v === state.type));
    for (const [v, b] of choiceButtons.pinning) b.setAttribute('aria-pressed', String(v === state.pinning));
    for (const [v, b] of choiceButtons.mode) b.setAttribute('aria-pressed', String(v === mode));

    const metal = nearestMetal(state.phiM);
    const display = {
      logN: [`${sci(model.N)} cm⁻³`, '10¹⁵', '2 × 10²⁰'],
      phiM: [`${state.phiM.toFixed(2)} eV${metal ? ` (${metal})` : ''}`, '3.80 eV', '5.70 eV'],
      bias: [`${state.bias >= 0 ? (state.bias > 0 ? '+' : '') : '−'}${Math.abs(state.bias).toFixed(2)} V`, '−1.00 V', '+0.50 V'],
    };
    for (const { id } of SLIDERS) {
      $(id).value = state[id];
      $(id).setAttribute('aria-valuetext', display[id][0]);
      $(`${id}-value`).textContent = display[id][0];
      $(`${id}-min`).textContent = display[id][1];
      $(`${id}-max`).textContent = display[id][2];
    }

    // Metrics
    const [xdVal, xdUnit] = lengthText(model.xd * 1e7);
    const metrics = [
      ['Barrier from the metal qφ_B', model.phiB.toFixed(3), 'eV', barrierNote()],
      ['Depletion width x_d', model.depleted ? xdVal : '0', model.depleted ? xdUnit : 'nm',
        model.depleted ? `Peak field ${fieldText(model.peakField)}; bending ${model.band.toFixed(3)} eV` : 'Accumulation: the bands bend toward the metal'],
      ['Contact behavior', VERDICT_SHORT[verdict.verdict], '',
        `Zero-bias ρ_c = ${sci(verdict.rhoC)} Ω·cm²; ${MECHANISM_LABEL[verdict.mechanism].toLowerCase()}`],
    ];
    $('metrics').innerHTML = metrics.map(([label, value, unit, note]) => `
      <div class="metric">
        <div class="metric-label">${esc(label)}</div>
        <div class="metric-value">${esc(value)} <span>${esc(unit)}</span></div>
        <div class="metric-note">${esc(note)}</div>
      </div>`).join('');

    // Plot
    const plot = $('plot');
    const oddsBox = $('odds');
    if (mode === 'bands' || mode === 'vacuum') {
      const { svg, geometry } = drawBands(model, mode === 'vacuum');
      plot.innerHTML = svg;
      $('plot-title').textContent = mode === 'bands' ? `Band diagram with moving ${carrier()}s` : 'Band diagram with the vacuum level';
      if (mode === 'bands') {
        resetAnimation(model, geometry);
        const o = model.crossingOdds();
        const edgeItem = `<span><span class="swatch" style="background:${C.fermi}"></span>Bulk ${esc(edgeFermiLabel(model))}${model.degenerate ? ' (degenerate: E_F is near or inside the band)' : ''}</span>`;
        oddsBox.innerHTML = edgeItem + (model.depleted ? `
          <span><span class="swatch" style="background:${C.teal}"></span>Over the barrier: ${esc(odds(o.pOver))} per approach</span>
          <span><span class="swatch" style="background:${C.violet}"></span>Tunnel through (lecture Θ): ${esc(odds(model.theta))} per approach</span>
          <span id="odds-tally" class="tally"></span>
          <span class="tally">Violet fill: Θ (darker = likelier). Dashed violet line: the triangular barrier Θ assumes (lecture p.14). The animation shows tunneling at Θ^⅓ so rare events are visible; the odds listed here are real.</span>` : `
          <span><span class="swatch" style="background:${C.teal}"></span>No barrier: every ${carrier()} that reaches the interface crosses</span>
          <span id="odds-tally" class="tally"></span>`);
        renderTally();
        startLoop();
      } else {
        oddsBox.innerHTML = `<span><span class="swatch" style="background:${C.fermi}"></span>Bulk ${esc(edgeFermiLabel(model))}; Φ_S = χ + (E_C − E_F) = ${model.phiS.toFixed(3)} eV</span>`;
      }
      $('motion').hidden = mode !== 'bands';
      if (mode === 'bands') renderCurrentMeter(); else $('current-meter').hidden = true;
      view = { kind: 'bands', geometry };
    } else if (mode === 'iv') {
      const d = ivData();
      const log = (pts) => pts.map(([V, J]) => [V, Math.log10(Math.abs(J))]);
      const jNow = model.currentAt(state.bias);
      plot.innerHTML = drawLogPlot({
        xLabel: 'Applied bias V (V), positive = forward', yLabel: '|J| (A/cm²), log scale',
        xMin: -1, xMax: 0.5,
        xTickFn: (narrow) => (narrow ? [-1, -0.5, 0, 0.5] : [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5]).map((v) => [v, v.toFixed(2)]),
        series: [
          { name: 'Thermionic + tunneling', data: log(d.total), color: C.teal },
          { name: 'Thermionic only', data: log(d.te), color: C.violet, dashed: true },
        ],
        marker: [state.bias, Math.log10(Math.abs(jNow))],
        yClamp: [-14, 9],
      });
      $('plot-title').textContent = 'Current density vs. bias';
      $('current-meter').hidden = true;
      oddsBox.innerHTML = `<span>At V = ${display.bias[0]}: J = ${esc(sci(jNow, 2))} A/cm²</span>
        <span class="tally">Forward/reverse ratio at ±0.2 V: ${esc(verdict.ratio >= 1e4 ? sci(verdict.ratio, 1) : verdict.ratio.toFixed(1))}</span>`;
      $('motion').hidden = true;
      view = { kind: 'iv', data: d };
    } else {
      const rows = rhoData();
      const fills = { none: '#eef1f8', TE: '#f3eefa', TFE: '#fbf3e6', FE: '#e8f3f1' };
      const labels = { none: 'No barrier', TE: 'Thermionic', TFE: 'Mixed', FE: 'Tunneling' };
      const bands = [];
      for (const r of rows) {
        const last = bands[bands.length - 1];
        if (last && last.mech === r.mech) last.x1 = r.logN + 0.05;
        else bands.push({ mech: r.mech, x0: r.logN - 0.05, x1: r.logN + 0.05 });
      }
      plot.innerHTML = drawLogPlot({
        xLabel: 'Doping N (cm⁻³)', yLabel: 'Specific contact resistivity ρ_c (Ω·cm²), log scale',
        xMin: 15, xMax: 20.3,
        xTickFn: () => [15, 16, 17, 18, 19, 20].map((v) => [v, `10${sup(v)}`]),
        series: [
          { name: 'Total', data: rows.map((r) => [r.logN, Math.log10(r.rho)]), color: C.teal },
          { name: 'Thermionic only', data: rows.map((r) => [r.logN, Math.log10(r.rhoTE)]), color: C.violet, dashed: true },
          { name: 'Tunneling only', data: rows.map((r) => [r.logN, Math.log10(r.rhoFE)]), color: C.ink, dashed: true },
        ],
        marker: [state.logN, Math.log10(verdict.rhoC)],
        bands: bands.map((b) => ({ ...b, fill: fills[b.mech], label: labels[b.mech] })),
        yClamp: [-10, 8],
      });
      $('plot-title').textContent = 'Contact resistivity vs. doping';
      $('current-meter').hidden = true;
      oddsBox.innerHTML = `<span>At N = ${esc(sci(model.N))} cm⁻³: ρ_c = ${esc(sci(verdict.rhoC))} Ω·cm²</span>
        <span class="tally">Dominant path: ${esc(MECHANISM_LABEL[verdict.mechanism].toLowerCase())}</span>`;
      $('motion').hidden = true;
      view = { kind: 'rho', rows };
    }

    $('plot-note').textContent = plotNote();
    const sign = state.bias > 0 ? '+' : state.bias < 0 ? '−' : '';
    $('state-summary').textContent = `${state.type}-${state.material}, N = ${sci(model.N)} cm⁻³, Φ_M = ${state.phiM.toFixed(2)} eV, ${state.pinning ? 'pinned' : 'ideal'}, V = ${sign}${Math.abs(state.bias).toFixed(2)} V, 300 K`;

    clearTimeout(update.timer);
    update.timer = setTimeout(() => {
      $('live-summary').textContent = metrics.map(([l, v, u]) => `${l}: ${v} ${u}`.trim()).join('. ');
    }, 300);
  }

  // Current readout for the Bands view: net J at the present bias, split into
  // the over-the-barrier (thermionic) and through-the-barrier (tunneling) paths.
  // At V = 0 the net current is zero, so show the equilibrium flow each way (J₀).
  function renderCurrentMeter() {
    const meter = $('current-meter');
    const LOG_MIN = -12, LOG_MAX = 8;
    const width = (j) => {
      const a = Math.abs(j);
      if (!(a > 0)) return 0;
      return Math.max(0, Math.min(100, ((Math.log10(a) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 100));
    };
    const fmt = (j) => {
      const a = Math.abs(j);
      if (!(a > 0)) return '0 A/cm²';
      if (a < 1e-30) return '< 10⁻³⁰ A/cm²';
      return `${sci(a, 1)} A/cm²`;
    };
    const V = state.bias;
    const equilibrium = Math.abs(V) < 1e-9;
    let over, through, total, totalText, direction;
    if (equilibrium) {
      over = model.j0TE;
      through = model.hasBarrier ? model.j0FE : 0;
      total = 0;
      totalText = `0 <span>A/cm²</span>`;
      direction = `Equilibrium: equal flow both ways. Each direction carries ${fmt(over + through)}.`;
    } else {
      over = model.hasBarrier ? model.thermionicLecture(V) : model.currentAt(V);
      through = model.hasBarrier && Number.isFinite(model.rhoFE) ? V / model.rhoFE : 0;
      total = over + through;
      totalText = `${esc(sci(Math.abs(total), 2))} <span>A/cm²</span>`;
      const who = carrier() + 's';
      direction = V > 0
        ? `Forward: ${who} flow semiconductor → metal`
        : `Reverse: ${who} flow metal → semiconductor`;
    }
    const caption = equilibrium ? 'Flow each way, by path' : 'Net current, by path';
    meter.innerHTML = `
      <div class="current-total">
        <div class="label">Current density at V = ${esc(V > 0 ? '+' : V < 0 ? '−' : '')}${Math.abs(V).toFixed(2)} V</div>
        <div class="value">${totalText}</div>
        <div class="direction">${esc(direction)}</div>
      </div>
      <div class="current-bars">
        <div class="current-caption">${caption}</div>
        <div class="current-row"><span><span class="swatch" style="background:${C.teal}"></span>Over</span>
          <span class="track"><span class="fill" style="display:block;width:${width(over).toFixed(1)}%;background:${C.teal}"></span></span>
          <span class="num">${esc(fmt(over))}</span></div>
        <div class="current-row"><span><span class="swatch" style="background:${C.violet}"></span>Through</span>
          <span class="track"><span class="fill" style="display:block;width:${width(through).toFixed(1)}%;background:${C.violet}"></span></span>
          <span class="num">${esc(fmt(through))}</span></div>
        <div class="current-scale"><span></span><span class="ticks"><span>10⁻¹²</span><span>10⁻⁴</span><span>10⁴</span><span>10⁸</span></span><span>log scale</span></div>
      </div>`;
    meter.hidden = false;
  }

  function barrierNote() {
    const ideal = state.type === 'n' ? model.phiBnIdeal : model.mat.EG - model.phiBnIdeal;
    const pinned = state.type === 'n' ? model.phiBnPinned : model.mat.EG - model.phiBnPinned;
    const idealText = ideal <= 0 ? 'none' : ideal >= model.mat.EG ? `${ideal.toFixed(2)} eV (> E_G)` : `${ideal.toFixed(2)} eV`;
    return `Ideal theory: ${idealText}; fully pinned: ${pinned.toFixed(2)} eV`;
  }

  function plotNote() {
    const who = `${carrier()}s`;
    if (mode === 'vacuum') {
      return Math.abs(model.interfaceDipole) > 0.015
        ? `With pinning, the vacuum level steps at the interface (the violet interface dipole). Interface states at E_CNL hold the barrier at ${model.phiBnPinned.toFixed(2)} eV for electrons, whatever the metal. For an ideal contact, E₀ is continuous and qφ_Bn = Φ_M − χ.`
        : 'E₀ is continuous across the interface, so the barrier follows the ideal rule qφ_Bn = Φ_M − χ. Switch to Pinned to see the interface dipole appear.';
    }
    if (mode === 'iv') {
      return verdict.verdict === 'Ohmic'
        ? 'The curve is nearly symmetric: current flows about equally in both directions, so the contact behaves like a small resistor. That is what an ohmic contact means.'
        : 'Forward bias lowers the barrier for semiconductor carriers, so |J| rises about one decade per 60 mV. Reverse bias leaves only the fixed metal-side barrier qφ_B, so the current saturates. The dashed curve is thermionic emission alone, J = A*T²e^(−qφ_B/kT)(e^(qV/kT) − 1); the solid curve adds the tunneling path as a resistance in parallel.';
    }
    if (mode === 'rho') {
      return 'Thermionic emission alone (violet dashed) cannot be fixed by doping, because qφ_B does not depend on N. Tunneling (black dashed) follows ρ_c ∝ 1/Θ, which falls steeply as heavy doping raises ℰ_max and thins the barrier. That is how real ohmic contacts are made.';
    }
    if (!model.depleted) {
      return `There is no barrier for majority ${who}: the bands bend toward the metal, so ${who} flow freely in both directions. This is an ohmic contact without heavy doping, like p-Ge with its Fermi level pinned near E_V.`;
    }
    if (verdict.mechanism === 'FE') {
      return `Heavy doping squeezes the depletion region to a few nanometers. The barrier is still tall, but it is thin, so ${who} near the Fermi level tunnel straight through (violet). Even a small chance per approach gives a large current, because a degenerate semiconductor sends enormous numbers of ${who} at the interface every second. Current flows both ways, so the contact is ohmic.`;
    }
    if (verdict.mechanism === 'TFE') {
      return `At this doping, going over the barrier and tunneling through it carry comparable current. Raise N further and tunneling takes over.`;
    }
    return `Semiconductor ${who} must climb q(φ_bi − V) to reach the metal, and only the hot tail of their energy distribution makes it, so almost every ${carrier()} turns back (gray). Forward bias lowers this barrier and lets more over (teal). The barrier seen from the metal, qφ_B, does not change with bias, so reverse current stays small.`;
  }

  // ---------- CSV ----------
  function downloadCsv() {
    let headers, rows;
    if (view.kind === 'bands') {
      const g = view.geometry;
      headers = ['x_nm', 'Ec_eV', 'Ev_eV', 'E0_eV'];
      rows = [];
      for (let i = 0; i <= 200; i++) {
        const nm = (g.xMax * i) / 200;
        rows.push([nm, g.ec(nm), g.ev(nm), g.ec(nm) + model.mat.chi]);
      }
    } else if (view.kind === 'iv') {
      headers = ['V_volts', 'J_thermionic_plus_tunneling_A_per_cm2', 'J_thermionic_A_per_cm2'];
      rows = view.data.total.map(([V, J], i) => [V, J, view.data.te[i][1]]);
    } else {
      headers = ['N_cm3', 'rho_c_total_ohm_cm2', 'rho_c_thermionic_ohm_cm2', 'rho_c_tunneling_ohm_cm2', 'dominant_path'];
      rows = view.rows.map((r) => [10 ** r.logN, r.rho, r.rhoTE, r.rhoFE, r.mech]);
    }
    const meta = [
      ['# EE216 demo', 'schottky-ohmic'],
      ['# material', state.material], ['# type', state.type], ['# N_cm3', model.N],
      ['# phiM_eV', state.phiM], ['# pinning', state.pinning], ['# bias_V', state.bias],
      ['# phiB_eV', model.phiB], ['# T_K', 300],
    ];
    const csv = [...meta, headers, ...rows].map((r) => r.join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `ee216-schottky-ohmic-${view.kind}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ---------- start ----------
  if (window.parent !== window && new URLSearchParams(location.search).has('embed')) {
    document.documentElement.classList.add('embedded');
  }
  buildControls();
  buildDescription();
  update();
  if ('ResizeObserver' in window) {
    let w = $('plot').clientWidth;
    new ResizeObserver(() => {
      const nw = $('plot').clientWidth;
      if (!nw || nw === w) return;
      w = nw;
      schedule();
    }).observe($('plot'));
  }
})();
