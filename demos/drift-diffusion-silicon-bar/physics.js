// Physics model: quasi-neutral, nonuniformly doped Si bar, with or without applied bias.
// All equations from J. A. del Alamo, Integrated Microelectronic Devices, Ch. 4 and App. E.
// Units: cm, V, eV, A/cm^2, cm^-3, C/cm^3.

(function () {
  const C = {
    q: 1.602e-19,        // C
    kT: 0.0259,          // eV (and kT/q in V) at 300 K
    ni: 1e10,            // cm^-3 (EE 216 value)
    Eg: 1.12,            // eV
    eps: 11.7 * 8.854e-14, // F/cm
    vsatE: 1.0e7, vsatH: 6.0e6, // cm/s (JDA App. B table)
  };

  // JDA Eq. E.5 / Table E.1: mu = mu1 + mu2 / (1 + (N/No)^alpha)
  const MOB = {
    n: { e: { mu1: 80, mu2: 1360, No: 8e16, a: 0.75 },   // majority electrons in n-type
         h: { mu1: 130, mu2: 349, No: 8e17, a: 1.25 } }, // minority holes in n-type
    p: { e: { mu1: 232, mu2: 1202, No: 8e16, a: 0.9 },   // minority electrons in p-type
         h: { mu1: 60, mu2: 420, No: 2e17, a: 0.75 } },  // majority holes in p-type
  };
  const muFit = (P, N) => P.mu1 + P.mu2 / (1 + Math.pow(N / P.No, P.a));

  function doping(profile, NL, NR, L, Lc, x) {
    switch (profile) {
      case "uniform": return NL;
      case "linear": return NL + (NR - NL) * x / L;
      case "exp": return NL * Math.pow(NR / NL, x / L);
      case "tanh": return 0.5 * (NL + NR) + 0.5 * (NR - NL) * Math.tanh((x - L / 2) / Lc);
    }
  }

  function dDoping(profile, NL, NR, L, Lc, x) {
    switch (profile) {
      case "uniform": return 0;
      case "linear": return (NR - NL) / L;
      case "exp": return NL * Math.pow(NR / NL, x / L) * Math.log(NR / NL) / L;
      case "tanh": { const c = Math.cosh((x - L / 2) / Lc); return 0.5 * (NR - NL) / (Lc * c * c); }
    }
  }

  function solve(p) {
    // p: {type, profile, NL, NR, L (cm), Lc (cm), mob, V}
    const M = 1201;
    const x = new Float64Array(M), N = new Float64Array(M), n = new Float64Array(M), h = new Float64Array(M);
    const mue = new Float64Array(M), muh = new Float64Array(M);
    const dx = p.L / (M - 1);
    for (let i = 0; i < M; i++) {
      x[i] = i * dx;
      N[i] = doping(p.profile, p.NL, p.NR, p.L, p.Lc, x[i]);
      // Majority from charge neutrality with full ionization (exact quadratic), minority = ni^2/majority
      const maj = N[i] / 2 + Math.sqrt(N[i] * N[i] / 4 + C.ni * C.ni);
      if (p.type === "n") { n[i] = maj; h[i] = C.ni * C.ni / maj; }
      else { h[i] = maj; n[i] = C.ni * C.ni / maj; }
      if (p.mob === "doping") { mue[i] = muFit(MOB[p.type].e, N[i]); muh[i] = muFit(MOB[p.type].h, N[i]); }
      else { mue[i] = 1430; muh[i] = 480; }
    }

    // Conductivity, JDA Eq. 4.26
    const sig = new Float64Array(M);
    for (let i = 0; i < M; i++) sig[i] = C.q * (mue[i] * n[i] + muh[i] * h[i]);

    // Total current: with E_Fe = E_Fh = E_F and J constant, J = sigma * dE_F/dx (E_F in eV), JDA Eqs. 4.95-4.96.
    // E_F(L) - E_F(0) = -V (right contact at +V relative to grounded left), so J = -V / integral(dx/sigma).
    let Rint = 0;
    for (let i = 0; i < M - 1; i++) Rint += 0.5 * (1 / sig[i] + 1 / sig[i + 1]) * dx;
    const J = -p.V / Rint;

    // d(ln n)/dx evaluated analytically from the doping profile
    const dlnn = new Float64Array(M);
    for (let i = 0; i < M; i++) {
      const Ni = N[i], dN = dDoping(p.profile, p.NL, p.NR, p.L, p.Lc, x[i]);
      const maj = p.type === "n" ? n[i] : h[i];
      const dmaj = (0.5 + 0.25 * Ni / Math.sqrt(Ni * Ni / 4 + C.ni * C.ni)) * dN;
      dlnn[i] = p.type === "n" ? dmaj / maj : -dmaj / maj; // minority n = ni^2/p  =>  d ln n = -d ln p
    }

    // Quasi-Fermi level, band edges, potential, field
    const EF = new Float64Array(M), Ei = new Float64Array(M), Ec = new Float64Array(M), Ev = new Float64Array(M);
    const phi = new Float64Array(M), E = new Float64Array(M);
    EF[0] = 0;
    for (let i = 1; i < M; i++) EF[i] = EF[i - 1] + 0.5 * (J / sig[i - 1] + J / sig[i]) * dx;
    for (let i = 0; i < M; i++) {
      Ei[i] = EF[i] - C.kT * Math.log(n[i] / C.ni);     // Boltzmann, JDA Eq. 4.60
      Ec[i] = Ei[i] + C.Eg / 2; Ev[i] = Ei[i] - C.Eg / 2; // E_i taken at midgap
      phi[i] = -Ei[i];                                   // phi = 0 where E_i = E_F(x=0), JDA Eq. 4.60 reference
      // Field = (1/q) dE_i/dx, JDA Eq. 4.31. Analytically: dE_F/dx - kT d(ln n)/dx
      E[i] = J / sig[i] - C.kT * dlnn[i];
    }

    // Current components, JDA Eqs. 4.21-4.22 (drift), 4.40-4.41 (diffusion), D = mu kT/q (4.38-4.39)
    const Jed = new Float64Array(M), Jef = new Float64Array(M), Jhd = new Float64Array(M), Jhf = new Float64Array(M);
    const Je = new Float64Array(M), Jh = new Float64Array(M), Jt = new Float64Array(M);
    for (let i = 0; i < M; i++) {
      const De = mue[i] * C.kT, Dh = muh[i] * C.kT;
      const dndx = n[i] * dlnn[i];
      const dpdx = -h[i] * dlnn[i]; // p = ni^2/n  =>  d(ln p)/dx = -d(ln n)/dx
      Jed[i] = C.q * mue[i] * n[i] * E[i];
      Jef[i] = C.q * De * dndx;
      Jhd[i] = C.q * muh[i] * h[i] * E[i];
      Jhf[i] = -C.q * Dh * dpdx;
      Je[i] = Jed[i] + Jef[i]; Jh[i] = Jhd[i] + Jhf[i]; Jt[i] = Je[i] + Jh[i];
    }

    // Charge density from Gauss's law, JDA Eq. 4.50
    const rho = new Float64Array(M);
    for (let i = 1; i < M - 1; i++) rho[i] = C.eps * (E[i + 1] - E[i - 1]) / (2 * dx);
    rho[0] = C.eps * (-3 * E[0] + 4 * E[1] - E[2]) / (2 * dx);               // 2nd-order one-sided
    rho[M - 1] = C.eps * (3 * E[M - 1] - 4 * E[M - 2] + E[M - 3]) / (2 * dx);

    // Diagnostics
    let qnMax = 0, qnAt = 0, LDmin = Infinity, Emax = 0, ratioE = 0;
    for (let i = 0; i < M; i++) {
      const qn = Math.abs(rho[i]) / (C.q * N[i]);                           // |n - N|/N, JDA Eq. 4.77
      if (qn > qnMax) { qnMax = qn; qnAt = x[i]; }
      LDmin = Math.min(LDmin, Math.sqrt(C.eps * C.kT / (C.q * N[i])));      // JDA Eq. 4.68
      Emax = Math.max(Emax, Math.abs(E[i]));
      const Ecrit = p.type === "n" ? C.vsatE / mue[i] : C.vsatH / muh[i]; // majority carrier, JDA Eq. 4.14
      ratioE = Math.max(ratioE, Math.abs(E[i]) / Ecrit);
    }

    // Remove floating-point round-off from the net currents: when a carrier's drift and diffusion cancel to
    // ~1e-16 of their own size (thermal equilibrium), report exactly zero. Genuine small currents are kept.
    for (let i = 0; i < M; i++) {
      if (Math.abs(Je[i]) < 1e-10 * Math.max(Math.abs(Jed[i]), Math.abs(Jef[i]))) Je[i] = 0;
      if (Math.abs(Jh[i]) < 1e-10 * Math.max(Math.abs(Jhd[i]), Math.abs(Jhf[i]))) Jh[i] = 0;
      Jt[i] = Je[i] + Jh[i];
    }

    return { qnAt, x, N, n, p: h, mue, muh, EF, Ei, Ec, Ev, phi, E, Jed, Jef, Jhd, Jhf, Je, Jh, Jt, rho, J,
             qnMax, LDmin, Emax, ratioE, C };
  }

  window.Physics = { solve, C };
})();
