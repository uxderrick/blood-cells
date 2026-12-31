const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1280,height:840},hasTouch:true}),clock=p.clock,errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
 await clock.install({time:new Date('2026-01-01T00:00:00Z')});await clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
 const url='http://127.0.0.1:4197/guide.html?v=morph#button';
 const link=id=>p.locator('#index a[href="#'+id+'"]'),layers=p.locator('.example-body > [inert][aria-hidden] canvas');
 const move=async(id,key=false)=>{
  if(key)await link(id).press('Enter');else await link(id).click();
  await link(id).and(p.locator('[aria-current=page]')).waitFor({state:'attached'});
  assert(await p.locator('article#'+id).isVisible())
 };
 const lit=()=>layers.evaluate(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.filter((v,i)=>i%4===3&&v>20).length);
 const shot=async (id,time)=>p.locator('#'+id+'-example .example-body').screenshot({path:id+time+'.png'});
 await p.goto(url);await clock.runFor(250);assert.equal(await layers.count(),0);
 for(const id of ['checkbox','input','switch']){
  await move(id,id==='input');assert.equal(await layers.count(),1);
  const sample=p.locator('#'+id+'-example .stage .sample'),rect=await sample.boundingBox();
  await clock.runFor(65);await shot(id,65);
  await clock.runFor(345);await shot(id,410);console.log(id,await lit());assert((await lit())>50);
  assert.equal(await sample.evaluate(el=>+el.style.opacity),0);
  await clock.runFor(350);await shot(id,760);assert(await sample.evaluate(el=>+el.style.opacity>0&&+el.style.opacity<1));
  await clock.runFor(260);assert.equal(await layers.count(),0);assert.deepEqual(await sample.boundingBox(),rect);
 }
 await move('input');await clock.runFor(280);await move('checkbox');await clock.runFor(80);assert(await lit()>40);
 await p.locator('#checkbox-example label').first().click();assert(await p.locator('#choice-transcript').isChecked());assert.equal(await layers.count(),0);
 await move('button');await clock.runFor(1050);await p.locator('#button-example [data-view=code]').click();await move('input');assert.equal(await layers.count(),0);
 await p.emulateMedia({reducedMotion:'reduce'});await p.waitForTimeout(100);await move('switch');assert.equal(await layers.count(),0);
 await p.emulateMedia({reducedMotion:'no-preference'});await p.setViewportSize({width:390,height:844});await p.locator('#browse').tap();await move('checkbox');await clock.runFor(300);assert(await lit()>40);await clock.runFor(740);assert.equal(await layers.count(),0);assert.deepEqual(errors,[]);console.log('passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
