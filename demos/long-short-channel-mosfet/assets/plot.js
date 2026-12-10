// Small SVG line plotter: linear or log y, optional piecewise x mapping, hover readout.

const SVG_NS = 'http://www.w3.org/2000/svg';
const PLOT_W = 760;
const PLOT_H = 420;
const PAD = { left: 78, right: 22, top: 18, bottom: 58 };

function svgEl(tag, attrs = {}, text) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text !== undefined) setRichSvg(el, String(text));
  return el;
}

// "V_{G}" and "cm^{-2}" become SVG tspans with sub/superscript shifts.
function setRichSvg(el, text) {
  const parts = text.split(/([_^]\{[^}]*\})/);
  for (const part of parts) {
    if (!part) continue;
    const m = part.match(/^([_^])\{([^}]*)\}$/);
    if (m) {
      const t = document.createElementNS(SVG_NS, 'tspan');
      t.setAttribute('baseline-shift', m[1] === '_' ? 'sub' : 'super');
      t.setAttribute('font-size', '72%');
      t.textContent = m[2];
      el.append(t);
    } else {
      el.append(document.createTextNode(part));
    }
  }
}

function plainText(text) {
  return String(text).replace(/[_^]\{([^}]*)\}/g, '$1');
}

function niceStep(span, target = 6) {
  const raw = span / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10;
  return step * mag;
}

function linearTicks(min, max, target) {
  const step = niceStep(max - min, target);
  const ticks = [];
  for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-9; v += step) {
    const clean = Math.abs(v) < step * 1e-9 ? 0 : v;
    ticks.push({ v: clean, label: formatTick(clean, step) });
  }
  return ticks;
}

function formatTick(v, step) {
  const digits = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  return v.toFixed(Math.min(digits, 4)).replace('-', '−');
}

const SUPERSCRIPT = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
function powerLabel(exp) {
  return '10' + String(exp).split('').map(c => SUPERSCRIPT[c]).join('');
}

function logTicks(min, max) {
  const ticks = [];
  const lo = Math.ceil(Math.log10(min) - 1e-9);
  const hi = Math.floor(Math.log10(max) + 1e-9);
  const every = Math.max(1, Math.ceil((hi - lo) / 8));
  for (let e = lo; e <= hi; e += every) ticks.push({ v: 10 ** e, label: powerLabel(e) });
  return ticks;
}

function drawPlot(container, spec) {
  container.innerHTML = '';
  const svg = svgEl('svg', {
    viewBox: `0 0 ${PLOT_W} ${PLOT_H}`,
    role: 'img',
    'aria-label': spec.title || 'plot',
  });
  const x0 = PAD.left;
  const x1 = PLOT_W - PAD.right;
  const y0 = PLOT_H - PAD.bottom;
  const y1 = PAD.top;
  const xFrac = spec.xMap || (x => (x - spec.xMin) / (spec.xMax - spec.xMin));
  const px = x => x0 + (x1 - x0) * xFrac(x);
  const yFrac = spec.yLog
    ? y => (Math.log10(y) - Math.log10(spec.yMin)) / (Math.log10(spec.yMax) - Math.log10(spec.yMin))
    : y => (y - spec.yMin) / (spec.yMax - spec.yMin);
  const py = y => y0 - (y0 - y1) * yFrac(y);

  const clipId = 'clip' + Math.random().toString(36).slice(2);
  const defs = svgEl('defs');
  const clip = svgEl('clipPath', { id: clipId });
  clip.append(svgEl('rect', { x: x0, y: y1, width: x1 - x0, height: y0 - y1 }));
  defs.append(clip);
  svg.append(defs);

  const bandLabels = [];
  for (const band of spec.bands || []) {
    const a = Math.max(x0, px(band.x0));
    const b = Math.min(x1, px(band.x1));
    if (b <= a) continue;
    svg.append(svgEl('rect', { x: a, y: y1, width: b - a, height: y0 - y1, fill: band.fill }));
    if (band.label) bandLabels.push([(a + b) / 2, band.label]);
  }

  const xTicks = spec.xTicks || linearTicks(spec.xMin, spec.xMax, 8);
  const yTicks = spec.yLog ? logTicks(spec.yMin, spec.yMax) : linearTicks(spec.yMin, spec.yMax, 6);
  for (const t of yTicks) {
    const y = py(t.v);
    if (y < y1 - 0.5 || y > y0 + 0.5) continue;
    svg.append(svgEl('line', { x1: x0, x2: x1, y1: y, y2: y, class: 'grid' }));
    svg.append(svgEl('text', { x: x0 - 8, y: y + 4, class: 'tick', 'text-anchor': 'end' }, t.label));
  }
  for (const t of xTicks) {
    const x = px(t.v);
    if (x < x0 - 0.5 || x > x1 + 0.5) continue;
    svg.append(svgEl('line', { x1: x, x2: x, y1: y0, y2: y1, class: 'grid' }));
    svg.append(svgEl('text', { x, y: y0 + 18, class: 'tick', 'text-anchor': 'middle' }, t.label));
  }
  svg.append(svgEl('rect', { x: x0, y: y1, width: x1 - x0, height: y0 - y1, class: 'frame' }));
  for (const [x, label] of bandLabels) {
    svg.append(svgEl('text', { x, y: y1 + 15, class: 'band-label', 'text-anchor': 'middle' }, label));
  }
  svg.append(svgEl('text', { x: (x0 + x1) / 2, y: PLOT_H - 14, class: 'axis-label', 'text-anchor': 'middle' }, spec.xLabel));
  svg.append(svgEl('text', {
    x: 18, y: (y0 + y1) / 2, class: 'axis-label', 'text-anchor': 'middle',
    transform: `rotate(-90 18 ${(y0 + y1) / 2})`,
  }, spec.yLabel));

  const layer = svgEl('g', { 'clip-path': `url(#${clipId})` });
  for (const v of spec.vlines || []) {
    const x = px(v.x);
    layer.append(svgEl('line', { x1: x, x2: x, y1: y0, y2: y1, stroke: v.color || '#8796a3', 'stroke-dasharray': v.dash || '4 4', 'stroke-width': 1.2 }));
    if (v.label) layer.append(svgEl('text', { x: v.left ? x - 4 : x + 4, y: v.bottom ? y0 - 66 : y1 + (v.labelY || 30), class: 'line-label', fill: v.color || '#526777', 'text-anchor': v.left ? 'end' : 'start', stroke: '#fff', 'stroke-width': 3, 'paint-order': 'stroke' }, v.label));
  }
  for (const h of spec.hlines || []) {
    const y = py(h.y);
    layer.append(svgEl('line', { x1: x0, x2: x1, y1: y, y2: y, stroke: h.color || '#8796a3', 'stroke-dasharray': h.dash || '4 4', 'stroke-width': 1.2 }));
    if (h.label) layer.append(svgEl('text', { x: h.labelLeft ? x0 + 6 : x1 - 6, y: h.below && y + 15 < y0 - 3 ? y + 15 : y - 5, class: 'line-label', fill: h.color || '#526777', 'text-anchor': h.labelLeft ? 'start' : 'end' }, h.label));
  }
  for (const s of spec.series) {
    const pts = s.data.filter(p => Number.isFinite(p.y) && (!spec.yLog || p.y > 0));
    if (pts.length < 2) continue;
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${px(p.x).toFixed(2)},${py(p.y).toFixed(2)}`).join('');
    layer.append(svgEl('path', {
      d, fill: 'none', stroke: s.color, 'stroke-width': s.width || 2.4,
      'stroke-dasharray': s.dash || '', 'stroke-linejoin': 'round',
    }));
    if (s.endLabel) {
      const last = pts[s.endLabelIndex ?? pts.length - 1];
      layer.append(svgEl('text', { x: px(last.x) + (s.endLabelDx ?? -6), y: py(last.y) - 6, class: 'line-label', fill: s.color, 'text-anchor': s.endLabelAnchor || 'end' }, s.endLabel));
    }
  }
  for (const m of spec.markers || []) {
    if (!Number.isFinite(m.y) || (spec.yLog && m.y <= 0)) continue;
    layer.append(svgEl('circle', { cx: px(m.x), cy: py(m.y), r: m.r || 5.5, fill: m.color, stroke: '#fff', 'stroke-width': m.r ? 0.8 : 2 }));
  }
  svg.append(layer);

  if (spec.legend !== false) {
    const named = spec.series.filter(s => s.name && !s.hideLegend);
    const opt = spec.legend || {};
    const pos = opt.pos || 'bl';
    const column = !!opt.column;
    const widths = named.map(s => 40 + plainText(s.legendName || s.name).length * 6.6);
    const boxW = column ? Math.max(...widths) + 6 : widths.reduce((a, b) => a + b, 0) + 6;
    const boxH = column ? named.length * 20 + 6 : 22;
    let bx = pos.includes('r') ? x1 - 8 - boxW : x0 + 8;
    let by;
    if (pos[0] === 't') by = y1 + 26;
    else if (pos[0] === 'm') by = (y0 + y1) / 2 - boxH / 2;
    else by = y0 - 8 - boxH;
    if (named.length) {
      svg.append(svgEl('rect', { x: bx, y: by, width: boxW, height: boxH, rx: 4, class: 'legend-bg' }));
      const legend = svgEl('g', { class: 'legend' });
      named.forEach((s, i) => {
        const lx = column ? bx + 8 : bx + 8 + widths.slice(0, i).reduce((a, b) => a + b, 0);
        const ly = column ? by + 13 + i * 20 : by + 11;
        legend.append(svgEl('line', { x1: lx, x2: lx + 22, y1: ly, y2: ly, stroke: s.color, 'stroke-width': 2.6, 'stroke-dasharray': s.dash || '' }));
        legend.append(svgEl('text', { x: lx + 28, y: ly + 4, class: 'legend-text' }, s.legendName || s.name));
      });
      svg.append(legend);
    }
  }

  // Hover readout
  const cursor = svgEl('line', { x1: 0, x2: 0, y1: y0, y2: y1, class: 'cursor', visibility: 'hidden' });
  const tip = svgEl('g', { visibility: 'hidden' });
  const tipBg = svgEl('rect', { rx: 5, class: 'tip-bg' });
  const tipText = svgEl('text', { class: 'tip-text' });
  tip.append(tipBg, tipText);
  svg.append(cursor, tip);
  const overlay = svgEl('rect', { x: x0, y: y1, width: x1 - x0, height: y0 - y1, fill: 'transparent' });
  svg.append(overlay);
  overlay.addEventListener('mousemove', event => {
    const rect = svg.getBoundingClientRect();
    const mx = (event.clientX - rect.left) * PLOT_W / rect.width;
    const lines = [];
    let xLabelValue = null;
    for (const s of spec.series) {
      if (s.hideHover) continue;
      let best = null;
      for (const p of s.data) {
        const dist = Math.abs(px(p.x) - mx);
        if (!best || dist < best.dist) best = { p, dist };
      }
      if (!best || best.dist > 25 || !Number.isFinite(best.p.y)) continue;
      if (xLabelValue === null) xLabelValue = best.p.x;
      lines.push(`${s.name || 'value'}: ${spec.formatY ? spec.formatY(best.p.y) : best.p.y.toPrecision(4)}`);
    }
    if (!lines.length) { cursor.setAttribute('visibility', 'hidden'); tip.setAttribute('visibility', 'hidden'); return; }
    lines.unshift(`${spec.hoverXName || 'x'} = ${spec.formatX ? spec.formatX(xLabelValue) : xLabelValue.toPrecision(4)}`);
    cursor.setAttribute('x1', mx); cursor.setAttribute('x2', mx);
    cursor.setAttribute('visibility', 'visible');
    tipText.innerHTML = '';
    lines.forEach((line, i) => tipText.append(svgEl('tspan', { x: 0, dy: i ? 16 : 0 }, line)));
    const width = Math.max(...lines.map(l => plainText(l).length)) * 6.8 + 16;
    const height = lines.length * 16 + 10;
    const tx = mx + width + 14 > x1 ? mx - width - 10 : mx + 10;
    tipBg.setAttribute('x', -8); tipBg.setAttribute('y', -16);
    tipBg.setAttribute('width', width); tipBg.setAttribute('height', height);
    tip.setAttribute('transform', `translate(${tx + 8}, ${y1 + 28})`);
    tip.setAttribute('visibility', 'visible');
  });
  overlay.addEventListener('mouseleave', () => {
    cursor.setAttribute('visibility', 'hidden');
    tip.setAttribute('visibility', 'hidden');
  });
  container.append(svg);
}
