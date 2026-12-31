const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1280,height:760},hasTouch:true}),clock=p.clock,errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await clock.install({time:new Date('2026-01-01T00:00:00Z')});await clock.pauseAt(new Date('2026-01-01T00:00:01Z'));
 const stage=p.locator('#button-example .stage'),canvas=stage.locator('canvas'),buttons=stage.locator('button');
 const shot=name=>stage.screenshot({path:''+name+'.png'});
 const stats=()=>canvas.evaluate(el=>{
  const {width:w,height:h}=el,bytes=el.getContext('2d').getImageData(0,0,w,h).data;
  let n=0,x=0,y=0;for(let i=0;i<w*h;i++)if(bytes[i*4+3]>9){n++;x+=i%w;y+=Math.floor(i/w)}
  return [n,x/(n||1),y/(n||1)]
 });
 const layout=()=>p.evaluate(()=>[...document.querySelectorAll('#button h1,#button-example .stage,#button-example .sample button,#setup,#index')].map(el=>el.getBoundingClientRect().toJSON()));
 const url='http://127.0.0.1:4197/guide.html#button';
 for(const mobile of [false,true]){
  if(mobile)await p.setViewportSize({width:390,height:844});
  await p.route('**/preview.js',r=>r.fulfill({contentType:'text/javascript',body:''}));
  await p.goto('about:blank');await p.goto(url);await p.evaluate(()=>document.fonts.ready);await clock.runFor(200);const base=await layout();
  await p.unroute('**/preview.js');await p.reload();await p.evaluate(()=>document.fonts.ready);await clock.runFor(200);
  assert.deepEqual(await layout(),base);assert.equal(await p.locator('.stage canvas').count(),1);
  const box=await stage.boundingBox();
  if(!mobile){
   for(const fraction of [.17,.83]){
    await p.mouse.move(box.x+box.width*fraction,box.y+52);await clock.runFor(370);
    const [n,x]=await stats();console.log('hover',n,x);assert(n>50&&Math.abs(x-box.width*fraction)<70);await shot('hover'+fraction)
   }
   await p.mouse.move(0,0);await clock.runFor(1100);assert.equal((await stats())[0],0)
  }
  for(let i=0;i<3;i++){
   const button=buttons.nth(i);if(mobile)await button.tap();else {await button.click();await p.mouse.move(0,0)}
   await clock.runFor(310);const values=await stats();console.log(mobile,i,values);assert(values[0]>40);
   assert((await stage.locator('output').textContent()).includes(await button.textContent()));
   const name=(mobile?'phone':'wide')+i;
   const distance=()=>canvas.evaluate((el,i)=>{
    const b=el.parentElement.querySelectorAll('button')[i].getBoundingClientRect(),r=el.getBoundingClientRect();
    const {width:w,height:h}=el,bytes=el.getContext('2d').getImageData(0,0,w,h).data;
    let sum=0,total=0;
    for(let j=0;j<w*h;j++){
     const a=bytes[j*4+3];if(a<10)continue;
     sum+=a*Math.hypot(j%w+r.left-b.left-b.width/2,Math.floor(j/w)+r.top-b.top-b.height/2);total+=a
    }
    return Math.round(sum/total)
   },i);
   const near=await distance();await clock.runFor(410);await shot(name);
   const mid=await distance();await clock.runFor(510);await shot(name+'-late');
   const far=await distance();console.log('travel px',near,mid,far);assert(mid>near+15&&far>mid+15);
   await clock.runFor(850);assert.equal((await stats())[0],0)
  }
  await p.locator('#button-example [data-view="code"]').click();assert(await stage.evaluate(el=>el.inert));
  await p.locator('#button-example [data-view="preview"]').click();
  await p.emulateMedia({reducedMotion:'reduce'});await buttons.first().press('Enter');await clock.runFor(300);assert.equal((await stats())[0],0);await p.emulateMedia({reducedMotion:'no-preference'})
 }
 assert.deepEqual(errors,[]);console.log('layout, preview, code and reduced motion passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
