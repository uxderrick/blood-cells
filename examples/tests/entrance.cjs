const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1280,height:760},hasTouch:true}),clock=p.clock,errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await clock.install({time:new Date('2026-01-01T00:00:00Z')});await clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
 const capture=name=>p.screenshot({path:''+name+'.png'});
 async function state(delay){
  await clock.runFor(delay);
  return p.evaluate(()=>['.brand span','nav','h1','section p','.visit'].map(sel=>Number(getComputedStyle(document.querySelector(sel)).opacity)))
 }
 await p.goto('http://127.0.0.1:4197/');
 for(const size of ['wide','phone']){
  if(size==='phone'){await p.setViewportSize({width:390,height:844});await p.reload()}
  await p.evaluate(()=>document.fonts.ready);
  const start=await state(275);console.log(size,start);assert(start.every(val=>val===0));await capture(size+'-seed');
  assert((await state(395)).every(v=>v===0));await capture(size+'-split');
  const midLogo=await p.locator('.cell-mark g').evaluateAll(gs=>gs.map(g=>g.getAttribute('transform')));
  assert((await state(410)).every(v=>v===0));await capture(size+'-mark');
  const fullLogo=await p.locator('.cell-mark g').evaluateAll(gs=>gs.map(g=>g.getAttribute('transform')));
  assert.equal(fullLogo.length,7);assert(fullLogo.every((t,i)=>t!==midLogo[i]));
  assert((await state(650)).every(v=>v===0));await capture(size+'-veins');
  assert((await state(540)).every(v=>v===0));await capture(size+'-arrival');
  let elapsed=2270;
  const masks=()=>p.evaluate(()=>['.brand span','nav','h1','section p','.visit'].map(sel=>getComputedStyle(document.querySelector(sel)).maskImage));
  for(const [i,[ms,end]] of [[2594,2904],[3324,3744],[4364,4984],[5529,6074],[6549,7024]].entries()){
   const values=await state(ms-elapsed);elapsed=ms;
   console.log(size,ms,values);
   assert.deepEqual(values,values.map((v,j)=>j<=i?1:0));
   const mask=await masks();
   assert(mask[i].includes('gradient')&&mask.slice(0,i).every(v=>v==='none'));
   await capture(size+'-line'+i);
   assert.deepEqual(await state(end-elapsed),values);elapsed=end;
   assert.equal((await masks())[i],'none');
  }
  assert((await state(7300-elapsed)).every(v=>v===1));await capture(size+'-end');
  assert(await p.locator('h1,section p,nav,.visit,.brand span').evaluateAll(els=>els.every(e=>getComputedStyle(e).maskImage==='none')));
  assert.equal(await p.locator('.cell.ready').count(),0)
 }
 await p.reload();await state(220);await p.touchscreen.tap(185,385);await state(1500);
 assert.equal(await p.locator('.ready').getAttribute('id'),'switch');await p.touchscreen.tap(185,385);
 assert.equal(await p.locator('#power').getAttribute('aria-checked'),'false');
 await p.setViewportSize({width:1280,height:760});await p.reload();assert((await state(120)).every(v=>v===0));
 await p.mouse.move(620,380);assert((await state(300)).every(v=>v===1));await state(1370);
 assert.equal(await p.locator('.ready').getAttribute('id'),'switch');
 await p.reload();await state(300);await p.keyboard.press('Tab');assert((await state(300)).every(v=>v===1));
 await p.emulateMedia({reducedMotion:'reduce'});await p.reload();assert((await state(100)).every(v=>v===1));
 assert.deepEqual(errors,[]);console.log('Refresh, interaction interruption, keyboard and reduced motion passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
