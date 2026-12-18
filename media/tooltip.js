/* global select, inspectAttribute, $, el, control, icon, button, cm, wrapper, m, view, pt, node, valid, raw, normalize, offAttr, explainField, currentEvent, activeAttr, focus, inspect, guide, say, pane, editing, dirty, pending, showMenu, notice, drawSoon */
'use strict'
// A mesma interpretação do guia alimenta o cartão. Nunca use o texto visível para copiar.
function tipFacts(info,attr){
 const f=info.field,meta=[]
 if(f){
  const conditional=f.conditional==='depends'||!!f.condition
  if(conditional)meta.push('Condicional')
  else if(f.conditional==='O'||/^1(?:-|$)/.test(f.count))meta.push('Obrigatório')
  else if(f.conditional==='F'||f.count.startsWith('0-'))meta.push('Opcional')
  if(f.type==='C')meta.push('Texto')
  if(f.type==='D')meta.push('Data')
  if(f.type==='N')meta.push('Numérico')
  if(f.size){
   const units=f.type==='N'?[' dígito',' dígitos']:[' caractere',' caracteres']
   meta.push(f.size.replace('-',' a ')+units[f.size==='1'?0:1])
  }
  if(f.dec)meta.push(f.dec+(f.dec==='1'?' decimal':' decimais'))
 }else if(attr==='xmlns'||attr?.startsWith('xmlns:'))meta.push('Namespace','URI')
 const ident=info.identifier
 const rows=ident?[
  ['building','Inscrição',ident.inscription],
  ['calendar','Geração',ident.generated],
  ['layers','Sequência',ident.sequence]
 ]:[]
 const hasRule=!!(f?.rules?.length||f?.text)
 return {meta,rows,hasRule,title:ident||attr==='Id'&&f?.rules?.includes('REGRA_VALIDA_ID_EVENTO')?'Identificador único do evento':info.title}
}
// Coordenadas relativas ao editor. O ponteiro fica dentro do trecho visível da palavra.
function tipBounds(area,anchor,width,height,pinned,extra=0){
 const clamp=(x,min,max)=>Math.max(min,Math.min(x,max))
 const gap=12,pad=7
 const below=area.height-anchor.bottom-gap-pad,above=anchor.top-gap-pad
 // Preferir a área de código. Em abas baixas, permitir que o cartão avance sobre o fluxo.
 const extend=!pinned&&Math.max(above,below)<height?extra:0
 const up=below<height&&above>below+extend
 const room=Math.max(1,area.height+extend-pad*2)
 const available=pinned?room:Math.max(1,up?above:below+extend)
 const maxHeight=Math.min(room,available)
 const h=Math.min(height,maxHeight)
 const x=clamp((anchor.left+anchor.right)/2,0,area.width)
 const left=clamp(pinned?pinned.x:x-Math.min(81,width*.2),pad,area.width-width-pad)
 const top=clamp(pinned?pinned.y:up?anchor.top-gap-h:anchor.bottom+gap,pad,area.height+extend-h-pad)
 return {left,top,maxHeight,up,arrow:clamp(x-left,16,width-16)}
}
function createFieldTip(){
 const box=$('fieldTip'),area=$('pane')
 let item=null,frame=0,serial=0,feedback,timeout,drag
 const isOpen=()=>!!item
 const pinned=()=>!!item?.fixed
 const matches=(id,attr)=>!!item&&item.id===id&&item.attr===attr
 const isOverview=()=>matches(focus,activeAttr)&&!item.details
 function close(returnFocus=false,refresh=true){
  if(!item)return
  const restore=isOverview()
  const old=item
  item=null;drag=null
  clearTimeout(feedback);clearTimeout(timeout)
  box.hidden=true;box.replaceChildren()
  cm.operation(()=>old.marks.forEach(mark=>mark.clear()))
  wrapper.removeAttribute('aria-controls')
  delete wrapper.dataset.hover
  if(refresh&&restore)guide()
  if(returnFocus)cm.focus()
 }
 function place(){
  if(!item||area.hidden||!area.clientWidth||!area.clientHeight)return
  const a=area.getBoundingClientRect(),w=area.clientWidth,h=area.clientHeight
  let anchor={left:0,right:0,top:0,bottom:0}
  if(!item.fixed){
   const from=cm.charCoords(pt(item.from),'window')
   const to=cm.charCoords(pt(item.to-1),'window')
   const gutter=wrapper.querySelector('.CodeMirror-gutters').getBoundingClientRect().right
   if(from.bottom<=a.top||from.top>=a.bottom||to.right<=gutter||from.left>=a.right){
    close();return
   }
   anchor={left:Math.max(gutter,from.left)-a.left,right:Math.min(a.right,to.right)-a.left,top:from.top-a.top,bottom:from.bottom-a.top}
  }
  const width=Math.max(1,Math.min(w-16,Math.max(398,Math.min(650,w*.805))))
  box.style.width=width+'px'
  box.classList.toggle('tight',width<420||h<360)
  const preferred=item.head.offsetHeight+item.body.scrollHeight+item.foot.offsetHeight+4
  const rect=item.fixed?
   tipBounds({width:innerWidth,height:innerHeight},anchor,width,preferred,item.fixed):
   tipBounds({width:w,height:h},anchor,width,preferred,null,Math.max(0,$('middle').getBoundingClientRect().bottom-a.bottom))
  box.style.maxHeight=rect.maxHeight+'px'
  box.classList.toggle('tiny',rect.maxHeight<164)
  box.classList.toggle('above',rect.up)
  box.style.setProperty('--pointer-x',rect.arrow+'px')
  box.style.left=(rect.left+(item.fixed?0:a.left))+'px'
  box.style.top=(rect.top+(item.fixed?0:a.top))+'px'
  box.style.visibility='visible'
 }
 function schedule(){
  if(item&&!frame)frame=requestAnimationFrame(()=>{frame=0;place()})
 }
 function setPinned(on){
  if(!item)return
  const label=on?'Desafixar cartão':'Fixar cartão'
  item.fixed=on?{x:box.offsetLeft,y:box.offsetTop}:null
  item.pin.title=label;item.pin.setAttribute('aria-label',label)
  item.pin.setAttribute('aria-pressed',String(on))
  box.classList.toggle('pinned',on)
  item.head.title=on?'Arraste para mover o cartão':''
  if(!on&&!matches(focus,activeAttr)){close(true);return}
  place()
 }
 function slide(head){
  head.onpointerdown=e=>{
   if(!pinned()||e.button!==0||e.target.closest('button'))return
   e.preventDefault()
   drag={x:e.clientX-box.offsetLeft,y:e.clientY-box.offsetTop}
   head.setPointerCapture(e.pointerId)
  }
  head.onpointermove=e=>{
   if(!pinned()||!drag||!head.hasPointerCapture(e.pointerId))return
   item.fixed={x:e.clientX-drag.x,y:e.clientY-drag.y};schedule()
  }
  head.onpointerup=e=>{
   if(!pinned()||!drag)return
   item.fixed={x:e.clientX-drag.x,y:e.clientY-drag.y}
   drag=null;place()
  }
  head.onlostpointercapture=()=>{drag=null}
 }
 function copyValue(){
  if(!item||item.request||dirty||pending||editing)return
  const request=++serial
  item.request=request
  clearTimeout(feedback)
  item.message.textContent='Copiando…'
  timeout=setTimeout(()=>copyResult({request,version:m.version,ok:false}),4000)
  say('copyField',{id:item.id,attr:item.attr,request})
 }
 function copyResult(reply){
  if(!item?.request||reply.request!==item.request||m.version!==reply.version)return
  clearTimeout(timeout);item.request=0
  item.message.textContent=reply.ok?'Copiado!':'Falha ao copiar'
  if(!reply.ok)notice('Confira o acesso à área de transferência. Se o arquivo mudou, selecione o campo novamente.')
  feedback=setTimeout(()=>{if(item)item.message.textContent=item.caption},2100)
 }
 function openGuide(){
  if(!item)return
  const {id,attr,info}=item,changeTarget=!matches(focus,activeAttr)
  item.details=true
  if(!pinned())close(false,false)
  else if(innerWidth>=720){
   item.fixed.x=Math.min(item.fixed.x,$('middle').getBoundingClientRect().right-box.offsetWidth-10)
   place()
  }
  if(innerWidth<720){
   document.body.classList.remove('navToggle')
   document.body.classList.add('sideToggle')
  }else document.body.classList.remove('sideToggle')
  if(changeTarget){
   if(attr)inspectAttribute(id,attr)
   else select(id)
  }else inspect(id,true,attr)
  const side=$('side'),target=$('guide')
  const rule=target.querySelector('.ruleDetails'),source=target.querySelector('.sourceDetails')
  const section=info.field?.rules?.length&&rule?rule:source
  if(!section){
   const spec=target.querySelector('.formatDetails')
   if(spec&&info.field)spec.open=true
   const codes=target.querySelector('.codeList')
   if(codes)codes.open=true
  }
  if(section){
   section.open=true
   const summary=section.querySelector('summary')
   summary.focus({preventScroll:true})
   side.scrollTop+=section.getBoundingClientRect().top-side.getBoundingClientRect().top-10
  }else{
   side.scrollTop=0
   target.querySelector('button')?.focus({preventScroll:true})
  }
 }
 function open(id,attr,keyboard=false){
  if(editing||dirty||pending||pane!=='code'||!valid(id))return
  if(pinned()){if(keyboard)item.pin.focus();return}
  const n=node(id),a=attr&&n.attrs.find(x=>x.name===attr)
  if(attr&&!a||!attr&&(n.children.length||n.self))return
  const info=explainField(m,id,attr)
  if(!info||info.group)return
  close(false,false);showMenu(false)
  if(innerWidth<720)document.body.classList.remove('sideToggle')
  const facts=tipFacts(info,attr),ev=currentEvent(id)
  const from=view[id].start+(a?offAttr(n,a):1)
  const to=from+(attr||n.name).length
  const head=el('div',null,'tipHead'),body=el('div',null,'tipBody'),foot=el('div',null,'tipFoot')
  const pin=control('Fixar cartão',()=>setPinned(!pinned()),'pin','tipPin')
  pin.setAttribute('aria-pressed','false')
  const tag=el('code',attr?info.tag:'<'+n.name+'>')
  const exit=control('Fechar cartão (Esc)',()=>close(true),'close','tipClose')
  head.append(icon('tag'),tag,el('span',ev?.code||'XML','tipEvent'),pin,exit)
  slide(head)
  const title=el('h2',facts.title),purpose=el('p',info.purpose,'tipPurpose')
  title.id='tipTitle';purpose.id='tipPurpose'
  body.tabIndex=0
  body.append(title,purpose)
  const meta=el('div',null,'tipMeta')
  for(const label of facts.meta)meta.append(el('span',label))
  if(meta.childElementCount)body.append(meta)
  const context=el('div',null,'tipContext')
  if(facts.rows.length){
   context.append(el('h3','Como este valor foi formado?'))
   for(const [symbol,label,value] of facts.rows){
    const row=el('div',null,'tipRow')
    row.append(icon(symbol),el('span',label),el('strong',value))
    context.append(row)
   }
   if(!info.identifier.validTime)context.append(el('p',info.why,'tipWarn'))
   for(const note of info.checks)if(note.startsWith('Há diferença'))context.append(el('p',note,'tipWarn'))
  }else{
   if(!info.unsupported){
    const val=el('div',null,'tipValue')
    val.append(el('span','Valor no XML'),el('code',info.val||'Vazio'))
    context.append(val)
    if(info.decoded)context.append(el('strong',info.decoded,'tipDecoded'))
   }
   if(info.why){
    context.append(el('h3',info.unsupported?'Referência indisponível':'Por que este valor?'),el('p',info.why))
   }
   if(info.limit)context.append(el('p',info.limit,'tipLimit'))
  }
  body.append(context)
  const more=button('',openGuide,'tipDetails')
  more.append(icon('book'),el('span',facts.hasRule?'Ver regra completa':'Ver detalhes'),icon('arrow'))
  const caption=attr==='Id'?'Copiar Id':'Copiar valor'
  const copy=button('',copyValue,'tipCopy',info.masked?'Copiar o valor original, sem máscara':'Copiar somente o valor')
  const message=el('span',caption);message.setAttribute('aria-live','polite')
  copy.append(icon('copy'),message)
  copy.disabled=!(a?a.value:n.value)
  if(info.masked)copy.setAttribute('aria-label',caption+' sem máscara')
  foot.append(more,copy)
  box.className=facts.rows.length?'':'valueTip';box.style.visibility='hidden'
  box.replaceChildren(head,body,foot);box.hidden=false
  wrapper.removeAttribute('title');wrapper.setAttribute('aria-controls',box.id)
  const marks=[]
  item={id,attr,info,head,body,foot,from,to,marks,pin,caption,message,fixed:null,details:false}
  cm.operation(()=>{
   marks.push(cm.markText(pt(from),pt(to),{className:'fieldActive'}))
   if(a&&info.masked){
    const source=normalize(raw.slice(a.start,a.end))
    const start=source.search(/["']/)+1,end=source.length-1
    const keep=info.identifier&&end-start===36
    if(start&&start<end)marks.push(cm.markText(pt(from+start+(keep?3:0)),pt(from+(keep?start+17:end)),{className:'fieldMask'}))
   }
   cm.scrollIntoView(pt(from),12)
  })
  guide();place();schedule();drawSoon()
  if(keyboard&&item)pin.focus({preventScroll:true})
 }
 document.addEventListener('pointerdown',e=>{
  if(item&&!pinned()&&!box.contains(e.target))close(false,!e.target.closest('#side button,#side summary'))
 },true)
 document.addEventListener('keydown',e=>{
  if(!item)return
  if(e.key==='Escape'){
   e.preventDefault();e.stopPropagation();close(true)
  }else if(e.key==='Tab'&&!e.shiftKey&&wrapper.contains(e.target)){
   e.preventDefault();e.stopPropagation();item.pin.focus()
  }
 },true)
 return {open,close,isOpen,pinned,matches,isOverview,schedule,copyResult}
}
if(typeof module!=='undefined')module.exports={tipFacts,tipBounds}
