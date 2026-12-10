/* One-dimensional, nondegenerate p-Si MOS capacitor at 300 K.
   Poisson-Boltzmann DC charge; exact equilibrium differential LF capacitance.
   HF uses a frozen-inversion depletion-envelope approximation. DD suppresses
   minority generation. cm, F, C, V internally; all C and Q are per unit area. */
(function(root){
 'use strict';
 const q=1.602176634e-19,eps0=8.8541878128e-14,eps=11.7*eps0,epsOx=3.9*eps0,kT=0.025851999786,ni=1e10;
 const defaults={capV:-.8,capN:16,capTox:10,capPhi:-.8,capQf:0,capAC:5,mode:'lf'};
 function params(s){const na=10**s.capN,p0=(na+Math.sqrt(na*na+4*ni*ni))/2,n0=ni*ni/p0,cox=epsOx/(s.capTox*1e-7),qf=s.capQf*1e11*q,phiF=kT*Math.log(p0/ni),ld=Math.sqrt(eps*kT/(q*(p0+n0))),wmax=Math.sqrt(4*eps*phiF/(q*na)),vfb=s.capPhi-qf/cox;return {na,p0,n0,cox,qf,phiF,ld,wmax,vfb,vt:vfb+2*phiF+Math.sqrt(4*eps*q*na*phiF)/cox};}
 function expm(x){return Math.expm1(Math.max(-100,Math.min(100,x)));}
 function rem(x){if(Math.abs(x)<1e-3)return x*x*(.5+x*(1/6+x*(1/24+x/120)));return expm(x)-x;}
 function charge(psi,p,dd=false){if(Math.abs(psi)<1e-14)return 0;const u=psi/kT,g=p.p0*rem(-u)+(dd?0:p.n0*rem(u));return -Math.sign(psi)*Math.sqrt(Math.max(0,2*eps*q*kT*g));}
 function cs(psi,p,dd=false){if(Math.abs(psi)<1e-7)return Math.sqrt(eps*q*(p.p0+(dd?0:p.n0))/kT);const u=psi/kT,g=p.p0*rem(-u)+(dd?0:p.n0*rem(u)),gp=(-p.p0*expm(-u)+(dd?0:p.n0*expm(u)))/kT;return Math.sign(psi)*Math.sqrt(2*eps*q*kT)*gp/(2*Math.sqrt(g));}
 function solve(v,p,dd=false){let lo=-2,hi=Math.max(3,v-p.vfb+1);for(let i=0;i<65;i++){const m=(lo+hi)/2;if(p.vfb+m-charge(m,p,dd)/p.cox>v)hi=m;else lo=m;}return (lo+hi)/2;}
 const series=(a,b)=>a*b/(a+b);
 function at(v,p,mode='lf'){
  const dd=mode==='dd',psi=solve(v,p,dd),qs=charge(psi,p,dd),qg=-qs-p.qf;
  const csemi=mode==='hf'?cs(Math.min(psi,2*p.phiF),p,true):cs(psi,p,dd),cap=series(p.cox,csemi);
  let region=Math.abs(psi)<1e-6?'Flat band':psi<0?'Accumulation':psi<p.phiF?'Depletion':psi<2*p.phiF?'Weak inversion':'Strong inversion';
  if(dd&&psi>0)region=psi>2*p.phiF?'Deep depletion':'Depletion (minorities frozen)';
  return {v,psi,qs,qg,csemi,cap,region,vox:qg/p.cox,es:-qs/eps,eox:qg/epsOx,wd:Math.sqrt(2*eps*Math.max(0,psi)/(q*p.na))};
 }
 function profile(a,p,dd=false){
  const density=psi=>{const u=psi/kT;return q*(p.p0*expm(-u)-(dd?0:p.n0*expm(u)));};
  if(Math.abs(a.psi)<1e-8)return [{x:0,psi:0,e:0,rho:0},{x:p.wmax*1.5+6*p.ld,psi:0,e:0,rho:0}];
  const points=[{x:0,psi:a.psi,e:-a.qs/eps,rho:density(a.psi)}];let x=0,prev=a.psi;
  for(let i=1;i<=1500;i++){const psi=a.psi*Math.exp(-i*.008),mid=(psi+prev)/2,e=-charge(mid,p,dd)/eps;x+=(prev-psi)/e;points.push({x,psi,e:-charge(psi,p,dd)/eps,rho:density(psi)});prev=psi;}
  return points;
 }
 function partitions(a,p,dd=false){
  if(Math.abs(a.psi)<1e-8)return {holes:0,electrons:0};
  const n=160;let holes=0,electrons=0;
  for(let i=1;i<=n;i++){const t=i/n,psi=a.psi*t*t,e=-charge(psi,p,dd)/eps,w=(i===n?1:i%2?4:2),dx=2*a.psi*t/e,u=psi/kT;holes+=w*q*p.p0*expm(-u)*dx;electrons+=w*(-q)*(dd?0:p.n0*expm(u))*dx;}
  return {holes:holes/(3*n),electrons:electrons/(3*n)};
 }
 const api={q,eps,epsOx,kT,ni,defaults,params,charge,cs,solve,series,at,profile,partitions};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.MOSCAP=api;
})(typeof window!=='undefined'?window:this);
