'use strict';
const $=id=>document.getElementById(id), M=MOS;
let state={...M.defaults}, pinned=null, c={vin:0,vdd:3.3,ratio:2,probe:1.65}, selected='input';
const tr=(_unused,en)=>en;
const fmt=(x,n=2)=>Number(x).toFixed(n), blue='#087ea4', orange='#b9531b', gray='#a1adb7';
const controls=[];
function control(container,key,label,min,max,step,obj,callback){
 const d=document.createElement('div');d.className='control';
 const unitMatch=label.match(/^(.*?)\s*\(([^()]*)\)$/), name=unitMatch?unitMatch[1]:label, unit=unitMatch?unitMatch[2]:'';
 if(unit.length>5)d.classList.add('control-long-unit');
 d.innerHTML=`<label for="${key}Range">${name}</label><div class="inputrow"><input id="${key}Range" type="range" min="${min}" max="${max}" step="${step}" value="${obj[key]}" aria-label="${label} slider"><input id="${key}Number" type="number" min="${min}" max="${max}" step="${step}" value="${obj[key]}" aria-label="${label} value"><small class="input-unit">${unit}</small></div>`;
 $(container).appendChild(d);const r=$(key+'Range'),n=$(key+'Number');
 const update=e=>{if(e.target.value===''||!Number.isFinite(e.target.valueAsNumber))return;obj[key]=Math.max(+r.min,Math.min(+r.max,e.target.valueAsNumber));r.value=obj[key];if(e.target===r)n.value=obj[key];callback();};
 r.addEventListener('input',update);n.addEventListener('input',update);n.addEventListener('change',()=>{n.value=obj[key];});
 controls.push({key,obj,r,n});
}
[['vg','VGS (V)',0,5,.01],['vd','VDS (V)',0,5,.01],['vsb','VSB (V)',0,3,.01]].forEach(x=>control('biasControls',...x,state,render));
[['vt0','VT0 (V)',.2,1.5,.01],['mu','μ (cm²/V·s)',100,800,10],['tox','tox (nm)',5,30,1],['w','W (μm)',2,30,.5],['l','L (μm)',1,10,.1],['lambda','λ (V⁻¹)',0,.2,.01]].forEach(x=>control('deviceControls',...x,state,render));
[['vin','Vin (V)',0,3.3,.01],['vdd','VDD (V)',2,5,.1],['ratio','Wp/Wn',.5,4,.1],['probe','Vtest (V)',0,3.3,.01]].forEach(x=>control('cmosControls',...x,c,()=>{c.vin=Math.min(c.vin,c.vdd);c.probe=Math.min(c.probe,c.vdd);sync();renderCMOS();}));
function sync(){controls.forEach(x=>{if(x.obj===c&&(x.key==='vin'||x.key==='probe'))x.r.max=x.n.max=c.vdd;x.r.value=x.obj[x.key];if(document.activeElement!==x.n)x.n.value=x.obj[x.key];});}
function text(x,y,t,size=13,extra=''){return `<text x="${x}" y="${y}" font-size="${size}" ${extra}>${t}</text>`;}
function line(x1,y1,x2,y2,color='#8b9aa6',extra=''){return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" ${extra}/>`;}
function plot(id,{xmax=5,ymax=1,xlabel='',ylabel='',series=[],point=null,vline=null,xticks=null}){
 const box=$(id),w=Math.max(260,box.clientWidth),h=box.clientHeight||245,L=58,R=16,T=27,B=45,pw=w-L-R,ph=h-T-B;
 ymax=Math.max(ymax,1e-6);const X=x=>L+pw*x/xmax,Y=y=>T+ph*(1-y/ymax);
 let out=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${ylabel} versus ${xlabel}"><title>${ylabel} versus ${xlabel}</title>`;
 for(let i=0;i<=4;i++){let y=ymax*i/4;out+=line(L,Y(y),w-R,Y(y),'#e4eaf0')+text(L-8,Y(y)+4,fmt(y,ymax<.1?3:ymax<10?2:0),11,'text-anchor="end"');}
 for(let i=0;i<=4;i++){let x=xmax*i/4;out+=text(X(x),h-23,xticks?xticks(x):fmt(x,1),11,'text-anchor="middle"');}
 out+=line(L,T,L,h-B)+line(L,h-B,w-R,h-B)+text(L,15,ylabel,12)+text(w/2,h-3,xlabel,12,'text-anchor="middle"');
 if(vline!==null&&vline>=0&&vline<=xmax)out+=line(X(vline),T,X(vline),h-B,'#a9b6c0','stroke-dasharray="3 4"');
 series.forEach(s=>{let pts=s.points||Array.from({length:201},(_,i)=>{const x=xmax*i/200;return[x,s.fn(x)];});out+=`<path d="${pts.map((p,i)=>`${i?'L':'M'}${X(p[0]).toFixed(2)},${Y(p[1]).toFixed(2)}`).join(' ')}" fill="none" stroke="${s.color||blue}" stroke-width="${s.width||2.4}" ${s.dash?'stroke-dasharray="6 4"':''}/>`;});
 if(point)out+=line(X(point[0]),Y(point[1]),X(point[0]),h-B,blue,'stroke-dasharray="2 4"')+`<circle cx="${X(point[0])}" cy="${Y(point[1])}" r="5" fill="${blue}" stroke="white" stroke-width="2"/>`;
 box.innerHTML=out+'</svg>';
}
function crossSection(p,u,reg){
 const on=u>0,sat=on&&state.vd>=u,extra=Math.max(0,state.vd-u),end=sat?530-55*(1-Math.exp(-extra)):530;
 let out=`<defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${blue}"/></marker></defs>`;
 out+=`<rect x="70" y="122" width="620" height="135" rx="5" fill="#e9e5f3"/><path d="M105 123 L105 190 Q130 208 180 180 Q360 ${on?180:160} 560 ${184+state.vsb*9} Q650 215 655 123" fill="#d1c8e5" stroke="#9987b3" stroke-dasharray="5 4"/><rect x="140" y="122" width="90" height="46" rx="7" fill="#f3c58c"/><rect x="530" y="122" width="90" height="46" rx="7" fill="#f3c58c"/><rect x="230" y="107" width="300" height="15" fill="#c2e4e9"/><rect x="230" y="77" width="300" height="30" rx="3" fill="#627789"/>`;
 if(on){let d=`M230 123 L${end} 123 `;for(let i=60;i>=0;i--){const q=M.profile(state.vg,state.vd,p.vt,i/60).q;d+=`L${230+(end-230)*i/60} ${123+q*14} `;}out+=`<path d="${d}Z" fill="${blue}" opacity=".8"/>`;}
 if(sat&&extra>.001)out+=`<rect x="${end}" y="122" width="${530-end}" height="37" fill="#f7dba5"/>`;
 out+=line(185,122,185,51)+line(575,122,575,51)+line(380,77,380,30)+line(380,257,380,278);
 out+=text(140,40,'S = 0 V',15)+text(320,22,`G = ${fmt(state.vg)} V`,15)+text(535,40,`D = ${fmt(state.vd)} V`,15)+text(148,151,'n+ source',13)+text(540,151,'n+ drain',13)+text(330,98,'Gate',15,'style="fill:white"')+text(80,235,'p-type body',15)+text(400,280,`B = −${fmt(state.vsb)} V`,13)+text(550,98,'SiO₂ · insulator',12)+text(255,218,`VGD = ${fmt(state.vg-state.vd)} V`,14);
 if(on&&state.vd>0){out+=line(265,187,490,187,blue,'stroke-width="2" marker-end="url(#arrow)"')+text(280,177,tr(null,'electrons: S → D'),13);for(let i=0;i<7;i++)out+=`<circle r="3.5" fill="#fff" stroke="${blue}" class="electron" style="offset-path:path('M 230 126 L 530 126');animation-delay:-${i*.37}s"/>`;out+=text(440,244,tr(null,'conventional ID: D → S'),12);}
 if(sat)out+=text(420,65,'pinch-off',13)+line(490,69,end,121,orange);
 $('cross').innerHTML=out;
}
function render(){
 const p=M.params(state),u=state.vg-p.vt,reg=M.region(state.vg,state.vd,p.vt),current=M.id(state.vg,state.vd,p.vt,p.beta,state.lambda);
 $('region').textContent=reg;$('current').textContent=fmt(current,3)+' mA';$('threshold').textContent=fmt(p.vt)+' / '+(u>0?fmt(u):'—')+' V';crossSection(p,u,reg);
 $('explain').textContent=u<=0?tr(null,`VGS = ${fmt(state.vg)} V ≤ VT = ${fmt(p.vt)} V: no strong-inversion channel; this model gives ID = 0. Real devices carry subthreshold current.`):state.vd===0?tr(null,'A channel exists, but VDS = 0 gives no lateral drive and zero net current.'):reg==='Triode'?tr(null,`VDS < VGS − VT = ${fmt(u)} V. The channel reaches the drain. Increasing VDS reduces the drain-side inversion charge.`):tr(null,`VDS ≥ VGS − VT = ${fmt(u)} V: drain-side pinch-off. Electrons still cross the high-field region, so current does not stop.${state.lambda?' With λ > 0, current continues to rise.':' With λ = 0, saturation current is constant.'}`);
 const fn=(s,g)=>{const a=M.params(s);return x=>M.id(g,x,a.vt,a.beta,s.lambda);};
 let family=[1,2,3,4].map(g=>({fn:fn(state,g),color:'#c2ccd3',width:1.3})),out=[...family,{fn:fn(state,state.vg)}];
 let trans=[{fn:x=>M.id(x,state.vd,p.vt,p.beta,state.lambda)}];
 if(pinned){const pp=M.params(pinned);out.push({fn:fn(pinned,pinned.vg),color:orange,dash:true});trans.push({fn:x=>M.id(x,pinned.vd,pp.vt,pp.beta,pinned.lambda),color:orange,dash:true});}
 plot('outputPlot',{xmax:5,ymax:Math.max(.01,...out.map(s=>s.fn(5)))*1.12,xlabel:'VDS (V)',ylabel:'ID (mA)',series:out,point:[state.vd,current],vline:u>0?u:null});
 plot('transferPlot',{xmax:5,ymax:Math.max(.01,...trans.map(s=>s.fn(5)))*1.12,xlabel:'VGS (V)',ylabel:'ID (mA)',series:trans,point:[state.vg,current],vline:p.vt});
 const qscale=p.cox*1e6;plot('chargePlot',{xmax:1,ymax:Math.max(.1,qscale*Math.max(0,u)*1.15),xlabel:tr(null,'Position y / Lch'),ylabel:'|Qi| (μC/cm²)',series:[{fn:t=>qscale*M.profile(state.vg,state.vd,p.vt,t).q}]});
 plot('potentialPlot',{xmax:1,ymax:Math.max(.5,state.vd,u>0?Math.min(state.vd,u):0)*1.15,xlabel:tr(null,'Position y / Lch'),ylabel:'V(y) (V)',series:u>0?[{fn:t=>M.profile(state.vg,state.vd,p.vt,t).v}]:[]});
 $('pinNote').textContent=pinned?tr(null,`Pinned: VGS ${fmt(pinned.vg)}, VDS ${fmt(pinned.vd)}, VSB ${fmt(pinned.vsb)} V · λ ${fmt(pinned.lambda)} V⁻¹`):tr(null,'Pin adds a reference to output/transfer plots. Vertical axes auto-scale.');
 window.paintTour?.();
}
function clickable(id,content){return `<g data-node="${id}" role="button" tabindex="0" aria-label="Inspect ${id}" style="cursor:pointer">${content}</g>`;}
function renderCMOS(){
 const beta=M.params(M.defaults).beta,a=M.inverter(c.vin,c.vdd,c.ratio,beta),non=a.n!=='Cutoff',pon=a.p!=='Cutoff';
 $('vout').textContent=fmt(a.out,3)+' V';$('switches').textContent=`${non?'ON':'OFF'} / ${pon?'ON':'OFF'}`;$('idd').textContent=fmt(a.current,3)+' mA';
 let s=clickable('supply',line(220,36,220,82)+text(178,25,`VDD ${fmt(c.vdd)} V`,15));
 s+=line(100,125,100,275)+line(100,125,169,125)+line(100,275,178,275)+line(220,164,220,200,pon?orange:gray,'stroke-width="3"')+line(220,200,220,235,non?blue:gray,'stroke-width="3"')+line(220,315,220,347,non?blue:gray,'stroke-width="3"')+line(200,347,240,347)+line(207,354,233,354)+text(250,350,'GND = 0 V',13);
 s+=clickable('input',line(36,200,100,200,blue,'stroke-width="3"')+`<circle cx="100" cy="200" r="5" fill="${blue}"/>`+text(12,185,`Vin ${fmt(c.vin)} V`,14));
 function fet(id,top,isOn,r,col){return clickable(id,`<rect x="155" y="${top-12}" width="240" height="108" rx="12" fill="${isOn?'#ecf5f8':'#f1f3f5'}" opacity=".8"/>`+line(220,top,220,top+16,col,'stroke-width="3"')+line(198,top+16,220,top+16,col,'stroke-width="3"')+line(198,top+16,198,top+66,isOn?col:gray,`stroke-width="6" ${isOn?'':'stroke-dasharray="8 7"'}`)+line(198,top+66,220,top+66,col,'stroke-width="3"')+line(220,top+66,220,top+82,col,'stroke-width="3"')+line(180,top+15,180,top+67,gray,'stroke-width="2"')+(id==='pmos'?'<circle cx="173" cy="125" r="5" fill="white" stroke="#526777"/>':'')+text(247,top+25,id.toUpperCase(),17)+text(247,top+48,isOn?'ON':'OFF',14)+text(247,top+72,r,12));}
 s+=fet('pmos',82,pon,a.p,orange)+fet('nmos',235,non,a.n,blue);
 s+=clickable('output',line(220,200,348,200,orange,'stroke-width="3"')+`<circle cx="220" cy="200" r="5" fill="${orange}"/>`+text(247,190,`Vout ${fmt(a.out)} V`,14));
 s+=text(18,375,tr(null,'Colored path = ON; ON can still carry zero current'),12);
 $('circuit').innerHTML=s;
 $('circuit').querySelectorAll('[data-node]').forEach(el=>{const choose=()=>{selected=el.dataset.node;probeInfo(a);};el.addEventListener('click',choose);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose();}});});
 $('cmosExplain').textContent=non&&pon?tr(null,'Both devices are ON. The output settles where pull-up current equals pull-down current. ON does not necessarily mean triode.'):pon?tr(null,'PMOS ON, NMOS OFF: the upper path charges the output toward VDD. Once settled, zero voltage drop means zero current.'):tr(null,'NMOS ON, PMOS OFF: the lower path discharges the output toward ground. Once settled, current is zero.');
 const solve=x=>M.inverter(x,c.vdd,c.ratio,beta);
 plot('vtcPlot',{xmax:c.vdd,ymax:c.vdd*1.05,xlabel:'Vin (V)',ylabel:'Vout (V)',series:[{fn:x=>x,color:gray,width:1},{fn:x=>solve(x).out}],point:[c.vin,a.out]});
 const maxI=Math.max(...Array.from({length:201},(_,i)=>solve(c.vdd*i/200).current));
 plot('supplyPlot',{xmax:c.vdd,ymax:Math.max(.01,maxI*1.15),xlabel:'Vin (V)',ylabel:'IDD (mA)',series:[{fn:x=>solve(x).current}],point:[c.vin,a.current]});
 const tri=t=>c.vdd*(t<.5?2*t:2-2*t);
 plot('wavePlot',{xmax:1,ymax:c.vdd*1.05,xlabel:tr(null,'Quasi-static sweep progress'),ylabel:'V (V)',series:[{fn:tri},{fn:t=>solve(tri(t)).out,color:orange}]});
 const n=v=>M.id(c.vin,v,.7,beta,.04),p=v=>M.id(c.vdd-c.vin,c.vdd-v,.7,beta*c.ratio/2,.04);
 plot('balancePlot',{xmax:c.vdd,ymax:Math.max(.01,n(c.vdd),p(0))*1.1,xlabel:'Vout / Vtest (V)',ylabel:'|I| (mA)',series:[{fn:n},{fn:p,color:orange}],point:[a.out,a.current],vline:c.probe});
 const diff=p(c.probe)-n(c.probe);$('balanceInfo').textContent=tr(null,`At Vtest = ${fmt(c.probe)} V: PMOS ${fmt(p(c.probe),3)} mA, NMOS ${fmt(n(c.probe),3)} mA. `)+(Math.abs(diff)<1e-7?tr(null,'Balanced: no output movement.'):diff>0?tr(null,'Pull-up is stronger → output tends to rise.'):tr(null,'Pull-down is stronger → output tends to fall.'));
 probeInfo(a);
 window.paintTour?.();
}
function probeInfo(a){
 const info={input:tr(null,`Input / both gates: Vin = ${fmt(c.vin)} V. NMOS VGS = ${fmt(c.vin)} V; PMOS VSG = ${fmt(c.vdd-c.vin)} V. Insulating oxide makes gate current zero in this DC model.`),supply:tr(null,`Supply: ${fmt(c.vdd)} V, connected to PMOS source and body. VDD supplies charge to pull the output up; it is not the input signal.`),output:tr(null,`Output: ${fmt(a.out,3)} V at the shared drains. At equilibrium, IP = IN = ${fmt(a.current,3)} mA. Use Vtest below to compare pull strengths away from equilibrium.`),nmos:tr(null,`NMOS: VGS = ${fmt(c.vin)} V, VDS = ${fmt(a.out)} V, VT = 0.70 V → ${a.n}. Above threshold, an electron channel pulls the output down.`),pmos:tr(null,`PMOS: VSG = ${fmt(c.vdd-c.vin)} V, VSD = ${fmt(c.vdd-a.out)} V, |VT| = 0.70 V → ${a.p}. Its source is at VDD, so lower Vin turns it on. A hole channel pulls the output up.`)};
 $('nodeInfo').textContent=info[selected];document.querySelectorAll('[data-select]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.select===selected));
}
// Circuit inspection and pull-strength experiment are intentionally visible UI, not hidden tooltips.
const nodePanel=document.createElement('div');nodePanel.innerHTML=`<p class="small" data-en="Click a device/node in the circuit, or choose below."></p><div class="nodebuttons"><button data-select="input">Vin / Gates</button><button data-select="pmos">PMOS</button><button data-select="nmos">NMOS</button><button data-select="output">Vout</button><button data-select="supply">VDD</button></div><p id="nodeInfo" class="explanation" aria-live="polite"></p>`;
 $('circuit').after(nodePanel);
 const balance=document.createElement('article');balance.className='panel balance';balance.innerHTML=`<h3 data-en="Which pull is stronger? · currents at the output node"></h3><p class="small" data-en="Vtest is a hypothetical held output voltage; it does not replace the equilibrium Vout. Blue: NMOS pull-down; orange: PMOS pull-up; dot: equilibrium; vertical dashed line: Vtest."></p><div id="balancePlot" class="plot"></div><p id="balanceInfo" class="explanation" aria-live="polite"></p><p class="small" data-en="With an output capacitor C, dVout/dt = (IP − IN)/C. This experiment shows the direction only, not a transient simulation."></p>`;
 $('cmos').querySelector('.results').appendChild(balance);
 document.querySelectorAll('[data-select]').forEach(b=>b.onclick=()=>{selected=b.dataset.select;probeInfo(M.inverter(c.vin,c.vdd,c.ratio,M.params(M.defaults).beta));});
 function language(){document.querySelectorAll('[data-en]').forEach(e=>e.textContent=e.dataset.en);render();renderCMOS();}
 let activeExperiment='device';
 function renderActive(){if(activeExperiment==='short')window.shortRender?.();else if(activeExperiment==='cap')window.capRender?.();else if(activeExperiment==='device')render();else renderCMOS();}
 function tab(which){activeExperiment=which;if($('tour'))$('tour').hidden=which==='short';for(const id of ['device','cmos','cap','short']){if($(id))$(id).hidden=which!==id;if($(id+'Tab'))$(id+'Tab').setAttribute('aria-pressed',which===id);}renderActive();}
 $('deviceTab').onclick=()=>{window.exitTourForNavigation?.();tab('device');};$('cmosTab').onclick=()=>{window.exitTourForNavigation?.();tab('cmos');};
 document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{Object.assign(state,M.defaults);if(b.dataset.preset==='off')state.vg=.4;if(b.dataset.preset==='linear')state.vd=.2;if(b.dataset.preset==='edge')state.vd=1.3;if(b.dataset.preset==='sat')state.vd=3;sync();render();});
 $('pin').onclick=()=>{pinned={...state};render();};$('clearPin').onclick=()=>{pinned=null;render();};$('reset').onclick=()=>{Object.assign(state,M.defaults);pinned=null;sync();render();};
 $('motion').onchange=()=>document.body.classList.toggle('no-motion',!$('motion').checked);
 $('low').onclick=()=>{c.vin=0;sync();renderCMOS();};$('mid').onclick=()=>{c.vin=c.vdd/2;sync();renderCMOS();};$('high').onclick=()=>{c.vin=c.vdd;sync();renderCMOS();};
 let lastMainWidth=0;new ResizeObserver(entries=>{const width=entries[0].contentRect.width;if(Math.abs(width-lastMainWidth)>.5){lastMainWidth=width;renderActive();}}).observe(document.querySelector('main'));
 language();
