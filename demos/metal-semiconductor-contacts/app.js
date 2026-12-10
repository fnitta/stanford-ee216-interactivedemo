const $ = s => document.querySelector(s);
const state = { type:'n', work:4.75, doping:16, bias:0 };
const χ=4.05, Eg=1.12, eps=12 * 8.85e-14, q=1.602e-19, kT=0.02585, Nc=2.8e19, Nv=1.04e19;
const superscript = n => String(n).replace(/-/g,'⁻').replace(/0/g,'⁰').replace(/1/g,'¹').replace(/2/g,'²').replace(/3/g,'³').replace(/4/g,'⁴').replace(/5/g,'⁵').replace(/6/g,'⁶').replace(/7/g,'⁷').replace(/8/g,'⁸').replace(/9/g,'⁹');
function calc(){
  const N=10**state.doping;
  const raw = state.type==='n' ? state.work-χ : χ+Eg-state.work;
  const phi=Math.max(0,raw);
  const bulk=state.type==='n' ? kT*Math.log(Nc/N) : kT*Math.log(Nv/N);
  const bend=raw-bulk-state.bias*(state.type==='n'?1:-1);
  const W=Math.sqrt(2*eps*Math.max(0,bend)/(q*N))*1e4;
  const W0=Math.sqrt(2*eps*Math.max(0,raw-bulk)/(q*N))*1e4;
  const tunnel = W0>0 && W0<=0.005;
  const lowBarrier=raw<=bulk;
  const ohmic=tunnel||lowBarrier;
  return {N,phi,bulk,bend,W,ohmic,tunnel,lowBarrier};
}
function update(){
  const m=calc(), isN=state.type==='n';
  $('#workOut').textContent=state.work.toFixed(2)+' eV'; $('#biasOut').textContent=(state.bias>0?'+':'')+state.bias.toFixed(2)+' V';
  $('#dopingOut').textContent=(10**(state.doping%1)).toFixed(1)+' × 10'+superscript(Math.floor(state.doping))+' cm⁻³';
  $('#typeOut').textContent=(isN?'n':'p')+'-type Si';
  $('#semiLabel').textContent=(isN?'n':'p')+'-type silicon';
  $('#barrierMetric').textContent=m.phi.toFixed(2)+' eV'; $('#widthMetric').textContent=m.W<.01?'< 0.01 µm':m.W.toFixed(2)+' µm';
  $('#barrierNote').textContent=isN?'electron barrier':'hole barrier';
  $('#widthMetric').textContent=m.W===0?'0 µm':m.W<.1?(m.W*1000).toFixed(1)+' nm':m.W.toFixed(2)+' µm';
  $('#widthNote').textContent=m.W===0?'no depletion in this model':m.W<=.005?'within tunneling length scale':'semiconductor side only';
  $('#bendMetric').textContent=m.bend.toFixed(3)+' V';
  $('#verdict').textContent=m.ohmic?'Ohmic-like contact':'Schottky-like contact';
  $('#badge').textContent=m.ohmic?'Low resistance':'Rectifying'; $('#badge').className='badge '+(m.ohmic?'ohmic':'schottky');
  $('#ratioMetric').textContent=m.ohmic?'Nearly symmetric':'High asymmetry'; $('#ratioNote').textContent=m.ohmic?'current flows both ways':'current favors one polarity';
  // Reference all energies to the bulk silicon Fermi level (0 eV).
  const energyY = energy => 191 - 24 * energy;
  const conductionBulk = isN ? m.bulk : Eg - m.bulk;
  const conductionEdge = conductionBulk + (isN ? m.bend : -m.bend);
  const bandPath = (edge, bulk) =>
    `M260 ${energyY(edge)} C340 ${energyY(edge)} 390 ${energyY(bulk)} 500 ${energyY(bulk)} L690 ${energyY(bulk)}`;
  const ec = bandPath(conductionEdge, conductionBulk);
  const ev = bandPath(conductionEdge - Eg, conductionBulk - Eg);
  $('#ecPath').setAttribute('d',ec); $('#evPath').setAttribute('d',ev);
  const fermi=energyY(0); $('#semiEf').setAttribute('y1',fermi);$('#semiEf').setAttribute('y2',fermi);
  $('#semiEf').setAttribute('x1',state.bias===0?260:500);
  const metalFermi = energyY(-state.bias);
  $('#metalEf').setAttribute('y1',metalFermi);$('#metalEf').setAttribute('y2',metalFermi);
  const metalVacuum = energyY(state.work - state.bias);
  $('#metalVacuum').setAttribute('y1', metalVacuum);
  $('#metalVacuum').setAttribute('y2', metalVacuum);
  $('#semiVacuum').setAttribute('d', bandPath(conductionEdge + χ, conductionBulk + χ).replace('M260 ', 'M252 '));
  const siliconVacuumY = energyY(conductionBulk + χ);
  $('#semiVacuumLabel').setAttribute('y', siliconVacuumY + 16);
  const builtIn = m.bend + (isN ? state.bias : -state.bias);
  $('#builtInLabel').textContent = 'Vbi = ' + builtIn.toFixed(3) + ' V'
    + (state.bias === 0 ? '' : ' · U = ' + m.bend.toFixed(3) + ' V');
  $('#vacuumLabel').setAttribute('y', metalVacuum - 6);
  $('#metalFermiLabel').setAttribute('y', metalFermi + 17);
  $('#workBracket').setAttribute('d', `M74 ${metalVacuum} H84 M79 ${metalVacuum} V${metalFermi} M74 ${metalFermi} H84`);
  $('#workLabel').setAttribute('y', (metalVacuum + metalFermi) / 2 + 4);
  $('#workLabel').textContent = 'ΦM = ' + state.work.toFixed(2) + ' eV';
  $('#barrierText').textContent='ΦB = '+m.phi.toFixed(2)+' eV';
  if(m.ohmic){
    $('#ivPath').setAttribute('d','M35 150 L275 30'); $('#ivPath').style.stroke='#12b76a'; $('#ivTitle').textContent='Nearly linear response'; $('#ivCopy').textContent='Current changes sign with voltage and contact resistance stays low.';
    $('#explanation').innerHTML='<strong>What you’re seeing:</strong> '+(m.tunnel?'heavy doping makes the space-charge region extremely thin, so majority carriers can tunnel through the barrier.':'the majority-carrier barrier is small, so carriers cross the interface readily.')+' The contact behaves approximately ohmically.';
  }else{
    $('#ivPath').setAttribute('d','M30 100 C110 100 140 99 150 92 C205 88 240 70 270 20');
    $('#ivPath').setAttribute('transform',isN?'':'rotate(180 150 92)');
    $('#ivPath').style.stroke='#f79009'; $('#ivTitle').textContent='Rectifying response'; $('#ivCopy').textContent='Forward bias is '+(isN?'positive':'negative')+' with the metal voltage measured relative to silicon.';
    $('#explanation').innerHTML='<strong>What you’re seeing:</strong> the bands bend '+(isN?'upward':'downward')+' near this '+(isN?'n':'p')+'-type interface, creating a depletion barrier. Majority '+(isN?'electrons':'holes')+' must overcome it, so current rectifies.';
  }
  if(m.ohmic) $('#ivPath').removeAttribute('transform');
  if(!m.ohmic && m.bend<=0) $('#explanation').textContent='The selected bias reaches or exceeds flat band. The depletion approximation gives zero width here. The contact label describes the equilibrium interface.';
  $('#plotDesc').textContent=`Energy band diagram for a ${m.ohmic?'ohmic-like':'Schottky-like'} contact with ${m.phi.toFixed(2)} electron-volt barrier.`;
}
function apply(p){ if(p==='schottky')Object.assign(state,{type:'n',work:4.9,doping:16,bias:0}); if(p==='ohmic')Object.assign(state,{type:'n',work:4.75,doping:19.8,bias:0}); if(p==='reverse')Object.assign(state,{type:'n',work:4.9,doping:16,bias:-.7}); sync(); }
function sync(){ $('#work').value=state.work;$('#doping').value=state.doping;$('#bias').value=state.bias;document.querySelectorAll('[data-type]').forEach(b=>{const on=b.dataset.type===state.type;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)});update();}
['work','doping','bias'].forEach(id=>$('#'+id).addEventListener('input',e=>{state[id]=+e.target.value;update()}));
document.querySelectorAll('[data-type]').forEach(b=>b.addEventListener('click',()=>{state.type=b.dataset.type;sync()}));
document.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>apply(b.dataset.preset)));
$('#reset').addEventListener('click',()=>{Object.assign(state,{type:'n',work:4.75,doping:16,bias:0});sync()});
sync();
