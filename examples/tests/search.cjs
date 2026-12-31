const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1280,height:840},hasTouch:true}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
 const q=p.locator('#query'),row=p.locator('.result-highlight'),list=p.locator('.results');
 const aligned=async()=>{await p.waitForTimeout(220);assert.equal(await row.count(),1);const target=p.locator('#matches [aria-selected=true]');assert.deepEqual(await row.boundingBox(),await target.boundingBox());assert.equal(await target.getAttribute('id'),await q.getAttribute('aria-activedescendant'))};
 await p.goto('http://127.0.0.1:4197/guide.html?v=slide#button');await q.fill('bu');await aligned();
 for(const mode of ['key','pointer']){
  const from=(await row.boundingBox()).y;
  if(mode==='key')await q.press('ArrowDown');else await p.locator('#result-button').hover();
  const values=await row.evaluate(el=>{const a=el.getAnimations()[0];a.pause();a.currentTime=45;return [el.getBoundingClientRect().top,el.parentElement.getBoundingClientRect().top,getComputedStyle(el).boxShadow]});
  const [mid,to,shadow]=values;console.log(mode,from,mid,to);assert((mid-from)*(to-mid)>0);assert.equal(shadow,'none');
  await list.screenshot({path:mode+'.png'});await row.evaluate(el=>el.getAnimations()[0].play());await aligned();
 }
 await list.screenshot({path:'done.png'});
 await q.fill('');for(let i=0;i<14;i++)await q.press('ArrowDown');await aligned();assert(await list.evaluate(el=>el.scrollTop>0));
 await q.press('PageUp');await q.press('ArrowDown');await q.press('ArrowUp');await aligned();
 await q.fill('zzzxxx');assert.equal(await row.count(),0);
 await p.emulateMedia({reducedMotion:'reduce'});await q.fill('bu');await q.press('ArrowDown');assert.equal(await row.evaluate(el=>el.getAnimations().length),0);await aligned();
 await q.press('Enter');await p.locator('#button-group h1').waitFor();
 await p.emulateMedia({reducedMotion:'no-preference'});await p.setViewportSize({width:390,height:844});await p.locator('#open-search').tap();await q.fill('bu');await q.press('ArrowDown');await aligned();await p.locator('#result-button').tap();await p.locator('#button h1').waitFor();
 assert.deepEqual(errors,[]);console.log('passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
