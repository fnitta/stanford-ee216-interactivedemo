// MOS capacitor on p-type silicon at 300 K, exact 1-D charge solution.
// Units inside: cm, V, C/cm^2, F/cm^2. Energies in eV with E_F in the Si at 0.

const Q = 1.602176634e-19;
const EPS0 = 8.8541878128e-14;
const EPS_SI = 11.7 * EPS0;
const EPS_OX = 3.9 * EPS0;
const KT = 8.617333262145e-5 * 300;
const NI = 1e10;
const EG_SI = 1.12;
const CHI_SI = 4.05;
const CHI_OX = 0.95;
const EG_OX = 9;

function mosDevice({ logNa = 17, toxNm = 10, phiM = 4.05, qf10 = 0 } = {}) {
  const Na = 10 ** logNa;
  const tox = toxNm * 1e-7;
  const Qf = qf10 * 1e10 * Q;
  const Cox = EPS_OX / tox;
  const n0 = NI * NI / Na;
  const phiF = KT * Math.log(Na / NI);
  const phiS = CHI_SI + EG_SI / 2 + phiF;
  const phiMS = phiM - phiS;
  const VFB = phiMS - Qf / Cox;
  const VT = VFB + 2 * phiF + Math.sqrt(4 * EPS_SI * Q * Na * phiF) / Cox;
  const xdMax = Math.sqrt(4 * EPS_SI * phiF / (Q * Na));
  const LD = Math.sqrt(EPS_SI * KT / (Q * Na));
  const Ecf = EG_SI / 2 + phiF;

  // Total semiconductor charge for band bending psi (positive = bands bend down).
  function F2(psi, withElectrons = true) {
    const b = psi / KT;
    let f = Math.exp(-b) + b - 1;
    if (withElectrons) f += (n0 / Na) * (Math.exp(b) - b - 1);
    return Math.max(f, 0);
  }
  const A = Math.sqrt(2 * EPS_SI * Q * KT * Na);
  function Qs(psi) {
    return -Math.sign(psi) * A * Math.sqrt(F2(psi, true));
  }
  // Holes plus ionized acceptors only (bulk charge without the inversion electrons).
  function Qb(psi) {
    return -Math.sign(psi) * A * Math.sqrt(F2(psi, false));
  }
  function Qinv(psi) {
    return psi > 0 ? Qs(psi) - Qb(psi) : 0;
  }
  function gateVoltage(psi, deep = false) {
    const charge = deep ? Qb(psi) : Qs(psi);
    return VFB + psi - charge / Cox;
  }
  function solvePsi(VG, deep = false) {
    let lo = -1.5;
    let hi = deep ? 40 : 2 * phiF + 1.2;
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      if (gateVoltage(mid, deep) < VG) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }
  function dQdpsi(fn, psi) {
    const h = 1e-5;
    if (Math.abs(psi) < 2 * h) {
      // Flat band limit: C = eps_s / L_D.
      return -EPS_SI / LD;
    }
    return (fn(psi + h) - fn(psi - h)) / (2 * h);
  }
  function series(c1, c2) {
    return 1 / (1 / c1 + 1 / c2);
  }
  // Low frequency: every carrier follows the AC signal.
  function capLF(VG) {
    const psi = solvePsi(VG);
    return series(Cox, -dQdpsi(Qs, psi));
  }
  // High frequency, slow sweep: inversion electrons follow only the DC sweep,
  // so the depletion edge stops at its strong inversion depth.
  const psiStrong = 2 * phiF;
  function capHF(VG) {
    const psi = solvePsi(VG);
    return series(Cox, -dQdpsi(Qb, Math.min(psi, psiStrong)));
  }
  // Fast sweep: no inversion layer forms at all (deep depletion).
  function capDD(VG) {
    const psi = solvePsi(VG, true);
    return series(Cox, -dQdpsi(Qb, psi));
  }
  const CFB = series(Cox, EPS_SI / LD);
  const Cmin = series(Cox, EPS_SI / xdMax);

  // Subthreshold swing from the exact inversion charge, sampled at psi = 1.5 phiF.
  const psiW = 1.5 * phiF;
  const dpsi = 1e-3;
  const swingExact = (gateVoltage(psiW + dpsi) - gateVoltage(psiW - dpsi)) /
    (Math.log10(-Qinv(psiW + dpsi)) - Math.log10(-Qinv(psiW - dpsi)));
  const CdepW = EPS_SI / Math.sqrt(2 * EPS_SI * psiW / (Q * Na));
  const idealityCourse = 1 + CdepW / Cox;
  const swingCourse = idealityCourse * KT * Math.log(10);

  // Potential profile psi(x) into the Si, by RK4 on d(psi)/dx = -sign * E(psi).
  function profile(psi0, depthCm, steps = 600) {
    const field = psi => Math.sqrt(2) * (KT / LD) * Math.sqrt(F2(psi, true));
    const sign = Math.sign(psi0);
    const dx = depthCm / steps;
    const x = [0];
    const psi = [psi0];
    let p = psi0;
    for (let i = 0; i < steps; i++) {
      const f = q => -sign * field(q) * (Math.sign(q) === sign ? 1 : 0);
      const k1 = f(p);
      const k2 = f(p + dx * k1 / 2);
      const k3 = f(p + dx * k2 / 2);
      const k4 = f(p + dx * k3);
      p += dx * (k1 + 2 * k2 + 2 * k3 + k4) / 6;
      if (Math.sign(p) !== sign) p = 0;
      x.push((i + 1) * dx);
      psi.push(p);
    }
    return { x, psi };
  }

  function state(VG) {
    const psi = solvePsi(VG);
    const qs = Qs(psi);
    const qb = Qb(psi);
    const qi = Qinv(psi);
    const ns = n0 * Math.exp(psi / KT);
    const ps = Na * Math.exp(-psi / KT);
    const phiOx = -(qs + Qf) / Cox;
    let regime;
    if (psi < -0.5 * KT) regime = 'Accumulation';
    else if (psi < 0.5 * KT) regime = 'Flat band';
    else if (psi < phiF) regime = 'Depletion';
    else if (psi < 2 * phiF) regime = 'Weak inversion';
    else regime = 'Strong inversion';
    const xd = psi > 0 ? Math.sqrt(2 * EPS_SI * Math.min(psi, 2 * phiF) / (Q * Na)) : 0;
    return {
      VG, psi, qs, qb, qi, ns, ps, phiOx, regime, xd,
      CLF: capLF(VG), CHF: capHF(VG), CDD: capDD(VG),
    };
  }

  function bandDiagram(VG) {
    const s = state(VG);
    const depth = Math.max(1.6 * xdMax, 8 * LD);
    const prof = profile(s.psi, depth);
    const EcBulk = Ecf;
    const si = prof.x.map((x, i) => {
      const p = prof.psi[i];
      return {
        x: x * 1e7,
        Ec: EcBulk - p,
        Ei: EcBulk - EG_SI / 2 - p,
        Ev: EcBulk - EG_SI - p,
      };
    });
    const EcSurf = EcBulk - s.psi;
    const EcOxSi = EcSurf + (CHI_SI - CHI_OX);
    const EcOxGate = EcOxSi + s.phiOx;
    const EFm = -VG;
    return {
      state: s,
      toxNm,
      depthNm: depth * 1e7,
      si,
      oxide: {
        Ec: [EcOxGate, EcOxSi],
        Ev: [EcOxGate - EG_OX, EcOxSi - EG_OX],
      },
      EFm,
    };
  }

  return {
    Na, tox, Qf, Cox, n0, phiF, phiS, phiMS, VFB, VT, xdMax, LD, CFB, Cmin,
    swingExact, swingCourse, idealityCourse,
    Qs, Qb, Qinv, gateVoltage, solvePsi, capLF, capHF, capDD, state, bandDiagram,
  };
}

if (typeof module !== 'undefined') {
  module.exports = { mosDevice, Q, EPS_SI, EPS_OX, KT, NI };
}
