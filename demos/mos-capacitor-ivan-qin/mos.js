/*
 * mos.js - MOS capacitor model (N+ poly-Si gate, P-type Si body, 300 K)
 * following C. Hu, "Modern Semiconductor Devices for Integrated Circuits", Ch. 5.
 * Units: cm, V, eV, C/cm^2, F/cm^2. Energy reference: body Fermi level = 0.
 */
(function (root) {
  "use strict";
  const q = 1.602e-19, eps0 = 8.854e-14;
  const epsS = 11.9 * eps0, epsOx = 3.9 * eps0;
  const kTq = 0.02585, ni = 1e10, Eg = 1.12;
  const chiSi = 4.05, chiOx = 0.95;
  const psiG = 4.05;                       // N+ poly gate: E_F at E_c, psi_g = chi_Si

  function device(Na, ToxNm) {
    const Cox = epsOx / (ToxNm * 1e-7);                      // F/cm^2
    const phiB = kTq * Math.log(Na / ni);                    // Eq. 5.4.1
    const EcMinusEF = Eg / 2 + phiB;                         // Nc = Nv, Ei at midgap
    const psiS = chiSi + EcMinusEF;                          // Sec. 5.1
    const Vfb = psiG - psiS;                                 // Eq. 5.1.1
    const Wdmax = Math.sqrt(2 * epsS * 2 * phiB / (q * Na)); // Eq. 5.5.1
    const Vt = Vfb + 2 * phiB + q * Na * Wdmax / Cox;        // Eq. 5.4.3
    const Cmin = 1 / (1 / Cox + Wdmax / epsS);               // HF C in inversion
    return { Na, ToxNm, Cox, phiB, EcMinusEF, Vfb, Wdmax, Vt, Cmin };
  }

  function solve(d, Vg) {
    let region, phis = 0, Wdep = 0, Qacc = 0, Qdep = 0, Qinv = 0, Cqs, Chf;
    if (Vg <= d.Vfb) {                                       // accumulation, Eqs. 5.2.3-5.2.5
      region = "Accumulation";
      Qacc = -d.Cox * (Vg - d.Vfb);
      Cqs = Chf = d.Cox;
    } else if (Vg < d.Vt) {                                  // depletion, Eqs. 5.3.1-5.3.3, 5.6.4
      region = "Depletion";
      const a = 1 + 2 * d.Cox * d.Cox * (Vg - d.Vfb) / (q * d.Na * epsS);
      Wdep = (epsS / d.Cox) * (Math.sqrt(a) - 1);
      phis = q * d.Na * Wdep * Wdep / (2 * epsS);
      Qdep = -q * d.Na * Wdep;
      Cqs = Chf = d.Cox / Math.sqrt(a);
    } else {                                                 // inversion, Eqs. 5.5.1-5.5.3
      region = "Inversion";
      phis = 2 * d.phiB; Wdep = d.Wdmax;
      Qdep = -q * d.Na * d.Wdmax;
      Qinv = -d.Cox * (Vg - d.Vt);
      Cqs = d.Cox; Chf = d.Cmin;
    }
    const Qsub = Qacc + Qdep + Qinv;
    return { Vg, region, phis, Wdep, Qacc, Qdep, Qinv, Qsub, Qgate: -Qsub,
             Vox: -Qsub / d.Cox, Cqs, Chf };                 // Eq. 5.2.6
  }

  // Depletion-approximation potential profile in the body
  function phiOfX(s, x) {
    if (!s.Wdep || x >= s.Wdep) return 0;
    const t = 1 - x / s.Wdep;
    return s.phis * t * t;
  }

  const MOS = { constants: { q, epsS, epsOx, kTq, ni, Eg, chiSi, chiOx, psiG }, device, solve, phiOfX };
  if (typeof module !== "undefined" && module.exports) module.exports = MOS; else root.MOS = MOS;
})(typeof window !== "undefined" ? window : this);
