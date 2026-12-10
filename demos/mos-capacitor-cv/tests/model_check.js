// Run: node tests/model_check.js  — prints the model's values for the README check.
const { makeMos } = require('../assets/model.js');
const m = makeMos({ type: 'p', N: 1e17, xoxNm: 10, phiM: 4.05, Nf: 0 });
const f = (x, d = 5) => Number(x.toPrecision(d));
console.log('Cox nF/cm2', f(m.Cox * 1e9), '| phiF', f(m.phiF), '| VFB', f(m.VFB), '| VT', f(m.VT), '| xdmax nm', f(m.xdMax * 1e7));
console.log('C/Cox at VFB', f(m.at(m.VFB).CLF / m.Cox, 4), '| CFB/Cox formula', f(m.CfbTotal / m.Cox, 4));
console.log('HF C/Cox at VT+2V', f(m.at(m.VT + 2).CHF / m.Cox, 4), '| depletion approx', f(m.CminDA / m.Cox, 4));
console.log('LF C/Cox at VT+2V', f(m.at(m.VT + 2).CLF / m.Cox, 4), '| accumulation VFB-2V', f(m.at(m.VFB - 2).CLF / m.Cox, 4));
const mf = makeMos({ type: 'p', N: 1e17, xoxNm: 10, phiM: 4.05, Nf: 5e11 });
console.log('dVFB for Nf=5e11', f(mf.VFB - m.VFB, 4));
const a = m.at(m.VT + 1);
console.log('ninv at VT+1', a.ninv.toExponential(3), '| Cox(1 V)/q', (m.Cox / 1.602176634e-19).toExponential(3), '| phi_s', f(a.phiS, 4));
const n = makeMos({ type: 'n', N: 1e17, xoxNm: 10, phiM: 5.17, Nf: 0 });
console.log('mirror n-type p+ gate: VFB', f(n.VFB), 'VT', f(n.VT));
