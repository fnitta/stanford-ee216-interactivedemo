/* Long-channel charge-sheet model. Units: V, um, nm, cm^2/V/s; currents in mA. */
(function(root){
 'use strict';
 const defaults={vg:2,vd:1,vt0:.7,vsb:0,mu:400,tox:10,w:10,l:2,lambda:0};
 function params(s){const cox=3.9*8.8541878128e-14/(s.tox*1e-7);return {cox,beta:s.mu*cox*s.w/s.l*1000,vt:s.vt0+.45*(Math.sqrt(.7+s.vsb)-Math.sqrt(.7))};}
 function id(vg,vd,vt,beta,lambda=0){const u=vg-vt;if(u<=0||vd<=0)return 0;return vd<u?beta*(u*vd-vd*vd/2):beta*u*u/2*(1+lambda*(vd-u));}
 function region(vg,vd,vt){return vg<=vt?'Cutoff':vd<vg-vt?'Triode':'Saturation';}
 function profile(vg,vd,vt,t){const u=vg-vt;if(u<=0)return {v:0,q:0};const end=Math.min(vd,u);const v=u-Math.sqrt(Math.max(0,u*u-(2*u*end-end*end)*t));return {v,q:Math.max(0,u-v)};}
 // CMOS sources and bodies are tied to their respective supply rails.
 function inverter(vin,vdd,ratio,beta,vt=.7,lambda=.04){
   const n=v=>id(vin,v,vt,beta,lambda),p=v=>id(vdd-vin,vdd-v,vt,beta*ratio/2,lambda);
   let lo=0,hi=vdd;for(let k=0;k<70;k++){let m=(lo+hi)/2;if(n(m)>p(m))hi=m;else lo=m;}
   const out=(lo+hi)/2;return {out,current:n(out),n:region(vin,out,vt),p:region(vdd-vin,vdd-out,vt)};
 }
 const api={defaults,params,id,region,profile,inverter};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MOS=api;
})(typeof window!=='undefined'?window:this);
