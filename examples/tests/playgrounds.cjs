const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1280,height:850}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4500)
 await p.goto((process.env.GUIDE_ORIGIN||'http://127.0.0.1:4197')+'/guide.html#overview');await p.evaluate(()=>document.fonts.ready)
 for(const width of [1280,390,320]){
  await p.setViewportSize({width,height:844})
  const res=await p.evaluate(async()=>{
   const bad=[];let count=0,fields=0
   for(const a of document.querySelectorAll('main > article')){
    if(location.hash!=='#'+a.id)await new Promise(done=>{window.addEventListener('hashchange',done,{once:true});location.hash=a.id})
    for(const ex of a.querySelectorAll('.example')){
     count++
     const sample=ex.querySelector('.stage .sample'),pre=ex.querySelector('.source'),initial=pre.textContent,play=ex.querySelector('[data-view=play]')
     if(!play){bad.push(ex.id+' missing');continue}
     const check=where=>{if(document.documentElement.scrollWidth>innerWidth+1)bad.push(ex.id+' overflow '+where)}
     check('before');play.click();check('play');
     if(pre.hidden||!pre.offsetWidth||ex.querySelector('.stage').inert)bad.push(ex.id+' play hidden')
     const panel=ex.querySelector('.adjustments')
     const reset=panel.querySelector(':scope > button[data-cell-action]')
     if(!reset){bad.push(ex.id+' missing Blood Cell Reset');continue}
     for(const el of panel.querySelectorAll('input,select,textarea')){
      if(!el.matches('[data-cell-entry], [data-cell-choice=check] input, [data-cell-picker] select[hidden]'))bad.push(ex.id+' plain control')
      if(!el.id||document.getElementById(el.id)!==el)bad.push(ex.id+' duplicate id')
      if(el.tagName==='SELECT'&&!el.parentElement.querySelector('[data-cell-trigger]'))bad.push(ex.id+' no picker')
      fields++;const html=sample.innerHTML;
      if(el.type==='checkbox')el.checked=!el.checked
      else if(el.type==='date')el.value='2027-05-15'
      else if(el.type==='number')el.value='3'
      else if(el.tagName==='INPUT'||el.tagName==='TEXTAREA')el.value='Edited "Label"'
      else el.selectedIndex=el.selectedIndex===0?1:0
      el.dispatchEvent(new Event('input'))
      if(pre.textContent===initial)bad.push(ex.id+' unchanged code '+el.id)
      const marks=[...pre.querySelectorAll('.code-edit')].map(mark=>mark.textContent)
      if(!marks.length)bad.push(ex.id+' missing highlight '+el.id)
      if(el.type==='text'&&marks.some(value=>value!==JSON.stringify(el.value)))bad.push(ex.id+' wrong text range')
      if(ex.id==='avatar-example'&&marks.join('|')!=='"art/forest.svg"|"Forest"')bad.push(ex.id+' image and label')
      if(ex.id==='dialog-example'&&marks.length!==2)bad.push(ex.id+' opener and title')
      if(el.id==='play-progress'&&marks.join()!=='0')bad.push(ex.id+' wrong count')
      if(el.id==='play-scale'&&marks.join()!=='.Tiny')bad.push(ex.id+' wrong size')
      if(html===sample.innerHTML&& !sample.querySelector('input,textarea'))bad.push(ex.id+' unchanged sample')
      reset.click()
      if(pre.querySelector('.code-edit')||!reset.disabled)bad.push(ex.id+' reset state')
      if(initial!==pre.textContent)bad.push(ex.id+' reset code')
     }
     ex.querySelector('[data-view=code]').click()
     if(pre.hidden||!ex.querySelector('.stage').inert||!ex.querySelector('.example-body').contains(pre))bad.push(ex.id+' code')
     ex.querySelector('[data-view=preview]').click()
     if(!pre.hidden||ex.querySelector('.stage').inert)bad.push(ex.id+' preview')
    }
   }
   return {bad,count,fields}
  })
  console.log(width,res,errors.slice(0,3));assert.equal(res.count,96);assert.equal(res.fields,270);assert.deepEqual(res.bad,[]);assert.deepEqual(errors,[])
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
