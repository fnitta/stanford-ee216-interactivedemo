'use strict';
const CM=MOSCAP, cap={...CM.defaults};let capPinned=null,capCacheKey='',capSweep=[];
const capModeNames={lf:'Low frequency · slow DC sweep',hf:'High frequency · slow DC sweep',dd:'Deep depletion · fast DC sweep'};
const capSection=document.createElement('section');capSection.id='cap';
capSection.innerHTML=`<div class="intro"><h2>Start with a MOS capacitor.</h2><p>A gate, an oxide, and p-type silicon: gate bias first changes surface charge and band bending. Add source and drain later to obtain the MOSFET.</p></div><div class="workspace"><aside><h3>Gate bias & measurement</h3><div id="capBiasControls"></div><label for="capMode">Measurement condition</label><select id="capMode"><option value="lf">LF · slow DC sweep</option><option value="hf">HF · slow DC sweep</option><option value="dd">Deep depletion · fast DC sweep</option></select><p class="small">LF and HF share the same equilibrium DC charge. HF freezes the inversion layer's small AC response; it does not erase the layer. Deep depletion instead suppresses minority-carrier generation during a fast DC sweep.</p><details><summary>Material & oxide parameters</summary><div id="capMaterialControls"></div><p class="small">p-Si · 300 K · ni = 10¹⁰ cm⁻³ · SiO₂ (κ = 3.9). Positive Nf means fixed positive sheet charge at the Si/oxide interface. ΦMS is held independent of doping in these isolated parameter sweeps.</p></details><h3>Try a regime</h3><div class="presets"><button data-cap-preset="acc">Accumulation</button><button data-cap-preset="flat">Flat band</button><button data-cap-preset="dep">Depletion</button><button data-cap-preset="threshold">Threshold</button><button data-cap-preset="inv">Inversion</button></div><button id="capPin">Pin C–V / Q–V curves</button><button id="capUnpin">Clear capacitor reference</button><button id="capReset">Reset capacitor defaults</button><p id="capPinInfo" class="small"></p></aside><div class="results"><div class="metrics" aria-live="polite"><div><span>Surface regime</span><strong id="capRegime"></strong></div><div><span>ψs / 2φF (V)</span><strong id="capPsi"></strong></div><div><span>VFB / VT estimate (V)</span><strong id="capThreshold"></strong></div></div><div class="cap-grid">
<article class="panel"><div class="panelhead"><h3>Where does the charge go?</h3><span class="ref">11/17 · pp.7–10; 11/19 · p.1</span></div><svg id="capStructure" viewBox="0 0 720 300" role="img" aria-label="MOS capacitor charge distribution"></svg><p id="capChargeInfo" class="explanation"></p><p class="small">Charge signs and depletion extent are schematic, not particle counts or a scale drawing. Negative fixed acceptors are exposed when holes leave. Q values below are signed sheet densities, in μC/cm².</p></article>
<article class="panel"><div class="panelhead"><h3>Energy bands · metal / oxide / silicon</h3><span class="ref">11/17 · pp.6–8</span></div><svg id="capBands" viewBox="0 0 720 330" role="img" aria-label="MOS energy bands under gate bias"></svg><p class="small">Silicon band bending is −qψ(x). Energy is referenced to bulk EF = 0. The gate Fermi level shifts by −qVG. The shaded oxide marks an insulating barrier; its band offsets are not drawn to scale. In deep depletion, the dashed bulk EF is only an energy reference, not an equilibrium Fermi level throughout the silicon.</p></article>
<article class="panel"><h3>Space-charge density · ρ(x)</h3><div id="capRho" class="plot"></div><p class="small">Silicon only: ρ = q[(p − p0) − (n − n0)]. Signed-log vertical spacing preserves the depletion plateau near −qNA and the much larger surface spike. Tick labels show actual ρ/(qNA), not its logarithm. Gate and fixed-interface sheet charges are shown separately above.</p></article>
<article class="panel"><h3>Electric field · E(x)</h3><div id="capField" class="plot"></div><p class="small">x = 0 is the Si/oxide interface; x &lt; 0 is oxide. E is constant through charge-free oxide and decays inside Si. Displacement obeys εSi ESi − εox Eox = Qf. An E-field step can occur even when Qf = 0 because the permittivities differ.</p></article>
<article class="panel"><h3>Electrostatic potential · ψ(x)</h3><div id="capPotential" class="plot"></div><p id="capVoltageInfo" class="small"></p></article>
<article class="panel"><div class="panelhead"><h3>C–V · what can follow the probe?</h3><span class="ref">11/19 · pp.2–5</span></div><div id="capCV" class="plot"></div><div class="cap-legend"><span class="lf">━ LF</span><span class="hf">━ HF</span><span class="dd">┄ Deep depletion</span><span>● Selected mode</span></div><p id="capCInfo" class="explanation"></p><p class="small">Axes adapt to include the bias, thresholds and pinned settings. All C values are per unit area. LF is the equilibrium differential response. HF uses a depletion-envelope approximation; no measured transition frequency is assumed. DD is a non-equilibrium limiting branch, not an HF equilibrium curve.</p></article>
<article class="panel"><h3>Q–V · charge and local slope</h3><div id="capQV" class="plot"></div><div class="cap-legend"><span class="lf">━ Qgate</span><span class="hf">━ Qsilicon</span><span class="dd">┄ Local AC response</span></div><p id="capSlopeInfo" class="explanation"></p><p class="small">LF: C = dQgate/dVG along the equilibrium curve. HF: the local fast-response line is flatter; its slope is not the slope of the equilibrium DC Q–V curve. Deep depletion uses its own DC branch. Fixed Qf shifts the charge balance to Qgate + Qsilicon + Qf = 0.</p></article>
<article class="panel"><div class="panelhead"><h3>Small-signal measurement · equivalent circuit</h3><span class="ref">11/19 · pp.2–4</span></div><svg id="capCircuit" viewBox="0 0 720 330" role="img" aria-label="Small signal MOS capacitance equivalent circuit"></svg><p id="capACInfo" class="explanation"></p><p class="small">The small AC probe is a local linear perturbation about the chosen DC bias. The drawing identifies the responding charge reservoir; no electrons flow through the ideal oxide. The series Cs is an effective differential capacitance, not an added physical component.</p></article>
<article class="panel"><h3>Threshold versus doping</h3><div id="capVTPlot" class="plot"></div><p class="small">VT ≈ VFB + 2φF + √(4εSi qNA φF)/Cox. Blue: selected tox; gray: 5, 10 and 30 nm. ΦMS and fixed sheet density Nf are held at their selected values. This isolates electrostatic effects; it is not a fabrication-process model.</p></article>
</div></div></div></section>`;
document.querySelector('main').prepend(capSection);
const capTab=document.createElement('button');capTab.id='capTab';capTab.textContent='00 · MOS capacitor & C–V';capTab.setAttribute('aria-pressed','false');document.querySelector('nav').prepend(capTab);
capTab.onclick=()=>{window.exitTourForNavigation?.();tab('cap');};
[['capV','VG (V)',-8,8,.01],['capAC','AC probe ΔV (mV)',-10,10,1]].forEach(x=>control('capBiasControls',...x,cap,renderCap));
[['capN','log₁₀ NA (cm⁻³)',15,17.5,.1],['capTox','Oxide tox (nm)',5,50,1],['capPhi','ΦMS (V)',-1.2,.5,.01],['capQf','Nf (10¹¹ cm⁻²)',-10,10,.1]].forEach(x=>control('capMaterialControls',...x,cap,renderCap));
$('capMode').onchange=()=>{cap.mode=$('capMode').value;renderCap();window.markGuidedEdited?.();};
document.querySelectorAll('[data-cap-preset]').forEach(b=>b.onclick=()=>{const p=CM.params(cap),which=b.dataset.capPreset;cap.capV=which==='flat'?p.vfb:which==='acc'?p.vfb-.8:which==='threshold'?p.vt:which==='inv'?p.vt+1:p.vfb+.6*p.phiF-CM.charge(.6*p.phiF,p)/p.cox;cap.capV=Math.min(8,Math.max(-8,cap.capV));sync();renderCap();window.markGuidedEdited?.();});
$('capPin').onclick=()=>{capPinned={...cap};renderCap();};$('capUnpin').onclick=()=>{capPinned=null;renderCap();};$('capReset').onclick=()=>{Object.assign(cap,CM.defaults);capPinned=null;sync();renderCap();window.markGuidedEdited?.();};
const capColors={lf:'#087ea4',hf:'#b9531b',dd:'#7854a6'};
function capNum(x){const a=Math.abs(x);return a!==0&&(a>=1e4||a<.001)?x.toExponential(1):fmt(x,a<.1?3:a<2?2:1);}
function capChart(id,{xmin=0,xmax=1,ymin=0,ymax=1,xlabel='',ylabel='',series=[],points=[],guides=[],hlines=[],ytick=capNum,xtick=capNum}){
 const box=$(id),w=Math.max(280,box.clientWidth),h=box.clientHeight||260,L=65,R=19,T=29,B=48,pw=w-L-R,ph=h-T-B; if(ymax-ymin<1e-12)ymax=ymin+1;
 const X=x=>L+pw*(x-xmin)/(xmax-xmin),Y=y=>T+ph*(1-(y-ymin)/(ymax-ymin));
 let out=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${ylabel} versus ${xlabel}"><defs><clipPath id="${id}Clip"><rect x="${L}" y="${T}" width="${pw}" height="${ph}"/></clipPath></defs>`;
 for(let i=0;i<=4;i++){const y=ymin+(ymax-ymin)*i/4,x=xmin+(xmax-xmin)*i/4;out+=line(L,Y(y),w-R,Y(y),'#e4eaf0')+text(L-8,Y(y)+4,ytick(y),11,'text-anchor="end"')+text(X(x),h-24,xtick(x),11,'text-anchor="middle"');}
 out+=text(L,16,ylabel,12)+text(w/2,h-4,xlabel,12,'text-anchor="middle"')+line(L,T,L,h-B)+line(L,h-B,w-R,h-B);
 if(ymin<0&&ymax>0)out+=line(L,Y(0),w-R,Y(0),'#aab9c3','stroke-dasharray="3 3"');
 guides.forEach(g=>{if(g.x>=xmin&&g.x<=xmax)out+=line(X(g.x),T,X(g.x),h-B,'#a8b7c0','stroke-dasharray="4 4"')+(g.label?text(X(g.x)+3,T+13,g.label,10):'');});
 hlines.forEach(g=>{if(g.y>=ymin&&g.y<=ymax)out+=line(L,Y(g.y),w-R,Y(g.y),'#a8b7c0','stroke-dasharray="3 5"')+text(w-R-5,Y(g.y)-5,g.label,11,'text-anchor="end"');});
 out+=`<g clip-path="url(#${id}Clip)">`;
 series.forEach(s=>{const pts=s.data||Array.from({length:161},(_,i)=>{const x=xmin+(xmax-xmin)*i/160;return [x,s.fn(x)];});out+=`<path d="${pts.map((p,i)=>`${i?'L':'M'}${X(p[0]).toFixed(2)},${Y(p[1]).toFixed(2)}`).join(' ')}" fill="none" stroke="${s.color||blue}" stroke-width="${s.width||2.4}" ${s.dash?'stroke-dasharray="6 4"':''}/>`;});
 points.forEach(p=>out+=`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${p[3]||5}" fill="${p[2]||blue}" stroke="white" stroke-width="2"/>`);box.innerHTML=out+'</g></svg>';
}
function capChargeDrawing(a,p,part){
 const dep=a.psi>1e-6,dd=cap.mode==='dd',inv=!dd&&a.psi>p.phiF,acc=a.psi<-.000001;
 const depFraction=Math.min(.86,Math.max(.08,a.wd/(p.wmax*2))),edge=180+460*depFraction;
 let out=`<rect x="48" y="62" width="95" height="156" rx="4" fill="#627789"/><rect x="143" y="62" width="37" height="156" fill="#c2e4e9"/><rect x="180" y="62" width="490" height="156" fill="#eee9f5"/>`;
 if(dep)out+=`<rect x="180" y="62" width="${edge-180}" height="156" fill="#d1c8e5"/>`;
 const sg=a.qg>1e-14?'+':a.qg< -1e-14?'−':'';
 for(let i=0;i<5;i++)out+=text(110,85+i*27,sg,20,'style="fill:white"');
 if(acc)for(let i=0;i<6;i++)out+=text(188,83+i*25,'+',20,'style="fill:#b9531b"');
 if(inv)for(let i=0;i<6;i++)out+=`<circle cx="189" cy="${77+i*25}" r="6" fill="${blue}"/>`;
 if(dep)for(let x=210;x<edge-4;x+=34)for(let y=85;y<210;y+=38)out+=`<circle cx="${x}" cy="${y}" r="9" stroke="#8b77a7" fill="none"/>`+text(x,y+4,'−',13,'text-anchor="middle"');
 for(let x=Math.max(220,dep?edge+25:225);x<652;x+=60)for(let y=91;y<205;y+=58)out+=text(x,y,'+',18,'style="fill:#b9531b"');
 if(p.qf!==0)for(let i=0;i<4;i++)out+=text(162,94+i*33,p.qf>0?'+':'−',15,'style="fill:#7854a6"');
 out+=text(62,43,'Gate',15)+text(140,43,'SiO₂',13)+text(365,43,'p-type silicon',15)+text(48,244,`Qgate = ${fmt(a.qg*1e6,3)}`,13)+text(250,244,`QSi = ${fmt(a.qs*1e6,3)}`,13)+text(480,244,`Qf = ${fmt(p.qf*1e6,3)} μC/cm²`,13);
 out+=text(48,273,acc?'Mobile holes accumulate at the interface.':inv?'Blue dots: inversion electrons. Circled −: fixed acceptors.':dep?'Holes leave; negatively charged acceptors remain.':'At flat band, the silicon has no net space charge.',14);
 if(dep)out+=line(181,225,edge,225,'#7854a6','stroke-width="2"')+text(190,208,dd?'expanding depleted region':'depleted region',12);
 $('capStructure').innerHTML=out;
 $('capChargeInfo').textContent=`${a.region}. QSi = Qmajority + Qelectrons ≈ ${fmt(part.holes*1e6,3)} + (${fmt(part.electrons*1e6,3)}) μC/cm². Qmajority is the change in hole charge relative to the neutral bulk; a deficit leaves the acceptor background exposed. Qgate + QSi + Qf = ${fmt((a.qg+a.qs+p.qf)*1e6,6)} μC/cm².`;
}
function capBandDrawing(a,p,prof,depth){
 const efGate=-cap.capV,bulkEi=p.phiF,ys=[efGate,0,bulkEi+.56,bulkEi-.56,bulkEi+.56-a.psi,bulkEi-.56-a.psi],emin=Math.min(...ys)-.15,emax=Math.max(...ys)+.15;
 const Y=e=>45+230*(emax-e)/(emax-emin),X=x=>185+440*x/depth;
 let out='<rect x="40" y="35" width="95" height="245" fill="#eef1f3"/><rect x="135" y="35" width="50" height="245" fill="#dceff2"/>';
 out+=text(45,22,'Metal',14)+text(135,22,'Oxide',13)+text(345,22,'Silicon',14)+text(5,318,'Energy (eV) relative to bulk EF',12)+text(490,318,'Depth into Si →',12);
 out+=line(45,Y(efGate),133,Y(efGate),'#526777','stroke-width="2"')+text(45,Y(efGate)-8,'EF,gate',11);
 out+=line(185,Y(0),630,Y(0),'#8b9aa6','stroke-dasharray="5 4"')+text(635,Y(0)+4,cap.mode==='dd'?'EF ref':'EF',12);
 [[.56,blue,'EC'],[0,'#7854a6','Ei'],[-.56,orange,'EV']].forEach(([shift,col,name])=>{const pts=prof.filter(t=>t.x<=depth).map(t=>[X(t.x),Y(bulkEi+shift-t.psi)]);pts.push([625,Y(bulkEi+shift)]);out+=`<path d="${pts.map((v,i)=>`${i?'L':'M'}${v[0]},${v[1]}`).join(' ')}" stroke="${col}" fill="none" stroke-width="2.5" ${name==='Ei'?'stroke-dasharray="4 3"':''}/>`+text(635,Y(bulkEi+shift)+4,name,13);});
 out+=text(185,299,'x = 0',12)+text(550,299,`${fmt(depth*1e7,0)} nm`,12);
 for(let i=0;i<=3;i++){const e=emin+(emax-emin)*i/3;out+=text(35,Y(e)+3,fmt(e,1),10,'text-anchor="end"');}
 $('capBands').innerHTML=out;
}
function capCircuitDrawing(a,p){
 const mode=cap.mode,minor=a.psi>p.phiF&&mode==='lf',depthResponse=a.psi>1e-6&&!minor,delta=cap.capAC*.001,dq=a.cap*delta*1e6;
 let out=line(140,30,140,85)+line(100,85,180,85,blue,'stroke-width="4"')+line(100,99,180,99,blue,'stroke-width="4"')+line(140,99,140,155)+line(100,155,180,155,orange,'stroke-width="4"')+line(100,169,180,169,orange,'stroke-width="4"')+line(140,169,140,218)+line(115,218,165,218)+line(122,226,158,226);
 out+=text(100,22,'Gate · VG + δV',14)+text(200,92,`Cox = ${fmt(p.cox*1e6,3)} μF/cm²`,15)+text(200,165,`Cs,eff = ${fmt(a.csemi*1e6,3)} μF/cm²`,15)+text(95,249,'Bulk contact',13);
 out+=text(48,283,`C = (1/Cox + 1/Cs,eff)⁻¹ = ${fmt(a.cap*1e6,3)} μF/cm²`,15);
 const title=minor?'Responding inversion electrons':depthResponse?'Responding majority carriers at depletion edge':'Responding majority holes near surface';
 out+=text(400,45,title,12)+`<rect x="410" y="64" width="270" height="60" rx="5" fill="#eee9f5"/>`;
 const loc=depthResponse?620:425;
 for(let i=0;i<4;i++)out+=`<circle cx="${loc+i*12}" cy="${91+(i%2)*9}" r="4" fill="${minor?blue:orange}"/>`;
 out+=text(400,204,mode==='hf'?(a.psi>p.phiF?'Inversion electrons: DC present, AC frozen':'No inversion reservoir at this DC bias'):mode==='dd'?'No generated inversion layer in this limit':'DC + small AC response',12)+text(400,230,`δV = ${fmt(cap.capAC,0)} mV → δQgate = ${dq.toExponential(2)} μC/cm²`,12);
 out+=`<path d="M140 30H48V83M48 123V218H140" fill="none" stroke="#8b9aa6"/><circle cx="48" cy="103" r="20" fill="white" stroke="#8b9aa6"/>`+text(48,110,'∼',23,'text-anchor="middle"')+text(10,153,'DC + AC',11);
 $('capCircuit').innerHTML=out;
 $('capACInfo').textContent=mode==='hf'?'The slow DC sweep can establish inversion. During a fast AC cycle, minority electrons cannot follow, so a small depletion-width change supplies the incremental charge. The reduced measured capacitance does not mean that the DC inversion charge disappeared.':mode==='dd'?'A fast DC sweep provides too little time for minority generation. The depleted region keeps widening. This is a limiting branch without an inversion reservoir, not a full sweep-rate or generation-lifetime simulation.':'A slow AC probe lets mobile carriers follow the bias. In inversion, a small potential change changes the electron sheet charge strongly, making Cs large and the measured series capacitance approach Cox.';
}
function renderCap(){
 if(!$('cap'))return;const p=CM.params(cap),a=CM.at(cap.capV,p,cap.mode),prof=CM.profile(a,p,cap.mode==='dd'),part=CM.partitions(a,p,cap.mode==='dd');
 $('capMode').value=cap.mode;$('capRegime').textContent=a.region;$('capPsi').textContent=`${fmt(a.psi,3)} / ${fmt(2*p.phiF,3)}`;$('capThreshold').textContent=`${fmt(p.vfb,3)} / ${fmt(p.vt,3)}`;
 capChargeDrawing(a,p,part);const depth=Math.max(p.wmax*1.4,a.wd*1.35)+6*p.ld;capBandDrawing(a,p,prof,depth);capCircuitDrawing(a,p);
 const slog=v=>Math.sign(v)*Math.log10(1+Math.abs(v)),rho=prof.map(t=>[t.x*1e7,slog(t.rho/(CM.q*p.na))]),rvals=rho.map(t=>t[1]);
 capChart('capRho',{xmax:depth*1e7,ymin:Math.min(-.4,...rvals)*1.06,ymax:Math.max(.4,...rvals)*1.06,xlabel:'Depth into Si, x (nm)',ylabel:'ρ / (qNA) · signed log spacing',series:[{data:rho}],hlines:a.psi>1e-6?[{y:slog(-1),label:'ρ = −qNA'}]:[],ytick:v=>capNum(Math.sign(v)*(10**Math.abs(v)-1))});
 const field=[[-cap.capTox,a.eox/1e5],[0,a.eox/1e5],...prof.map(t=>[t.x*1e7,t.e/1e5])],fv=field.map(t=>t[1]);
 capChart('capField',{xmin:-cap.capTox,xmax:depth*1e7,ymin:Math.min(0,...fv)-.02,ymax:Math.max(.02,...fv)*1.1,xlabel:'x (nm) · oxide is x < 0',ylabel:'E (10⁵ V/cm)',series:[{data:field}],guides:[{x:0,label:'Si surface'}]});
 const pot=[[-cap.capTox,a.psi+a.vox],[0,a.psi],...prof.map(t=>[t.x*1e7,t.psi])],pv=pot.map(t=>t[1]);
 capChart('capPotential',{xmin:-cap.capTox,xmax:depth*1e7,ymin:Math.min(0,...pv)-.05,ymax:Math.max(.05,...pv)+.05,xlabel:'x (nm) · oxide is x < 0',ylabel:'ψ (V) · bulk = 0',series:[{data:pot}],guides:[{x:0,label:'Si surface'}]});
 $('capVoltageInfo').textContent=`VG = ΦMS + ψs + Vox = ${fmt(cap.capPhi,3)} + (${fmt(a.psi,3)}) + (${fmt(a.vox,3)}) = ${fmt(cap.capV,3)} V. Fixed Qf, if present, is included in Vox = Qgate/Cox. Potential is continuous at x = 0.`;
 const pinParams=capPinned?CM.params(capPinned):p;const xmin=Math.floor(2*Math.min(-2,p.vfb-1,pinParams.vfb-1,cap.capV-.2))/2,xmax=Math.ceil(2*Math.max(2,p.vt+1,pinParams.vt+1,cap.capV+.2))/2;
 const key=JSON.stringify([cap.capN,cap.capTox,cap.capPhi,cap.capQf,xmin,xmax]);
 if(key!==capCacheKey){capCacheKey=key;capSweep=Array.from({length:361},(_,i)=>{const v=xmin+(xmax-xmin)*i/360;return {v,lf:CM.at(v,p,'lf'),hf:CM.at(v,p,'hf'),dd:CM.at(v,p,'dd')};});}
 let cv=['lf','hf','dd'].map(mode=>({data:capSweep.map(t=>[t.v,t[mode].cap*1e6]),color:capColors[mode],dash:mode==='dd',width:mode===cap.mode?3.2:1.8}));
 let qv=[{data:capSweep.map(t=>[t.v,t[cap.mode].qg*1e6]),color:blue},{data:capSweep.map(t=>[t.v,t[cap.mode].qs*1e6]),color:orange}];
 if(capPinned){const pp=CM.params(capPinned),vals=Array.from({length:121},(_,i)=>{const v=xmin+(xmax-xmin)*i/120;return CM.at(v,pp,capPinned.mode);});cv.push({data:vals.map(t=>[t.v,t.cap*1e6]),color:'#697984',dash:true});qv.push({data:vals.map(t=>[t.v,t.qg*1e6]),color:'#697984',dash:true});}
 const qvals=qv.flatMap(s=>s.data.map(t=>t[1])),delta=.25;
 qv.push({data:[[cap.capV-delta,(a.qg-a.cap*delta)*1e6],[cap.capV+delta,(a.qg+a.cap*delta)*1e6]],color:capColors.dd,dash:true});
 capChart('capCV',{xmin,xmax,ymax:Math.max(p.cox*1e6,...cv.flatMap(t=>t.data.map(v=>v[1])))*1.08,xlabel:'VG (V)',ylabel:'C (μF/cm²)',series:cv,points:[[cap.capV,a.cap*1e6,capColors[cap.mode]]],guides:[{x:p.vfb,label:'VFB'},{x:p.vt,label:'VT'}]});
 capChart('capQV',{xmin,xmax,ymin:Math.min(-.05,...qvals)*1.08,ymax:Math.max(.05,...qvals)*1.08,xlabel:'VG (V)',ylabel:'Q (μC/cm²)',series:qv,points:[[cap.capV,a.qg*1e6,blue],[cap.capV,a.qs*1e6,orange],[cap.capV+cap.capAC*.001,(a.qg+a.cap*cap.capAC*.001)*1e6,capColors.dd,3]],guides:[{x:p.vfb,label:'VFB'}]});
 $('capCInfo').textContent=`${capModeNames[cap.mode]}: C = ${fmt(a.cap*1e6,3)} μF/cm² = ${fmt(a.cap/p.cox,3)} Cox. Cox = ${fmt(p.cox*1e6,3)} μF/cm². At flat band, C is finite because a small probe redistributes charge within a Debye length (LD = ${fmt(p.ld*1e7,1)} nm).`;
 $('capSlopeInfo').textContent=`At this operating point, δVG = ${fmt(cap.capAC,0)} mV gives δQgate ≈ ${(a.cap*cap.capAC*.001*1e6).toExponential(2)} μC/cm². The purple line shows the local selected-mode slope (extended ±0.25 V for visibility; only the small probe is a linear prediction).`;
 const vtfn=tox=>n=>CM.params({...cap,capN:n,capTox:tox}).vt;
 const vts=[5,10,30].map(tox=>({fn:vtfn(tox),color:'#c2ccd3',width:1.3}));vts.push({fn:vtfn(cap.capTox)});const values=vts.flatMap(t=>[t.fn(15),t.fn(17.5)]);
 capChart('capVTPlot',{xmin:15,xmax:17.5,ymin:Math.min(-.1,...values)-.1,ymax:Math.max(.1,...values)+.1,xlabel:'log₁₀ NA (cm⁻³)',ylabel:'VT estimate (V)',series:vts,points:[[cap.capN,p.vt]],xtick:v=>fmt(v,1)});
 $('capPinInfo').textContent=capPinned?`Dashed gray reference: ${capPinned.mode.toUpperCase()}, log10 NA = ${capPinned.capN}, tox = ${capPinned.capTox} nm, ΦMS = ${capPinned.capPhi} V, Nf = ${capPinned.capQf} × 10¹¹ cm⁻².`:'Pin C–V and gate Q–V before changing oxide thickness, doping or fixed charge. These capacitor parameters are independent of the MOSFET and CMOS experiments.';
 window.paintTour?.();
}
window.capRender=renderCap;window.capState=cap;window.capDefaults=CM.defaults;window.capSetPin=s=>{capPinned=s?{...CM.defaults,...s}:null;};
renderCap();tab('cap');
