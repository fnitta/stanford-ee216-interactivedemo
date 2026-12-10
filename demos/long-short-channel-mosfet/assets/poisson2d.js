// 2-D Poisson solver for an n-MOSFET cross-section, finite volumes on a graded grid.
// Coordinates: x = depth (cm, 0 at the SiO2/Si interface, negative in the oxide),
// y = along the channel (cm, source edge at 0, drain edge at L).
// Unknown: psi = electrostatic potential relative to the intrinsic level (V).
// Holes p = ni e^{-psi/Vt} (body grounded, hole current neglected). Electrons n = ni e^{(psi - phi_n)/Vt}
// with the electron quasi-Fermi potential phi_n(x, y) from the 2-D electron continuity equation
// (drift-diffusion, Scharfetter-Gummel). Boltzmann statistics. Poisson and continuity alternate
// (Gummel's method) until phi_n settles. Linear systems use banded Gaussian elimination.

const XJ = 20e-7;       // source/drain junction depth, cm
const ND_SD = 1e20;     // n+ doping, cm^-3

function gradedGrid(a, b, refine, h0, growth, hmax) {
  const pts = [a];
  let z = a;
  while (z < b) {
    const d = Math.min(...refine.map(r => Math.abs(z - r)));
    const h = Math.min(hmax, h0 + growth * d);
    z = Math.min(b, z + h);
    if (b - z < 0.3 * h) z = b;
    pts.push(z);
  }
  return pts;
}

function makeGrid({ Na, tox, L }) {
  const Vt = KT;
  const phiF = Vt * Math.log(Na / NI);
  const Vbi = Vt * Math.log(ND_SD * Na / (NI * NI));
  const wMax = Math.sqrt(2 * EPS_SI * (Vbi + 1.6) / (Q * Na));
  const D = Math.max(XJ + 1.4 * wMax, 3 * Math.sqrt(4 * EPS_SI * phiF / (Q * Na)), 80e-7);
  const Ls = Math.max(35e-7, 0.25 * L);
  const nOx = 3;
  const xs = [];
  for (let i = 0; i < nOx; i++) xs.push(-tox + tox * i / nOx);
  xs.push(...gradedGrid(0, D, [0, XJ], 0.3e-7, 0.22, D / 14));
  const ys = gradedGrid(-Ls, L + Ls, [0, L], 0.4e-7, 0.22, Math.max(L / 16, 4e-7));
  return { xs, ys, D, Ls, nOx, phiF, Vbi };
}

// Map a position on a new grid of channel length L to the matching position on an old one
// of length L0: the channel stretches, the source and drain sides keep their distances.
function mapY(y, L, L0) {
  return y <= 0 ? y : y >= L ? L0 + (y - L) : y * L0 / L;
}
function locate(arr, v) {
  if (v <= arr[0]) return [0, 0];
  const n = arr.length;
  if (v >= arr[n - 1]) return [n - 2, 1];
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (arr[m] <= v) lo = m; else hi = m; }
  return [lo, (v - arr[lo]) / (arr[lo + 1] - arr[lo])];
}
// Interpolate an old solution onto a new grid, as a starting point for Newton.
function remapPsi(old, xs, ys, L) {
  return remapField(old, old.psi, xs, ys, L);
}
function remapField(old, field, xs, ys, L) {
  const out = new Float64Array(xs.length * ys.length);
  const ox = old.xs;
  const oy = old.ys;
  const onx = ox.length;
  for (let j = 0; j < ys.length; j++) {
    const [jj, ty] = locate(oy, mapY(ys[j], L, old.L));
    for (let i = 0; i < xs.length; i++) {
      // Oxide nodes map by fraction of the oxide, silicon nodes by depth.
      const xo = xs[i] < 0 ? xs[i] / -xs[0] * -ox[0] : xs[i];
      const [ii, tx] = locate(ox, xo);
      const a = field[jj * onx + ii];
      const b = field[jj * onx + ii + 1];
      const c = field[(jj + 1) * onx + ii];
      const d = field[(jj + 1) * onx + ii + 1];
      out[j * xs.length + i] = (1 - ty) * ((1 - tx) * a + tx * b) + ty * ((1 - tx) * c + tx * d);
    }
  }
  return out;
}

// Geometry and contact values depend only on (N_A, x_ox, L, V_GS, V_DS). The self-consistent loop calls
// the solver many times with the same ones, so the setup and the matrix buffers are kept between calls.
let setupMemo = null;
function solveMosfet2D(params, guess, phiNy, tol = 1e-7) {
  const { Na, tox, L, VGS, VDS, gateOffset } = params;
  const key = [Na, tox, L, VGS, VDS, gateOffset].join('|');
  if (!setupMemo || setupMemo.key !== key) setupMemo = { key, ...setupMosfet2D(params) };
  return newtonMosfet2D(params, setupMemo, guess, phiNy, tol);
}

function setupMosfet2D({ Na, tox, L, VGS, VDS, gateOffset }) {
  const Vt = KT;
  const g = makeGrid({ Na, tox, L });
  const { xs, ys, nOx } = g;
  const nx = xs.length;
  const ny = ys.length;
  const N = nx * ny;
  const id = (i, j) => j * nx + i;
  const psiN = Vt * Math.log(ND_SD / NI);
  const psiP = -Vt * Math.log(Na / NI);
  const psiGate = VGS + gateOffset;

  // Node classification.
  const inSi = i => xs[i] >= 0;
  const isNplus = (i, j) => inSi(i) && xs[i] <= XJ + 1e-12 && (ys[j] <= 0 || ys[j] >= L);
  const dir = new Float64Array(N).fill(NaN);
  for (let j = 0; j < ny; j++) {
    if (ys[j] >= 0 && ys[j] <= L) dir[id(0, j)] = psiGate;          // gate contact
    dir[id(nx - 1, j)] = psiP;                                       // neutral body
  }
  for (let i = 0; i < nx; i++) {
    if (isNplus(i, 0)) dir[id(i, 0)] = psiN;                         // source contact
    if (isNplus(i, ny - 1)) dir[id(i, ny - 1)] = psiN + VDS;         // drain contact
  }

  // Finite-volume geometry.
  const epsInt = i => (xs[i + 1] <= 0 ? EPS_OX : EPS_SI);           // interval i..i+1 in x
  const hx = i => xs[i + 1] - xs[i];
  const hy = j => ys[j + 1] - ys[j];
  const cx = new Float64Array(N);  // coupling to node (i+1, j)
  const cy = new Float64Array(N);  // coupling to node (i, j+1)
  const area = new Float64Array(N); // silicon area of the control volume
  const dop = new Float64Array(N);
  for (let j = 0; j < ny; j++) {
    const wy = (j > 0 ? hy(j - 1) / 2 : 0) + (j < ny - 1 ? hy(j) / 2 : 0);
    for (let i = 0; i < nx; i++) {
      const k = id(i, j);
      if (i < nx - 1) cx[k] = epsInt(i) * wy / hx(i);
      if (j < ny - 1) {
        let s = 0;
        if (i > 0) s += epsInt(i - 1) * hx(i - 1) / 2;
        if (i < nx - 1) s += epsInt(i) * hx(i) / 2;
        cy[k] = s / hy(j);
      }
      let siH = 0;
      if (i > 0 && xs[i] > 0) siH += hx(i - 1) / 2;
      if (i < nx - 1 && xs[i + 1] > 0) siH += hx(i) / 2;
      area[k] = siH * wy;
      dop[k] = isNplus(i, j) ? ND_SD : -Na;
    }
  }
  // Electron continuity: edge factors (width / spacing) between silicon nodes, and contact densities.
  const gxE = new Float64Array(N);
  const gyE = new Float64Array(N);
  const dirE = new Float64Array(N).fill(NaN);
  for (let j = 0; j < ny; j++) {
    const wy = (j > 0 ? hy(j - 1) / 2 : 0) + (j < ny - 1 ? hy(j) / 2 : 0);
    for (let i = 0; i < nx; i++) {
      const k = id(i, j);
      if (!inSi(i)) continue;
      if (i < nx - 1) gxE[k] = wy / hx(i);
      if (j < ny - 1) gyE[k] = (area[k] / wy) / hy(j);
    }
  }
  for (let i = 0; i < nx; i++) {
    if (isNplus(i, 0)) dirE[id(i, 0)] = ND_SD;                       // source contact
    if (isNplus(i, ny - 1)) dirE[id(i, ny - 1)] = ND_SD;             // drain contact
  }
  for (let j = 0; j < ny; j++) dirE[id(nx - 1, j)] = NI * NI / Na;   // body contact
  const bw = nx;
  return {
    g, xs, ys, nOx, nx, ny, N, psiN, psiP, dir, cx, cy, area, dop, hxArr: xs.slice(1).map((v, i) => v - xs[i]),
    band: new Float64Array(N * (2 * bw + 1)), rhs: new Float64Array(N),
    gxE, gyE, dirE, bandE: new Float64Array(N * (2 * bw + 1)), rhsE: new Float64Array(N),
  };
}

function newtonMosfet2D({ Na, L, VDS }, S, guess, phiNy, tol) {
  const Vt = KT;
  const { g, xs, ys, nOx, nx, ny, N, psiN, psiP, dir, cx, cy, area, dop, band, rhs } = S;
  const id = (i, j) => j * nx + i;
  const inSi = i => xs[i] >= 0;
  const isNplus = (i, j) => inSi(i) && xs[i] <= XJ + 1e-12 && (ys[j] <= 0 || ys[j] >= L);
  const nodeMode = phiNy && phiNy.length === N;
  const Vn = nodeMode ? (j => phiNy[j * nx + nOx]) : phiNy ? (j => phiNy[j]) : (j => (ys[j] < L / 2 ? 0 : VDS));
  const hx = i => xs[i + 1] - xs[i];

  const psi = new Float64Array(N);
  const same = guess && guess.L === L && guess.xs.length === nx && guess.ys.length === ny &&
    guess.xs.every((v, i) => v === xs[i]) && guess.ys.every((v, j) => v === ys[j]);
  if (guess && !same) {
    psi.set(remapPsi(guess, xs, ys, L));
  } else if (guess) {
    psi.set(guess.psi);
    // Move the drain side by the change in V_DS so Newton starts close.
    const dV = VDS - guess.VDS;
    if (dV !== 0 && !phiNy) {
      for (let j = 0; j < ny; j++) {
        if (ys[j] < L / 2) continue;
        const w = ys[j] >= L ? 1 : (ys[j] - L / 2) / (L / 2);
        for (let i = 0; i < nx; i++) if (inSi(i)) psi[id(i, j)] += dV * w;
      }
    }
  } else {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = id(i, j);
      psi[k] = !inSi(i) ? psiP : isNplus(i, j) ? psiN + Vn(j) : psiP;
    }
  }
  for (let k = 0; k < N; k++) if (!Number.isNaN(dir[k])) psi[k] = dir[k];

  const b = nx;
  const W = 2 * b + 1;
  const QI = Q;
  let iters = 0;
  let lastMax = 0;
  const vnRow = new Float64Array(ny);
  for (let j = 0; j < ny; j++) vnRow[j] = Vn(j);
  for (; iters < 80; iters++) {
    band.fill(0);
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        const row = k * W + b;
        if (dir[k] === dir[k]) { band[row] = 1; rhs[k] = 0; continue; }
        const vn = nodeMode ? phiNy[k] : vnRow[j];
        const pk0 = psi[k];
        let f = 0;
        let diag = 0;
        let c;
        // A neighbour on a contact has a zero Newton update, so its matrix entry is left out.
        // That keeps the matrix symmetric without changing the solution.
        if (i < nx - 1) { c = cx[k]; f += c * (psi[k + 1] - pk0); diag -= c; if (dir[k + 1] !== dir[k + 1]) band[row + 1] += c; }
        if (i > 0) { c = cx[k - 1]; f += c * (psi[k - 1] - pk0); diag -= c; if (dir[k - 1] !== dir[k - 1]) band[row - 1] += c; }
        if (j < ny - 1) { c = cy[k]; f += c * (psi[k + nx] - pk0); diag -= c; if (dir[k + nx] !== dir[k + nx]) band[row + nx] += c; }
        if (j > 0) { c = cy[k - nx]; f += c * (psi[k - nx] - pk0); diag -= c; if (dir[k - nx] !== dir[k - nx]) band[row - nx] += c; }
        if (area[k] > 0) {
          const p = NI * Math.exp(-pk0 / Vt);
          const n = NI * Math.exp((pk0 - vn) / Vt);
          f += QI * area[k] * (p - n + dop[k]);
          diag += QI * area[k] * (-(p + n) / Vt);
        }
        band[row] += diag;
        rhs[k] = -f;
      }
    }
    // Banded Gaussian elimination without pivoting (the Jacobian is diagonally dominant).
    // Element (r, c) of the matrix sits at band[r * W + b - r + c]. The matrix is symmetric, so
    // entry (r, k) equals (k, r) and only the upper half of the band needs updating.
    for (let k = 0; k < N; k++) {
      const baseK = k * W + b - k;
      const pk = band[baseK + k];
      const last = Math.min(N - 1, k + b);
      const rk = rhs[k];
      for (let r = k + 1; r <= last; r++) {
        const m = band[baseK + r];
        if (m === 0) continue;
        const fac = m / pk;
        const baseR = r * W + b - r;
        for (let c = r; c <= last; c++) band[baseR + c] -= fac * band[baseK + c];
        rhs[r] -= fac * rk;
      }
    }
    let maxD = 0;
    for (let k = N - 1; k >= 0; k--) {
      let s = rhs[k];
      const last = Math.min(N - 1, k + b);
      const baseK = k * W + b - k;
      for (let c = k + 1; c <= last; c++) s -= band[baseK + c] * rhs[c];
      rhs[k] = s / band[k * W + b];
    }
    for (let k = 0; k < N; k++) {
      const d = Math.max(-0.3, Math.min(0.3, rhs[k]));
      psi[k] += d;
      maxD = Math.max(maxD, Math.abs(d));
    }
    lastMax = maxD;
    if (maxD < tol) { iters++; break; }
  }

  // Surface potential along y and the subthreshold current
  // I_D/W = q mu Vt (1 - e^{-VDS/Vt}) / integral_0^L dy / integral n_i e^{psi/Vt} dx.
  const iSurf = nOx;
  const surface = ys.map((y, j) => ({ y, psi: psi[id(iSurf, j)] }));
  // N0(y) = integral of n_i e^{psi/Vt} over depth: electrons per area if the quasi-Fermi level were 0.
  const Ny = [];
  for (let j = 0; j < ny; j++) {
    if (ys[j] < 0 || ys[j] > L) continue;
    let s = 0;
    for (let i = iSurf; i < nx - 1; i++) {
      const a1 = NI * Math.exp(psi[id(i, j)] / Vt);
      const a2 = NI * Math.exp(psi[id(i + 1, j)] / Vt);
      s += 0.5 * (a1 + a2) * hx(i);
    }
    Ny.push({ j, y: ys[j], n: s });
  }
  return { grid: g, psi, VDS, nx, ny, xs, ys, surface, Ny, iters, converged: lastMax < tol, psiN, psiP, Na, L };
}


function bern(x) {
  // Bernoulli function B(x) = x / (e^x - 1).
  return Math.abs(x) < 1e-8 ? 1 - x / 2 : x / Math.expm1(x);
}

// 2-D electron continuity, div J_n = 0, for a fixed potential psi. Scharfetter-Gummel flux between
// neighbours a and b: J/q = mu Vt (w/h) [n_b B(d) - n_a B(-d)], d = (psi_b - psi_a)/Vt.
// Velocity saturation as in Lecture 10, p. 4: mu = mu_n / (1 + E/E_c), E_c = v_sat/mu_n, with E the
// quasi-Fermi field along each edge from the previous pass.
// Contacts: n = N_D at the source and drain, n = n_i^2/N_A at the body. No flux into the oxide.
function electronSolve(S, psi, phiN, mu, vsat) {
  const { xs, ys, nx, ny, N, gxE, gyE, dirE, bandE: band, rhsE: rhs } = S;
  const Vt = KT;
  const Ec = vsat / mu;
  const b = nx;
  const W = 2 * b + 1;
  band.fill(0);
  rhs.fill(0);
  const edgeMu = (ka, kb, h) => mu / (1 + Math.abs(phiN[kb] - phiN[ka]) / h / Ec);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      const row = k * W + b;
      if (xs[i] < 0) { band[row] = 1; continue; }
      if (dirE[k] === dirE[k]) { band[row] = 1; rhs[k] = dirE[k]; continue; }
      let diag = 0;
      const link = (kn, g, h) => {
        const G = edgeMu(k, kn, h) * Vt * g;
        const d = (psi[kn] - psi[k]) / Vt;
        const off = G * bern(d);
        diag -= G * bern(-d);
        if (dirE[kn] === dirE[kn]) rhs[k] -= off * dirE[kn];
        else band[row + (kn - k)] += off;
      };
      if (i < nx - 1 && gxE[k] > 0) link(k + 1, gxE[k], xs[i + 1] - xs[i]);
      if (i > 0 && gxE[k - 1] > 0) link(k - 1, gxE[k - 1], xs[i] - xs[i - 1]);
      if (j < ny - 1 && gyE[k] > 0) link(k + nx, gyE[k], ys[j + 1] - ys[j]);
      if (j > 0 && gyE[k - nx] > 0) link(k - nx, gyE[k - nx], ys[j] - ys[j - 1]);
      band[row] = diag;
    }
  }
  // Banded Gaussian elimination without pivoting. The Scharfetter-Gummel matrix is an M-matrix,
  // for which this is stable and keeps every density accurate to its own scale.
  for (let k = 0; k < N; k++) {
    const baseK = k * W + b - k;
    const pk = band[baseK + k];
    const last = Math.min(N - 1, k + b);
    const rk = rhs[k];
    for (let r = k + 1; r <= last; r++) {
      const baseR = r * W + b - r;
      const m = band[baseR + k];
      if (m === 0) continue;
      const fac = m / pk;
      for (let c = k + 1; c <= last; c++) band[baseR + c] -= fac * band[baseK + c];
      rhs[r] -= fac * rk;
    }
  }
  const n = new Float64Array(N);
  for (let k = N - 1; k >= 0; k--) {
    const baseK = k * W + b - k;
    let sum = rhs[k];
    const last = Math.min(N - 1, k + b);
    for (let c = k + 1; c <= last; c++) sum -= band[baseK + c] * n[c];
    n[k] = sum / band[baseK + k];
  }
  return n;
}

// Electron current per width (A/cm) crossing the column between y-index j and j + 1.
function columnCurrent(S, psi, phiN, n, j, mu, vsat) {
  const { xs, ys, nx, gyE } = S;
  const Vt = KT;
  const Ec = vsat / mu;
  const h = ys[j + 1] - ys[j];
  let sum = 0;
  for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    if (xs[i] < 0 || !(gyE[k] > 0)) continue;
    const kn = k + nx;
    const m = mu / (1 + Math.abs(phiN[kn] - phiN[k]) / h / Ec);
    const d = (psi[kn] - psi[k]) / Vt;
    sum += m * Vt * gyE[k] * (n[kn] * bern(d) - n[k] * bern(-d));
  }
  return -Q * sum; // electrons flow source to drain, so the current runs drain to source
}

// Gummel loop: Poisson with phi_n fixed, then electron continuity with psi fixed, until phi_n settles.
// Anderson mixing on phi_n speeds it up.
function simulateMosfet(params, warm, mu, vsat) {
  const L = params.L;
  const VDS = params.VDS;
  // Run Poisson once with a starting phi_n so the shared setup exists.
  const g = makeGrid({ Na: params.Na, tox: params.tox, L });
  const nx = g.xs.length;
  const ny = g.ys.length;
  const N = nx * ny;
  let phiN = new Float64Array(N);
  if (warm && warm.phiN && warm.phiN.length === warm.sol.psi.length) {
    const m = remapField(warm.sol, warm.phiN, g.xs, g.ys, L);
    const scale = VDS / (warm.VDS || 1);
    for (let k = 0; k < N; k++) phiN[k] = Math.min(VDS, Math.max(0, m[k] * scale));
  } else {
    for (let j = 0; j < ny; j++) {
      const y = g.ys[j];
      const v = y <= 0 ? 0 : y >= L ? VDS : VDS * y / L;
      for (let i = 0; i < nx; i++) phiN[j * nx + i] = v;
    }
  }
  let sol = null;
  let n = null;
  let loops = 0;
  let newton = 0;
  let maxD = 1;
  let guess = warm && warm.sol;
  const hist = [];
  const Vt = KT;
  for (; loops < 80; loops++) {
    sol = solveMosfet2D(params, guess, phiN, Math.min(1e-4, Math.max(1e-7, maxD * 1e-2)));
    newton += sol.iters;
    guess = sol;
    const S = setupMemo;
    n = electronSolve(S, sol.psi, phiN, mu, vsat);
    const f = new Float64Array(N);
    maxD = 0;
    for (let k = 0; k < N; k++) {
      if (g.xs[k % nx] < 0) continue;
      const nk = Math.max(n[k], 1e-30);
      const next = Math.min(VDS, Math.max(0, sol.psi[k] - Vt * Math.log(nk / NI)));
      f[k] = next - phiN[k];
      // Only places with electrons matter for the charge; elsewhere phi_n has no effect.
      if (nk > 1e10) maxD = Math.max(maxD, Math.abs(f[k]));
    }
    if (maxD < 2e-4) {
      if (sol.iters > 1) { sol = solveMosfet2D(params, sol, phiN); newton += sol.iters; }
      loops++;
      break;
    }
    hist.push({ x: Float64Array.from(phiN), f });
    if (hist.length > 5) hist.shift();
    const beta = 0.5;
    const mH = hist.length - 1;
    let xNew = Float64Array.from(phiN, (v, k) => v + beta * f[k]);
    if (mH > 0) {
      const dF = [];
      const dX = [];
      for (let q = 0; q < mH; q++) {
        dF.push(hist[q + 1].f.map((v, k) => v - hist[q].f[k]));
        dX.push(hist[q + 1].x.map((v, k) => v - hist[q].x[k]));
      }
      const A = [];
      const bb = [];
      for (let a = 0; a < mH; a++) {
        A.push([]);
        for (let c = 0; c < mH; c++) {
          let t = 0;
          for (let k = 0; k < N; k++) t += dF[a][k] * dF[c][k];
          A[a].push(t * (a === c ? 1 + 1e-10 : 1) + 1e-30);
        }
        let t = 0;
        for (let k = 0; k < N; k++) t += dF[a][k] * f[k];
        bb.push(t);
      }
      for (let a = 0; a < mH; a++) {
        for (let r = a + 1; r < mH; r++) {
          const q = A[r][a] / A[a][a];
          for (let c = a; c < mH; c++) A[r][c] -= q * A[a][c];
          bb[r] -= q * bb[a];
        }
      }
      const gam = new Array(mH).fill(0);
      for (let a = mH - 1; a >= 0; a--) {
        let t = bb[a];
        for (let c = a + 1; c < mH; c++) t -= A[a][c] * gam[c];
        gam[a] = t / A[a][a];
      }
      if (gam.every(Number.isFinite)) {
        xNew = Float64Array.from(phiN, (v, k) => {
          let x = v + beta * f[k];
          for (let q = 0; q < mH; q++) x -= gam[q] * (dX[q][k] + beta * dF[q][k]);
          return x;
        });
      }
    }
    for (let k = 0; k < N; k++) phiN[k] = Math.min(VDS, Math.max(0, xNew[k]));
  }
  const S = setupMemo;
  n = electronSolve(S, sol.psi, phiN, mu, vsat);
  // Current through the middle of the channel.
  let jm = 0;
  for (let j = 0; j < ny - 1; j++) if (Math.abs(g.ys[j] - L / 2) < Math.abs(g.ys[jm] - L / 2)) jm = j;
  const I = columnCurrent(S, sol.psi, phiN, n, jm, mu, vsat);
  // Surface quasi-Fermi level and electrons per area along the channel, for the drawings.
  const iS = g.nOx;
  const phiNs = new Float64Array(ny);
  const ns = new Float64Array(ny);
  for (let j = 0; j < ny; j++) {
    phiNs[j] = phiN[j * nx + iS];
    let t = 0;
    for (let i = iS; i < nx - 1; i++) t += 0.5 * (n[j * nx + i] + n[j * nx + i + 1]) * (g.xs[i + 1] - g.xs[i]);
    ns[j] = t;
  }
  return { sol, I, phiN, phiNs, n, ns, VDS, loops, newton, converged: maxD < 2e-4, jm };
}

if (typeof module !== 'undefined') module.exports = { solveMosfet2D, simulateMosfet, makeGrid, XJ, ND_SD };
