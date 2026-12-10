// UI wiring: read inputs, solve, plot, and explain.
(function () {
  const $ = id => document.getElementById(id);
  const ids = ["type", "profile", "NL", "NR", "L", "Lc", "mob", "V", "xp"];
  let ref = null; // pinned reference solution

  const PRESETS = {
    uniformTE:   { type: "n", profile: "uniform", NL: 16, NR: 16, L: 10, Lc: 1, mob: "const", V: 0 },
    linearP:     { type: "p", profile: "linear",  NL: 16, NR: 17, L: 10, Lc: 1, mob: "const", V: 0 },
    expN:        { type: "n", profile: "exp",     NL: 15, NR: 18, L: 10, Lc: 1, mob: "const", V: 0 },
    tanhN:       { type: "n", profile: "tanh",    NL: 15, NR: 17, L: 10, Lc: 1, mob: "const", V: 0 },
    uniformBias: { type: "n", profile: "uniform", NL: 16, NR: 16, L: 10, Lc: 1, mob: "const", V: 0.1 },
    gradBias:    { type: "n", profile: "linear",  NL: 16, NR: 17, L: 10, Lc: 1, mob: "const", V: 0.05 },
  };

  const sci = v => {
    if (v === 0) return "0";
    const e = Math.floor(Math.log10(Math.abs(v)));
    const m = v / Math.pow(10, e);
    return `${m.toFixed(2)}×10<sup>${e}</sup>`;
  };

  function params() {
    return {
      type: $("type").value,
      profile: $("profile").value,
      NL: Math.pow(10, +$("NL").value),
      NR: Math.pow(10, +$("NR").value),
      L: +$("L").value * 1e-4,
      Lc: +$("Lc").value * 1e-4,
      mob: $("mob").value,
      V: +$("V").value,
      xp: +$("xp").value,
    };
  }

  function labels(p) {
    const unit = p.type === "n" ? "N<sub>D</sub>" : "N<sub>A</sub>";
    $("NLv").innerHTML = `${sci(p.NL)} cm<sup>−3</sup>`;
    $("NRv").innerHTML = `${sci(p.NR)} cm<sup>−3</sup>`;
    $("Lv").textContent = `${(+$("L").value).toFixed(1)} µm`;
    $("Lcv").textContent = `${(+$("Lc").value).toFixed(2)} µm`;
    $("Vv").textContent = `${p.V.toFixed(3)} V`;
    $("xpv").textContent = `${(p.xp * p.L * 1e4).toFixed(2)} µm`;
    $("LcRow").style.display = p.profile === "tanh" ? "" : "none";
    $("NR").disabled = p.profile === "uniform";
  }

  function render() {
    const p = params();
    labels(p);
    const s = Physics.solve(p);
    const xum = Array.from(s.x, v => v * 1e4);
    const i = Math.round(p.xp * (s.x.length - 1));
    const xp = xum[i];
    const r = ref;

    const P = (id, series, ylabel, extra = {}) => plotXY($(id), Object.assign({
      x: xum, series, xlabel: "x (µm)", ylabel, probeX: xp,
      refSeries: (r && Math.abs(r.x[r.x.length - 1] - s.x[s.x.length - 1]) < 1e-12) ? series.map(se => ({ y: r[se.key], color: se.color })) : [],
    }, extra));

    P("cBand", [
      { key: "Ec", y: s.Ec, color: "#2f5fd0", label: "E_c" },
      { key: "Ev", y: s.Ev, color: "#c0392b", label: "E_v" },
      { key: "Ei", y: s.Ei, color: "#7a8699", label: "E_i", dash: [5, 4] },
      { key: "EF", y: s.EF, color: "#1f8a4c", label: "E_F = E_Fe = E_Fh" },
    ], "Energy (eV), E_F(0) = 0");
    P("cConc", [
      { key: "n", y: s.n, color: "#2f5fd0", label: "n" },
      { key: "p", y: s.p, color: "#c0392b", label: "p" },
      { key: "N", y: s.N, color: "#1d2430", label: p.type === "n" ? "N_D" : "N_A", dash: [2, 3], width: 1.5 },
    ], "Concentration (cm⁻³)", { log: true });
    P("cField", [{ key: "E", y: s.E, color: "#7a5af8", label: "𝓔" }], "𝓔 (V/cm)");
    P("cPhi", [{ key: "phi", y: s.phi, color: "#0f8b8d", label: "φ" }], "φ (V)");
    P("cJe", [
      { key: "Jed", y: s.Jed, color: "#2f5fd0", label: "J_e,drift" },
      { key: "Jef", y: s.Jef, color: "#2f5fd0", label: "J_e,diff", dash: [6, 4] },
      { key: "Je", y: s.Je, color: "#1d2430", label: "J_e (net)", width: 2.5 },
    ], "J (A/cm²)");
    P("cJh", [
      { key: "Jhd", y: s.Jhd, color: "#c0392b", label: "J_h,drift" },
      { key: "Jhf", y: s.Jhf, color: "#c0392b", label: "J_h,diff", dash: [6, 4] },
      { key: "Jh", y: s.Jh, color: "#1d2430", label: "J_h (net)", width: 2.5 },
    ], "J (A/cm²)");
    P("cRho", [{ key: "rho", y: s.rho, color: "#b26a00", label: "ρ" }], "ρ (C/cm³)");
    P("cJt", [
      { key: "Jt", y: s.Jt, color: "#1d2430", label: "J total", width: 2.5 },
      { key: "Je", y: s.Je, color: "#2f5fd0", label: "J_e", dash: [6, 4] },
      { key: "Jh", y: s.Jh, color: "#c0392b", label: "J_h", dash: [2, 3] },
    ], "J (A/cm²)");

    // Accounting table at the probe
    $("xpos").textContent = `${xp.toFixed(2)} µm`;
    const rows = [
      ["Electron drift", "qμ<sub>e</sub>n𝓔", s.Jed[i]],
      ["Electron diffusion", "qD<sub>e</sub> dn/dx", s.Jef[i]],
      ["Electron net J<sub>e</sub>", "= μ<sub>e</sub>n dE<sub>Fe</sub>/dx", s.Je[i], true],
      ["Hole drift", "qμ<sub>h</sub>p𝓔", s.Jhd[i]],
      ["Hole diffusion", "−qD<sub>h</sub> dp/dx", s.Jhf[i]],
      ["Hole net J<sub>h</sub>", "= μ<sub>h</sub>p dE<sub>Fh</sub>/dx", s.Jh[i], true],
      ["Total J", "J<sub>e</sub> + J<sub>h</sub>", s.Jt[i], true],
    ];
    const scale = Math.max(Math.abs(s.Jed[i]), Math.abs(s.Jef[i]), Math.abs(s.Jhd[i]), Math.abs(s.Jhf[i]), Math.abs(s.Jt[i]), 1e-300);
    const show = v => v === 0 ? "0" : sci(v);
    $("acct").querySelector("tbody").innerHTML = rows.map(([a, b, v, net]) =>
      `<tr class="${net ? "net" : ""}"><td>${a}</td><td>${b}</td><td>${show(v)}</td></tr>`).join("");

    // Verdict
    const graded = p.profile !== "uniform" && Math.abs(p.NR - p.NL) > 1e-6 * p.NL;
    const TE = Math.abs(p.V) < 1e-12;
    const maj = p.type === "n" ? "electrons" : "holes";
    const majJ = p.type === "n" ? s.Je[i] : s.Jh[i];
    let v;
    if (TE && !graded) {
      v = `<b>Thermal equilibrium, uniform doping:</b> all four components are <b>zero</b>. No gradient means no diffusion, and no field means no drift. E<sub>F</sub> and the bands are flat.`;
    } else if (TE) {
      v = `<b>Thermal equilibrium, graded doping:</b> every component is nonzero (the largest is ${sci(scale)} A/cm² here), but drift cancels diffusion <b>for each carrier separately</b>, so J<sub>e</sub> = J<sub>h</sub> = 0. The bands bend while E<sub>F</sub> stays flat. The built-in field is 𝓔 = ${sci(s.E[i])} V/cm at this x.`;
    } else if (!graded) {
      v = `<b>Out of equilibrium, uniform doping:</b> diffusion is zero (no gradient), so the current is <b>pure drift</b>, J = σ𝓔 = ${sci(s.J)} A/cm². E<sub>F</sub> tilts parallel to the bands. The majority ${maj} carry ${(100 * majJ / s.Jt[i]).toFixed(4)}% of it.`;
    } else {
      v = `<b>Out of equilibrium, graded doping:</b> J = ${sci(s.J)} A/cm² is the same at every x, but its split changes along the bar. Diffusion is fixed by the doping gradient, so drift adjusts to carry the rest. E<sub>F</sub> tilts most where σ is smallest (dE<sub>F</sub>/dx = J/σ).`;
    }
    $("verdictText").innerHTML = v;

    // Validity checks
    const cls = (val, a, b) => val < a ? "ok" : val < b ? "warn" : "bad";
    const qn = s.qnMax, eR = s.ratioE;
    $("checks").innerHTML = [
      `<div class="${cls(qn, 0.05, 0.3)}">Quasi-neutrality: max |n − N|/N ≈ ${sci(qn)} at x = ${(s.qnAt * 1e4).toFixed(2)} µm ${qn < 0.05 ? "(valid)" : "(n ≈ N is breaking down; a full Poisson solution is needed)"} · smallest Debye length L<sub>D</sub> = ${(s.LDmin * 1e4).toFixed(3)} µm (JDA Eqs. 4.68, 4.77)</div>`,
      `<div class="${cls(eR, 0.3, 1)}">Low-field drift: max |𝓔| = ${sci(s.Emax)} V/cm, which is ${(100 * eR).toFixed(1)}% of 𝓔<sub>c</sub> = v<sub>sat</sub>/μ ${eR < 0.3 ? "(valid)" : "(approaching velocity saturation; μ𝓔 overestimates the majority-carrier drift velocity)"} (majority carriers, JDA Eq. 4.14)</div>`,
    ].join("");
  }

  function setPreset(name) {
    const P = PRESETS[name];
    for (const k of Object.keys(P)) $(k).value = P[k];
    render();
  }

  ids.forEach(id => $(id).addEventListener("input", render));
  document.querySelectorAll("[data-preset]").forEach(b => b.addEventListener("click", () => setPreset(b.dataset.preset)));
  $("pin").addEventListener("click", () => {
    const s = Physics.solve(params());
    ref = s;
    render();
  });
  $("unpin").addEventListener("click", () => { ref = null; render(); });
  window.addEventListener("resize", render);
  setPreset("linearP");
})();
