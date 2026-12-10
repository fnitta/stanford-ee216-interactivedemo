'use strict';
const assert=require('node:assert/strict'),m=require('./model.js'),pi=Math.PI;
const near=(actual,expected,tol=1e-8)=>assert.ok(Math.abs(actual-expected)<=tol*Math.max(1,Math.abs(expected)),String(actual)+' != '+expected);
const ma=28,mb=56,K=40;
near(m.mode(0,'acoustic',ma,mb,K).omega,0);
near(m.mode(0,'optical',ma,mb,K).omega,Math.sqrt(2*K*(1/(ma*m.U)+1/(mb*m.U))));
near(m.mode(pi,'acoustic',ma,mb,K).omega,Math.sqrt(2*K/(mb*m.U)));
near(m.mode(pi,'optical',ma,mb,K).omega,Math.sqrt(2*K/(ma*m.U)));
near(m.edges(ma,ma,K).lower,m.edges(ma,ma,K).upper);
near(m.mode(.4*pi,'optical',ma,mb,4*K).omega,2*m.mode(.4*pi,'optical',ma,mb,K).omega);
near(m.mode(.4*pi,'acoustic',4*ma,4*mb,K).omega,m.mode(.4*pi,'acoustic',ma,mb,K).omega/2);
const optical=m.mode(0,'optical',ma,mb,K);
near((optical.eb/Math.sqrt(mb/ma))/optical.ea,-ma/mb);
for(const [massA,massB] of [[28,56],[56,28],[28,28],[10,120]])for(const branch of ['acoustic','optical'])for(const p of [-pi,-2,-.01,0,.01,2,pi]){
 const v=m.mode(p,branch,massA,massB,K),r=massB/massA,lambda=v.omega**2*massA*m.U/K,off=-2*Math.cos(p/2)/Math.sqrt(r);
 near(v.ea*v.ea+v.eb*v.eb,1);
 near(2*v.ea+off*v.eb,lambda*v.ea,1e-7);
 near(off*v.ea+2/r*v.eb,lambda*v.eb,1e-7);
 near(v.omega,m.mode(-p,branch,massA,massB,K).omega);
}
const oneTHz=m.HBAR*(2*pi*1e12)/m.EV*1e3;
near(oneTHz,4.135667694389856,1e-10);
console.log('PASS: lattice frequencies, limits, eigenvectors, amplitude ratio, mass/stiffness scaling, and phonon-energy units.');
