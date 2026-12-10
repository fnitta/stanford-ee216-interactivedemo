// Minimal SVG line plot: linear x, linear or log10 y, markers, click-to-probe.
'use strict';

const PLOT_W = 760;
const BASE_H = 430;
const PAD0 = { l: 74, r: 22, t: 18, b: 56 };

function niceStep(span, target = 8) {
  const raw = span / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10;
  return step * mag;
}

function fmtTick(v, step) {
  const digits = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  const t = v.toFixed(Math.min(digits, 4));
  return t === '-0' || /^-0\.0*$/.test(t) ? t.replace('-', '') : t.replace('-', '−');
}

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const supText = (n) => String(n).split('').map((c) => SUP[c] ?? c).join('');

function esc(t) {
  return String(t).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

/**
 * opts: { xMin, xMax, yMin, yMax, yLog, xLabel, yLabel, series:[{name,data:[{x,y}],color,dash,width,legend}],
 *         vlines:[{x,label,color}], hlines:[{y,label,color}], dots:[{x,y,color}], probeX, title, description }
 * onClickX(x): optional; called with data-x when the user clicks or drags on the plot.
 */
function drawPlot(container, opts, onClickX) {
  const { xMin, xMax, yLog } = opts;
  // Legend sits above the plotting area in wrapped rows, so it never hides data.
  const legend = opts.series.filter((s) => s.legend !== false && s.name);
  const innerW = PLOT_W - PAD0.l - PAD0.r;
  const legendItems = [];
  let rowX = 0;
  let rows = legend.length ? 1 : 0;
  for (const s of legend) {
    const w = s.name.length * 6.4 + 42;
    if (rowX > 0 && rowX + w > innerW) { rows += 1; rowX = 0; }
    legendItems.push({ s, x: PAD0.l + rowX, row: rows - 1 });
    rowX += w;
  }
  const legendH = rows * 19;
  const PLOT_H = BASE_H + legendH;
  const PAD = { ...PAD0, t: PAD0.t + legendH };
  const yMin = yLog ? Math.log10(opts.yMin) : opts.yMin;
  const yMax = yLog ? Math.log10(opts.yMax) : opts.yMax;
  const iw = innerW;
  const ih = PLOT_H - PAD.t - PAD.b;
  const X = (x) => PAD.l + ((x - xMin) / (xMax - xMin)) * iw;
  const Y = (y) => {
    const v = yLog ? Math.log10(Math.max(y, 1e-300)) : y;
    return PAD.t + (1 - (v - yMin) / (yMax - yMin)) * ih;
  };

  const parts = [];
  parts.push(`<title>${esc(opts.title ?? '')}</title><desc>${esc(opts.description ?? '')}</desc>`);
  parts.push(`<defs><clipPath id="plot-clip"><rect x="${PAD.l}" y="${PAD.t}" width="${iw}" height="${ih}"/></clipPath></defs>`);
  parts.push(`<rect x="${PAD.l}" y="${PAD.t}" width="${iw}" height="${ih}" fill="#fff" stroke="#c9d5db"/>`);

  // x ticks
  const xs = niceStep(xMax - xMin);
  for (let v = Math.ceil(xMin / xs - 1e-9) * xs; v <= xMax + 1e-9; v += xs) {
    const px = X(v);
    parts.push(`<line x1="${px}" x2="${px}" y1="${PAD.t}" y2="${PAD.t + ih}" stroke="#eef2f4"/>`);
    parts.push(`<text x="${px}" y="${PAD.t + ih + 18}" text-anchor="middle" class="tick">${fmtTick(v, xs)}</text>`);
  }
  // y ticks
  if (yLog) {
    for (let e = Math.ceil(yMin); e <= yMax; e += 1) {
      const py = Y(10 ** e);
      parts.push(`<line x1="${PAD.l}" x2="${PAD.l + iw}" y1="${py}" y2="${py}" stroke="#eef2f4"/>`);
      parts.push(`<text x="${PAD.l - 8}" y="${py + 4}" text-anchor="end" class="tick">10${supText(e)}</text>`);
    }
  } else {
    const ys = niceStep(yMax - yMin, 6);
    for (let v = Math.ceil(yMin / ys - 1e-9) * ys; v <= yMax + 1e-9; v += ys) {
      const py = Y(v);
      parts.push(`<line x1="${PAD.l}" x2="${PAD.l + iw}" y1="${py}" y2="${py}" stroke="#eef2f4"/>`);
      parts.push(`<text x="${PAD.l - 8}" y="${py + 4}" text-anchor="end" class="tick">${fmtTick(v, ys)}</text>`);
    }
  }
  parts.push(`<text x="${PAD.l + iw / 2}" y="${PLOT_H - 12}" text-anchor="middle" class="axis-label">${esc(opts.xLabel)}</text>`);
  parts.push(`<text transform="translate(18 ${PAD.t + ih / 2}) rotate(-90)" text-anchor="middle" class="axis-label">${esc(opts.yLabel)}</text>`);

  const clip = [];
  for (const h of opts.hlines ?? []) {
    const py = Y(h.y);
    if (py < PAD.t || py > PAD.t + ih) continue;
    clip.push(`<line x1="${PAD.l}" x2="${PAD.l + iw}" y1="${py}" y2="${py}" stroke="${h.color ?? '#8a9aa5'}" stroke-dasharray="3 4"/>`);
    if (h.label) clip.push(`<text x="${PAD.l + iw - 6}" y="${py - 5}" text-anchor="end" class="marker-label" fill="${h.color ?? '#526777'}">${esc(h.label)}</text>`);
  }
  (opts.vlines ?? []).forEach((v, i) => {
    const px = X(v.x);
    if (px < PAD.l || px > PAD.l + iw) return;
    clip.push(`<line x1="${px}" x2="${px}" y1="${PAD.t}" y2="${PAD.t + ih}" stroke="${v.color ?? '#8a9aa5'}" stroke-dasharray="2 4"/>`);
    if (v.label) clip.push(`<text x="${px + 5}" y="${PAD.t + 15 + 15 * i}" class="marker-label" fill="${v.color ?? '#526777'}">${esc(v.label)}</text>`);
  });

  for (const s of opts.series) {
    const pts = s.data.filter((p) => Number.isFinite(p.y) && (!yLog || p.y > 0));
    if (pts.length < 2) continue;
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
    clip.push(`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width ?? 2.4}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''} stroke-linejoin="round" stroke-linecap="round"/>`);
  }

  if (opts.probeX !== undefined) {
    const px = X(opts.probeX);
    clip.push(`<line x1="${px}" x2="${px}" y1="${PAD.t}" y2="${PAD.t + ih}" stroke="#142d3c" stroke-width="1.2" opacity=".55"/>`);
  }
  for (const dot of opts.dots ?? []) {
    if (!Number.isFinite(dot.y) || (yLog && dot.y <= 0)) continue;
    clip.push(`<circle cx="${X(dot.x)}" cy="${Y(dot.y)}" r="5" fill="${dot.color}" stroke="#fff" stroke-width="1.5"/>`);
  }
  parts.push(`<g clip-path="url(#plot-clip)">${clip.join('')}</g>`);

  // legend (above plot area)
  for (const { s, x, row } of legendItems) {
    const ly = 14 + row * 19;
    parts.push(`<line x1="${x}" x2="${x + 24}" y1="${ly}" y2="${ly}" stroke="${s.color}" stroke-width="2.6" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''}/>`);
    parts.push(`<text x="${x + 30}" y="${ly + 4}" class="legend">${esc(s.name)}</text>`);
  }

  container.innerHTML = `<svg viewBox="0 0 ${PLOT_W} ${PLOT_H}" role="img" class="${onClickX ? 'clickable' : ''}">
    <style>
      .tick{font:12px Inter,system-ui,sans-serif;fill:#526777}
      .axis-label{font:600 13px Inter,system-ui,sans-serif;fill:#142d3c}
      .legend{font:12px Inter,system-ui,sans-serif;fill:#142d3c}
      .marker-label{font:600 11.5px Inter,system-ui,sans-serif}
    </style>${parts.join('')}</svg>`;

  // The container is persistent, so listeners are attached once and read the latest mapping.
  container.plotMap = { xMin, xMax, iw, onClickX };
  if (!container.plotListeners) {
    container.plotListeners = true;
    let dragging = false;
    const toX = (evt) => {
      const m = container.plotMap;
      const rect = container.getBoundingClientRect();
      const sx = ((evt.clientX - rect.left) / rect.width) * PLOT_W;
      const x = m.xMin + ((sx - PAD0.l) / m.iw) * (m.xMax - m.xMin);
      return Math.min(m.xMax, Math.max(m.xMin, x));
    };
    container.addEventListener('pointerdown', (e) => {
      if (!container.plotMap.onClickX) return;
      dragging = true;
      container.setPointerCapture(e.pointerId);
      container.plotMap.onClickX(toX(e));
    });
    container.addEventListener('pointermove', (e) => {
      if (dragging && container.plotMap.onClickX) container.plotMap.onClickX(toX(e));
    });
    const stop = () => { dragging = false; };
    container.addEventListener('pointerup', stop);
    container.addEventListener('pointercancel', stop);
  }
}
