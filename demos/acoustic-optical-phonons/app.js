'use strict';
(() => {
  const M=PhononModel,$=id=>document.getElementById(id),pi=Math.PI;
  const state={ma:28,mb:56,spring:40,a:.54e-9,q:.1,branch:'acoustic',modeTime:0,playing:!matchMedia('(prefers-reduced-motion: reduce)').matches};
  const colors={ink:'#182b35',muted:'#53636a',grid:'#dce1dc',ac:'#087b71',op:'#a94f28',gap:'#eddfcf',paper:'#fffefa'};
  const fmt=(v,n=2)=>v.toFixed(n);
  const omega=(p,branch=state.branch)=>M.mode(p,branch,state.ma,state.mb,state.spring).omega;
  function chart(){
    const canvas=$('bands'),w=canvas.clientWidth,h=canvas.clientHeight,dpr=window.devicePixelRatio||1;
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);ctx.clearRect(0,0,w,h);
    const left=w<400?48:59,right=16,top=30,bottom=48,ymax=omega(0,'optical')/(2*pi*1e12)*1.15;
    const X=x=>left+(x+1)/2*(w-left-right),Y=y=>h-bottom-y/ymax*(h-top-bottom);
    ctx.font='11px system-ui';ctx.lineWidth=1;ctx.fillStyle=colors.muted;
    for(let i=0;i<=4;i++){
      const x=-1+i/2;ctx.strokeStyle=colors.grid;ctx.beginPath();ctx.moveTo(X(x),top);ctx.lineTo(X(x),h-bottom);ctx.stroke();ctx.textAlign='center';ctx.fillText(fmt(x,1),X(x),h-bottom+18);
      const y=ymax*i/4;ctx.beginPath();ctx.moveTo(left,Y(y));ctx.lineTo(w-right,Y(y));ctx.stroke();ctx.textAlign='right';ctx.fillText(fmt(y,1),left-7,Y(y)+4);
    }
    ctx.fillStyle=colors.ink;ctx.textAlign='left';ctx.fillText('Frequency f (THz)',left,14);ctx.textAlign='center';ctx.fillText('Wavevector ka/π',(left+w-right)/2,h-6);
    return {ctx,w,h,X,Y,left,right,top,bottom};
  }
  function line(g,points,color,dash=[]){
    const c=g.ctx;c.save();c.beginPath();c.rect(g.left,g.top,g.w-g.left-g.right,g.h-g.top-g.bottom);c.clip();
    c.strokeStyle=color;c.lineWidth=2.5;c.setLineDash(dash);c.beginPath();
    points.forEach((p,i)=>i?c.lineTo(g.X(p[0]),g.Y(p[1])):c.moveTo(g.X(p[0]),g.Y(p[1])));c.stroke();c.restore();
  }
  function labels(){
    $('ma-value').textContent=state.ma+' u';$('mb-value').textContent=state.mb+' u';
    $('spring-value').textContent=state.spring+' N/m';$('spacing-value').textContent=fmt(state.a*1e9)+' nm';
    $('mass-hint').textContent='Atom A is '+state.ma+' u. Match it to make the masses equal.';
    $('wavevector-value').textContent=fmt(state.q);$('play-mode').textContent=state.playing?'Pause motion':'Play motion';
  }
  function modeText(){
    const w=omega(state.q*pi),edges=M.edges(state.ma,state.mb,state.spring);
    const wavelength=state.q===0?'∞ (uniform cell phase)':fmt(2*state.a*1e9/Math.abs(state.q))+' nm';
    const rows=[['Oscillation frequency',fmt(w/(2*pi*1e12))+' THz'],['Phonon energy quantum',fmt(M.HBAR*w/M.EV*1e3)+' meV'],['Lattice-frequency gap',fmt((edges.upper-edges.lower)/(2*pi*1e12))+' THz'],['Mode wavelength',wavelength]];
    $('mode-values').replaceChildren(...rows.map(([label,value])=>{const div=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;div.append(dt,dd);return div;}));
    let text=state.branch==='acoustic'
      ?'Near zero wavevector, the atoms move together and the frequency is low. Increasing the wavevector magnitude shortens the wavelength and raises this branch’s frequency.'
      :'Near zero wavevector, the atoms move oppositely and the frequency remains finite. Increasing the wavevector magnitude lowers this branch’s frequency in the model.';
    if(Math.abs(state.q)>.75)text='You are near a zone edge. The two branches approach their edge frequencies, set by the heavier and lighter masses. Unequal masses leave a gap between them.';
    if(state.ma===state.mb)text='The masses match, so this equal-spring chain is uniform and its folded-zone gap closes. Real silicon still has optical modes because its three-dimensional structure is richer.';
    if(state.q===0&&state.branch==='acoustic')text='At zero wavevector both atoms shift together without stretching the bonds. The mode is a static translation with zero frequency.';
    $('mode-trend').textContent=text;
  }
  function drawBands(){
    const g=chart(),e=M.edges(state.ma,state.mb,state.spring),lo=e.lower/(2*pi*1e12),hi=e.upper/(2*pi*1e12);
    g.ctx.fillStyle=colors.gap;g.ctx.globalAlpha=.7;g.ctx.fillRect(g.X(-1),g.Y(hi),g.X(1)-g.X(-1),g.Y(lo)-g.Y(hi));g.ctx.globalAlpha=1;
    for(const branch of ['acoustic','optical'])line(g,Array.from({length:401},(_,i)=>{const q=-1+i/200;return[q,omega(q*pi,branch)/(2*pi*1e12)];}),branch==='acoustic'?colors.ac:colors.op,branch==='acoustic'?[]:[6,4]);
    const y=omega(state.q*pi)/(2*pi*1e12),c=g.ctx;c.strokeStyle=colors.muted;c.setLineDash([3,4]);c.beginPath();c.moveTo(g.X(state.q),g.Y(0));c.lineTo(g.X(state.q),g.Y(y));c.stroke();c.setLineDash([]);
    c.fillStyle=state.branch==='acoustic'?colors.ac:colors.op;c.beginPath();c.arc(g.X(state.q),g.Y(y),5,0,2*pi);c.fill();
  }
  function drawAtoms(){
    const can=$('atoms'),w=can.clientWidth,h=can.clientHeight,dpr=window.devicePixelRatio||1;can.width=w*dpr;can.height=h*dpr;const c=can.getContext('2d');c.scale(dpr,dpr);
    const cells=w<480?6:10,step=(w-40)/(2*cells-1),mode=M.mode(state.q*pi,state.branch,state.ma,state.mb,state.spring);
    const ua=mode.ea,ub=mode.eb/Math.sqrt(state.mb/state.ma),scale=Math.max(Math.abs(ua),Math.abs(ub)),time=state.modeTime*1e-12,points=[];
    for(let j=0;j<cells*2;j++){const b=j%2,n=Math.floor(j/2),base=20+j*step,amp=(b?ub:ua)/scale,phase=state.q*pi*(n+b/2)-mode.omega*time;points.push({base,x:base+step*.19*amp*Math.cos(phase),b});}
    c.strokeStyle=colors.grid;c.lineWidth=1;
    for(const p of points){c.beginPath();c.moveTo(p.base,48);c.lineTo(p.base,107);c.stroke();}
    c.strokeStyle=colors.muted;
    for(let j=0;j<points.length-1;j++){const x1=points[j].x,x2=points[j+1].x;c.beginPath();c.moveTo(x1,77);for(let s=1;s<12;s++)c.lineTo(x1+(x2-x1)*s/12,77+(s%2?3:-3));c.lineTo(x2,77);c.stroke();}
    for(const p of points){const r=(p.b?state.mb:state.ma)**(1/3)*1.6;c.fillStyle=p.b?colors.paper:colors.ac;c.strokeStyle=p.b?colors.op:colors.ac;c.lineWidth=2;c.beginPath();c.arc(p.x,77,r,0,2*pi);c.fill();c.stroke();}
    c.fillStyle=colors.muted;c.font='11px system-ui';c.textAlign='left';c.fillText('A ●   B ○     |     '+cells+' cells shown',10,22);c.fillText('One cell = a; animation clock slowed',10,139);
  }
  function render(){labels();modeText();drawBands();drawAtoms();}
  for(const id of ['ma','mb','spring','spacing'])$(id).addEventListener('input',()=>{if(id==='spacing')state.a=+$(id).value*1e-9;else state[id]=+$(id).value;render();});
  $('wavevector').addEventListener('input',()=>{state.q=+$('wavevector').value;render();});
  $('branch').addEventListener('change',()=>{state.branch=$('branch').value;render();});
  $('play-mode').addEventListener('click',()=>{state.playing=!state.playing;render();});
  let last=0;
  function frame(now){const dt=Math.min((now-last)/1000||0,.05);last=now;if(!document.hidden&&state.playing){state.modeTime+=dt*.2;drawAtoms();}requestAnimationFrame(frame);}
  new ResizeObserver(render).observe(document.querySelector('main'));render();requestAnimationFrame(frame);
})();
