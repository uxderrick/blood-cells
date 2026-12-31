// Keep amounts, commands and selection labels connected to their behaviour.
function skipProperty(id, el, text) {
  if (['divider-receipt','avatar-initials'].includes(id)) return true
  if (id.startsWith('kbd-') && (el.closest('kbd') || text==='+' || text==='Press '))return true
  if (id==='checkbox-group-alerts' && el.closest('label'))return true
  if (id==='accordion-compare' && el.closest('summary'))return true
  if (id==='metric-quote' && text.startsWith('€')) return true
  if (['radio-group-example','radio-group-quality','toggle-group-example','toggle-group-fade'].includes(id)) return !!el.closest('label')
  if (id==='table-amounts' && el.closest('button'))return true
  if (id==='checkbox-group-alerts' && el.hasAttribute('data-cell-note'))return true
  if (id==='multi-select-example' && el.hasAttribute('data-cell-note'))return true
  if (id==='number-field-example' || id==='date-picker-example') return el.hasAttribute('data-cell-note')
  if (['input-invalid','date-picker-error','checkbox-required'].includes(id)) return el.hasAttribute('data-cell-error')
  return false
}

function bindProperties({isUpdating,example,stage,sample,source,panel,entry,fields,track,picker,quoted,render,bindings}) {
  const id=example.id
  const get=selector=>sample.querySelector(selector)
  const start=bindings.length
  function flag(key,label,initial,apply) {
    const field=fields.querySelector('[data-cell-choice]').parentElement.cloneNode(true)
    const box=field.querySelector('input')
    box.id=id+'-'+key
    box.name=key
    box.checked=initial
    field.querySelector('label').lastElementChild.textContent=label
    panel.append(field)
    return track(box,apply)
  }
  function edit(write,token,replacement,from=0,skip=0) {
    const at=source.indexOf(token,from)
    if(at<0)throw Error(id+' missing '+token)
    write(at,token.length,replacement,skip)
  }
  function property(write,from,name,value) {
    const match=source.slice(from).match(new RegExp(name+': ("[^"]*"|true|false|[.][A-Za-z]+)'))
    if(!match)throw Error(id+' missing '+name)
    write(from+match.index+name.length+2,match[1].length,value)
  }
  function boolean(write,from,end,name,on) {
    const part=source.slice(from,end)
    if(part.includes(name+': ')) property(write,from,name,String(on))
    else if(on)write(end,0,', '+name+': true',2)
  }
  function change(el) {
    el.dispatchEvent(new Event('change',{bubbles:true}))
  }
  function observe(el,control,read,event='change') {
    el.addEventListener(event,()=>{
      if(isUpdating())return
      const key=control.type==='checkbox'?'checked':'value'
      const next=read()
      if(control[key]===next)return
      control[key]=next
      if(control.tagName==='SELECT'||control.type==='date')change(control)
      render(control)
    })
  }

  function correction(input,invalid,write){
    const message=byId(input.id+'-error')
    if(!message)return
    message.hidden=!invalid
    if(invalid){
      input.setAttribute('aria-invalid','true')
      input.setAttribute('aria-describedby',message.id)
    }else{
      input.removeAttribute('aria-invalid')
      input.removeAttribute('aria-describedby')
      property(write,0,'error','""')
    }
  }

  const editable=['path','amount','alias','about','username','portfolio-path','poster-width','material','alt-combo-room',
    'print-copies','fabric-length','ticket-count','visit-day','visit-early','show-opens','show-closes','menu-draft-title','profile-name','project','alt-block-gift-note','alt-block-gift-title','article-query']
  for(const field of sample.querySelectorAll('[data-cell-entry],[data-cell-combo]')) {
    if(!editable.includes(field.id))continue
    const from=source.indexOf('id: "'+field.id+'"')
    function apply(value,write) {
      if(field.value!==value) {
        field.value=value
        if(field.type==='date')change(field)
        else field.dispatchEvent(new Event('input',{bubbles:true}))
      }
      property(write,from,'value',quoted(value))
      if(field.id==='alias')correction(field,!/^[a-z0-9-]+$/.test(value),write)
      if(field.id==='visit-early')correction(field,!field.validity.valid,write)
    }
    const custom=byId('play-'+field.id)
    const label=field.id==='project'?'Project':field.id==='alt-block-gift-title'?'Occasion':field.id==='alt-block-gift-note'?'Message':'Value'
    const control=custom?picker(field.id,apply):entry(label,field.value,apply)
    control.setAttribute('data-allow-empty','')
    if(!custom) {
      control.maxLength=field.maxLength>0?field.maxLength:256
      field.maxLength=control.maxLength
    }
    observe(field,control,()=>field.value,'input')
    observe(field,control,()=>field.value)
  }

  function items(list,from=0) {
    return [...source.slice(from).matchAll(/\.\{[^{}]*?value: "([^"]+)"[^{}]*?\s*\}/g)].map(match=>{
      const at=match.index+from
      return {value:match[1],from:at,end:at+match[0].trimEnd().replace(/\s*\}$/,'').length}
    }).filter(record=>list.some(option=>option.value===record.value))
  }
  function choices(root,list,multiple,prop) {
    const select=root.tagName==='SELECT'
    const key=select?'selected':'checked'
    const points=items(list,source.indexOf('id: "'+root.id+'"'))
    const current=()=>select?root.value:list.find(el=>el.checked)?.value
    const initial=current()
    if(multiple) {
      const limit=root.id==='topics'?3:root.id==='alt-choice-alerts'?2:null
      const pairs=[]
      for(const el of list.filter(el=>!el.disabled)) {
        const record=points.find(r=>r.value===el.value)
        if(!record)continue
        const box=flag('pick-'+el.value,select?el.label:el.closest('label').textContent.trim(),el[key],(on,write)=>{
          if(el[key]!==on) {
            el[key]=on
            change(select?root:el)
          }
          boolean(write,record.from,record.end,prop,on)
        })
        pairs.push([el,box])
        observe(select?root:el,box,()=>el[key])
      }
      function limits(){
        const full=pairs.filter(([el])=>el[key]).length>=limit
        for(const [el,box] of pairs) {
          const disabled=full&&!el[key]
          if(el.disabled!==disabled)el.disabled=disabled
          box.disabled=disabled
        }
      }
      if(limit){
        limits()
        stage.addEventListener('examplechange',limits)
      }
      return
    }
    const values=list.filter(el=>!el.disabled).map(el=>el.value)
    if(!initial && !values.includes(''))values.unshift('')
    const control=picker(root.id,(v,write)=>{
      const next=values[control.selectedIndex]
      if(current()!==next) {
        if(select) root.value=next
        else for(const el of list)el.checked=el.value===next
        change(select?root:list.find(el=>el.checked)||root)
      }
      if(next!==initial)for(const point of points)boolean(write,point.from,point.end,prop,point.value===next)
    })
    observe(root,control,()=>control.options[values.indexOf(current()||'')].value)
  }
  const select=get('select')
  if(select && (select.multiple || byId('play-'+select.id)))choices(select,[...select.options],select.multiple,'selected')
  for(const group of sample.querySelectorAll('fieldset.cell-choices')) {
    const list=[...group.querySelectorAll('input[name]')]
    if(list.length && (byId('play-'+group.id)||list[0].type==='checkbox'))choices(group,list,list[0].type==='checkbox','checked')
  }

  for(const key of ['digest','duplex','alt-print-colour','guide-captions','guide-links','basic-offline','send-review','alt-choice-review','alt-choice-snap','add-frame']) {
    const el=get('#'+key)
    if(!el)continue
    const from=source.indexOf('id: "'+key+'"')
    const end=source.indexOf(')',from)
    const box=flag('check-'+key,el.closest('label').textContent.trim(),el.checked,(on,write)=>{
      if(el.checked!==on){el.checked=on;change(el)}
      boolean(write,from,end,'checked',on)
      if(key==='alt-choice-review')correction(el,!on,write)
    })
    observe(el,box,()=>el.checked)
  }

  function setting(el,name,key) {
    picker(key,(value,write)=>{
      el.setAttribute(name,value)
      property(write,0,name,quoted(value))
    })
  }
  if(id==='date-picker-example'||id==='number-field-example') {
    const date=id==='date-picker-example'
    const field=get('[data-cell-entry]')
    for(const attr of ['min','max','step'])setting(field,attr,(date?'day-':'print-')+attr)
    flag('disabled','Disabled',false,(on,write)=>{
      field.disabled=on
      boolean(write,0,source.search(/\s*\)$/),'disabled',on)
    })
  }
  if(id==='number-field-fraction')setting(get('input'),'step','fabric-step')

  if(id==='tabs-example'||id==='tabs-vertical') {
    const root=get('[data-cell-tabs]')
    const tabs=[...root.querySelectorAll('[role=tab]:not([aria-disabled=true])')]
    const strip=root.querySelector('[role=tablist]')
    const control=picker(root.id,(value,write)=>{
      const tab=tabs[control.selectedIndex]
      if(tab.getAttribute('aria-selected')!=='true') {
        const focused=document.activeElement
        tab.click()
        if(focused!==document.body)focused.focus({preventScroll:true})
      }
      property(write,0,'initial_key',quoted(tab.dataset.cellTabKey))
    })
    observe(root,control,()=>control.options[tabs.findIndex(t=>t.getAttribute('aria-selected')==='true')].value,'cell:tab-change')
    flag('vertical','Vertical',root.hasAttribute('data-cell-tab-vertical'),(on,write)=>{
      root.toggleAttribute('data-cell-tab-vertical',on)
      strip.setAttribute('aria-orientation',on?'vertical':'horizontal')
      property(write,0,'vertical',String(on))
    })
  }

  if(id==='dialog-example'){
    const draft=get('#draft')
    const project=entry('Project',draft.defaultValue,(value,write)=>{
      draft.defaultValue=draft.value=value
      get('[data-cell-row] > [data-cell-type=title]').textContent=value
      for(const match of source.matchAll(/"Field notes"/g))write(match.index,match[0].length,quoted(value))
    })
    observe(draft,project,()=>draft.defaultValue,'rename')
  }
  if(id==='badge-example')picker('badge-tone',(tone,write)=>{
    get('[data-cell-badge]').dataset.cellBadge=tone.toLowerCase()
    edit(write,'.Neutral','.'+tone)
  })
  if(id==='alert-example'){
    const alert=get('[data-cell-alert]')
    picker('alert-tone',(tone,write)=>{
      alert.dataset.cellAlert=tone.toLowerCase()
      property(write,0,'intent','.'+tone)
    })
    picker('alert-live',(live,write)=>{
      if(live==='Off')alert.firstElementChild.removeAttribute('role')
      else alert.firstElementChild.setAttribute('role',live.toLowerCase())
      property(write,0,'announce','.'+live)
    })
  }
  bindContent({id,sample,source,stage,flag,picker,entry,observe,property,boolean,edit,quoted,get,render})
  for(const binding of bindings.slice(start))binding.optional=true
}

function bindContent({id,sample,source,stage,flag,picker,entry,observe,property,boolean,edit,quoted,get,render}) {
  if(id==='accordion-compare') {
    const details=[...sample.querySelectorAll('details')]
    const positions=[...source.matchAll(/open: true/g)]
    flag('multiple','Multiple',true,(on,write)=>{
      property(write,0,'multiple',String(on))
      for(const item of details) {
        if(on)item.removeAttribute('name')
        else item.name='compare-rooms'
      }
      if(!on && details.every(el=>el.open))details[1].open=false
    })
    details.forEach((item,i)=>{
      const control=flag('room-'+i,item.querySelector('summary').textContent,true,(on,write)=>{
        item.open=on
        property(write,positions[i].index,'open',String(on))
      })
      observe(item,control,()=>item.open,'toggle')
    })
  }
  if(id==='divider-example'){
    const line=get('hr')
    const box=line.parentElement
    flag('vertical','Vertical',false,(on,write)=>{
      box.toggleAttribute('data-cell-row',on)
      box.toggleAttribute('data-cell-stack',!on)
      if(on)line.setAttribute('aria-orientation','vertical')
      else line.removeAttribute('aria-orientation')
      edit(write,'stack',on?'row':'stack')
      property(write,0,'vertical',String(on))
    })
    flag('spacious','Extra spacing',false,(on,write)=>{
      line.toggleAttribute('data-cell-spacious',on)
      property(write,0,'spacious',String(on))
    })
  }
  if(id==='metric-quote') {
    const price=picker('price',(value,write)=>{
      const symbol=currency.value
      const note=symbol+value+' per person'
      const field=get('#ticket-count')
      const total=field.value && field.validity.valid ? symbol+(field.valueAsNumber*Number(value)) : '—'
      get('[data-cell-note]').textContent=note
      get('[data-cell-metric]').textContent=total
      edit(write,'"€18 per person"',quoted(note))
      edit(write,'"€36"',quoted(total))
    })
    const currency=picker('money',()=>{})
    price.dataset.linked=currency.id
  }
  if(id==='divider-receipt') {
    const price=picker('print-price',(value,write)=>{
      const text='Studio print · €'+value
      get('[data-cell-stack]').firstChild.textContent=text
      edit(write,'"Studio print · €24"',quoted(text))
    })
    picker('frame-price',(value,write)=>{
      const text='Oak frame · €'+value
      get('label').lastElementChild.textContent=text
      edit(write,'"Oak frame · €16"',quoted(text))
      const total='€'+(Number(price.value)+(get('input').checked?Number(value):0))
      get('[data-cell-metric]').textContent=total
      edit(write,'"€24"',quoted(total))
    })
  }
  if(id==='avatar-initials') {
    const avatar=get('[data-cell-avatar]')
    picker('avatar-name',(name,write)=>{
      const initials=name.split(' ').map(word=>word[0]).join('').toUpperCase()
      avatar.textContent=initials
      avatar.setAttribute('aria-label',name)
      edit(write,'"FN"',quoted(initials))
      edit(write,'"Field notes"',quoted(name))
    })
  }
  if(id==='kbd-search') {
    picker('key',(key,write)=>{
      get('kbd').textContent=key
      edit(write,'"Escape"',quoted(key))
    })
  }
  if(id==='accordion-example'||id==='disclosure-example') {
    const accordion=id==='accordion-example'
    const details=[...sample.querySelectorAll('details')]
    const offsets=[...source.matchAll(/open: (true|false)/g)].map(m=>m.index)
    const selected=picker(accordion?'expand':'proof',(name,write)=>{
      const index=selected.selectedIndex-1
      details.forEach((item,i)=>{
        item.open=i===index
        property(write,offsets[i],'open',String(item.open))
      })
    })
    for(const item of details)item.addEventListener('toggle',()=>{
      const i=details.findIndex(d=>d.open)+1
      if(i===selected.selectedIndex)return
      selected.selectedIndex=i
      selected.dispatchEvent(new Event('change'))
      render(selected)
    })
  }
}
