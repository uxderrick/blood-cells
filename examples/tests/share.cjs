const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const origin=process.env.GUIDE_ORIGIN||'http://127.0.0.1:4197'

async function share(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const errors=[]
  async function session(width){
   const page=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce'})
   page.setDefaultTimeout(5000)
   page.on('pageerror',error=>errors.push(error.message))
   await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{
    writeText:async text=>{if(window.denied)throw Error('blocked');window.copied=text}
   }}))
   return page
  }
  const sender=await session(1280)
  await sender.goto(origin+'/guide.html#button')
  const links=await sender.evaluate(async()=>{
   const result=[]
   for(const example of document.querySelectorAll('.example')){
    const id=example.id
    example.querySelector('[data-view=play]').click()
    const panel=example.querySelector('.adjustments')
    for(const control of panel.querySelectorAll('input,select,textarea')){
     if(control.type==='checkbox')control.checked=!control.checked
     else if(control.tagName==='SELECT')control.selectedIndex=control.selectedIndex===0?1:0
     else if(control.type==='date')control.value='2027-05-15'
     else if(control.type==='number')control.value='3'
     else if(control.maxLength===20)control.value='studio_guest_42'
     else control.value='New "text" #? + & % $5 ✓ '+result.length
     control.dispatchEvent(new Event('input'))
     control.dispatchEvent(new Event('change'))
    }
    if(result.length%2===0)example.querySelector('.invert').click()
    window.copied=null
    example.querySelector('.share').click()
    await Promise.resolve()
    result.push({id,url:window.copied,code:example.querySelector('.source').textContent,
     values:[...panel.querySelectorAll('input,select,textarea')].map(el=>el.type==='checkbox'?el.checked:el.value),
     preview:example.querySelector('.sample').textContent,
     theme:example.querySelector('.stage').dataset.cell==='light'?'light':'dark'})
   }
   return result
  })
  assert.equal(links.length,96)
  const recipient=await session(390)
  const guide=recipient.frameLocator('#guide')
  for(const [i,item] of links.entries()){
   assert.equal(new URL(item.url).origin,origin)
   if(i===0)await recipient.goto(item.url)
   else await recipient.evaluate(url=>location.hash=new URL(url).hash,item.url)
   const example=guide.locator('#'+item.id)
   await example.locator('.adjustments').waitFor()
   assert.equal(await example.locator('.source').textContent(),item.code,item.id)
   assert.equal(await example.locator('.sample').textContent(),item.preview,item.id)
   assert.equal(await example.locator('.stage').getAttribute('data-cell'),item.theme,item.id)
   assert.deepEqual(await example.locator('.adjustments :is(input,select,textarea)').evaluateAll(els=>
    els.map(el=>el.type==='checkbox'?el.checked:el.value)),item.values,item.id)
  }
  const button=links.find(item=>item.id==='button-example')
  await recipient.goto(button.url)
  await recipient.reload()
  const ex=guide.locator('#button-example')
  await ex.locator('.adjustments').waitFor()
  assert.equal(await ex.locator('.source').textContent(),button.code)
  assert.equal(await ex.locator('.sample button').first().getAttribute('aria-busy'),'true')
  await ex.locator('.copy').click()
  assert.equal(await ex.evaluate(()=>window.copied),button.code)
  await ex.evaluate(()=>window.denied=true)
  await ex.locator('.share').press('Enter')
  assert.equal(await guide.locator('dialog.fallback textarea').inputValue(),button.url)
  await guide.locator('dialog.fallback button').click()
  await ex.getByRole('button',{name:'Reset',exact:true}).click()
  assert.equal(await ex.locator('.sample button').first().textContent(),'Create')
  await recipient.goto(button.url.replace('look=Secondary','look=Unknown'))
  await guide.locator('#feedback').filter({hasText:'out of date'}).waitFor()
  assert.equal(await ex.locator('.sample button').first().textContent(),'Create')
  assert.deepEqual(errors,[])
  console.log('96 shared configurations, reload, clipboard fallback, reset and invalid link passed')
 }finally{await browser.close()}
}
share().catch(error=>{console.error(error);process.exitCode=1})
