// MOS capacitor C–V model (EE 216). Pure functions only; no DOM access.
// Units: cm, V, F, C, eV. Sheet charges in C/cm², capacitances in F/cm².
'use strict';

const PHYS = {
  q: 1.602176634e-19,          // C
  eps0: 8.8541878128e-14,      // F/cm
  epsSi: 11.7,                 // relative permittivity of Si
  epsOx: 3.9,                  // relative permittivity of SiO2
  Vt: 0.025852,                // kT/q at 300 K (V)
  ni: 1e10,                    // cm^-3, Si at 300 K (course value)
  chi: 4.05,                   // eV, Si electron affinity
  Eg: 1.12,                    // eV, Si band gap
};

const GATES = {
  npoly: { label: 'n⁺ poly-Si', phiM: 4.05 },
  al: { label: 'Al', phiM: 4.10 },
  tin: { label: 'TiN', phiM: 4.60 },
  ppoly: { label: 'p⁺ poly-Si', phiM: 5.17 },
};

function checkRange(name, value, min, max) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`${name} must be a finite number between ${min} and ${max}.`);
  }
}

// e^{-u} + u - 1, accurate for small |u|
function gMaj(u) {
  if (Math.abs(u) < 1e-3) return u * u / 2 - u * u * u / 6 + u * u * u * u / 24;
  return Math.expm1(-u) + u;
}
// e^{u} - u - 1, accurate for small |u|
function gMin(u) {
  if (Math.abs(u) < 1e-3) return u * u / 2 + u * u * u / 6 + u * u * u * u / 24;
  return Math.expm1(u) - u;
}

/**
 * Build a MOS capacitor at 300 K.
 * type: 'p' (NMOS-style body) or 'n' (PMOS-style body)
 * N: substrate doping, cm^-3 (1e14…1e19)
 * xoxNm: oxide thickness, nm (0.5…200)
 * phiM: gate work function, eV (3.5…5.8)
 * Nf: fixed oxide charge at the Si/SiO2 interface, cm^-2 (signed, positive = +q)
 *
 * Internally everything is solved for an equivalent p-type body with band
 * bending psi (> 0 toward inversion). An n-type body is the mirror image:
 * phi_s = -psi and V_G - V_FB = -(V_G' ) — see README.
 */
function makeMos({ type = 'p', N = 1e17, xoxNm = 10, phiM = 4.05, Nf = 0 } = {}) {
  if (type !== 'p' && type !== 'n') throw new RangeError("type must be 'p' or 'n'.");
  checkRange('N (cm^-3)', N, 1e14, 1e19);
  checkRange('x_ox (nm)', xoxNm, 0.5, 200);
  checkRange('Phi_M (eV)', phiM, 3.5, 5.8);
  checkRange('N_f (cm^-2)', Nf, -1e13, 1e13);

  const { q, eps0, epsSi, epsOx, Vt, ni, chi, Eg } = PHYS;
  const es = epsSi * eps0;
  const Cox = epsOx * eps0 / (xoxNm * 1e-7);
  const s = type === 'p' ? 1 : -1;               // polarity
  const phiF = Vt * Math.log(N / ni);            // |bulk potential| (V)
  const phiS = chi + Eg / 2 + s * phiF;          // semiconductor work function (eV)
  const phiMS = phiM - phiS;                     // eV → V
  const VFB = phiMS - q * Nf / Cox;
  const LD = Math.sqrt(es * Vt / (q * N));       // extrinsic Debye length (cm)
  const r = (ni / N) ** 2;                       // minority/majority ratio n0/p0
  const Q0 = Math.SQRT2 * es * Vt / LD;          // C/cm² scale
  const C0 = es / (Math.SQRT2 * LD);             // F/cm² scale
  const Cfb_s = es / LD;

  // Lecture (depletion-approximation) threshold voltage
  const xdMax = Math.sqrt(4 * es * phiF / (q * N));
  const Qdmax = q * N * xdMax;                   // = sqrt(4 es q N phiF)
  const VT = VFB + s * (2 * phiF + Qdmax / Cox);
  const CminDA = 1 / (1 / Cox + xdMax / es);
  const CfbTotal = 1 / (1 / Cox + 1 / Cfb_s);

  // Exact (Boltzmann) charge functions of equivalent band bending psi (V)
  const Ffull = (u) => Math.sqrt(Math.max(gMaj(u) + r * gMin(u), 0));
  const Fmaj = (u) => Math.sqrt(Math.max(gMaj(u), 0));
  // |Q_s|(psi), full equilibrium (holes + dopants + electrons)
  const Qfull = (psi) => Q0 * Ffull(psi / Vt);
  // |Q_s|(psi) with no minority carriers (deep depletion / majority-only)
  const Qmaj = (psi) => Q0 * Fmaj(psi / Vt);
  // Gate voltage relative to VFB for the equivalent p-type body
  const VgEq = (psi) => psi + Math.sign(psi) * Qfull(psi) / Cox;
  const VgDD = (psi) => psi + Math.sign(psi) * Qmaj(psi) / Cox;

  // Small-signal semiconductor capacitances (F/cm²)
  function CsLF(psi) {
    const u = psi / Vt;
    if (Math.abs(u) < 1e-4) return Cfb_s;
    return C0 * Math.abs(-Math.expm1(-u) + r * Math.expm1(u)) / Ffull(u);
  }
  function CsMaj(psi) {
    const u = psi / Vt;
    if (Math.abs(u) < 1e-4) return Cfb_s;
    return C0 * Math.abs(-Math.expm1(-u)) / Fmaj(u);
  }
  const series = (Cs) => 1 / (1 / Cox + 1 / Cs);

  // Solve f(psi) = target for monotonic f by bisection
  function solve(f, target, lo, hi) {
    for (let i = 0; i < 200; i += 1) {
      const mid = (lo + hi) / 2;
      if (f(mid) < target) lo = mid; else hi = mid;
      if (hi - lo < 1e-12) break;
    }
    return (lo + hi) / 2;
  }

  /** Evaluate every quantity at one gate voltage VG (V). */
  function at(VG) {
    const vp = s * (VG - VFB);                   // equivalent p-type overdrive from flat band
    const psi = solve(VgEq, vp, -2, 2);
    const psiDD = solve(VgDD, vp, -2, 200);
    const Qs = Qfull(psi);
    const Qd = psi > 0 ? Qmaj(psi) : 0;
    const Qinv = psi > 0 ? Math.max(Qs - Qd, 0) : 0; // minority sheet charge (C/cm²)
    const CLF = series(CsLF(psi));
    const CHF = series(CsMaj(psi));              // minority charge frozen at its DC value
    const CDD = series(CsMaj(psiDD));
    let region;
    if (psi < -Vt / 2) region = 'Accumulation';
    else if (psi <= Vt / 2) region = 'Flat band';
    else if (psi < phiF) region = 'Depletion';
    else if (psi < 2 * phiF) region = 'Weak inversion';
    else region = 'Strong inversion';
    return {
      VG,
      phiS: s * psi,                             // surface potential, sign convention of the real body
      phiSDD: s * psiDD,
      psi,
      psiDD,
      CLF, CHF, CDD,
      ninv: Qinv / q,                            // minority carriers per cm²
      Qinv,
      region,
    };
  }

  /** Band edges (eV, relative to E_F = 0) vs depth (nm) at gate voltage VG. */
  function bands(VG, nPts = 240, xMaxNm = null) {
    const { psi } = at(VG);
    const xdep = Math.sqrt(2 * es * Math.max(Math.abs(psi), Vt) / (q * N));
    const xMaxCm = xMaxNm ? xMaxNm * 1e-7 : Math.max(2.2 * Math.max(xdep, xdMax * 0.6), 6 * LD);
    // depth x(psi') = ∫ dpsi / E(psi), with E = sqrt2 (Vt/LD) F(psi/Vt)
    const Efield = (p) => Math.SQRT2 * (Vt / LD) * Ffull(p / Vt);
    const profile = [{ x: 0, psi }];
    if (Math.abs(psi) > 1e-6) {
      const steps = 600;
      const tMax = Math.log(1e4);
      let x = 0;
      let prev = Math.abs(psi) / Efield(psi);
      for (let i = 1; i <= steps; i += 1) {
        const t = (tMax * i) / steps;
        const p = psi * Math.exp(-t);
        const integrand = Math.abs(p) / Efield(p);  // dx/dt
        x += 0.5 * (prev + integrand) * (tMax / steps);
        prev = integrand;
        if (x > xMaxCm) break;
        profile.push({ x, psi: p });
      }
    }
    // beyond the integrated range psi decays as exp(-x/LD)
    const last = profile[profile.length - 1];
    const out = [];
    for (let i = 0; i <= nPts; i += 1) {
      const x = (xMaxCm * i) / nPts;
      let p;
      if (x >= last.x) p = last.psi * Math.exp(-(x - last.x) / LD);
      else {
        let j = 1;
        while (profile[j].x < x) j += 1;
        const a = profile[j - 1];
        const b = profile[j];
        p = a.psi + ((b.psi - a.psi) * (x - a.x)) / (b.x - a.x);
      }
      const Ei = s * (phiF - p);
      out.push({ xNm: x * 1e7, Ec: Ei + Eg / 2, Ei, Ev: Ei - Eg / 2, EF: 0 });
    }
    return out;
  }

  /** Sweep VG over [vMin, vMax] with n points. */
  function sweep(vMin, vMax, n = 361) {
    return Array.from({ length: n }, (_, i) => at(vMin + ((vMax - vMin) * i) / (n - 1)));
  }

  return {
    input: { type, N, xoxNm, phiM, Nf },
    s, Cox, phiF, phiS, phiMS, VFB, VT, LD, xdMax, Qdmax,
    CminDA, CfbTotal, Cfb_s,
    at, sweep, bands,
  };
}

if (typeof module !== 'undefined') module.exports = { PHYS, GATES, makeMos };
