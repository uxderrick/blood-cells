const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1280,height:840}}),clock=p.clock,errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4500)
 await clock.install({time:new Date('2026-01-01T00:00:00Z')});await clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
 await p.goto((process.env.GUIDE_ORIGIN||'http://127.0.0.1:4197')+'/?v=lab#guide');const g=p.frameLocator('#guide'),stage=g.locator('#button-example'),q=g.locator('#query')
 await stage.waitFor();await p.waitForTimeout(160)
 const state=async ms=>{await clock.runFor(ms);return g.locator('body').evaluate(body=>{
  const any=sel=>[...body.querySelectorAll(sel)].some(el=>el.width&&el.getContext('2d').getImageData(0,0,el.width,el.height).data.some((v,i)=>i%4===3&&v>7))
  return [any('.topbar canvas'),any('.stage canvas'),any('.example-body>[inert] canvas')].map(Number).join('')
 })}
 const seen=new Set()
 for(let i=0;i<25;i++){const s=await state(500);seen.add(s);assert(!s.startsWith('11'))}
 console.log('ambient',seen);assert(seen.has('010')&&seen.has('100'))
 await q.fill('menu');await p.waitForTimeout(70);assert.equal(await state(4200),'000');assert.equal(await state(3800),'000');await q.press('Escape')
 const view=name=>stage.locator('[data-view='+name+']').click()
 await view('code');assert.equal(await state(340),'001');await view('preview');assert.equal(await state(280),'001');await state(650)
 await view('play');await stage.locator('.adjustments input[type=text]').fill('Add')
 assert.equal(await state(4800),'000');assert.equal(await state(3300),'000')
 await g.locator('.brand').click();await state(2100);assert(await p.locator('.visit').isVisible());assert.equal(await state(5800),'000')
 assert.deepEqual(errors,[]);console.log('motion passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
