// The local demo configuration supplies model-specific controls, plots and CSV rows.
const element = (id) => document.getElementById(id);
const colors = {
  teal: '#006c67',
  violet: '#6a4dad',
  ink: '#142d3c',
  muted: '#526777',
};
const controls = demoConfig.controls;
const modeButtons = new Map();
let state = { ...demoConfig.defaults };
let plotMode = demoConfig.defaultPlotMode;
let currentView;
let announceTimer;

function scientific(number, digits = 2) {
  if (number === 0) return '0';
  return number.toExponential(digits).replace('e+', ' × 10^').replace('e-', ' × 10^−');
}

function concise(number) {
  const magnitude = Math.abs(number);
  if (magnitude === 0) return '0';
  if (magnitude >= 1e4 || magnitude < .001) return scientific(number, 1);
  return Number(number.toPrecision(4)).toString();
}

function pct(number) {
  return `${number > 10000 || (number > 0 && number < .01) ? scientific(number, 2) : number.toFixed(2)}%`;
}

function escapeText(text) {
  return String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
}

function addButton(container, text, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  button.addEventListener('click', onClick);
  container.append(button);
  return button;
}

function buildControls() {
  const fields = element('control-fields');
  for (const control of controls) {
    const { id, label, min, max, step, hint } = control;
    const wrapper = document.createElement('div');
    wrapper.className = 'control';
    wrapper.innerHTML = `
      <div class="control-head">
        <label for="${id}">${escapeText(label)}</label>
        <span id="${id}-value" class="control-value"></span>
      </div>
      <input id="${id}" type="range" min="${min}" max="${max}" step="${step}"
        ${hint ? `aria-describedby="${id}-hint"` : ''}>
      <div class="range-limits"><span id="${id}-min">${min}</span><span id="${id}-max">${max}</span></div>
      ${hint ? `<p id="${id}-hint" class="control-hint">${escapeText(hint)}</p>` : ''}
    `;
    fields.append(wrapper);
    const input = element(id);
    input.addEventListener('input', () => {
      state[id] = input.valueAsNumber;
      control.onInput?.(state);
      update();
    });
  }

  for (const [name, values] of demoConfig.presets) {
    addButton(element('presets'), name, () => {
      state = { ...values };
      update();
    });
  }

  for (const [name, mode] of demoConfig.plotModes ?? []) {
    const button = addButton(element('plot-modes'), name, () => {
      plotMode = mode;
      update();
    });
    modeButtons.set(mode, button);
  }
}

function buildDescription() {
  const description = element('demo-description');
  for (const { label, text } of demoDescription) {
    const paragraph = document.createElement('p');
    const heading = document.createElement('strong');
    heading.textContent = `${label}. `;
    paragraph.append(heading, text);
    description.append(paragraph);
  }
}

function metricMarkup([label, value, unit, note]) {
  return `
    <div class="metric">
      <div class="metric-label">${escapeText(label)}</div>
      <div class="metric-value">${escapeText(value)} <span>${escapeText(unit)}</span></div>
      ${note ? `<div class="metric-note">${escapeText(note)}</div>` : ''}
    </div>`;
}

function update() {
  currentView = demoConfig.render(state, plotMode);

  for (const { id, max } of controls) {
    const display = currentView.controls[id];
    const input = element(id);
    input.max = display.maxValue ?? max;
    input.value = state[id];
    input.setAttribute('aria-valuetext', display.value);
    element(`${id}-value`).textContent = display.value;
    if (display.min !== undefined) element(`${id}-min`).textContent = display.min;
    if (display.max !== undefined) element(`${id}-max`).textContent = display.max;
  }

  for (const [mode, button] of modeButtons) {
    button.setAttribute('aria-pressed', String(mode === plotMode));
  }
  element('metrics').innerHTML = currentView.metrics.map(metricMarkup).join('');
  element('plot-title').textContent = currentView.plotTitle;
  element('plot-note').textContent = currentView.plotNote;
  element('state-summary').textContent = currentView.summary;
  drawPlot(currentView.plotOptions);

  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => {
    const values = currentView.metrics.map(([label, value, unit]) => `${label}: ${value} ${unit}`.trim());
    element('live-summary').textContent = `${values.join('. ')}. ${currentView.summary}`;
  }, 300);
}

function wrapPlotWords(text, width) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && next.length * 6.8 > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawPlot({
  xMin, xMax, yMin, yMax, xLabel, yLabel, series, bands = [], vertical, dot, title, description,
}) {
  const container = element('plot');
  const width = Math.max(280, Math.min(760, Math.round(container.clientWidth) || 760));
  const height = 350;
  const narrow = width < 480;
  const left = narrow ? 62 : 78;
  const right = narrow ? 16 : 20;
  const bottom = height - 57;
  const graphWidth = width - left - right;
  const legendStart = narrow ? 14 : left;
  const legendWidth = width - legendStart - right;
  const legend = [];
  let legendX = legendStart;
  let legendY = 5;
  let rowHeight = 18;

  for (const item of series) {
    const lines = wrapPlotWords(item.name, legendWidth - 36);
    const itemWidth = Math.min(legendWidth, Math.max(...lines.map((line) => line.length)) * 6.8 + 36);
    if (legendX > legendStart && legendX + itemWidth > width - right) {
      legendX = legendStart;
      legendY += rowHeight + 8;
      rowHeight = 18;
    }
    legend.push({ ...item, lines, x: legendX, y: legendY });
    legendX += itemWidth + 18;
    rowHeight = Math.max(rowHeight, lines.length * 18);
  }

  const axisLines = wrapPlotWords(yLabel, graphWidth);
  const axisY = legendY + rowHeight + 18;
  const top = axisY + (axisLines.length - 1) * 16 + 14;
  const graphHeight = bottom - top;
  const x = (value) => left + (value - xMin) / (xMax - xMin) * graphWidth;
  const y = (value) => top + (yMax - value) / (yMax - yMin) * graphHeight;
  const line = (x1, y1, x2, y2, stroke, extra = '') =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" ${extra}/>`;
  const text = (atX, atY, value, { anchor = 'start', size = 13, color = colors.muted } = {}) =>
    `<text x="${atX}" y="${atY}" text-anchor="${anchor}" font-size="${size}" fill="${color}">${escapeText(value)}</text>`;

  container.style.aspectRatio = `${width} / ${height}`;
  const svg = [
    `<svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="chart-title chart-description">`,
    `<title id="chart-title">${escapeText(title)}</title>`,
    `<desc id="chart-description">${escapeText(description)}</desc>`,
    `<defs><clipPath id="plot-clip"><rect x="${left}" y="${top}" width="${graphWidth}" height="${graphHeight}"/></clipPath></defs>`,
  ];

  for (const band of bands) {
    const start = Math.max(xMin, band.x0);
    const end = Math.min(xMax, band.x1);
    if (end <= start) continue;
    const bandWidth = x(end) - x(start);
    svg.push(`<rect x="${x(start)}" y="${top}" width="${bandWidth}" height="${graphHeight}" fill="${band.fill}"/>`);
    if (bandWidth > 130) svg.push(text((x(start) + x(end)) / 2, top + 18, band.label, { anchor: 'middle' }));
  }

  for (let i = 0; i <= 4; i++) {
    const value = yMin + (yMax - yMin) * i / 4;
    const atY = y(value);
    svg.push(line(left, atY, width - right, atY, '#d9e2e6', 'stroke-dasharray="3 4"'));
    svg.push(text(left - 12, atY + 4, concise(value), { anchor: 'end' }));
  }

  const tickCount = narrow ? 2 : 4;
  for (let i = 0; i <= tickCount; i++) {
    const value = xMin + (xMax - xMin) * i / tickCount;
    const atX = x(value);
    const anchor = i === 0 ? 'start' : i === tickCount ? 'end' : 'middle';
    svg.push(line(atX, bottom, atX, bottom + 5, '#8c9ea7'));
    svg.push(text(atX, bottom + 23, concise(value), { anchor }));
  }

  svg.push(line(left, bottom, width - right, bottom, '#8c9ea7'));
  for (const [i, label] of axisLines.entries()) svg.push(text(left, axisY + i * 16, label));
  svg.push(text(narrow ? width / 2 : left + graphWidth / 2, height - 6, xLabel, { anchor: 'middle', size: 14 }));
  svg.push('<g clip-path="url(#plot-clip)">');

  if (yMin < 0 && yMax > 0) svg.push(line(left, y(0), width - right, y(0), '#8c9ea7'));
  if (vertical !== undefined) svg.push(line(x(vertical), top, x(vertical), bottom, colors.muted, 'stroke-dasharray="2 5"'));
  for (const item of series) {
    const path = item.data.map((point, i) => {
      const plottedY = Math.max(-1e6, Math.min(1e6, y(point.y)));
      return `${i ? 'L' : 'M'}${x(point.x).toFixed(3)},${plottedY.toFixed(3)}`;
    }).join(' ');
    const dash = item.dashed ? 'stroke-dasharray="8 5"' : '';
    svg.push(`<path d="${path}" fill="none" stroke="${item.color}" stroke-width="3" ${dash} stroke-linejoin="round"/>`);
  }
  if (dot) svg.push(`<circle cx="${x(dot.x)}" cy="${y(dot.y)}" r="5" fill="${colors.teal}" stroke="white" stroke-width="2"/>`);
  svg.push('</g>');

  for (const item of legend) {
    const dash = item.dashed ? 'stroke-dasharray="5 3"' : '';
    svg.push(line(item.x, item.y + 8, item.x + 20, item.y + 8, item.color, `stroke-width="3" ${dash}`));
    for (const [i, label] of item.lines.entries()) {
      svg.push(text(item.x + 28, item.y + 12 + i * 18, label, { color: colors.ink }));
    }
  }
  svg.push('</svg>');
  container.innerHTML = svg.join('');
}

function downloadData() {
  const { metadata, headers, rows } = currentView.csv;
  const csvRows = [
    ['# EE216 demo', demoConfig.id],
    ...Object.entries(metadata).map(([key, value]) => [`# ${key}`, value]),
    headers,
    ...rows,
  ];
  const csv = csvRows.map((row) => row.join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `ee216-${demoConfig.id}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

if (window.parent !== window && new URLSearchParams(location.search).has('embed')) {
  document.documentElement.classList.add('embedded');
}
buildControls();
buildDescription();
element('reset').addEventListener('click', () => {
  state = { ...demoConfig.defaults };
  plotMode = demoConfig.defaultPlotMode;
  update();
});
element('csv').addEventListener('click', downloadData);
update();

if ('ResizeObserver' in window) {
  let plotWidth = element('plot').clientWidth;
  let resizeFrame;
  new ResizeObserver(() => {
    const width = element('plot').clientWidth;
    if (!width || width === plotWidth) return;
    plotWidth = width;
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => drawPlot(currentView.plotOptions));
  }).observe(element('plot'));
}
