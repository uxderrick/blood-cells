// Keep example state in the original controls. Only edit literal arguments that
// have an unambiguous counterpart in the rendered example.
(() => {
 const sizes=['Tiny','Small','Compact','Regular','Roomy','Large']
 const looks=['Primary','Secondary','Featured','Suggested','Text','Destructive']
 const quoted=value=>JSON.stringify(value).replaceAll('$','\\$')
 for(const example of document.querySelectorAll('.example')){
  const sample=example.querySelector('.sample'), stage=example.querySelector('.stage')
  const code=example.querySelector('.source code'), source=code.textContent
  const segment=example.querySelector('.segment')
  const panel=document.createElement('div')
  panel.className='adjustments'
  panel.hidden=true
  const bindings=[]
  const replacements=new Map()
  function bind(name,initial,apply,choices){
   const label=document.createElement('label')
   label.textContent=name
   const control=document.createElement(choices?'select':'input')
   if(choices){
    for(const choice of choices)control.add(new Option(choice,choice))
   }else{
    control.type='text'
    control.maxLength=Math.max(64,initial.length)
   }
   control.value=initial
   control.addEventListener('input',render)
   control.addEventListener('blur',()=>{if(!control.value.trim())control.value=initial})
   label.append(control)
   panel.append(label)
   bindings.push({control,initial,apply})
   return control
  }
  function render(){
   replacements.clear()
   let text=source
   for(const {control,apply,initial} of bindings)text=apply(text,control.value.trim()?control.value:initial)
   if(replacements.size)text=text.replace(/"(?:[^"\\]|\\.)*"/g,token=>replacements.get(token)??token)
   code.textContent=text
   code.classList.remove('highlighted')
   colourCode(code)
   reset.disabled=bindings.every(({control,initial})=>control.value===initial)
   stage.dispatchEvent(new Event('examplechange'))
  }
  function literal(node,initial,name){
   const token=JSON.stringify(initial)
   const start=source.indexOf(token)
   if(start<0||source.indexOf(token,start+1)>=0)return
   bind(name,initial,(text,value)=>{
    node.data=value
    replacements.set(token,quoted(value))
    return text
   })
  }
  if(example.id==='button-example'){
   const button=sample.querySelector('button')
   const label=button.querySelector('span')
   const text=bind('Label',label.textContent,(s,value)=>{label.textContent=value;return s})
   const look=bind('Look','Primary',(s,value)=>{button.dataset.cellLayer=value.toLowerCase()+'-action';return s},looks)
   bind('Size','Regular',(s,value)=>{
    button.dataset.cellSize=value.toLowerCase()
    const args=['label: '+quoted(text.value.trim()?text.value:'Create'),'glyph: .Plus']
    if(look.value!=='Primary')args.push('look: .'+look.value)
    if(value!=='Regular')args.push('size: .'+value)
    return s.replace(/blood_cell\.action\([^)]*\)/,()=> 'blood_cell.action('+args.join(', ')+')')
   },sizes)
  }else if(example.id==='dialog-example'){
   bind('Label','Rename project',(s,value)=>{
    sample.querySelector('[data-cell-modal-open]').textContent=value
    sample.querySelector('#rename-title').textContent=value
    return s.replaceAll('"Rename project"',()=>quoted(value))
   })
  }else if(example.id==='avatar-example'){
   const image=sample.querySelector('img')
   bind('Image','Summit',(s,value)=>{
    image.src='art/'+value.toLowerCase()+'.svg'
    image.alt=value
    return s.replace('art/summit.svg',image.getAttribute('src')).replace('"Summit"',quoted(value))
   },['Summit','Forest','Lake','Sunrise'])
  }else if(example.id==='sizes-example'){
   bind('Size','All',(s,value)=>{
    for(const field of sample.querySelectorAll('[data-cell-field]')){
     field.hidden=value!=='All'&&field.querySelector('input').dataset.cellSize!==value.toLowerCase()
    }
    return value==='All'?s:s.replace(sizes.map(size=>'.'+size).join(', '),'.'+value)
   },['All',...sizes])
  }else{
   const walker=document.createTreeWalker(sample,NodeFilter.SHOW_TEXT)
   while(walker.nextNode()&&bindings.length<2){
    const node=walker.currentNode,el=node.parentElement
    if(!node.data.trim()||el.closest('script,option,textarea,svg,dialog,template,[popover],.sample [hidden],.sr,[data-cell-table-hidden]'))continue
    if(el.closest('[data-cell-picker], [data-cell-panel], [role=option], [data-cell-combo], [data-cell-selection]'))continue
    const key=source.slice(0,source.indexOf(JSON.stringify(node.data))).match(/(label|title|text|description|note|error|prefix|suffix|legend|initials|caption):\s*$/)?.[1]
    const name=key?key[0].toUpperCase()+key.slice(1):el.closest('label,legend,button,summary')?'Label':'Text'
    literal(node,node.data,bindings[0]?.control.parentNode.firstChild.data===name?name+' 2':name)
   }
   if(['input-example','textarea-example'].includes(example.id)){
    const field=sample.querySelector('[data-cell-entry]')
    const attr=field.value?'value':'placeholder'
    const initial=field[attr]
    bind(attr==='value'?'Value':'Placeholder',initial,(s,value)=>{
     field[attr]=value
     replacements.set(JSON.stringify(initial),quoted(value))
     return s
    })
   }
   if(['checkbox-example','switch-example','toggle-example'].includes(example.id)){
    const input=sample.querySelector('input')
    const initial=input.checked?'On':'Off'
    const state=bind('Checked',initial,(s,value)=>{
     input.checked=value==='On'
     if(value===initial)return s
     return value==='On'?s.replace(/\s*\)\s*$/,', checked: true\n)'):s.replace('checked: true','checked: false')
    },['Off','On'])
    input.addEventListener('change',()=>{
     if(example.classList.contains('playing')){state.value=input.checked?'On':'Off';render()}
    })
   }
   if(example.id==='progress-example'){
    const progress=sample.querySelector('progress')
    bind('Value','7',(s,value)=>{
     progress.value=Number(value)
     sample.querySelector('[aria-hidden]').textContent=value+' / 12'
     return s.replace('.Some(7)','.Some('+value+')')
    },Array.from({length:13},(_,i)=>String(i)))
   }
  }
  if(!bindings.length)continue
  const reset=document.createElement('button')
  reset.type='button'
  reset.textContent='Reset'
  reset.disabled=true
  reset.onclick=()=>{
   for(const {control,initial} of bindings)control.value=initial
   render()
   bindings[0].control.focus({preventScroll:true})
  }
  panel.append(reset)
  example.querySelector('.example-body').after(panel)
  const play=document.createElement('button')
  play.type='button'
  play.dataset.view='play'
  play.title='Playground'
  play.textContent='Play'
  play.setAttribute('aria-pressed','false')
  segment.append(play)
  play.onclick=()=>{
   if(example.classList.contains('playing'))return
   example.classList.add('playing')
   for(const button of segment.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button===play))
   stage.inert=false
   example.querySelector('.invert').disabled=false
   panel.hidden=false
   const sourcePanel=code.closest('pre')
   sourcePanel.hidden=false
   panel.after(sourcePanel)
   const checked=bindings.find(item=>item.control.parentElement.firstChild.data==='Checked')
   if(checked){
    checked.control.value=sample.querySelector('input').checked?'On':'Off'
    render()
   }else colourCode(code)
   highlight()
  }
 }
})();
