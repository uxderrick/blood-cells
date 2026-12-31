const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1280,height:844},hasTouch:true}),errors=[];
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});p.setDefaultTimeout(3800)
 await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{if(window.deny)throw Error('denied');window.copied=t}}}))
 const url='http://127.0.0.1:4197/guide.html?v=lab#button',loc=s=>p.locator(s),wait=ms=>p.waitForTimeout(ms)
 await p.goto(url);await p.evaluate(()=>document.fonts.ready)
 console.log('missing',await p.evaluate(()=>[...document.querySelectorAll('.example:not(:has([data-view=play]))')].map(el=>el.id)))
 const ex=loc('#button-example'),view=name=>ex.locator('[data-view='+name+']').click(),source=ex.locator('.source'),code=()=>source.textContent(),initial=await code()
 for(const mode of ['code','preview']){
  await view(mode);await wait(285);
  const layer=ex.locator('.example-body > [inert][aria-hidden] canvas')
  assert.equal(await layer.count(),1)
  assert(await layer.evaluate(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.some(v=>v>20)))
  await ex.screenshot({path:'transition-'+mode+'.png'})
  await wait(510);assert.equal(await layer.count(),0);assert.equal(await source.isVisible(),mode==='code')
 }
 await view('play');const form=ex.locator('.adjustments')
 assert(await source.isVisible()&&await ex.locator('.stage').isVisible())
 await form.locator('input').fill('Add track');await form.locator('select').first().selectOption('Secondary');await form.locator('select').last().selectOption('Large')
 assert((await code()).includes('label: "Add track", glyph: .Plus, look: .Secondary, size: .Large'))
 assert.equal(await ex.locator('[data-cell-action]').first().textContent(),'Add track')
 await ex.locator('.copy').click();await wait(100);assert.equal(await p.evaluate(()=>window.copied),await code());assert.equal(await ex.locator('.copy use').getAttribute('href'),'#i-check')
 await p.screenshot({path:'play.png'})
 await form.locator('button').click();assert.equal(await code(),initial)
 await view('code');assert(await source.isVisible());await view('preview');await wait(730)
 await p.evaluate(()=>window.deny=true);await ex.locator('.copy').click();await loc('dialog.fallback').waitFor();assert.equal(await loc('dialog.fallback textarea').inputValue(),initial);await loc('dialog.fallback button').click()
 await p.keyboard.press('/');const q=loc('#query');await q.fill('modal');assert.equal(await q.getAttribute('aria-activedescendant'),'result-dialog')
 await q.fill('');await q.press('PageDown');assert(await q.getAttribute('aria-activedescendant'));await q.fill('bu');await wait(170);await p.screenshot({path:'search.png'})
 await q.press('ArrowDown');assert.equal(await q.getAttribute('aria-activedescendant'),'result-button-group')
 await q.press('Escape');assert.equal(await q.getAttribute('aria-expanded'),'false')
 await p.keyboard.press('Control+k');await q.fill('textfield');await q.press('Enter');await loc('#input h1').waitFor();await wait(1050)
 await loc('#path').fill('first');await p.keyboard.press('/');assert.equal(await loc('#path').inputValue(),'first/')
 await p.setViewportSize({width:390,height:844});await p.goto(url);await wait(150);await view('play');await wait(240);await p.screenshot({path:'phone.png'})
 await loc('#open-search').tap();await q.fill('switch');await q.press('Enter');await loc('#switch h1').waitFor();await wait(1050)
 const sw=loc('#switch-example');await sw.locator('[data-view=play]').click();await sw.locator('.adjustments select').selectOption('Off');assert(!await loc('#choice-autoplay').isChecked());assert((await sw.locator('.source').textContent()).includes('checked: false'))
 await sw.locator('.stage label').first().tap();assert.equal(await sw.locator('.adjustments select').inputValue(),'On')
 await p.emulateMedia({reducedMotion:'reduce'});await sw.locator('[data-view=preview]').click();await sw.locator('[data-view=code]').click();assert.equal(await sw.locator('.example-body > [inert][aria-hidden]').count(),0)
 assert.deepEqual(errors,[]);console.log('QA passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
