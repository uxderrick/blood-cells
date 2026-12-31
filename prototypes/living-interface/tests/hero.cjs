const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true});try{
const page=await b.newPage({viewport:{width:1280,height:760},hasTouch:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:4197/');
const shot=async n=>page.screenshot({path:''+n+'.png'});
const wait=ms=>page.waitForTimeout(ms);
const control=page.locator('#power');
await wait(250);await shot('rest');
const ready=()=>page.locator('.cell.ready').count();
const travel=(x,y,steps=12)=>page.mouse.move(x,y,{steps});
const settle=async()=>{await page.locator('.cell.ready').waitFor({timeout:1800});await wait(220)};
for(const [x,y,selector,attribute,value] of [
 [620,380,'#power','aria-checked','false'],[240,140,'#check button','aria-checked','false'],
 [1240,22,'#choice button:last-of-type','aria-pressed','true'],[12,753,'#heart button','aria-pressed','true'],
 [1272,719,'#count button:last-of-type',null,'4']]){
 await travel(x,y);await wait(90);assert.equal(await ready(),0);
 if(x===620){
  const crop=async name=>page.screenshot({path:''+name+'.png',clip:{x:420,y:270,width:350,height:220}});
  await crop('trail');
  await wait(480);assert.equal(await ready(),0);await crop('forming');
  await wait(300);await crop('gathering');
  await settle();await wait(190);await crop('assembled');
 }
 await settle();
 const el=page.locator(selector);
 assert.equal(await el.evaluate(e=>e.closest('.cell').classList.contains('ready')),true,selector);
 const r=await el.boundingBox();
 assert(r.x>=0&&r.y>=0&&r.x+r.width<=1280&&r.y+r.height<=760);
 await shot(selector.split(' ')[0].slice(1));
 await travel(r.x+r.width/2,r.y+r.height/2,10);assert.equal(await ready(),1);
 await page.mouse.click(r.x+r.width/2,r.y+r.height/2);await wait(190);
 assert.equal(attribute?await el.getAttribute(attribute):await page.locator('output').textContent(),value);console.log(selector,'passed')
}
await travel(200,361);await settle();await shot('text');
const r=await page.locator('.cell.ready').boundingBox(),intro=await page.locator('section').boundingBox();
assert(r.y+r.height+25<intro.y||r.y>intro.y+intro.height||r.x>intro.x+intro.width);
await travel(r.x+15,r.y+15,30);assert.equal(await ready(),1);
await travel(828,420);await settle();
assert.equal(await control.getAttribute('aria-checked'),'false');
assert(Math.abs((await control.boundingBox()).x+45-828)<2);
await page.mouse.move(1300,800);await wait(400);assert.equal(await ready(),0);
console.log('text avoidance, follow, persistence and leave passed');
await page.reload();await wait(180);
for(let i=0;i<4;i++)await page.keyboard.press('Tab');
await wait(90);assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('role')),'checkbox');
await page.keyboard.press('Space');assert.equal(await page.locator('#check button').getAttribute('aria-checked'),'false');
for(let i=0;i<3;i++)await page.keyboard.press('Tab');
await page.keyboard.press('Space');assert.equal(await control.getAttribute('aria-checked'),'false');
await page.keyboard.press('Escape');console.log('keyboard passed');
await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:375,height:730});
await wait(90);await page.touchscreen.tap(180,478);await wait(170);await shot('touch');assert.equal(await control.getAttribute('aria-checked'),'false');assert.equal(await page.locator('#switch').evaluate(e=>getComputedStyle(e).opacity),'1');
await control.tap({timeout:1200});assert.equal(await control.getAttribute('aria-checked'),'true');
console.log('touch passed');assert.deepEqual(errors,[])
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
