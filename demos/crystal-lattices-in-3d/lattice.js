/*
 * lattice.js — crystal-structure physics for the EE 216 crystal lattice demo.
 * Pure functions, no DOM. Works in the browser (window.Lattice) and in Node
 * (module.exports) so the numbers can be checked from the command line.
 *
 * Length convention inside this file: positions are in units of the cubic
 * lattice constant a (fractional coordinates). Conversions to physical units
 * happen only in the "physical" helpers, which take a in angstroms (Å).
 */
(function (root) {
  'use strict';

  const N_AVOGADRO = 6.02214076e23; // 1/mol
  const ANGSTROM_TO_CM = 1e-8;      // 1 Å = 1e-8 cm
  const EPS = 1e-9;

  const FCC_BASIS = [[0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0]];
  const Q = [0.25, 0.25, 0.25];

  /*
   * Each structure = cubic Bravais lattice + basis.
   * basis:    fractional positions of the atoms that belong to ONE conventional cell
   * sublat:   which sublattice each basis atom belongs to (0 = first FCC, 1 = shifted FCC)
   * nnFactor: nearest-neighbour distance / a
   * cn:       coordination number (number of nearest neighbours)
   */
  const STRUCTURES = {
    sc: {
      name: 'Simple cubic (SC)', bravais: 'Simple cubic', basisDesc: '1 atom at (0,0,0)',
      basis: [[0, 0, 0]], sublat: [0], nnFactor: 1, cn: 6, bonded: false,
    },
    bcc: {
      name: 'Body-centered cubic (BCC)', bravais: 'Simple cubic with 2-atom basis (or BCC Bravais lattice)',
      basisDesc: '1 atom per BCC lattice point',
      basis: [[0, 0, 0], [0.5, 0.5, 0.5]], sublat: [0, 0], nnFactor: Math.sqrt(3) / 2, cn: 8, bonded: false,
    },
    fcc: {
      name: 'Face-centered cubic (FCC)', bravais: 'FCC', basisDesc: '1 atom per FCC lattice point',
      basis: FCC_BASIS, sublat: [0, 0, 0, 0], nnFactor: 1 / Math.SQRT2, cn: 12, bonded: false,
    },
    diamond: {
      name: 'Diamond (C, Si, Ge)', bravais: 'FCC', basisDesc: '2 identical atoms: (0,0,0) and (¼,¼,¼)·a',
      basis: FCC_BASIS.concat(FCC_BASIS.map(p => add(p, Q))), sublat: [0, 0, 0, 0, 1, 1, 1, 1],
      nnFactor: Math.sqrt(3) / 4, cn: 4, bonded: true,
    },
    zincblende: {
      name: 'Zincblende (GaAs, InP, …)', bravais: 'FCC', basisDesc: '2 different atoms: cation at (0,0,0), anion at (¼,¼,¼)·a',
      basis: FCC_BASIS.concat(FCC_BASIS.map(p => add(p, Q))), sublat: [0, 0, 0, 0, 1, 1, 1, 1],
      nnFactor: Math.sqrt(3) / 4, cn: 4, bonded: true,
    },
  };

  /*
   * Material data, 300 K. a in Å, M in g/mol (one entry per sublattice),
   * Eg in eV, rho = handbook mass density in g/cm³ (used only as a check).
   * Sources: Sze & Ng, Physics of Semiconductor Devices, 3rd ed., App. F/G;
   * Ioffe Institute NSM database; Kittel, Intro. to Solid State Physics, 8th ed., Ch. 1.
   */
  const MATERIALS = [
    { id: 'Po', name: 'Polonium (α-Po)', structure: 'sc', a: 3.359, M: [208.98], el: ['Po'], rho: 9.20, Eg: null, family: 'metal' },
    { id: 'Fe', name: 'Iron (α-Fe)', structure: 'bcc', a: 2.8665, M: [55.845], el: ['Fe'], rho: 7.87, Eg: null, family: 'metal' },
    { id: 'W', name: 'Tungsten', structure: 'bcc', a: 3.165, M: [183.84], el: ['W'], rho: 19.25, Eg: null, family: 'metal' },
    { id: 'Cu', name: 'Copper', structure: 'fcc', a: 3.615, M: [63.546], el: ['Cu'], rho: 8.96, Eg: null, family: 'metal' },
    { id: 'Al', name: 'Aluminum', structure: 'fcc', a: 4.0495, M: [26.982], el: ['Al'], rho: 2.70, Eg: null, family: 'metal' },
    { id: 'C', name: 'Diamond (C)', structure: 'diamond', a: 3.567, M: [12.011, 12.011], el: ['C', 'C'], rho: 3.515, Eg: 5.47, gap: 'indirect', family: 'IV' },
    { id: 'Si', name: 'Silicon (Si)', structure: 'diamond', a: 5.431, M: [28.086, 28.086], el: ['Si', 'Si'], rho: 2.329, Eg: 1.12, gap: 'indirect', family: 'IV' },
    { id: 'Ge', name: 'Germanium (Ge)', structure: 'diamond', a: 5.658, M: [72.63, 72.63], el: ['Ge', 'Ge'], rho: 5.323, Eg: 0.66, gap: 'indirect', family: 'IV' },
    { id: 'Sn', name: 'Grey tin (α-Sn)', structure: 'diamond', a: 6.489, M: [118.71, 118.71], el: ['Sn', 'Sn'], rho: 5.77, Eg: 0.0, gap: 'zero-gap semimetal', family: 'IV' },
    { id: 'GaP', name: 'Gallium phosphide (GaP)', structure: 'zincblende', a: 5.451, M: [69.723, 30.974], el: ['Ga', 'P'], rho: 4.138, Eg: 2.26, gap: 'indirect', family: 'III-V' },
    { id: 'AlAs', name: 'Aluminum arsenide (AlAs)', structure: 'zincblende', a: 5.661, M: [26.982, 74.922], el: ['Al', 'As'], rho: 3.76, Eg: 2.16, gap: 'indirect', family: 'III-V' },
    { id: 'GaAs', name: 'Gallium arsenide (GaAs)', structure: 'zincblende', a: 5.653, M: [69.723, 74.922], el: ['Ga', 'As'], rho: 5.317, Eg: 1.42, gap: 'direct', family: 'III-V' },
    { id: 'InP', name: 'Indium phosphide (InP)', structure: 'zincblende', a: 5.869, M: [114.818, 30.974], el: ['In', 'P'], rho: 4.81, Eg: 1.34, gap: 'direct', family: 'III-V' },
    { id: 'InAs', name: 'Indium arsenide (InAs)', structure: 'zincblende', a: 6.058, M: [114.818, 74.922], el: ['In', 'As'], rho: 5.67, Eg: 0.354, gap: 'direct', family: 'III-V' },
  ];

  // ---------- small vector helpers ----------
  function add(p, q) { return [p[0] + q[0], p[1] + q[1], p[2] + q[2]]; }
  function sub(p, q) { return [p[0] - q[0], p[1] - q[1], p[2] - q[2]]; }
  function dot(p, q) { return p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; }
  function norm(p) { return Math.sqrt(dot(p, p)); }
  function frac(x) { const f = x - Math.floor(x + EPS); return Math.abs(f) < EPS ? 0 : f; }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; }
  function gcd3(h, k, l) { return gcd(gcd(h, k), l); }

  // ---------- unit-cell quantities (dimensionless, in units of a) ----------
  function cellInfo(structKey) {
    const s = STRUCTURES[structKey];
    const n = s.basis.length;                    // atoms per conventional cell
    const rTouch = s.nnFactor / 2;               // hard-sphere radius / a (spheres touch along NN direction)
    const apf = n * (4 / 3) * Math.PI * Math.pow(rTouch, 3); // atomic packing fraction (a³ = 1)
    return { atomsPerCell: n, cn: s.cn, nnFactor: s.nnFactor, rTouch, apf };
  }

  // ---------- physical quantities from a (Å) ----------
  function physical(structKey, aAngstrom, molarMasses) {
    const s = STRUCTURES[structKey];
    const info = cellInfo(structKey);
    const aCm = aAngstrom * ANGSTROM_TO_CM;
    const vCell = Math.pow(aCm, 3);                           // cm³
    const nAtoms = info.atomsPerCell / vCell;                 // atoms/cm³
    let massPerCell = null;                                   // g
    if (molarMasses) {
      let mSum = 0;
      s.sublat.forEach(sl => { mSum += molarMasses[Math.min(sl, molarMasses.length - 1)]; });
      massPerCell = mSum / N_AVOGADRO;
    }
    return {
      aCm, vCell, nAtoms,
      nnDist: info.nnFactor * aAngstrom,                      // Å
      rho: massPerCell === null ? null : massPerCell / vCell, // g/cm³
    };
  }

  /*
   * Lattice planes (hkl) for a cubic structure with a basis.
   * Every basis atom r_i lies on a plane h·x + k·y + l·z = c with c = h x_i + k y_i + l z_i.
   * Planes with the same frac(c) are copies of each other translated by a lattice vector,
   * and that family repeats with spacing a/√(h²+k²+l²) (for coprime h,k,l).
   * Per conventional cell volume a³ there are count_j atoms on layer j, so the areal density
   * of that layer is   σ_j = count_j / a³ × a/√s = count_j / (a² √s).
   */
  function planeLayers(structKey, h, k, l) {
    const g = gcd3(h, k, l);
    if (g === 0) return null;
    const hr = h / g, kr = k / g, lr = l / g;
    const s = hr * hr + kr * kr + lr * lr;
    const st = STRUCTURES[structKey];
    const groups = new Map();
    st.basis.forEach((p, i) => {
      const c = Math.round(frac(hr * p[0] + kr * p[1] + lr * p[2]) * 1e6) / 1e6;
      const key = c.toFixed(6);
      if (!groups.has(key)) groups.set(key, { offset: c, count: 0, sublats: new Set() });
      const gr = groups.get(key);
      gr.count++; gr.sublats.add(st.sublat[i]);
    });
    const layers = Array.from(groups.values()).sort((a, b) => a.offset - b.offset).map(gr => ({
      offset: gr.offset,                  // position of layer within one period, in units of a/√s · √s… (c value)
      count: gr.count,
      sigmaA2: gr.count / Math.sqrt(s),   // atoms per a²
      sublats: Array.from(gr.sublats).sort(),
    }));
    return { h: hr, k: kr, l: lr, g, s, dFactor: 1 / Math.sqrt(s), layers };
  }

  // Densest single layer of a plane family, in atoms/cm².
  function maxPlanarDensity(structKey, h, k, l, aAngstrom) {
    const pl = planeLayers(structKey, h, k, l);
    const aCm = aAngstrom * ANGSTROM_TO_CM;
    return Math.max.apply(null, pl.layers.map(L => L.sigmaA2)) / (aCm * aCm);
  }

  // Angle between plane normals (hkl) and (h'k'l') in a cubic crystal, degrees.
  function angleBetween(n1, n2) {
    const c = dot(n1, n2) / (norm(n1) * norm(n2));
    return Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
  }

  // Miller procedure in reverse: axis intercepts (units of a) of the plane h x + k y + l z = c.
  function intercepts(h, k, l, c) {
    return [h, k, l].map(v => (v === 0 ? Infinity : c / v));
  }

  /*
   * Atoms to draw inside a block of nx×ny×nz conventional cells, [0,n] on each axis inclusive,
   * so boundary atoms appear (corner/edge/face atoms shared with neighbours).
   * shift (0..1) slides the second sublattice from (0,0,0) to (¼,¼,¼)·a.
   */
  function generateAtoms(structKey, n, shift) {
    const st = STRUCTURES[structKey];
    const t = shift === undefined ? 1 : shift;
    const atoms = [];
    const lo = -EPS, hi = n + EPS;
    for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) for (let k = -1; k <= n; k++) {
      st.basis.forEach((b, bi) => {
        let p = b;
        if (st.sublat[bi] === 1) p = add(sub(b, Q), [Q[0] * t, Q[1] * t, Q[2] * t]);
        const r = [p[0] + i, p[1] + j, p[2] + k];
        if (r.every(x => x >= lo && x <= hi)) atoms.push({ r, sublat: st.sublat[bi] });
      });
    }
    // de-duplicate (when shift = 0 the two sublattices coincide; keep both but flag overlap)
    return atoms;
  }

  // Classify an atom by how many conventional cells share it (single-cell view, n = 1).
  function shareClass(r, n) {
    let onBoundary = 0;
    r.forEach(x => { if (Math.abs(x) < 1e-6 || Math.abs(x - n) < 1e-6) onBoundary++; });
    return ['interior', 'face', 'edge', 'corner'][onBoundary];
  }
  const SHARE_WEIGHT = { interior: 1, face: 1 / 2, edge: 1 / 4, corner: 1 / 8 };

  // Nearest-neighbour pairs among drawn atoms (distance = nnFactor, in units of a).
  function neighbourPairs(atoms, nnFactor) {
    const pairs = [];
    const d2 = nnFactor * nnFactor;
    for (let i = 0; i < atoms.length; i++) for (let j = i + 1; j < atoms.length; j++) {
      const d = sub(atoms[i].r, atoms[j].r);
      if (Math.abs(dot(d, d) - d2) < 1e-6) pairs.push([i, j]);
    }
    return pairs;
  }

  const api = {
    N_AVOGADRO, ANGSTROM_TO_CM, STRUCTURES, MATERIALS, SHARE_WEIGHT,
    cellInfo, physical, planeLayers, maxPlanarDensity, angleBetween, intercepts,
    generateAtoms, shareClass, neighbourPairs, gcd3, frac, dot, sub, add, norm,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Lattice = api;
})(typeof window !== 'undefined' ? window : this);
