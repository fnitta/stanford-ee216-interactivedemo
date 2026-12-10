const assert=require('assert'),fs=require('fs');
const M=require('./short-model.js');
let cases=0,tests=0,maxResidual=0;
const ok=(v,msg)=>{tests++;assert(v,msg)};
const near=(a,b,t=1e-10)=>ok(Math.abs(a-b)<=t*Math.max(1e-15,Math.abs(a),Math.abs(b)),`${a} != ${b}`);
for(const l of [.006,.03,.15,.5,2])for(const vg of [-.4,0,.5,1.4,2])for(const vd of [0,.001,.05,1.2,2])for(const R of [0,100,2000])for(const velocity of [false,true])for(const dibl of [false,true]){
 const s={...M.defaults,l,vg,vd,rs:R,rd:R,velocity,dibl,rolloff:dibl},a=M.solve(s);cases++;
 for(const v of Object.values(a))if(typeof v==='number')ok(Number.isFinite(v),'finite');
 ok(a.id>=0&&a.vd>=-1e-12,'nonnegative');near(a.vg,vg-a.id*R);near(a.vd,vd-a.id*R*2);
 const i=M.intrinsic(s,a.vg,a.vd).id,err=Math.abs(i-a.id)/Math.max(1e-15,i,a.id);maxResidual=Math.max(maxResidual,err);ok(err<1e-8,'current consistency');
 if(vd===0)near(a.id,0);
 if(a.u>0){ok(a.vs<=a.u+1e-12,'early saturation');const raw=M.intrinsic({...s,velocity:false},a.vg,a.vd);ok(a.drift<=raw.drift+1e-14,'speed reduces drift');}
 ok(a.id<=M.solve({...s,rs:0,rd:0}).id+1e-13,'resistance reduces current');
}
// Independently derived saturation derivative, long-channel and strong-field limits.
for(const u of [.1,.5,1.5])for(const l of [.01,.15,2]){
 const s={...M.defaults,vg:.5+u,l,velocity:true},p=M.params(s),z=Math.sqrt(p.a*p.a+2*p.a*u)-p.a;
 near(M.solve(s).vs,z);const expression=v=>p.beta*(u*v-v*v/2)/(1+v/p.a),h=1e-5*z;
 ok(Math.abs((expression(z+h)-expression(z-h))/(2*h))<1e-8,'zero derivative at saturation');
 const a=M.intrinsic(s,s.vg,2);near(a.drift,s.w*1e-4*p.cox*(u-z)*s.vsat,1e-9);
 const long=M.intrinsic({...s,velocity:false},s.vg,2);near(long.drift,.5*p.beta*u*u);
 const low=M.intrinsic(s,s.vg,1e-8);near(low.drift/1e-8,p.beta*u,1e-5);
}
const base={...M.defaults,l:.15,vg:.1,vd:1.2,dibl:true};
const a=M.solve(base),b=M.solve({...base,vg:base.vg+base.n*M.UT*Math.LN10});near(b.id/a.id,10,1e-9);
ok(a.id>M.solve({...base,dibl:false}).id,'DIBL raises off current');
near(M.solve({...base,vd:1.2}).vt-M.solve({...base,vd:.05}).vt,-M.params(base).eta*1.15);
for(const k of [3.9,20]){const o=M.oxide({...M.defaults,k,eot:1.2,vox:0});near(o.tox*3.9/k,1.2);const direct=-2*o.tox*1e-9*Math.sqrt(2*o.mass*9.1093837e-31*o.barrier*1.602176634e-19)/1.054571817e-34/Math.LN10;near(o.logT,direct,1e-12);ok(M.oxide({...M.defaults,k,eot:2.4,vox:0}).logT<o.logT,'thicker suppresses T');}
const tiny=M.ballistic({...M.defaults,l:1e-12}),half=M.ballistic({...M.defaults,l:.03,mfp:30});near(half.transmission,.5);ok(tiny.transmission<1&&tiny.transmission>.999999,'finite ballistic limit');
const lim=M.solve({...M.defaults,l:.15,velocity:true,vsat:1e20});near(lim.drift,M.solve({...M.defaults,l:.15}).drift,1e-10);
const report={cases,tests,maxRelativeCurrentResidual:maxResidual,example:{long:M.solve({...M.defaults,l:.15}),short:M.solve({...M.defaults,l:.15,velocity:true}),contacts:M.solve({...M.defaults,l:.15,velocity:true,rs:500,rd:500})}};
fs.writeFileSync('short-validation.json',JSON.stringify(report,null,2));console.log(JSON.stringify({cases,tests,maxRelativeCurrentResidual:maxResidual}));
