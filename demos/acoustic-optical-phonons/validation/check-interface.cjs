'use strict';
// Startup/control smoke check with a minimal DOM/canvas stand-in.
// This checks execution and numerical readouts, not browser layout.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const width of [290,740]){
 const drawing=new Proxy({},{
  get:(t,k)=>t[k]||((...args)=>{for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a));}),
  set:(t,k,v)=>(t[k]=v,true)
 });
 function element(attrs=''){
  const get=k=>(attrs.match(new RegExp('(?:^|\\s)'+k+'="([^"]*)"'))||[])[1];
  return {id:get('id'),value:get('value')||'',clientWidth:width,clientHeight:310,textContent:'',events:{},
   addEventListener(k,f){this.events[k]=f;},replaceChildren(...nodes){this.children=nodes;},
   append(...nodes){this.children=nodes;},getContext(){return drawing;}};
 }
 const ids={};
 for(const tag of html.matchAll(/<([a-z][\w-]*)\b([^>]*)>/g)){
  const e=element(tag[2]);if(e.id)ids[e.id]=e;
 }
 ids.branch.value='acoustic';
 let frame;
 const ctx={PhononModel:require(path.join(root,'model.js')),
  document:{getElementById:id=>{assert.ok(ids[id],id);return ids[id];},querySelector:()=>({}),createElement:()=>element(),hidden:false},
  window:{devicePixelRatio:1},matchMedia:()=>({matches:true}),
  requestAnimationFrame:f=>frame=f,ResizeObserver:class{observe(){}},Math,Number};
 vm.runInNewContext(fs.readFileSync(path.join(root,'app.js'),'utf8'),ctx);
 const input=(id,value,type='input')=>{ids[id].value=String(value);ids[id].events[type]();};
 const value=row=>ids['mode-values'].children[row].children[1].textContent;
 assert.equal(value(0),'0.60 THz');assert.equal(value(1),'2.47 meV');assert.equal(value(3),'10.80 nm');
 input('spacing',.81);assert.equal(value(0),'0.60 THz');assert.equal(value(3),'16.20 nm');input('spacing',.54);
 input('branch','optical','change');input('wavevector',0);
 assert.equal(value(0),'8.09 THz');assert.equal(value(1),'33.44 meV');assert.match(value(3),/uniform cell phase/);
 input('mb',28);assert.equal(value(2),'0.00 THz');
 for(const branch of ['acoustic','optical']){
  input('branch',branch,'change');
  for(const q of [-1,-.1,0,.1,1])input('wavevector',q);
  for(const [id,values] of [['ma',[10,28,120]],['mb',[10,28,56,120]],['spring',[10,40,100]],['spacing',[.3,.54,.9]]])
   for(const v of values)input(id,v);
 }
 ids['play-mode'].events.click();frame(0);frame(50);
 assert.ok(!ids['packet-plot']&&!ids.comparison);
}
console.log('PASS: lattice controls, frequency/energy readouts, equal-mass gap, finite drawing coordinates, animation startup.');
