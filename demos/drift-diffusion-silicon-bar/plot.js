// Minimal canvas line plotter (no external libraries, runs offline).
// plotXY(canvas, opts) where opts = {
//   x: [...], series: [{y, color, label, dash, width}], refSeries: [...] (drawn dashed/faded),
//   xlabel, ylabel, log: bool, probeX: number|null, symmetric: bool }

(function () {
  function niceStep(range, target) {
    const raw = range / target;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / mag;
    const s = n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10;
    return s * mag;
  }

  function fmt(v) {
    if (v === 0) return "0";
    const a = Math.abs(v);
    if (a >= 1e4 || a < 1e-2) {
      const e = Math.floor(Math.log10(a));
      const m = v / Math.pow(10, e);
      const ms = Math.abs(m - Math.round(m)) < 1e-9 ? Math.round(m).toString() : m.toFixed(1);
      return (ms === "1" ? "" : ms === "-1" ? "−" : ms.replace("-", "−") + "×") + "10" + sup(e);
    }
    let s = a >= 100 ? v.toFixed(0) : a >= 1 ? (+v.toFixed(2)).toString() : (+v.toFixed(3)).toString();
    return s.replace("-", "−");
  }

  const SUP = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  function sup(n) { return String(n).split("").map(c => SUP[c] || c).join(""); }

  function plotXY(canvas, o) {
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.clientWidth, H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const m = { l: 72, r: 12, t: 10, b: 40 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const x = o.x;
    const xmin = x[0], xmax = x[x.length - 1];

    const all = [...o.series, ...(o.refSeries || [])];
    let ymin = Infinity, ymax = -Infinity;
    for (const s of all) for (const v of s.y) {
      if (!isFinite(v)) continue;
      const w = o.log ? Math.log10(Math.max(v, 1e-300)) : v;
      if (w < ymin) ymin = w; if (w > ymax) ymax = w;
    }
    if (!isFinite(ymin)) { ymin = -1; ymax = 1; }
    if (o.log) { ymin = Math.floor(ymin); ymax = Math.ceil(ymax); if (ymax - ymin < 1) ymax = ymin + 1; }
    else {
      if (ymax - ymin < 1e-30) {
        const c = ymin, d = Math.abs(c) > 0 ? Math.abs(c) * 0.5 : 1;
        ymin = c - d; ymax = c + d;
      } else {
        const pad = 0.08 * (ymax - ymin); ymin -= pad; ymax += pad;
      }
      if (o.symmetric) { const a = Math.max(Math.abs(ymin), Math.abs(ymax)); ymin = -a; ymax = a; }
    }

    const X = v => m.l + (v - xmin) / (xmax - xmin) * pw;
    const Y = v => m.t + ph - ((o.log ? Math.log10(Math.max(v, 1e-300)) : v) - ymin) / (ymax - ymin) * ph;

    // grid + ticks
    ctx.font = "11px -apple-system, Segoe UI, Roboto, sans-serif";
    ctx.fillStyle = "#5b6575"; ctx.strokeStyle = "#e9ecf2"; ctx.lineWidth = 1;
    const xs = niceStep(xmax - xmin, 6);
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    for (let v = Math.ceil(xmin / xs) * xs; v <= xmax + 1e-12; v += xs) {
      const px = X(v);
      ctx.beginPath(); ctx.moveTo(px, m.t); ctx.lineTo(px, m.t + ph); ctx.stroke();
      ctx.fillText(fmt(+v.toPrecision(6)), px, m.t + ph + 4);
    }
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    if (o.log) {
      const step = Math.max(1, Math.ceil((ymax - ymin) / 7));
      for (let e = ymin; e <= ymax; e += step) {
        const py = m.t + ph - (e - ymin) / (ymax - ymin) * ph;
        ctx.beginPath(); ctx.moveTo(m.l, py); ctx.lineTo(m.l + pw, py); ctx.stroke();
        ctx.fillText("10" + sup(e), m.l - 4, py);
      }
    } else {
      const ys = niceStep(ymax - ymin, 5);
      for (let v = Math.ceil(ymin / ys) * ys; v <= ymax + 1e-12 * Math.abs(ymax); v += ys) {
        const vv = Math.abs(v) < ys * 1e-9 ? 0 : v;
        const py = Y(vv);
        ctx.beginPath(); ctx.moveTo(m.l, py); ctx.lineTo(m.l + pw, py); ctx.stroke();
        ctx.fillText(fmt(+vv.toPrecision(6)), m.l - 4, py);
      }
      if (ymin < 0 && ymax > 0) {
        ctx.strokeStyle = "#9aa3b2"; ctx.beginPath(); ctx.moveTo(m.l, Y(0)); ctx.lineTo(m.l + pw, Y(0)); ctx.stroke();
      }
    }
    ctx.strokeStyle = "#9aa3b2"; ctx.strokeRect(m.l, m.t, pw, ph);

    // axis labels
    ctx.fillStyle = "#1d2430"; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    ctx.fillText(o.xlabel || "", m.l + pw / 2, H - 2);
    ctx.save(); ctx.translate(12, m.t + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.textBaseline = "top"; ctx.fillText(o.ylabel || "", 0, -2); ctx.restore();

    // curves
    ctx.save(); ctx.beginPath(); ctx.rect(m.l, m.t, pw, ph); ctx.clip();
    const draw = (s, faded) => {
      ctx.strokeStyle = s.color; ctx.lineWidth = s.width || 2;
      ctx.globalAlpha = faded ? 0.45 : 1;
      ctx.setLineDash(faded ? [6, 4] : (s.dash || []));
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < x.length; i++) {
        const v = s.y[i];
        if (!isFinite(v) || (o.log && v <= 0)) { started = false; continue; }
        const px = X(x[i]), py = Y(v);
        if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };
    for (const s of (o.refSeries || [])) draw(s, true);
    for (const s of o.series) draw(s, false);
    ctx.globalAlpha = 1; ctx.setLineDash([]);
    if (o.probeX != null) {
      ctx.strokeStyle = "#7a5af8"; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(X(o.probeX), m.t); ctx.lineTo(X(o.probeX), m.t + ph); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    // legend
    let lx = m.l + 8, ly = m.t + 6;
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    for (const s of o.series) {
      if (!s.label) continue;
      const w = ctx.measureText(s.label).width + 26;
      if (lx + w > m.l + pw) { lx = m.l + 8; ly += 15; }
      ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillRect(lx - 2, ly - 1, w, 14);
      ctx.strokeStyle = s.color; ctx.lineWidth = 2; ctx.setLineDash(s.dash || []);
      ctx.beginPath(); ctx.moveTo(lx, ly + 6); ctx.lineTo(lx + 16, ly + 6); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "#1d2430"; ctx.fillText(s.label, lx + 20, ly);
      lx += w + 6;
    }
  }

  window.plotXY = plotXY;
  window.fmtNum = fmt;
})();
