/* Shared physics, with SI inputs. Classic script so file:// works without a server. */
(function(root) {
  'use strict';
  const U = 1.66053906892e-27, HBAR = 1.054571817e-34, EV = 1.602176634e-19;
  function mode(p, branch, ma, mb, spring) {
    const r = mb / ma, aa = 2, dd = 2 / r, b = -2 * Math.cos(p / 2) / Math.sqrt(r);
    const gap = Math.hypot(aa - dd, 2 * b);
    const high = (aa + dd + gap) / 2;
    const low = 4 * Math.sin(p / 2) ** 2 / (r * high);
    const lambda = branch === 'acoustic' ? low : high;
    let ea, eb;
    if (gap < 1e-12) { ea = Math.SQRT1_2; eb = branch === 'acoustic' ? ea : -ea; }
    else {
      const c = Math.max(-1, Math.min(1, (aa - dd) / gap));
      if (branch === 'acoustic') { ea = Math.sqrt((1-c)/2); eb = Math.sqrt((1+c)/2); }
      else { ea = Math.sqrt((1+c)/2); eb = -Math.sqrt((1-c)/2); }
    }
    return { omega: Math.sqrt(Math.max(0, lambda) * spring / (ma * U)), ea, eb };
  }
  function edges(ma, mb, spring) {
    return {lower:Math.sqrt(2*spring/(Math.max(ma,mb)*U)),upper:Math.sqrt(2*spring/(Math.min(ma,mb)*U))};
  }
  const api={U,HBAR,EV,mode,edges};
  if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.PhononModel=api;
})(typeof window!=='undefined'?window:this);
