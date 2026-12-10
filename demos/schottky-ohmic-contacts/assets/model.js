/**
 * Metal–semiconductor contact model built only from EE 216 lecture equations.
 * Course source: "261111 - metal-semiconductor contacts.pdf" (page numbers below)
 * and "260929 - Carriers.pdf" for carrier statistics. 300 K, one dimension.
 *
 * Energies are in eV, voltages in V, lengths in cm (the UI shows nm).
 * Positive V always means forward bias: it lowers the barrier for majority
 * carriers coming from the semiconductor. Transport uses "majority-carrier
 * energy" measured from the metal Fermi level: electron energy for n-type,
 * hole energy (sign-flipped) for p-type.
 */
const PHYS = {
  q: 1.602176634e-19, k: 1.380649e-23, hbar: 1.054571817e-34, m0: 9.1093837015e-31,
  eps0: 8.8541878128e-14, // F/cm
  T: 300,
  Astar: 120, // A cm^-2 K^-2, lecture p.9
};
const KT = PHYS.k * PHYS.T / PHYS.q; // 0.025852 eV

const MATERIALS = {
  Si: {
    label: 'Si', EG: 1.12, chi: 4.05, NC: 2.86e19, NV: 3.10e19, epsr: 11.7,
    mTunnel: { n: 0.26, p: 0.39 },
    cnlAboveEv: 1.12 / 3, // lecture p.12: E_CNL ≈ E_V + E_G/3
  },
  Ge: {
    label: 'Ge', EG: 0.66, chi: 4.0, NC: 1.04e19, NV: 6.0e18, epsr: 16.0,
    mTunnel: { n: 0.12, p: 0.21 },
    cnlAboveEv: 0, // lecture p.13: E_CNL at/below E_V for Ge
  },
};

const METALS = [['Al', 4.28], ['Ti', 4.33], ['W', 4.55], ['Mo', 4.6], ['Au', 5.1], ['Ni', 5.15], ['Pt', 5.65]];
function nearestMetal(phiM) {
  let best = METALS[0];
  for (const m of METALS) if (Math.abs(m[1] - phiM) < Math.abs(best[1] - phiM)) best = m;
  return Math.abs(best[1] - phiM) <= 0.03 ? best[0] : null;
}

function checkRange(name, value, min, max) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`${name} must be a number from ${min} to ${max}.`);
  }
}

/**
 * Inputs: material 'Si'|'Ge', type 'n'|'p', logN (15…20.3), phiM (eV),
 * pinning 0 (ideal) or 1 (fully pinned), bias V (−1…0.5).
 */
function buildContact({ material = 'Si', type = 'n', logN = 16, phiM = 5.15, pinning = 1, bias = 0 } = {}) {
  const mat = MATERIALS[material];
  if (!mat) throw new RangeError('material must be Si or Ge.');
  if (type !== 'n' && type !== 'p') throw new RangeError('type must be n or p.');
  checkRange('logN', logN, 15, 20.31);
  checkRange('phiM (eV)', phiM, 3.6, 5.8);
  checkRange('bias (V)', bias, -1, 0.5);
  const pinned = pinning >= 0.5 ? 1 : 0;

  const N = 10 ** logN;
  const eps = mat.epsr * PHYS.eps0;
  const mStar = mat.mTunnel[type] * PHYS.m0;

  // Carriers lecture: n = N_C e^(−(E_C−E_F)/kT)  ⇒  E_C − E_F = kT ln(N_C/N).
  const xi = KT * Math.log((type === 'n' ? mat.NC : mat.NV) / N); // majority band edge − E_F
  const degenerate = xi < 3 * KT;

  // Lecture p.2: Φ_S = χ + (E_C − E_F).
  const ecMinusEf = type === 'n' ? xi : mat.EG - xi;
  const phiS = mat.chi + ecMinusEf;

  // Lecture p.4 (ideal): qφBn = Φ_M − χ. Lecture p.12 (pinned): qφBn = E_C − E_CNL.
  const phiBnIdeal = phiM - mat.chi;
  const phiBnPinned = mat.EG - mat.cnlAboveEv;
  let phiBn = pinned ? phiBnPinned : phiBnIdeal;
  let clipped = false;
  if (phiBn > mat.EG) { phiBn = mat.EG; clipped = true; }
  if (phiBn < 0) { phiBn = 0; clipped = true; }
  const phiBp = mat.EG - phiBn; // lecture p.4: qφBn + qφBp = E_G
  const phiB = type === 'n' ? phiBn : phiBp;

  // Lecture p.4: qφbi = Φ_M − Φ_S (ideal); in general qφbi = qφB − (E_C − E_F).
  const phiBi = phiB - xi;
  const hasBarrier = phiBi > 0;
  const band = phiBi - bias;           // q(φbi − V)
  const depleted = band > 0;
  // Lecture p.5: x_d = √(2ε(φbi − V)/qN), ℰ_max = qN x_d/ε, φ(x) = qN(x_d − x)²/2ε.
  const xd = depleted ? Math.sqrt((2 * eps * band) / (PHYS.q * N)) : 0;
  const peakField = depleted ? (PHYS.q * N * xd) / eps : 0; // V/cm
  const debye = Math.sqrt((eps * KT) / (PHYS.q * N));       // Diffusion lecture, for the no-barrier sketch
  const edgeBulk = xi + bias;

  function U(xCm) {
    if (xCm < 0) return NaN;
    if (depleted) {
      if (xCm >= xd) return edgeBulk;
      const s = 1 - xCm / xd;
      return edgeBulk + band * s * s;
    }
    return edgeBulk + (phiB - edgeBulk) * Math.exp(-xCm / debye);
  }
  function turningPoint(e) {
    if (!depleted || e >= phiB) return 0;
    if (e <= edgeBulk) return xd;
    return xd * (1 - Math.sqrt(1 - (phiB - e) / band));
  }

  // Lecture p.14: Θ = exp[−(4/3)√(2qm*) φB^(3/2) / (ħ ℰ)] with ℰ = ℰ_max (triangular barrier).
  function thetaAt(fieldVcm) {
    if (!(fieldVcm > 0)) return 0;
    const exponent = (4 / 3) * Math.sqrt(2 * PHYS.q * mStar) * phiB ** 1.5 / (PHYS.hbar * fieldVcm * 100);
    return Math.exp(-exponent);
  }
  const theta = depleted ? thetaAt(peakField) : 1;
  // Triangular barrier width for a carrier at the metal Fermi level: L = φB/ℰ_max.
  const triangleWidth = depleted ? phiB / peakField : 0; // cm

  // Zero-bias field and Θ (used for the tunneling contact resistance).
  const field0 = hasBarrier ? Math.sqrt((2 * PHYS.q * N * phiBi) / eps) : 0;
  const theta0 = hasBarrier ? thetaAt(field0) : 1;

  // Equilibrium exchange currents (each direction).
  // Lecture p.9: J_TE = A*T² e^(−qφB/kT)(e^(qV/kT) − 1)  ⇒  J0,TE = A*T² e^(−qφB/kT).
  // Lecture p.14: J_tunn = q v n Θ with v = √(kT/(2πm*)).
  const vTunnel = Math.sqrt((PHYS.k * PHYS.T) / (2 * Math.PI * mStar)) * 100; // cm/s
  const j0TE = PHYS.Astar * PHYS.T ** 2 * Math.exp(-phiB / KT);
  const j0FE = hasBarrier ? PHYS.q * vTunnel * N * theta0 : 0;

  // Contact resistivity: dJ/dV at V = 0 of J0(e^(qV/kT) − 1) is J0·q/kT, so ρc = (kT/q)/J0.
  const rhoTE = KT / j0TE;
  const rhoFE = j0FE > 0 ? KT / j0FE : Infinity;
  const rhoC = 1 / (1 / rhoTE + (Number.isFinite(rhoFE) ? 1 / rhoFE : 0));

  function thermionicLecture(V) {
    return PHYS.Astar * PHYS.T ** 2 * Math.exp(-phiB / KT) * (Math.exp(V / KT) - 1);
  }

  // Current: with a barrier, a Schottky diode (p.9) in parallel with the tunneling
  // path, treated as an ohmic contact resistance (p.13: I = V/R_C; p.14: ρc).
  // Without a barrier the contact is ohmic: J = V/ρc.
  function currentAt(V) {
    if (!hasBarrier) return V / rhoC;
    return thermionicLecture(V) + (Number.isFinite(rhoFE) ? V / rhoFE : 0);
  }

  function zeroBiasConductance() {
    const total = j0TE + j0FE;
    return { G: 1 / rhoC, rhoC, overFrac: hasBarrier ? j0TE / total : 1, zero: api, rhoTE, rhoFE };
  }

  // Per approach, for a semiconductor majority carrier at the current bias:
  // fraction with enough energy to clear q(φbi − V) (carriers lecture, n ∝ e^(−(E−E_F)/kT)),
  // and the tunneling probability Θ for the rest.
  function crossingOdds() {
    if (!depleted) return { pOver: 1, pThrough: 0 };
    const pOver = Math.min(1, Math.exp(-band / KT));
    return { pOver, pThrough: (1 - pOver) * theta };
  }

  function transmission(e) {
    if (!depleted || e >= phiB) return 1;
    if (e < edgeBulk) return 0;
    return theta;
  }

  const api = {
    material, type, mat, N, logN, phiM, pinning: pinned, bias, eps, xi, degenerate,
    ecMinusEf, phiS, phiBnIdeal, phiBnPinned, phiBn, phiBp, phiB, phiBi, hasBarrier, band,
    depleted, xd, peakField, debye, edgeBulk, clipped, theta, theta0, triangleWidth,
    vTunnel, j0TE, j0FE, rhoTE, rhoFE, rhoC,
    U, turningPoint, transmission, currentAt, thermionicLecture, zeroBiasConductance, crossingOdds,
    interfaceDipole: phiM - mat.chi - phiBn,
  };
  return api;
}

function mechanismOf(g) {
  const c = g.zero;
  if (!c.hasBarrier) return 'none';
  const r = c.j0FE / c.j0TE;
  if (r < 0.1) return 'TE';
  if (r > 10) return 'FE';
  return 'TFE';
}
const MECHANISM_LABEL = {
  none: 'No barrier',
  TE: 'Thermionic emission',
  TFE: 'Mixed: thermionic-field',
  FE: 'Field emission (tunneling)',
};

function classify(contact) {
  const g = contact.zeroBiasConductance();
  const ratio = Math.abs(contact.currentAt(0.2) / contact.currentAt(-0.2));
  const verdict = ratio < 2 ? 'Ohmic' : ratio < 30 ? 'Weakly rectifying' : 'Rectifying (Schottky)';
  return { ...g, ratio, verdict, mechanism: mechanismOf(g) };
}

if (typeof module !== 'undefined') module.exports = { buildContact, classify, mechanismOf, MECHANISM_LABEL, MATERIALS, METALS, PHYS, KT, nearestMetal };
