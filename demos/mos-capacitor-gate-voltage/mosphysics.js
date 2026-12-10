/* MOS capacitor physics model (p-type substrate, NMOS capacitor).
   Units: cm, F, C, V, eV. Depletion approximation with sheet-charge
   accumulation and inversion layers, as in EE 216 Lecture 8. */
(function (root) {
  var K = {
    q: 1.602e-19,       // C
    eps0: 8.854e-14,    // F/cm
    ks: 11.7,           // Si relative permittivity
    ni: 1e10,           // cm^-3, Si at 300 K (class value)
    Vt: 0.025852,       // kT/q at 300 K, V
    chiSi: 4.05,        // eV
    EgSi: 1.12          // eV
  };
  K.es = K.ks * K.eps0;

  var DIELECTRICS = {
    SiO2:  { name: 'SiO₂',  k: 3.9, chi: 1.0,  Eg: 9.0 },
    Al2O3: { name: 'Al₂O₃', k: 9.0, chi: 1.3,  Eg: 8.8 },
    HfO2:  { name: 'HfO₂',  k: 20,  chi: 2.1,  Eg: 5.8 }
  };

  // p: { NA (cm^-3), diel (key), toxNm (nm), phiM (eV), Qf (1e11 cm^-2), noOx (bool) }
  function base(p) {
    var d = DIELECTRICS[p.diel];
    var phif = K.Vt * Math.log(p.NA / K.ni);
    var PhiS = K.chiSi + K.EgSi / 2 + phif;
    var eox = d.k * K.eps0;
    var Cox = p.noOx ? Infinity : eox / (p.toxNm * 1e-7);
    var QfC = p.noOx ? 0 : p.Qf * 1e11 * K.q;
    var PhiMS = p.phiM - PhiS;
    var VFB = PhiMS - (p.noOx ? 0 : QfC / Cox);
    var xdmax = Math.sqrt(4 * K.es * phif / (K.q * p.NA));
    var Qdmax = K.q * p.NA * xdmax;
    var VT = p.noOx ? NaN : VFB + Qdmax / Cox + 2 * phif;
    var LD = Math.sqrt(K.es * K.Vt / (K.q * p.NA));
    var CFB = p.noOx ? NaN : 1 / (1 / Cox + LD / K.es);
    var Cmin = p.noOx ? NaN : 1 / (1 / Cox + xdmax / K.es);
    var EOTnm = p.noOx ? 0 : p.toxNm * 3.9 / d.k;
    return { d: d, phif: phif, PhiS: PhiS, PhiMS: PhiMS, eox: eox, Cox: Cox, QfC: QfC,
             VFB: VFB, xdmax: xdmax, Qdmax: Qdmax, VT: VT, LD: LD, CFB: CFB, Cmin: Cmin,
             EOTnm: EOTnm };
  }

  // State at gate voltage V (gate relative to grounded substrate).
  function state(p, V, b) {
    b = b || base(p);
    var s = { V: V, regime: '', xd: 0, phis: 0, phiox: 0, Qacc: 0, Qinv: 0, Qdep: 0,
              QG: 0, Eox: 0, Es0: 0, Esd: 0, CLF: NaN, CHF: NaN };
    var q = K.q, NA = p.NA, es = K.es;
    if (p.noOx) {
      // Metal directly on Si: all of V - PhiMS/q appears across the Si (depletion only).
      var vs = V - b.PhiMS;
      if (vs <= 0) { s.regime = 'flat'; s.xd = 0; s.phis = 0; }
      else { s.regime = 'schottky'; s.xd = Math.sqrt(2 * es * vs / (q * NA)); s.phis = vs; }
      s.Qdep = q * NA * s.xd;
      s.QG = s.Qdep;
      s.Es0 = s.Qdep / es; s.Esd = s.Es0;
      s.CLF = s.CHF = s.xd > 0 ? es / s.xd : Infinity;
      return s;
    }
    if (V < b.VFB) {
      s.regime = 'accumulation';
      s.Qacc = b.Cox * (b.VFB - V);          // C/cm^2 of holes (sheet)
      s.QG = -s.Qacc - b.QfC;
      s.phis = 0;
      s.CLF = s.CHF = b.Cox;
    } else if (V < b.VT) {
      s.regime = (V === b.VFB) ? 'flat band' : 'depletion';
      var Vp = V - b.VFB;
      s.xd = es / b.Cox * (Math.sqrt(1 + 2 * Vp * b.Cox * b.Cox / (es * q * NA)) - 1);
      s.phis = q * NA * s.xd * s.xd / (2 * es);
      s.Qdep = q * NA * s.xd;
      s.QG = s.Qdep - b.QfC;
      var C = s.xd > 0 ? 1 / (1 / b.Cox + s.xd / es) : b.Cox;
      s.CLF = s.CHF = C;
    } else {
      s.regime = 'inversion';
      s.xd = b.xdmax;
      s.phis = 2 * b.phif;
      s.Qdep = b.Qdmax;
      s.Qinv = b.Cox * (V - b.VT);
      s.QG = s.Qdep + s.Qinv - b.QfC;
      s.CLF = b.Cox;
      s.CHF = b.Cmin;
    }
    s.Eox = s.QG / b.eox;                     // V/cm, + means pointing from gate into Si
    s.Es0 = (s.QG + b.QfC) / es;              // just inside Si surface
    s.Esd = s.Qdep / es;                      // after the inversion sheet
    s.phiox = s.QG / b.Cox;                   // so that V - PhiMS/q = phiox + phis
    return s;
  }

  // Electrostatic potential in Si relative to bulk at depth x (cm).
  function phiSi(p, s, x) {
    if (x >= s.xd || s.xd <= 0) return 0;
    var d = s.xd - x;
    return K.q * p.NA * d * d / (2 * K.es);
  }

  var api = { K: K, DIELECTRICS: DIELECTRICS, base: base, state: state, phiSi: phiSi };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MOS = api;
})(this);
