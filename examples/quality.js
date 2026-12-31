// Additional actions belong to the guide and stay outside the copied sample.
function guideAction(label, style=2) {
  const button=byId('guide-actions').content.children[style].cloneNode(true)
  button.querySelector('span').textContent=label
  return button
}

function actionRow(stage) {
  const row=document.createElement('div')
  row.dataset.guideActions=''
  row.dataset.cellRow=''
  stage.append(row)
  return row
}

for(const stage of document.querySelectorAll(':is(#button,#button-group,#menu) .stage')){
  if(stage.closest('#button-save'))continue
  const row=actionRow(stage)
  let disabled
  const reset=()=>{
    if(disabled)disabled.disabled=false
    disabled=null
    row.replaceChildren()
  }
  stage.addEventListener('examplechange',()=>{
    reset()
    if(!stage.closest('#button-save'))report(stage,'')
  })
  stage.addEventListener('click',event=>{
    if(row.contains(event.target))return
    const source=event.target.closest('button')
    if(!source)return
    reset()
    if(!source.matches('[data-cell-layer=destructive-action],[data-cell-destructive]'))return
    event.preventDefault()
    const field=source.hasAttribute('data-cell-command')?byId('menu-draft-title'):null
    const prior=field?.value
    const restore=field||source
    const name=source.getAttribute('aria-label')||source.textContent.trim()
    const cancel=guideAction('Cancel',1)
    const confirm=guideAction('Confirm',0)
    const finish=message=>{
      reset()
      report(stage,message)
      restore.focus({preventScroll:true})
    }
    cancel.onclick=()=>finish('Cancelled')
    confirm.onclick=()=>{
      if(field){
        field.value=''
        field.dispatchEvent(new Event('change',{bubbles:true}))
      }else if(source.closest("#button-group-example,#button-looks")){disabled=source;source.disabled=true}
      const undo=guideAction('Undo')
      undo.onclick=()=>{
        if(field){
          field.value=prior
          field.dispatchEvent(new Event('change',{bubbles:true}))
        }else source.disabled=false
        finish('Restored')
      }
      report(stage,field?'Title cleared':name+' · Done')
      row.replaceChildren(undo)
      undo.focus({preventScroll:true})
    }
    report(stage,name+'?')
    row.replaceChildren(cancel,confirm)
    source.closest('[popover]:popover-open')?.hidePopover()
    cancel.focus({preventScroll:true})
  },true)
  row.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&row.children.length===2)row.firstChild.click()
  })
}

const noticeStage=byId('alert-example').querySelector('.stage')
const noticeControl=guideAction('Dismiss')
actionRow(noticeStage).append(noticeControl)
function showNotice(show){
  noticeStage.querySelector('[data-cell-alert]').hidden=!show
  noticeControl.querySelector('span').textContent=show?'Dismiss':'Show alert'
}
noticeControl.onclick=()=>showNotice(noticeStage.querySelector('[data-cell-alert]').hidden)
noticeStage.addEventListener('examplechange',()=>showNotice(true))

// Preserve the draft until the user explicitly discards it.
const rename=byId('rename')
const discardRow=actionRow(rename)
function confirmClose(event) {
  if(draft.value===draft.defaultValue)return
  event.preventDefault()
  const keep=guideAction('Keep editing',1)
  const discard=guideAction('Discard edits',0)
  keep.onclick=()=>{discardRow.replaceChildren();draft.focus()}
  discard.onclick=()=>{
    byId('rename-form').reset()
    rename.close()
  }
  discardRow.replaceChildren(keep,discard)
  keep.focus()
}
rename.addEventListener('cancel',confirmClose)
rename.addEventListener('close',()=>discardRow.replaceChildren())

for(const table of document.querySelectorAll('#table [data-cell-table]')){
  const next=guideAction('Show more columns')
  const row=actionRow(table.closest('.stage'))
  row.append(next)
  function columns(){
    const end=table.scrollWidth-table.clientWidth
    row.hidden=end<2
    next.querySelector('span').textContent=table.scrollLeft>=end-2?'First columns':'Show more columns'
  }
  table.addEventListener('scroll',columns,{passive:true})
  new ResizeObserver(columns).observe(table)
  next.onclick=()=>table.scrollLeft=table.scrollLeft>=table.scrollWidth-table.clientWidth-2?0:table.scrollLeft+table.clientWidth*.8
  columns()
}

for(const id of ['visit-day','print-copies','show-closes','ticket-count','portfolio-path','project']) {
  const field=byId(id)
  const stage=field.closest('.stage')
  const output=stage.querySelector('output')
  const hint=field.getAttribute('aria-describedby')
  output.id=id+'-result'
  function describe(){
    const error=stage.dataset.result==='error'
    const control=byId(id+'-trigger')||field
    if(error)control.setAttribute('aria-invalid','true')
    else control.removeAttribute('aria-invalid')
    const ids=[hint,error&&output.id].filter(Boolean)
    if(ids.length)control.setAttribute('aria-describedby',ids.join(' '))
    else control.removeAttribute('aria-describedby')
  }
  new MutationObserver(describe).observe(output,{childList:true})
}

// Native form resets finish after the reset event.
for(const form of document.querySelectorAll('.sample form')){
  form.addEventListener('reset',()=>queueMicrotask(()=>{
    for(const el of form.querySelectorAll('input,textarea,select')) {
      if(el.id==='project'||el.id==='digest'||el.id==='alt-list-email')el.dispatchEvent(new Event('change'))
    }
  }))
}
