const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1280,height:850},hasTouch:true}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4500)
 const url=(process.env.GUIDE_ORIGIN||'http://127.0.0.1:4197')+'/guide.html';
 await p.goto(url+'#switch')
 const loc=s=>p.locator(s);
 async function go(id){
  await p.evaluate(id=>location.hash=id,id);
  await loc('#'+id+'-example canvas').waitFor({state:'visible'});await p.waitForTimeout(100)
 }
 async function lit(id){
  await p.waitForTimeout(500);
  const count=await loc('#'+id+'-example canvas').evaluate(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.filter((v,i)=>i%4===3&&v>12).length);
  console.log(id,count);assert(count>20)
 }
 await go('switch');await loc('#switch-example label').first().tap();assert(!await loc('#choice-autoplay').isChecked());await lit('switch')
 await go('checkbox');await loc('#choice-transcript').press('Space');assert(await loc('#choice-transcript').isChecked());await lit('checkbox')
 await go('input');await loc('#path').click();await loc('#path').fill('notes');assert.equal(await loc('#path').inputValue(),'notes');await lit('input')
 await go('menu');await loc('#commands').click();await loc('#commands-actions [value=duplicate]').click();assert.equal(await loc('#menu-draft-title').inputValue(),'Field notes copy');await lit('menu')
 await go('dialog');await loc('[data-cell-modal-open="rename"]').click();assert(await loc('#rename').isVisible());await p.keyboard.press('Escape');await loc('#rename').waitFor({state:'hidden'});
 await go('accordion');await loc('#accordion-example summary').nth(1).click();assert(await loc('#accordion-example details').nth(1).evaluate(el=>el.open));await lit('accordion')
 await go('tabs');await loc('#sections-tab-1').click();assert(await loc('#sections-panel-1').isVisible());await lit('tabs')
 await go('badge');await loc('#badge-example .sample').click();await lit('badge')
 await loc('#badge-example [data-view=code]').click();assert(await loc('#badge-example .source').isVisible());await loc('#badge-example [data-view=preview]').click();await loc('#badge-example .invert').click();assert(await loc('#badge-example .stage').getAttribute('data-cell')!=='inherit')
 await go('button');await loc('#button-sizes').evaluate(el=>el.scrollIntoView({block:'center'}));await p.mouse.move(1,1);await p.waitForTimeout(4800);
 const active=await loc('.stage canvas').evaluateAll(els=>els.map(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.some(v=>v>9)))
 console.log('idle',active);assert(active.length>=2);assert.equal(active.filter(Boolean).length,1);assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
