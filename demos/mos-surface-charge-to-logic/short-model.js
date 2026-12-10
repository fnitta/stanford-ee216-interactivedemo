/* Independent teaching model. cm, V, A internally; public geometry in um/nm. */
(function(root){'use strict';
const UT=.025852,q=1.602176634e-19,eps=8.8541878128e-14;
const defaults={vg:1.4,vd:1.2,l:2,w:10,mu:400,vt:.5,eot:3,vsat:1e7,rs:0,rd:0,n:1.5,velocity:false,dibl:false,rolloff:false,k:3.9,vox:.5,mfp:30};
function params(s,vd=s.vd){const cox=3.9*eps/(s.eot*1e-7),beta=s.mu*cox*s.w/s.l,eta=s.dibl?.12*Math.exp(-s.l/.2):0,roll=s.rolloff?.12*Math.exp(-s.l/.2):0;return {cox,beta,eta,roll,vt:s.vt-roll-eta*vd,a:s.vsat/s.mu*s.l*1e-4};}
function intrinsic(s,vg,vd){vd=Math.max(0,vd);const p=params(s,vd),u=vg-p.vt,vs=u>0?(s.velocity?2*u/(Math.sqrt(1+2*u/p.a)+1):u):0,v=Math.min(vd,vs);
// Continuous weak/strong join. Weak branch is held at its threshold value above VT.
const diffusion=p.beta*(s.n*UT)**2*Math.exp(Math.min(u,0)/(s.n*UT))*(-Math.expm1(-vd/UT));
const drift=u>0?p.beta*(u*v-v*v/2)/(s.velocity?1+v/p.a:1):0;
return {...p,u,vs,vg,vd,drift,diffusion,id:drift+diffusion};}
function solve(s){const R=s.rs+s.rd;let a=intrinsic(s,s.vg,s.vd);if(R>0&&s.vd>0){let lo=0,hi=Math.min(a.id,s.vd/R);for(let i=0;i<65;i++){const m=(lo+hi)/2,r=intrinsic(s,s.vg-m*s.rs,s.vd-m*R);if(m>r.id)hi=m;else lo=m;}const id=(lo+hi)/2;a=intrinsic(s,s.vg-id*s.rs,s.vd-id*R);a.id=id;}
return {...a,vsource:a.id*s.rs,vdrain:s.vd-a.id*s.rd,externalVG:s.vg,externalVD:s.vd};}
function reference(s){return {...s,velocity:false,dibl:false,rolloff:false,rs:0,rd:0};}
function velocity(s,field){return s.mu*field/(1+s.mu*field/s.vsat);}
function oxide(s,k=s.k){const tox=s.eot*k/3.9,barrier=k>10?1.4:3.2,mass=k>10?.2:.5,hbar=1.054571817e-34,m0=9.1093837e-31;let integral=0;for(let j=0;j<400;j++){const t=(j+.5)/400;integral+=Math.sqrt(2*mass*m0*q*Math.max(0,barrier-s.vox*t))*tox*1e-9/400;}return {tox,barrier,mass,logT:-2*integral/hbar/Math.LN10};}
function ballistic(s){const vth=Math.sqrt(2*1.380649e-23*300/(Math.PI*.26*9.1093837e-31))*100,transmission=s.mfp/(s.mfp+s.l*1000),vinj=vth*transmission,p=params(s);return {vth,transmission,vinj,id:s.w*1e-4*p.cox*Math.max(0,s.vg-p.vt)*vinj};}
const api={UT,defaults,params,intrinsic,solve,reference,velocity,oxide,ballistic};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ShortMOS=api;
})(typeof window!=='undefined'?window:this);
