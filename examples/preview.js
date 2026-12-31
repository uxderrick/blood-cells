// Keep ambient lights quiet while a foreground interaction has focus.
const guideMotion = (() => {
 const paused=()=>document.hidden || window.frameElement?.inert ||
  document.documentElement.hasAttribute('data-changing') ||
  document.querySelector('#query[aria-expanded=true],dialog:modal,.adjustments:focus-within, #browse[aria-expanded=true], .stage:has(:popover-open)')
 let freeAt=0
 function notify(){
  freeAt=0
  document.dispatchEvent(new Event('motionchange'))
 }
 function reserve(ms){freeAt=performance.now()+ms+320}
 function remaining(){return Math.max(0,freeAt-performance.now())}
 document.addEventListener('toggle',event=>{if(event.target.matches('[popover]'))notify()},true)

 const observer=new MutationObserver(notify)
 observer.observe(document.querySelector('#query'),{attributes:true,attributeFilter:['aria-expanded']})
 observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-changing']})
 for(const dialog of document.querySelectorAll('dialog'))observer.observe(dialog,{attributes:true,attributeFilter:['open']})
 observer.observe(document.querySelector('#browse'),{attributes:true,attributeFilter:['aria-expanded']})
 for(const name of ['focusin','focusout']){
  document.addEventListener(name,event=>{
   if(event.target.closest('.adjustments'))queueMicrotask(notify)
  })
 }
 return {paused,notify,reserve,remaining}
})();

(() => {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const visible=new Map();
 let idleTimer,index=0;
 function enabled(){
  return !document.hidden&&!window.frameElement?.inert&&!reduced.matches
 }
 function scheduleIdle(delay=3600){
  clearTimeout(idleTimer);
  if(!enabled()||!visible.size||guideMotion.paused())return;
  idleTimer=setTimeout(()=>{
   if(guideMotion.paused())return;
   if(guideMotion.remaining())return scheduleIdle(guideMotion.remaining())
   const candidates=[...visible.values()].filter(view=>view.ready());
   if(candidates.length)candidates[index++%candidates.length].light();
   scheduleIdle(8300)
  },delay)
 }
 function interrupt(){
  for(const view of visible.values())view.stop();
  scheduleIdle()
 }
 function sync(){
  for(const view of visible.values())view.reset();
  scheduleIdle()
 }
 function preview(stage){
  const buttons=[...stage.querySelectorAll('[data-cell-action]')].filter(el=>!el.closest('dialog'));
  const sample=stage.querySelector('.sample');
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  stage.style.position='relative';
  stage.style.isolation='isolate';
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none;z-index:-1';
  stage.prepend(canvas);
  const ctx=canvas.getContext('2d');
  const paths=[],pulses=[];
  const pulseMs=1900,driftMs=3050;
  const trees=[];
  let ambient=null,treeIndex=0,emit;
  const output=stage.querySelector('output');
  let quiet=null;
  function protectFeedback(){
   const rect=output.getBoundingClientRect(),box=canvas.getBoundingClientRect();
   quiet=rect.width?{x:rect.left-box.left,y:rect.top-box.top,w:rect.width,h:rect.height}:null
  }
  let width,height,frame=0,previous=0,hover=0,inside=false;
  let x=0,y=0,tx=0,ty=0;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ease=n=>clamp(n)**2*(3-2*clamp(n));
  function build(){
   width=canvas.clientWidth;height=canvas.clientHeight;
   if(!width||!height)return;
   const scale=Math.min(devicePixelRatio,2);
   canvas.width=width*scale;canvas.height=height*scale;
   ctx.scale(scale,scale);ctx.lineCap='round';
   paths.length=0;
   let seed=879;
   const random=()=> (seed=seed*16807%2147483647)/2147483647;
   function branch(owner,a,b,angle,length,weight,distance,depth){
    let bend=0,side=random()<.5?-1:1;
    const count=Math.ceil(length/6);
    let fork=4+Math.floor(random()*5);
    for(let i=0;i<count;i++){
     bend=.69*bend+(random()-.5)*.25;
     angle+=bend;
     const u=a+6*Math.cos(angle),v=b+6*Math.sin(angle);
     const size=weight*(1-.68*i/count);
     paths.push({owner,a,b,u,v,size,distance});
     a=u;b=v;distance+=6;
     if(a < -12||a>width+12||b < -12||b>height+12)break;
     if(depth&&i===fork){
      branch(owner,a,b,angle+side*(.46+random()*.52),length*.44,size*.72,distance,depth-1);
      side*=-1;fork+=5+Math.floor(random()*6)
     }
    }
   }
   protectFeedback();
   const box=canvas.getBoundingClientRect();
   emit=(button,x,y)=>{
    for(let i=0;i<8;i++){
     branch(button,x,y,
       (i+random()*.55)*Math.PI/4,245,1.25,0,2)
    }
   }
   for(const button of buttons){
    const r=button.getBoundingClientRect();
    if(r.width)emit(button,r.left+r.width/2-box.left,r.top+r.height/2-box.top)
   }
   trees.length=0;
   for(let i=0;i<width;i+=95){
    for(const [a,b,angle] of [[i,0,1.92],[i+45,height,-1.04]]){
     const first=paths.length;
     branch(first,a,b,angle,220,1,0,2);
     if(paths.length-first>45)trees.push(first)
    }
   }
   for(const pulse of pulses)if(pulse.origin)emitPulse(pulse)
  }
  function emitPulse(pulse){
   const first=paths.length;
   emit(pulse.button,...pulse.origin);
   pulse.count=paths.length-first
  }
  function light(){
   guideMotion.reserve(driftMs);
   const i=(Math.floor(trees.length*.22)+Math.floor(treeIndex++*trees.length*.618))%trees.length;
   ambient={tree:trees[i],start:performance.now()};
   wake()
  }
  function wake(){if(!frame&&enabled()&&!stage.inert)frame=requestAnimationFrame(draw)}
  function discard(pulse){
   if(!pulse.origin)return;
   const start=paths.findIndex(p=>p.owner===pulse.button);
   if(start>=0)paths.splice(start,pulse.count)
  }
  function draw(now){
   frame=0;
   const dt=previous?Math.min(50,now-previous):16;
   previous=now;
   ctx.clearRect(0,0,width,height);
   const follow=1-Math.exp(-dt/53);
   x+=(tx-x)*follow;y+=(ty-y)*follow;
   hover+=((inside?1:0)-hover)*(1-Math.exp(-dt/(inside?75:160)));
   while(pulses.length&&now-pulses[0].start>pulseMs)discard(pulses.shift());
   const progress=ambient?(now-ambient.start)/driftMs:0;
   const fade=ambient?.stop===undefined?1:1-ease((now-ambient.stop)/240);
   if(progress>=1||!fade)ambient=null;
   const strength=.21*fade*ease(progress/.18)*(1-ease((progress-.52)/.48));
   for(const p of paths){
    if(!inside&&hover<.003&&!pulses.length&&ambient?.tree!==p.owner)continue;
    const d=Math.hypot(p.a-x,p.b-y);
    // Transient click branches should not also pick up the pointer glow.
    let alpha=typeof p.owner==='symbol'?0:.24*hover*ease(1-d/115);
    if(ambient&&p.owner===ambient.tree){
     const tail=progress*248-p.distance;
     alpha+=strength*ease(1-Math.abs(tail)/(tail>0?86:32))
    }
    let flash=0;
    for(const pulse of pulses){
     if(p.owner!==pulse.button)continue;
     const t=(now-pulse.start)/pulseMs;
     const tail=260*t-p.distance;
     flash=Math.max(flash,ease(t/.075)*(1-ease((t-.56)/.44))*ease(1-Math.abs(tail)/(tail>0?83:16)))
    }
    alpha+=.22*flash*(1-alpha);
    if(quiet){
     const dx=Math.max(quiet.x-p.a,0,p.a-quiet.x-quiet.w);
     const dy=Math.max(quiet.y-p.b,0,p.b-quiet.y-quiet.h);
     alpha*=ease(Math.hypot(dx,dy)/16)
    }
    if(alpha<.005)continue;
    ctx.beginPath();ctx.moveTo(p.a,p.b);ctx.lineTo(p.u,p.v);
    ctx.strokeStyle='#ef5124';ctx.lineWidth=p.size+4;ctx.globalAlpha=alpha*.085;ctx.stroke();
    ctx.strokeStyle='#f46539';ctx.lineWidth=p.size;ctx.globalAlpha=alpha;ctx.stroke();
    if(flash>.4){
     ctx.strokeStyle='#ffb177';ctx.globalAlpha=alpha*ease((flash-.4)/.6)*.32;ctx.stroke()
    }
   }
   if(ambient||pulses.length||Math.abs(hover-Number(inside))>.003||
      (inside&&Math.hypot(tx-x,ty-y)>.35))wake()
  }
  const controller=new AbortController();
  const options={signal:controller.signal};
  stage.addEventListener('pointermove',e=>{
   if(e.pointerType==='touch'||reduced.matches)return;
   const box=canvas.getBoundingClientRect();
   tx=e.clientX-box.left;ty=e.clientY-box.top;
   if(!inside){x=tx;y=ty;guideMotion.notify()}
   interrupt();inside=true;wake()
  },options);
  function leave(){interrupt();inside=false;wake()}
  stage.addEventListener('pointerleave',leave,options);
  stage.addEventListener('pointercancel',leave,options);
  stage.addEventListener('click',e=>{
   if(!enabled()||!emit||!sample.contains(e.target)||e.target.closest('dialog'))return;
   const button=e.target.closest('[data-cell-action]');
   if(e.target.closest('label')&&e.target.tagName!=='INPUT'&&e.target.closest('label').control)return;
   interrupt();
   guideMotion.notify();
   const pulse={button,start:performance.now()};
   if(!buttons.includes(button)){
    const target=e.target.closest('label,button,a,summary,input,select,textarea,[role="button"]')||e.target;
    const box=canvas.getBoundingClientRect(),rect=target.getBoundingClientRect();
    const x=e.detail?e.clientX:rect.left+rect.width/2;
    const y=e.detail?e.clientY:rect.top+rect.height/2;
    pulse.origin=[clamp((x-box.left)/width)*width,clamp((y-box.top)/height)*height];
    pulse.button=Symbol();
    emitPulse(pulse)
   }
   pulses.push(pulse);
   if(pulses.length>4)discard(pulses.shift());
   wake()
  },{...options,capture:true});
  function reset(){
   ambient=null;
   for(const pulse of pulses)discard(pulse);
   cancelAnimationFrame(frame);frame=0;hover=0;inside=false;pulses.length=0;
   ctx.clearRect(0,0,width,height)
  }
  const feedback=new ResizeObserver(protectFeedback);
  feedback.observe(output);
  const size=new ResizeObserver(()=>{build();wake()});
  size.observe(stage);
  stage.addEventListener("examplechange",()=>{build();wake()},options);
  const observer=new MutationObserver(()=>{reset();scheduleIdle()});
  observer.observe(stage,{attributes:true,attributeFilter:['inert']});
  return {
   ready:()=>!stage.inert&&trees.length>0,
   light,reset,
   stop(){if(ambient)ambient.stop??=performance.now()},
   destroy(){
    reset();size.disconnect();feedback.disconnect();observer.disconnect();
    controller.abort();canvas.remove()
   }
  }
 }
 // Allocate backing pixels only for examples on screen.
 const viewport=new IntersectionObserver(entries=>{
  for(const entry of entries){
   const stage=entry.target;
   if(entry.isIntersecting&&entry.intersectionRatio>0){
    if(!visible.has(stage))visible.set(stage,preview(stage))
   }else{
    visible.get(stage)?.destroy();visible.delete(stage)
   }
  }
  scheduleIdle()
 },{threshold:[0,.01]});
 for(const stage of document.querySelectorAll('.example .stage'))viewport.observe(stage);
 if(window.frameElement)new MutationObserver(sync).observe(window.frameElement,{attributes:true,attributeFilter:['inert']});
 document.addEventListener('visibilitychange',sync);
 document.addEventListener('motionchange',interrupt);
 reduced.addEventListener('change',sync)
})();

// Follow the guide's existing selection, including keyboard and history navigation.
(() => {
 const nav=document.querySelector('#index');
 const still=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
 const selected=()=>nav.querySelector('a[aria-current="page"]');
 let active=selected(),frame=0;
 const light=document.createElement('span'),tail=document.createElement('span');
 light.setAttribute('aria-hidden','true');
 light.style.cssText='position:absolute;pointer-events:none;left:4px;top:0;width:4px;height:4px;border-radius:50%;background:#ffa06b;box-shadow:0 0 5px #ff642bd9,0 0 11px #ff552590';
 tail.style.cssText='position:absolute;left:1px;top:2px;width:2px;transform-origin:top;background:linear-gradient(#ff773bd1,transparent);border-radius:2px';
 light.append(tail);
 function stop(){
  cancelAnimationFrame(frame);frame=0;light.remove()
 }
 function move(){
  const next=selected(),previous=active;
  if(next===previous)return;
  active=next;
  const current=light.isConnected?light.getBoundingClientRect():null;
  stop();
  if(!previous||!next||still.matches||!nav.clientHeight||window.frameElement?.inert)return;
  const box=nav.getBoundingClientRect();
  const center=r=>Math.min(nav.clientHeight-3,Math.max(3,r.top+r.height/2-box.top));
  const from=center(current||previous.getBoundingClientRect());
  const to=center(next.getBoundingClientRect());
  const distance=Math.abs(to-from);
  if(distance<1)return;
  const start=performance.now(),duration=430+Math.min(500,distance*1.45);
  const offset=nav.scrollTop;
  nav.append(light);
  function paint(now){
   const t=Math.min(1,Math.max(0,(now-start)/duration));
   if(t===1||offset!==nav.scrollTop){stop();return}
   const travel=Math.min(t/.82,1);
   const eased=travel*travel*(3-2*travel);
   const y=from+(to-from)*eased;
   light.style.transform='translateY('+(offset+y-2)+'px)';
   light.style.opacity=Math.min(1,current?1:t*9,(1-t)*4);
   const length=Math.min(48,distance*.62,Math.abs(y-from))*Math.sin(Math.PI*travel);
   tail.style.transform='scaleY('+Math.sign(from-to)+')';
   tail.style.height=length+'px';
   frame=requestAnimationFrame(paint)
  }
  paint(start)
 }
 new MutationObserver(move).observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-current']});
 still.addEventListener('change',stop);
 window.addEventListener('resize',stop)
})();

// Carry the visible example across a sidebar selection without delaying navigation.
(() => {
 const nav=document.querySelector('#index');
 const still=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
 const clamp=t=>Math.min(1,Math.max(0,t));
 const ease=t=>clamp(t)**2*(3-2*clamp(t));
 let pending,animation;
 function finish(){
  if(!animation)return;
  cancelAnimationFrame(animation.frame);
  animation.layer.remove();
  animation.clearExit?.();
  document.documentElement.removeAttribute('data-changing');
  animation.sample.style.opacity='';
  animation.sample.style.zIndex='';
  for(const panel of animation.panels)panel.style.opacity='';
  animation=null
 }
 function outline(sample){
  const bounds=sample.getBoundingClientRect();
  const points=[];
  const walker=document.createTreeWalker(sample,NodeFilter.SHOW_TEXT);
  const range=document.createRange();
  while(walker.nextNode()){
   const node=walker.currentNode;
   if(!node.textContent.trim()||node.parentElement.closest('select,script,style,svg,[hidden]'))continue;
   range.selectNodeContents(node);
   for(const rect of range.getClientRects()){
    for(let x=rect.left;x<rect.right;x+=3){
     points.push([x-bounds.left,rect.top-bounds.top+rect.height*(.2+.6*Math.random())])
    }
   }
  }
  for(const el of sample.querySelectorAll('button,a,input,textarea,select,.cell-choice-mark,[data-cell-layer],img,summary,[role="switch"]')){
   const r=el.getBoundingClientRect();
   const style=getComputedStyle(el);
   if(r.width<5||r.height<5||style.opacity==='0'||style.visibility==='hidden')continue;
   const radius=Math.min(r.width/2,r.height/2,parseFloat(style.borderRadius)||0);
   for(let x=0;x<=r.width;x+=3){
    const dx=Math.max(0,radius-x,x+radius-r.width);
    const inset=radius-Math.sqrt(Math.max(0,radius*radius-dx*dx));
    for(const y of [inset,r.height-inset])points.push([r.left-bounds.left+x,r.top-bounds.top+y])
   }
   for(let y=radius;y<r.height-radius;y+=3){
    for(const x of [0,r.width])points.push([r.left-bounds.left+x,r.top-bounds.top+y])
   }
  }
  if(!points.length)for(let i=0;i<80;i++)points.push([Math.random()*bounds.width,Math.random()*bounds.height]);
  return points.sort((a,b)=>a[0]-b[0])
 }
 nav.addEventListener('click',event=>{
  const link=event.target.closest('a');
  if(!link||still.matches||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||link.hasAttribute('aria-current'))return;
  pending=null;
  const stages=[...document.querySelectorAll('article:not([hidden]) .stage:not([inert])')];
  const stage=stages.find(el=>{const r=el.getBoundingClientRect();return r.bottom>60&&r.top<innerHeight});
  if(!stage){finish();return}
  const sample=stage.querySelector('.sample');
  pending={hash:link.hash,...capture(sample)}
 });
 function capture(sample){
  const rect=sample.getBoundingClientRect();
  const carry=animation?.dots.map(d=>[d.x,d.y]);
  finish();
  const ghost=sample.cloneNode(true);
  ghost.inert=true;
  for(const el of ghost.querySelectorAll('[id],[name],[form]')){
   el.removeAttribute('id');el.removeAttribute('name');el.removeAttribute('form')
  }
  ghost.querySelectorAll('dialog,[popover],template').forEach(el=>el.remove());
  ghost.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:'+rect.width+'px;max-width:none;pointer-events:none';
  return {ghost,rect,points:carry||outline(sample),redirect:!!carry}
 }
 function start(){
  const old=pending;pending=null;finish();
  if(!old||old.hash!==location.hash||still.matches)return;
  const stage=document.getElementById(old.hash.slice(1))?.querySelector('.stage');
  if(!stage||stage.inert)return;
  animate(old,stage,stage.querySelector('.sample'))
 }
 document.addEventListener('click',event=>{
  const button=event.target.closest('[data-view]');
  if(!button||still.matches||button.getAttribute('aria-pressed')==='true')return;
  const example=button.closest('.example');
  if(!example)return;
  const segment=button.closest('.segment');
  // Share appears in Play, so measure the highlight relative to the tab group.
  const moving=segment.querySelector('.view-highlight');
  const from=(moving||segment.querySelector('[aria-pressed=true]')).getBoundingClientRect();
  const left=from.left-segment.getBoundingClientRect().left;
  moving?.remove();
  const stage=example.querySelector('.stage'),preview=stage.querySelector('.sample');
  const code=example.querySelector('.source');
  // Play keeps the preview on stage and moves the live code below its controls.
  // Measure before cancelling so a quick reversal starts at the visible height.
  const height=example.getBoundingClientRect().height;
  const resizing=example.getAnimations().find(a=>a.id==='play-height');
  resizing?.cancel();
  const controls=example.querySelector('.adjustments');
  const leaving=example.classList.contains('playing');
  const scroll=code.scrollTop;
  const old=capture(stage.inert?code:preview);
  if(stage.inert){
   old.scrollTop=code.scrollTop;
   old.ghost.classList.remove('source');
   old.ghost.style.cssText='position:absolute;inset:0;margin:0;pointer-events:none;overflow:hidden';
   old.ghost.style.backgroundColor=getComputedStyle(code).backgroundColor
  }
  document.addEventListener('click',()=>{
   if(button.getAttribute('aria-pressed')!=='true')return;
   const marker=document.createElement('span');
   marker.className='view-highlight';
   marker.setAttribute('aria-hidden','true');
   button.append(marker);
   const to=button.getBoundingClientRect();
   const dx=left+segment.getBoundingClientRect().left-to.left;
   const slide=marker.animate([
    {left:dx+'px',width:from.width+'px'},
    {left:'0px',width:to.width+'px'}
   ],{duration:moving?260:380,easing:'cubic-bezier(.32,0,.18,1)'});
   slide.onfinish=slide.oncancel=()=>marker.remove();
   const panels=button.dataset.view==='play'?[controls,code]:[];
   const target=example.getBoundingClientRect().height;
   if(Math.abs(target-height)>1){
    const duration=resizing?380:560;
    const collapse=example.animate([
     {height:height+'px',overflow:'clip'},
     {height:target+'px',overflow:'clip'}
    ],{id:'play-height',duration,easing:leaving?'cubic-bezier(.48,0,.32,1)':'cubic-bezier(.32,0,.18,1)'});
    if(leaving){
     // The live source already belongs to the destination view.
     const copy=code.cloneNode(true);
     copy.className='play-exit-code';
     copy.removeAttribute('id');
     copy.hidden=controls.hidden=false;
     copy.inert=controls.inert=true;
     controls.after(copy);
     copy.scrollTop=scroll;
     const fades=[controls,copy].map(el=>el.animate([{opacity:1},{opacity:0}],
      {duration:duration*.9,easing:'ease-in-out',fill:'forwards'}));
     old.clearExit=()=>{
      if(!copy.isConnected)return;
      collapse.onfinish=collapse.oncancel=null;
      controls.hidden=true;
      controls.inert=false;
      copy.remove();
      fades.forEach(fade=>fade.cancel())
     };
     collapse.onfinish=collapse.oncancel=old.clearExit
    }
   }
   animate(old,stage,stage.inert?code:preview,true,panels)
  },{once:true})
 },true);
 function animate(old,stage,sample,view=false,panels=[]){
  const box=stage.getBoundingClientRect(),rect=sample.getBoundingClientRect();
  const layer=document.createElement('div');
  layer.setAttribute('aria-hidden','true');layer.inert=true;
  layer.style.cssText='position:absolute;inset:1px;overflow:hidden;border-radius:.75rem;pointer-events:none';
  const canvas=document.createElement('canvas');
  const scale=Math.min(devicePixelRatio,2);
  const w=stage.clientWidth,h=stage.clientHeight;
  canvas.width=w*scale;canvas.height=h*scale;
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%';
  const ctx=canvas.getContext('2d');ctx.scale(scale,scale);
  if(view&&stage.inert){
   // The code panel is fading in above an otherwise hidden stage.
   const background=getComputedStyle(stage).backgroundColor;
   layer.style.backgroundColor=background;
   layer.style.zIndex='0';
   sample.style.zIndex='1'
  }
  if(!old.redirect)layer.append(old.ghost);
  layer.append(canvas);
  // Keep the stage background and all live controls in their existing positions.
  stage.parentElement.append(layer);
  if(old.scrollTop)old.ghost.scrollTop=old.scrollTop;
  const target=outline(sample);
  document.documentElement.setAttribute('data-changing','');
  const count=Math.min(530,Math.max(110,old.points.length,target.length));
  const dots=Array.from({length:count},(_,i)=>{
   const [x,y]=old.points[Math.floor(i*old.points.length/count)];
   const [u,v]=target[Math.floor(i*target.length/count)];
   const a=Math.random()*Math.PI*2,r=9+Math.random()*33;
   return {x:old.redirect?x:x+(w-old.rect.width)/2,y:old.redirect?y:y+(h-old.rect.height)/2,
    u:u+rect.left-box.left-1,v:v+rect.top-box.top-1,dx:r*Math.cos(a),dy:r*Math.sin(a),
    lag:Math.random()*.16,size:.45+Math.random()*.66,alpha:.24+Math.random()*.45}
  });
  for(const d of dots){d.a=d.x;d.b=d.y}
  const begin=performance.now();
  animation={layer,sample,dots,panels,clearExit:old.clearExit};
  function paint(now){
   const t=clamp((now-begin)/(old.redirect?510:view?670:960));
   if(t===1||(!view&&stage.inert)||stage.closest('[hidden]')){finish();return}
   old.ghost.style.opacity=1-ease(t/.29);
   if(view&&stage.inert)layer.style.opacity=1-ease((t-.77)/.23);
   sample.style.opacity=ease((t-.67)/.31);
   panels.forEach((panel,i)=>{panel.style.opacity=ease((t-.54-i*.11)/.34)});
   ctx.clearRect(0,0,w,h);
   ctx.fillStyle='#ff743f';
   for(const d of dots){
    const f=clamp((t-d.lag)/.72),move=ease((f-.12)/.75),spread=Math.sin(f*Math.PI)**2;
    d.x=d.a+(d.u-d.a)*move+d.dx*spread;
    d.y=d.b+(d.v-d.b)*move+d.dy*spread;
    ctx.globalAlpha=d.alpha*(old.redirect?1:ease(t/.2))*(1-ease((t-.74)/.26));
    ctx.beginPath();ctx.arc(d.x,d.y,d.size,0,2*Math.PI);ctx.fill()
   }
   animation.frame=requestAnimationFrame(paint)
  }
  paint(begin)
 }
 window.addEventListener('hashchange',start);
 window.addEventListener('resize',finish);
 document.addEventListener('visibilitychange',finish);
 if(window.frameElement)new MutationObserver(finish).observe(window.frameElement,{attributes:true,attributeFilter:['inert']});
 still.addEventListener('change',finish);
 for(const name of ['pointerdown','focusin','keydown']){
  document.addEventListener(name,e=>{
   if(animation&&!nav.contains(e.target))finish()
  },true)
 }
})();

// A single dim pulse leaves the mark, passing above or below the wordmark.
(() => {
 const header=document.querySelector('.topbar');
 const mark=header.querySelector('.cell-mark');
 const still=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
 const canvas=document.createElement('canvas');
 canvas.setAttribute('aria-hidden','true');
 canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:-1';
 header.append(canvas);
 const ctx=canvas.getContext('2d');
 let frame,timer,side=1;
 function pulse(){
  if(guideMotion.paused())return;
  if(guideMotion.remaining()){timer=setTimeout(pulse,guideMotion.remaining());return}
  const box=header.getBoundingClientRect(),logo=mark.getBoundingClientRect();
  const x=logo.right-box.left-4,y=logo.top+logo.height/2-box.top;
  const search=header.querySelector('#page-search');
  const edge=(search.offsetWidth?search:header.querySelector('#open-search')).getBoundingClientRect().left;
  const length=Math.min(340,Math.max(0,edge-box.left-x-5));
  if(length<35)return;
  const scale=Math.min(devicePixelRatio,2);
  canvas.width=box.width*scale;canvas.height=box.height*scale;
  ctx.scale(scale,scale);ctx.translate(x,y);ctx.scale(1,side);
  side*=-1;
  // The same moving gradient lights each fork as it reaches the junction.
  const trunk=new Path2D('M0 0 C9 0 7 16 27 16 S52 22 74 17 S97 9 118 15 S149 27 183 13 S232 1 260 10 S305 20 345 4');
  const forks=new Path2D('M27 16 Q38 15 49 9 T75 7 M74 17 Q91 15 105 23 T133 28 M118 15 C138 20 143 -9 170 -7 S201 -15 223 -20 M151 -4 Q163 -17 180 -18 M183 13 Q205 5 224 14 T260 24 M260 10 Q278 14 298 -4 T336 -13');
  const start=performance.now(),duration=2100+length*3;
  guideMotion.reserve(duration);
  function paint(now){
   ctx.clearRect(-x,-box.height,box.width,box.height*2);
   const t=(now-start)/duration;
   if(t>=1){timer=setTimeout(pulse,11000+Math.random()*4000);return}
   const head=t*(length+48);
   const gradient=ctx.createLinearGradient(head-68,0,head+10,0);
   gradient.addColorStop(0,'transparent');
   gradient.addColorStop(.62,'rgba(248,86,39,.40)');
   gradient.addColorStop(.86,'#ff8751');
   gradient.addColorStop(1,'transparent');
   ctx.strokeStyle=gradient;
   const fade=Math.min(1,t*8,Math.max(0,(length-head+10)/Math.min(75,length*.46)));
   ctx.globalAlpha=.025*fade;ctx.lineWidth=5;ctx.stroke(trunk);
   ctx.globalAlpha=.32*fade;ctx.lineWidth=1.05;ctx.stroke(trunk);
   ctx.globalAlpha=.19*fade;ctx.lineWidth=.85;ctx.stroke(forks);
   frame=requestAnimationFrame(paint)
  }
  frame=requestAnimationFrame(paint)
 }
 function reset(){
  clearTimeout(timer);cancelAnimationFrame(frame);
  canvas.width=0;
  if(!still.matches&&!guideMotion.paused())timer=setTimeout(pulse,7100)
 }
 new ResizeObserver(reset).observe(header);
 if(window.frameElement)new MutationObserver(reset).observe(window.frameElement,{attributes:true,attributeFilter:['inert']});
 document.addEventListener('visibilitychange',reset);
 document.addEventListener('motionchange',reset);
 still.addEventListener('change',reset);
 reset()
})();
