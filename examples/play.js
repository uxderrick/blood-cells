// Keep example state in the original controls. Only edit literal arguments that
// have an unambiguous counterpart in the rendered example.
(() => {
 const fields=document.getElementById('play-fields').content
 const sizes=['Tiny','Small','Compact','Regular','Roomy','Large']
 // The syntax highlighter emits one node per token. Keep those nodes intact for copying.
 function markEdit(code,start,end){
  let offset=0
  const mark=document.createElement('span')
  mark.className='code-edit'
  for(const token of [...code.childNodes]){
   if(offset===start)token.before(mark)
   if(offset>=end)break
   if(offset>=start)mark.append(token)
   offset+=token.textContent.length
  }
  setTimeout(()=>mark.replaceWith(...mark.childNodes),1100)
 }
 const quoted=value=>JSON.stringify(value).replaceAll('$',()=> '$$')
 for(const example of document.querySelectorAll('.example')){
  const sample=example.querySelector('.sample'), stage=example.querySelector('.stage')
  const code=example.querySelector('.source code'), source=code.textContent
  const segment=example.querySelector('.segment')
  const isButton=example.id==='button-example'
  const panel=isButton?document.getElementById('button-controls'):document.createElement('div')
  panel.className='adjustments'
  panel.hidden=true
  const bindings=[]
  let restorePreference
  let syncChecked
  let renderAction
  function track(control,apply){
   const property=control.type==='checkbox'?'checked':'value'
   const initial=control[property]
   control.addEventListener('input',()=>render(control))
   if(control.type==='text')control.addEventListener('blur',()=>{if(!control.value.trim()&&!control.hasAttribute('data-allow-empty'))control.value=initial})
   bindings.push({control,initial,apply,property})
   return control
  }
  function entry(name,initial,apply){
   const field=fields.querySelector('[data-cell-field]').cloneNode(true)
   const control=field.querySelector('input')
   const label=field.querySelector('label')
   control.id=example.id+'-edit-'+bindings.length
   control.name=control.id
   label.htmlFor=control.id
   label.textContent=name
   control.value=initial
   control.maxLength=Math.max(64,initial.length)
   panel.append(field)
   return track(control,apply)
  }
  function picker(id,apply){
   const select=document.getElementById('play-'+id)
   panel.append(select.closest('[data-cell-field]'))
   return track(select,apply)
  }
  // Resolve edits against the original example, even when two fields have the same new text.
  function renderFields(changed){
   const edits=[]
   for(const {control,apply,initial,property} of bindings){
    const value=control[property]
    apply(property==='value'&&!value.trim()&&!control.hasAttribute('data-allow-empty')?initial:value,(start,length,text,skip=0)=>{
     edits.push({start,length,text,skip,highlight:control===changed||control.dataset.linked===changed?.id && !!changed})
    })
   }
   let text='',cursor=0
   const ranges=[]
   for(const edit of edits.sort((a,b)=>a.start-b.start)){
    text+=source.slice(cursor,edit.start)
    if(edit.highlight)ranges.push([text.length+edit.skip,text.length+edit.text.length])
    text+=edit.text
    cursor=edit.start+edit.length
   }
   return {text:text+source.slice(cursor),ranges}
  }
  let updating=false
  function render(changedControl){
   if(updating)return
   updating=true
   try {
   const {text,ranges}=renderAction?renderAction(changedControl):renderFields(changedControl)
   const changed=text!==code.textContent
   code.textContent=text
   code.classList.remove('highlighted')
   colourCode(code)
   if(changed)for(const [start,end] of ranges)markEdit(code,start,end)
   reset.disabled=bindings.every(({control,initial,property})=>control[property]===initial)
   } finally { updating=false }
   stage.dispatchEvent(new CustomEvent('examplechange',{detail:changedControl}))
  }
  function literal(node,initial,name){
   const token=JSON.stringify(initial)
   const start=source.indexOf(token)
   if(start<0||source.indexOf(token,start+1)>=0)return
   entry(name,initial,(value,write)=>{
    node.data=value
    write(start,token.length,quoted(value))
   })
  }
  if(example.id==='empty-state-example'){
   renderAction=emptyPlayground({sample,panel,entry,picker,track,quoted})
  }else if(isButton){
   const button=sample.querySelector('button')
   const label=button.querySelector('span')
   const icons=document.getElementById('action-icons').content
   const initialLabel=label.textContent
   const text=track(panel.querySelector('#play-label'))
   const look=track(panel.querySelector('#play-look'))
   const size=track(panel.querySelector('#play-size'))
   const glyph=track(panel.querySelector('#play-glyph'))
   const kind=track(panel.querySelector('#play-kind'))
   const iconOnly=track(panel.querySelector('#play-icon-only'))
   const busy=track(panel.querySelector('#play-loading'))
   const disabled=track(panel.querySelector('#play-disabled'))
   let previous={label:quoted(initialLabel),glyph:'.Plus'}
   renderAction=changed=>{
    const name=text.value.trim()?text.value:initialLabel
    button.type=kind.value.toLowerCase()
    button.dataset.cellLayer=look.value.toLowerCase()+'-action'
    button.dataset.cellSize=size.value.toLowerCase()
    button.dataset.cellType=size.value==='Tiny'?'key':size.value==='Small'?'note':'label'
    button.disabled=busy.checked||disabled.checked
    if(busy.checked)button.setAttribute('aria-busy','true')
    else button.removeAttribute('aria-busy')

    iconOnly.disabled=glyph.value==='None'
    if(iconOnly.disabled)iconOnly.checked=false
    button.toggleAttribute('data-cell-icon-only',iconOnly.checked)
    button.replaceChildren()
    if(glyph.value!=='None'){
     const icon=icons.querySelector('[aria-label="'+glyph.value+'"] svg')
     button.append(icon.cloneNode(true))
    }
    if(iconOnly.checked)button.setAttribute('aria-label',name)
    else{
     button.removeAttribute('aria-label')
     label.textContent=name
     button.append(label)
    }
    // Compute the range while writing the call. Labels can contain commas or other argument names.
    const values={
     label:quoted(name),
     glyph:glyph.value==='None'?null:'.'+glyph.value,
     look:look.value==='Primary'?null:'.'+look.value,
     size:size.value==='Regular'?null:'.'+size.value,
     kind:kind.value==='Button'?null:'.'+kind.value,
     icon_only:iconOnly.checked?'true':null,
     busy:busy.checked?'true':null,
     disabled:disabled.checked?'true':null
    }
    const prefix='blood_cell.action('
    const start=source.indexOf(prefix)
    let call=prefix,edit
    for(const [key,value] of Object.entries(values)){
     if(value!=null){
      if(key!=='label')call+=', '
      call+=key+': '+value
     }
     if(changed && !edit && previous[key]!=value){
      const end=start+call.length
      const length=value==null?0:value.length+(previous[key]==null?key.length+2:0)
      edit=[end-length,end]
     }
    }
    previous=values
    return {text:source.slice(0,start)+call+source.slice(source.indexOf(')',start)),ranges:edit?[edit]:[]}
   }
  }else if(example.id==='dialog-example'){
   entry('Label','Rename project',(value,write)=>{
    sample.querySelector('[data-cell-modal-open]').textContent=value
    sample.querySelector('#rename-title').textContent=value
    for(const match of source.matchAll(/"Rename project"/g))write(match.index,match[0].length,quoted(value))
   })
  }else if(example.id==='avatar-example'){
   const image=sample.querySelector('img')
   picker('image',(value,write)=>{
    image.src='art/'+value.toLowerCase()+'.svg'
    image.alt=value
    const path='"art/summit.svg"',alt='"Summit"'
    write(source.indexOf(path),path.length,quoted(image.getAttribute('src')))
    write(source.indexOf(alt),alt.length,quoted(value))
   })
  }else if(example.id==='sizes-example'){
   const list=sizes.map(size=>'.'+size).join(', ')
   picker('scale',(value,write)=>{
    for(const field of sample.querySelectorAll('[data-cell-field]')){
     field.hidden=value!=='All'&&field.querySelector('input').dataset.cellSize!==value.toLowerCase()
    }
    write(source.indexOf(list),list.length,value==='All'?list:'.'+value)
   })
  }else{
   const walker=document.createTreeWalker(sample,NodeFilter.SHOW_TEXT)
   while(walker.nextNode()&&bindings.length<2){
    const node=walker.currentNode,el=node.parentElement
    if(skipProperty(example.id,el,node.data))continue
    if(example.id==='avatar-profile'&&el.matches('[data-cell-avatar]'))continue
    if(example.id==='kbd-search'&&el.matches('kbd'))continue
    if(example.id==='badge-review'&&el.matches('[data-cell-badge]'))continue
    if(example.id==='input-username'&&el.hasAttribute('data-cell-note'))continue
    if(!node.data.trim()||el.closest('script,option,textarea,svg,dialog,template,[popover],.sample [hidden],.sr,[data-cell-table-hidden]'))continue
    if(el.closest('[data-cell-picker], [data-cell-panel], [role=option], [data-cell-combo], [data-cell-selection]'))continue
    const key=source.slice(0,source.indexOf(JSON.stringify(node.data))).match(/(label|title|text|description|note|error|prefix|suffix|legend|initials|caption):\s*$/)?.[1]
    const name=key?key[0].toUpperCase()+key.slice(1):el.closest('label,legend,button,summary')?'Label':'Text'
    literal(node,node.data,panel.querySelector('label')?.textContent===name?name+' 2':name)
   }
   if(['textarea-example','input-username'].includes(example.id)){
    const field=sample.querySelector('[data-cell-entry]')
    const attr=field.value?'value':'placeholder'
    const initial=field[attr]
    const token=JSON.stringify(initial)
    entry(attr==='value'?'Value':'Placeholder',initial,(value,write)=>{
     field[attr]=value
     write(source.indexOf(token),token.length,quoted(value))
    })
   }
   if(example.id==='empty-state-search'){
    const query=sample.querySelector('#find-project')
    const token=quoted(query.value)
    const edit=entry('Query',query.value,(value,write)=>{
     if(query.value!==value)query.value=value
     write(source.indexOf(token),token.length,quoted(value))
    })
    edit.setAttribute('data-allow-empty','')
    query.maxLength=edit.maxLength
    query.addEventListener('input',()=>{
     edit.value=query.value
     render(edit)
    })
   }
   function failureControl(target,note,id){
    const field=fields.querySelector('#fail-next-save').closest('label').parentElement.cloneNode(true)
    const fail=field.querySelector('input')
    fail.id=id
    panel.append(field)
    return track(fail,(checked,write)=>{
     target.toggleAttribute('data-fail-next',checked)
     write(source.indexOf(note),note.length,checked?'// Simulate a failed save, then allow a retry.':note)
    })
   }
   if(example.id==='form-example'){
    failureControl(sample.querySelector('form'),'// Save the project and its digest preference together.','fail-next-project')
   }
   if(example.id==='progress-download'){
    failureControl(sample.querySelector('button'),'// Save the articles for offline reading.','fail-next-download')
   }
   if(example.id==='button-save'){
    failureControl(sample.querySelector('button'),'// Set busy to true while the save is in progress.','fail-next-save')
   }
   if(['checkbox-example','switch-example','switch-notifications','toggle-example','empty-state-filter','empty-state-tags'].includes(example.id)){
    const input=sample.querySelector('input')
    const field=fields.querySelector('[data-cell-choice]').parentElement.cloneNode(true)
    const state=field.querySelector('input')
    state.id=example.id+'-checked'
    state.checked=input.defaultChecked
    panel.append(field)
    const existing=source.indexOf('checked: true')
    const insert=source.search(/\s*\)\s*$/)
    track(state,(checked,write)=>{
     input.checked=checked
     if(existing>=0)write(existing+'checked: '.length,4,String(checked))
     else write(insert,0,checked?', checked: true':'',checked?2:0)
    })
    syncChecked=highlightEdit=>{
     state.checked=input.checked
     render(highlightEdit?state:undefined)
    }
    input.addEventListener('change',()=>{
     syncChecked(true)
    })
    if(example.id==='switch-notifications'){
     const fail=failureControl(input,'// Save the preference when it changes.','fail-next-notification')
     restorePreference=setupNotificationPreference(input,state,fail,()=>syncChecked(true))
    }
   }
   if(example.id==='progress-example'){
    const progress=sample.querySelector('progress')
    picker('progress',(value,write)=>{
     progress.value=Number(value)
     sample.querySelector('[aria-hidden]').textContent=value+' / 12'
     write(source.indexOf('.Some(7)')+'.Some('.length,1,value)
    })
   }
  }
  bindProperties({isUpdating:()=>updating,example,stage,sample,source,panel,entry,fields,track,picker,quoted,render,bindings})
  if(!bindings.length)continue
  const reset=isButton?panel.querySelector('[data-cell-action]'):fields.querySelector('[data-cell-action]').cloneNode(true)
  if(!isButton)panel.append(reset)
  function applyValues(values){
   for(const {control,initial,property} of bindings){
    control[property]=values?.get(control.name)??initial
    if(control.closest('[data-cell-picker]')||control.type==='date')control.dispatchEvent(new Event('change'))
   }
   render()
   stage.dispatchEvent(new Event('examplereset'))
   restorePreference?.()
  }
  reset.onclick=()=>{
   applyValues()
   const first=bindings[0].control
   const focusTarget=first.closest('[data-cell-picker]')?.querySelector('[data-cell-trigger]')||first
   focusTarget.focus({preventScroll:true})
  }
  example.querySelector('.example-body').after(panel)
  const play=document.createElement('button')
  play.type='button'
  play.dataset.view='play'
  play.title='Playground'
  play.textContent='Play'
  play.setAttribute('aria-pressed','false')
  segment.append(play)
  function openPlay(){
   if(example.classList.contains('playing'))return
   example.classList.add('playing')
   for(const button of segment.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button===play))
   stage.inert=false
   example.querySelector('.invert').disabled=false
   panel.hidden=false
   const sourcePanel=code.closest('pre')
   sourcePanel.hidden=false
   panel.after(sourcePanel)
   if(syncChecked)syncChecked(false)
   else colourCode(code)
   highlight()
  }
  play.onclick=openPlay
  sharePlayground(example,bindings,values=>{
   applyValues(values)
   openPlay()
  })
 }
})();
