/* global acquireVsCodeApi, CodeMirror, explainField, createFieldTip */
'use strict'
if(!Element.prototype.replaceChildren)Element.prototype.replaceChildren=function(...kids){this.textContent="";this.append(...kids)}
const host=acquireVsCodeApi(),$=id=>document.getElementById(id)
const saved=host.getState()||{}
let hiddenMoney=!!saved.hiddenMoney
let activeAttr,fullGroup=false,saveQueued=false, m, raw='', pos=[], view=[], focus=-1, selected=-1, pretty=saved.pretty!==false, editing=false,
    locked=false,pending=false,dirty=false,pointer=null,ev=null, pane='code', timer, draft, openGroups=new Set(), foldMarks=new Map(), historyIds=[]
const say=(type,data={})=>host.postMessage({type,version:m?.version,...data})
function el(tag,txt,cls){
 const node=document.createElement(tag)
 if(txt!=null)node.textContent=String(txt)
 if(cls)node.className=cls
 return node
}
function button(txt,fn,cls,title){
 const b=el('button',txt,cls)
 b.onclick=fn
 if(title)b.title=title
 return b
}
function notice(text){
 clearTimeout(timer);$('notice').hidden=!text;$('notice').textContent=text
 if(text)timer=setTimeout(()=>{$('notice').hidden=true},5500)
}
// Símbolos locais. Os nomes e valores do documento entram apenas como texto.
const paths={
 eye:'M1 12q11-16 22 0-11 16-22 0M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 blind:'M3 3l18 18M2 12q2-4 5-6m4-2q6-1 11 8l-3 4m-3 2q-7 5-14-6m7-2q-2 6 5 5',
 filter:'M2 4h20l-8 9v8l-4-2v-6z',
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M3 21a9 7 0 0 1 18 0',
 export:'M8 9H4v12h16V9h-4M12 15V2m-5 5 5-5 5 5',
 flask:'M9 2h6m-5 0v7L3 20q-1 2 2 2h14q3 0 2-2L14 9V2M7 14h10M10 17h.1m4 2h.1',
 chain:'M9 15l6-6M7 10l-3 3a5 5 0 0 0 7 7l3-3M10 7l3-3a5 5 0 0 1 7 7l-3 3',
 audit:'M8 5H4v17h16V5h-4M8 3h8v4H8zM8 15l3 3 6-7',
 pass:'M5 12l5 5 9-10',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6h5',
 tag:'M3 4a1 1 0 0 1 1-1h8l9 9a1.6 1.6 0 0 1 0 2l-7 7a1.6 1.6 0 0 1-2 0l-9-9zM7.5 6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3',
 pin:'M14 2l8 8-4 .5-5 5-.5 4L5 12l4-.5 5-5zM9 15l-7 7',
 close:'M5 5l14 14M19 5 5 19',
 copy:'M9 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2M16 5V4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2',
 building:'M2 21h20M4 20V3h10v18M14 9h6v12M7 7h.4m3.2 0h.4M7 11h.4m3.2 0h.4M8 21v-5h2v5M17 13h.2M17 17h.2',
 layers:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
 xml:'M8 5L1 12l7 7M16 5l7 7-7 7',
 code:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
 list:'M8 5h14M8 12h14M8 19h14M2 5h1M2 12h1M2 19h1',
 down:'M5 9l7 7 7-7',next:'M9 5l7 7-7 7',up:'M5 15l7-7 7 7',
 more:'M4 12h.1m7.9 0h.1m7.9 0h.1',
 search:'M19 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M17 16l5 6',
 left:'M4 3h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2V5q0-2 2-2M9 3v18',
 right:'M4 3h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2V5q0-2 2-2M15 3v18',
 file:'M5 2h9l6 6v14H4V2zM14 3v6h6M8 13h8M8 17h8',
 calendar:'M5 5h14q3 0 3 3v11q0 3-3 3H5q-3 0-3-3V8q0-3 3-3M7 2v6M17 2v6M2 11h20',
 flag:'M4 22V4q4-3 8 0t8 0v11q-4 3-8 0t-8 0',
 lock:'M5 10h14q2 0 2 2v8q0 2-2 2H5q-2 0-2-2v-8q0-2 2-2M7 10V7a5 5 0 0 1 10 0v3M12 15v2',
 back:'M8 4l-6 6 6 6M3 10h13c8 0 8 10 0 10',
 arrow:'M2 12h19m-7-7 7 7-7 7',
 external:'M5 19 19 5M6 5h13v13',
 return:'M12 1v21M5 15l7 7 7-7',
 book:'M1.5 5Q7 2 12 6q5-4 10.5-1v15Q17 17 12 21q-5-4-10.5-1zM12 6v15',
 flow:'M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M7 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0M23 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0M4 16c0-6 8-3 8-8 0 5 8 2 8 8',
 leaf:'M6 16C0 6 14 7 21 2c1 13-4 21-13 16M3 22l13-13M9 16v-5m3 2h5'
}
function icon(name){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path')
 svg.setAttribute('viewBox','0 0 24 24')
 svg.setAttribute('aria-hidden','true')
 svg.setAttribute('class','ico i-'+name)
 path.setAttribute('d',paths[name]);svg.append(path)
 return svg
}
document.querySelectorAll('[data-icon]').forEach(e=>e.prepend(icon(e.dataset.icon)))
function link(label,fn,symbol='arrow'){
 const b=button('',fn,'link')
 b.append(el('span',label),icon(symbol))
 return b
}
function control(label,fn,kind,cls){
 const b=button('',fn,cls,label);b.setAttribute('aria-label',label)
 b.append(icon(kind))
 return b
}
function panelButtons(){
 for(const t of document.querySelectorAll('[data-fold]')){
  const target=$(t.dataset.fold)
  t.onclick=()=>{
   target.hidden=!target.hidden
   t.setAttribute('aria-expanded',String(!target.hidden))
   t.closest('section').classList.toggle('shut',target.hidden)
   if(target.hidden&&target===$('structure'))$('search').hidden=true
  }
 }
 $('find').onclick=()=>{
  if($('structure').hidden)document.querySelector('[data-fold=structure]').click()
  const search=$('search');search.hidden=!search.hidden
  if(search.hidden){search.value='';tree()}else search.focus()
 }
 $('search').onkeydown=e=>{if(e.key==='Escape'){$('find').click();$('find').focus()}}
 $('hideNav').onclick=()=>toggle('navToggle')
 const split=$('split')
 const resize=px=>{
  if($('bottom').hidden)dock('graph')
  $('bottom').style.height=Math.max(70,Math.min(innerHeight*.55,px))+'px'
 }
 split.onpointerdown=e=>{split.setPointerCapture(e.pointerId);e.preventDefault()}
 split.onpointermove=e=>{
  if(split.hasPointerCapture(e.pointerId))resize($('middle').getBoundingClientRect().bottom-e.clientY-$('dock').offsetHeight)
 }
 split.onkeydown=e=>{
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();resize($('bottom').offsetHeight+(e.key==='ArrowUp'?16:-16))}
 }
 split.ondblclick=()=>{$('bottom').style.height=''}
}
panelButtons()


const cm=CodeMirror($('editor'),{mode:'application/xml',lineNumbers:true,lineWrapping:false,readOnly:true,tabSize:4,
 viewportMargin:8,gutters:['CodeMirror-linenumbers','fold'],screenReaderLabel:'Código XML do eSocial',extraKeys:{
 'Alt-Up':()=>act('parent'),'Alt-Down':()=>act('down'),'Alt-Enter':()=>act('select'),'Alt-Left':()=>act('fold'),
 'Esc':()=>act('esc'),'Ctrl-Z':()=>undo('undo'),'Cmd-Z':()=>undo('undo'),'Ctrl-Y':()=>undo('redo'),'Cmd-Shift-Z':()=>undo('redo'),
 'Ctrl-S':()=>saveFile(),'Cmd-S':()=>saveFile()
}})
const wrapper=cm.getWrapperElement()
const fieldTip=createFieldTip()
cm.setOption('extraKeys',{...cm.getOption('extraKeys'),'Alt-I':()=>{
 if(editing||dirty||pending||!valid(focus))return
 if(activeAttr)inspectAttribute(focus,activeAttr,true)
 else if(!node(focus).children.length&&!node(focus).self)fieldTip.open(focus,undefined,true)
 else if(node(focus).attrs.length)inspectAttribute(focus,node(focus).attrs[0].name,true)
 else{fullGroup=true;guide()}
}})
function idx(pt){return cm.indexFromPos(pt)}
function pt(i){return cm.posFromIndex(i)}
function normalize(t){return t.replace(/\r\n?/g,'\n')}
function node(i){return m?.nodes[i]}
function pay(i){return ev?.payments.find(p=>p.id===i||contains(p.id,i))}
function contains(parent,id){return id>=0 && node(parent)?.start<=node(id)?.start && node(parent)?.end>=node(id)?.end}
function off(i){
 let l=0,r=pos.length
 while(l<r){const j=(l+r)>>>1;if(pos[j]<i)l=j+1;else r=j}
 return i-l
}
function find(offset){
 let a=0,b=view.length
 while(a<b){const k=(a+b)>>>1;if(view[k].start<=offset)a=k+1;else b=k}
 for(let i=a-1;i>=0;i=node(i).parent)if(offset<view[i].end||offset<view[i].open)return i
 return -1
}
function valid(id){return view[id]?.end>view[id]?.start}
function currentEvent(i){
 for(let k=i;k>=0;k=node(k).parent){const e=m.events.find(v=>v.id===k);if(e)return e}
 return m.events.length===1?m.events[0]:null
}
function remember(){host.setState({hiddenMoney,pretty,focus,selected,top:cm.getScrollInfo().top})}
function refreshDisplay(){
 draw.last=null
 if(!m)return
 const sc=cm.getScrollInfo(), src=pretty?m.projection.text:raw
 pos=Array.from(src.matchAll(/\r(?=\n)/g),v=>v.index)
 view=(pretty?m.projection.ranges:m.nodes).map(n=>({start:off(n.start),end:off(n.end),open:off(n.open),close:off(n.close)}))
 locked=true
 cm.operation(()=>{
  wrapper.classList.toggle('writing',editing)
  cm.setOption('readOnly',!editing)
  if(cm.getValue()!==normalize(src)){
   foldMarks.clear();cm.setValue(normalize(src))
  }
  cm.setOption('tabSize',m.options.tab)
  cm.setOption('indentUnit',m.options.tab)
  cm.clearHistory()
 })
 cm.refresh()
 locked=false
 cm.scrollTo(sc.left,sc.top)
 $('pretty').setAttribute('aria-pressed',String(pretty))
 $('pretty').textContent=pretty?'Exibir XML original':'Visualizar indentado'
 $('edit').textContent=editing?'Inspecionar':'Editar'
 $('filename').textContent=m.fileName||((m.events[0]?.code||'Documento')+'.xml')
 $('filename').title=$('filename').textContent
 $('mode').textContent=editing?'Edição':pretty?'Leitura · indentado':'Leitura · original'
 $('fox').hidden=!m.options.fox
 highlight();tree();diagnose();drawSoon()
}
function reveal(id){
 if(!valid(id))return
 for(const [k,marker] of foldMarks)if(contains(k,id)){marker.clear();foldMarks.delete(k)}
 cm.scrollIntoView({from:pt(view[id].start),to:pt(view[id].end)},15)
}
function select(id,reposition=true,notify=true){
 if(!valid(id)||dirty||pending){if(id>=0)notice('Aguarde um intervalo XML completo.');return}
 if(innerWidth<900)document.body.classList.remove('navToggle')
 if(innerWidth<720)document.body.classList.remove('sideToggle')
 if(pane==='summary')switchTab('code')
 if(reposition){
  reveal(id)
  const stop=pt(view[id].end)
  if(stop.ch*cm.defaultCharWidth()<cm.getScrollInfo().clientWidth-95)cm.scrollTo(0,null)
 }
 const r=view[id]
 locked=true;cm.focus();cm.setSelection(pt(r.start),pt(r.end),{scroll:reposition}); locked=false
 selected=id;inspect(id,notify);highlight();drawSoon()
}
function inspect(id,notify=true,attribute){
 if(fieldTip.isOpen()&&!fieldTip.pinned()&&!fieldTip.matches(id,attribute))fieldTip.close(false,false)
 activeAttr=attribute;fullGroup=false
 if(!m)return
 focus=id;ev=currentEvent(id)
 if(focus>=0)for(let k=node(id).parent;k>=0;k=node(k).parent)openGroups.add(k)
 $('crumb').replaceChildren()
 const trail=[]
 for(let k=id;k>=0;k=node(k).parent)trail.unshift(k)
 for(const k of trail){if(k!==trail[0])$('crumb').append(icon('next'));$('crumb').append(button(node(k).name,()=>select(k)))}
 if(activeAttr)$('crumb').append(icon('next'),el('code','@'+activeAttr))
 $('crumb').scrollLeft=$('crumb').scrollWidth
 const rr=view[id]
 $('sel').textContent=activeAttr?'Atributo · '+activeAttr:''
 if(rr&&selected>=0){const count=pt(rr.end).line-pt(rr.start).line+1;$('sel').textContent=count===1?'1 linha selecionada':count+' linhas selecionadas'}
 if(pane==='summary')report()
 else{guide();related();flow();tree()}
 if(notify&&id>=0)say('focus',{id,selected:id===selected})
 remember()
}
let marked=[],lastViewport
function highlight(){
 lastViewport=cm.getViewport()
 wrapper.classList.toggle('block-selection',valid(selected)&&pt(view[selected].start).line!==pt(view[selected].end).line)
 cm.operation(()=>{
  for(const line of marked)cm.removeLineClass(line,'background','selbg')
  marked=[]
  if(!wrapper.classList.contains('block-selection'))return
  const r=view[selected],a=pt(r.start).line,b=pt(r.end).line,v=cm.getViewport()
  for(let i=Math.max(a,v.from);i<=Math.min(b,v.to-1);i++)marked.push(cm.addLineClass(i,'background','selbg'))
 })
}
function toggleFold(i){
 if(!valid(i))return
 if(!fieldTip.pinned())fieldTip.close()
 const r=view[i]
 if(foldMarks.has(i)){foldMarks.get(i).clear();foldMarks.delete(i)}
 else if(pt(r.start).line!==pt(r.end).line&&r.close>r.open){
  const btn=button(' … ',()=>toggleFold(i),'folded','Expandir '+node(i).name)
  foldMarks.set(i,cm.markText(pt(r.open),pt(r.close),{collapsed:true,replacedWith:btn,clearOnEnter:false}))
 }
 drawSoon()
}
function copy(formatted=false){
 if(!valid(selected)||dirty||pending)return notice('Selecione um elemento XML completo primeiro.')
 const text=piece(formatted)
 say('copy',{text});notice('Bloco copiado. O trecho pode depender dos namespaces do grupo pai.')
}
function piece(formatted){
 const n=formatted?m.projection.ranges[selected]:node(selected)
 return (formatted?m.projection.text:raw).slice(n.start,n.end)
}
wrapper.addEventListener('copy',e=>{
 if(!valid(selected)||cm.listSelections().length!==1||dirty||pending)return
 e.preventDefault();e.stopImmediatePropagation()
 e.clipboardData.setData('text/plain',piece(false))
},true)
function expandSelection(){
 if(locked||editing||dirty||!m||cm.listSelections().length!==1)return
 const a=idx(cm.getCursor('from')),b=idx(cm.getCursor('to'))
 const i=find(a),n=node(i),r=view[i]
 if(!n||!valid(i))return
 if(a!==b&&((a===r.start&&b===r.open)||(a===r.close&&b===r.end)||
   ([r.start+1,r.close+2].includes(a)&&b===a+n.name.length)))select(i,false)
}
wrapper.addEventListener('pointerdown',e=>{pointer=e.button===0&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey?{x:e.clientX,y:e.clientY}:null})
wrapper.addEventListener('pointerup',e=>{
 const p=pointer;pointer=null
 if(!p||editing||!m||dirty||e.target.closest('.CodeMirror-gutters,button'))return
 if(Math.abs(e.clientX-p.x)+Math.abs(e.clientY-p.y)>4){setTimeout(expandSelection);return}
 const q=cm.coordsChar({left:e.clientX,top:e.clientY},'window'),a=idx(q),i=find(a),r=view[i],n=node(i)
 if(!r||q.outside)return
 const attr=attributeAt(i,a)
 const source=m
 if(attr)return setTimeout(()=>{if(m===source)inspectAttribute(i,attr.name)},0)
 const tag=(a>=r.start&&a<r.start+1+n.name.length)||(a>=r.close&&a<r.end&&!n.self)
 const scalar=!n.children.length&&!n.self&&valid(i)&&!!m.guide.index[i]
 if(tag||scalar&&a>=r.open&&a<r.close)setTimeout(()=>{
  if(m!==source||editing||pending||dirty)return
  select(i,true)
  if(scalar)fieldTip.open(i)
 },0)
})
wrapper.addEventListener('keyup',e=>{if(e.key==='Shift'||e.shiftKey)expandSelection()})
function offAttr(n,a){return normalize(raw.slice(n.start,a.start)).length}
wrapper.addEventListener('mousemove',e=>{
 if(!m||dirty||fieldTip.isOpen())return
 const off=idx(cm.coordsChar({left:e.clientX,top:e.clientY},'window')),id=find(off)
 const attr=attributeAt(id,off)
 const token=m.version+'|'+id+'|'+(attr?.name||'')
 if(wrapper.dataset.hover===token)return
 wrapper.dataset.hover=token
 const info=explainField(m,id,attr?.name)
 wrapper.title=info?[info.title,info.decoded||info.purpose,info.why].filter(Boolean).join('\n').slice(0,450):helpText(id)
})
wrapper.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&selected>=0){e.preventDefault();act('esc')}
},true)
cm.on('cursorActivity',()=>{
 if(locked||!m||dirty||pending)return
 const i=find(idx(cm.getCursor('from')))
 selected=-1;highlight();inspect(i,true,attributeAt(i,idx(cm.getCursor('from')))?.name);drawSoon()
})
let frame=0
function drawSoon(){fieldTip.schedule();if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})}
let previousFolds=[]
function draw(){
 const layer=$('lines')
 layer.replaceChildren()
 if(!m||dirty||pending||$('pane').hidden)return
 const area=layer.getBoundingClientRect(),vp=cm.getViewport(),a=idx({line:vp.from,ch:0}),b=idx({line:vp.to,ch:0})+1
 const width=cm.defaultCharWidth(),height=cm.defaultTextHeight()
 const groups=new Set(),tips=[]
 const hintGroup=node(focus)?.children.length?focus:node(focus)?.parent
 let k=find(a);while(k>=0){groups.add(k);k=node(k).parent}
 let left=0,right=view.length
 while(left<right){const m=(left+right)>>>1;if(view[m].start<a)left=m+1;else right=m}
 for(let j=left;j<view.length&&view[j].start<b&&groups.size<1400;j++)groups.add(j)
 const folds=[]
 for(const id of groups){
  const n=node(id),r=view[id]
  if(!valid(id)||[...foldMarks.keys()].some(k=>k!==id&&contains(k,id)))continue
  const st=pt(r.start),end=pt(r.close)
  if(st.line!==end.line){
   if(st.line>=vp.from&&st.line<vp.to)folds.push([st.line,id])
   if(!m.options.guides||foldMarks.has(id))continue
   const first=cm.charCoords(st,'window'),last=cm.charCoords(end,'window')
   const x=first.left-area.left-Math.max(7,Math.min(width*m.options.tab/1.4,width*1.85)),y=first.top-area.top+height/2
   if(x<wrapper.querySelector('.CodeMirror-gutters').offsetWidth||last.top<=first.top)continue
   const active=focus===id||(!node(focus)?.children.length&&node(focus)?.parent===id)
   const g=button('',()=>select(id,false),'guide d'+(n.level%4)+(active?' active':''),'Selecionar '+n.name)
   g.style.width=Math.min(13,Math.max(7,Math.floor(width*m.options.tab)))+'px';g.dataset.id=id;g.setAttribute('aria-label','Selecionar bloco '+n.name)
   Object.assign(g.style,{left:(x-parseInt(g.style.width)/2)+'px',top:y+'px',height:(last.top-first.top)+'px'})
   layer.append(g)
  }else if(m.options.hints&&m.hints[id]&&n.parent===hintGroup&&st.line===pt(r.end).line&&cm.getLine(st.line).length===pt(r.end).ch){
    const loc=cm.cursorCoords(pt(r.end),'window')
    const label=n.local==='perRef'?'Referência':m.hints[id]
    tips.push({x:loc.left-area.left,top:loc.top-area.top,label,field:n.local})
  }
 }
 if(tips.length){
  const x=Math.max(area.width*.756,Math.max(...tips.map(t=>t.x))+width*1.12)
  const available=area.width-x-12
  const compact=available<101
  const size=Math.min(17,height*.71,available/(compact?4.3:9.1))
  if(size>=10.2)for(const t of tips){
   const short={dtPgto:'Data',perRef:'Ref.',ideDmDev:'Dem.',vrLiq:'Líquido',tpPgto:t.label.replace('Origem · ','')}
   const tip=el('span',compact&&short[t.field]?short[t.field]:t.label,'hint')
   Object.assign(tip.style,{left:x+'px',top:t.top+'px',lineHeight:height+'px',fontSize:size+'px'})
   layer.append(tip)
  }
 }
 const f=folds.map(([line,id])=>line+'-'+id+'-'+foldMarks.has(id)).join(',')
 if(f!==draw.last){draw.last=f;cm.operation(()=>{
   for(const line of previousFolds)cm.setGutterMarker(line,'fold',null)
   for(const [line,id] of folds)cm.setGutterMarker(line,'fold',control('Recolher ou expandir',()=>toggleFold(id),foldMarks.has(id)?'next':'down','foldBtn'))
   previousFolds=folds.map(a=>a[0])
 })}
}
cm.on('scroll',drawSoon)
cm.on('viewportChange',(_,from,to)=>{
 if(!m||locked)return
 if(selected>=0&&(from!==lastViewport?.from||to!==lastViewport?.to))highlight()
 drawSoon()
})
function resizePane(){
 const w=$('pane').clientWidth
 if(!w)return
 const size=Math.max(12.5,Math.min(w*.0253,21))
 $('middle').style.setProperty('--code-size',size+'px')
 $('middle').style.setProperty('--flow-size',Math.min(18,Math.max(11,w/42))+'px')
 cm.refresh();drawSoon()
}
new ResizeObserver(resizePane).observe($('pane'))
resizePane()
function saveFile(){
 if(pending||dirty){saveQueued=true;notice('Aguardando a edição pendente.');return}
 saveQueued=false;say('save')
}
function undo(cmd){if(!dirty&&!pending)say(cmd);else notice('Aguarde o fim da edição.')}
function showMenu(show){
 $('menu').hidden=!show
 $('more').setAttribute('aria-expanded',String(show))
}
function act(action){
 showMenu(false)
 if(!m)return
 const n=node(activeNode())
 if(action==='parent'&&n?.parent>=0){historyIds.push(n.id);select(n.parent)}
 else if(action==='down'){const previous=historyIds.pop();select(node(previous)?.parent===focus?previous:n?.children[0])}
 else if(action==='select')select(activeNode())
 else if(action==='fold')toggleFold(focus)
 else if(action==='copy'||action==='prettyCopy')copy(action==='prettyCopy')
 else if(action==='esc'){if(fieldTip.isOpen()){fieldTip.close(true);return}locked=true;cm.setCursor(cm.getCursor('to'));locked=false;selected=-1;inspect(focus);highlight()}
 else if(action==='summary')switchTab(pane==='code'?'summary':'code')
 else if(action==='flow')dock('graph')
 else if(action==='pretty')$('pretty').click()
 else if(action==='origin')origin(pay(activeNode())?.id)
 else if(['book','schema','format','back','native','check','docs','save','workcopy'].includes(action))say(action)
}
function setMode(edit,formatted){
 if(dirty||pending)return notice('Aguarde a sincronização.')
 if(edit&&m.signed){notice('XML assinado. Edite em uma cópia de trabalho.');say('workcopy');return}
 fieldTip.close(false,false)
 editing=edit;pretty=formatted;selected=-1;foldMarks.forEach(m=>m.clear());foldMarks.clear()
 switchTab('code');refreshDisplay()
 if(valid(focus)){locked=true;cm.setCursor(pt(view[focus].start));locked=false;reveal(focus)}
 inspect(focus);cm.focus()
}
$('edit').onclick=()=>setMode(!editing,editing)
$('pretty').onclick=()=>{showMenu(false);setMode(false,!pretty)}
$('check').onclick=()=>{dock('errors');act('check')}
$('more').onclick=()=>showMenu($('menu').hidden)
document.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>act(b.dataset.act))
document.addEventListener('keydown',e=>{if(e.key==='Escape')showMenu(false)})
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#menu,#more'))showMenu(false)})
function flush(){
 if(pending||!dirty||!editing)return
 const next=cm.getValue(raw.includes('\r\n')?'\r\n':'\n')
 if(next===raw){dirty=false;return}
 let a=0,b=raw.length,c=next.length
 while(a<b&&a<c&&raw[a]===next[a])a++
 if(a&&(/[\uD800-\uDBFF]/.test(raw[a-1])||raw[a-1]==='\r'))a--
 while(b>a&&c>a&&raw[b-1]===next[c-1]){b--;c--}
 if(b<raw.length&&(/[\uDC00-\uDFFF]/.test(raw[b])||raw[b]==='\n'&&raw[b-1]==='\r')){b++;c++}
 pending=true;dirty=false;draft=next
 say('edit',{a,b,text:next.slice(a,c)})
}
cm.on('change',()=>{
 if(!editing||locked)return
 selected=-1;dirty=true;highlight();$('lines').replaceChildren();flush()
})
function receive(data){
 if(data.type==='copyResult'){fieldTip.copyResult(data);return}
 if(data.type==='action'){act(data.action);return}
 if(data.type==='notice'){notice(data.text);return}
 if(data.type==='jump'){if(data.version===m?.version)select(data.id,true,false);return}
 if(data.type==='results'&&data.version===m?.version){m.xsd=data.xsd;m.issues=data.issues;diagnose();if(pane==='summary')report(true);return}
 if(data.type!=='load')return
 if(m&&data.version<m.version)return
 fieldTip.close(false,false)
 const first=!m
 if((pending&&draft!==data.text)||(!pending&&dirty&&data.text!==raw)){
   const tmp=cm.getValue();if(tmp!==normalize(data.text)){saveQueued=false;say('conflict',{text:tmp});notice('Edição concorrente. Alterações locais abertas numa cópia.')}
   dirty=false
 }
 if(pending&&data.text===draft&&dirty){pending=false;raw=data.text;m=data;flush();if(pending)return}
 pending=false;dirty=false;m=data;raw=m.text;summaryState=null
 if(saveQueued)saveFile()
 if(first){editing=!m.options.inspect&&!m.signed;pretty=!editing&&pretty;openGroups=new Set(m.nodes.filter(n=>n.level<2).map(n=>n.id))}
 if(m.signed)editing=false
 const resume=first?saved.selected:selected
 selected=-1;focus=(first?saved.focus:focus)??-1
 refreshDisplay()
 const id=valid(focus)?focus:m.events[0]?.id??(m.nodes.length?0:-1)
 inspect(id,false)
 if(valid(resume)&&!editing){
  if(pane==='code')select(resume,false,false)
  else{
   locked=true;cm.setSelection(pt(view[resume].start),pt(view[resume].end),{scroll:false});locked=false
   selected=resume;inspect(resume,false)
  }
 }
 // Na primeira inspeção, revele o contexto do pagamento. Nunca altere o arquivo.
 if(first&&!editing&&pretty&&saved.focus==null&&m.events.length===1&&!m.issues.length){
  const payment=ev?.payments[0]
  if(payment&&valid(payment.id)){
   select(payment.id,false,true)
   const firstLine=pt(view[payment.id].start).line
   cm.scrollTo(0,cm.heightAtLine(Math.max(0,firstLine-2),'local')-2)
   drawSoon();remember()
  }
 }else if(first&&saved.top!=null)cm.scrollTo(null,saved.top)
 if(first&&m.issues.length)dock('errors')
}
window.addEventListener('message',e=>receive(e.data))

function helpText(id){return m?.help[id]?.[1]||m?.help[id]?.[0]||''}
let lastDock,lastScroll
function switchTab(t){
 if(!m||pane===t)return
 if(t==='summary'&&(dirty||pending)){notice('Aguarde o fim da edição para conferir o resumo.');return}
 if(t!=='code'){
  fieldTip.close();showMenu(false)
  lastDock=$('bottom').hidden?'':$('graph').hidden?'errors':'graph'
  dock('');summaryState=null
 }
 document.body.classList.toggle('summary-mode',t==='summary')
 if(pane==='code'&&t==='summary')lastScroll=cm.getScrollInfo()
 const returning=pane==='summary'&&t==='code'
 pane=t;$('pane').hidden=t!=='code';$('report').hidden=t==='code'
 for(const id of ['summary','code'])$(id).setAttribute('aria-pressed',String(id===t))
 if(t==='summary')report()
 else {
  ev=currentEvent(focus);dock(lastDock);diagnose();guide();related();flow();tree()
  $('report').replaceChildren()
  if(focus>=0)say('focus',{id:focus,selected:focus===selected})
  resizePane();if(returning&&lastScroll)cm.scrollTo(lastScroll.left,lastScroll.top);highlight();drawSoon()}
}
function toggle(which){
 document.body.classList.toggle(which)
 if(innerWidth<720)document.body.classList.remove(which==='navToggle'?'sideToggle':'navToggle')
}
document.addEventListener('pointerdown',e=>{
 if(innerWidth<900&&!e.target.closest('#left,#nav'))document.body.classList.remove('navToggle')
 if(innerWidth<720&&!e.target.closest('#side,#help'))document.body.classList.remove('sideToggle')
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(innerWidth<900)document.body.classList.remove('navToggle')
  if(innerWidth<720)document.body.classList.remove('sideToggle')
 }
})
$('nav').onclick=()=>toggle('navToggle')
$('help').onclick=()=>toggle('sideToggle')
$('code').onclick=()=>switchTab('code');$('summary').onclick=()=>switchTab('summary')
$('search').oninput=()=>tree()
const foldedSections=new Set()
function activeNode(){return pane==='summary'?summaryState?.active??ev?.id??-1:focus}
function tree(){
 const box=$('structure'),oldTop=box.scrollTop
 box.replaceChildren()
 const filter=$('search').value.toLowerCase().trim()
 let count=0
 function row(n){
  if(count>900)return
  if(!filter||n.name.toLowerCase().includes(filter)){
   count++
   const li=el('div',null,'entry'+(activeNode()===n.id?' chosen':''))
   const depth=Math.min(5,n.level)
   li.style.paddingLeft=(depth*1.23)+'rem'
   if(depth)li.append(el('span','','limb'))
   if(n.children.length){
    const t=control('Alternar '+n.name,()=>{openGroups.has(n.id)?openGroups.delete(n.id):openGroups.add(n.id);tree()},openGroups.has(n.id)?'down':'next','twisty')
    t.setAttribute('aria-expanded',String(openGroups.has(n.id)));li.append(t)
   }else li.append(el('span','','twisty'))
   const p=ev?.payments.find(v=>v.id===n.id)
   const label=p&&pane==='summary'?'infoPgto ['+p.seq+']':p?'Pagamento '+p.seq+' · Demonstrativo '+(p.dm||'—'):n.name
   const b=button('',()=>select(n.id),'branch',n.name+' · '+helpText(n.id))
   b.append(icon('xml'),el('span',label))
   if(p){li.classList.add('xml-payment');b.title=label}
   if(activeNode()===n.id)b.setAttribute('aria-current','true')
   li.append(b);box.append(li)
  }
  if(!filter&&openGroups.has(n.id))for(const k of n.children)row(node(k))
 }
 if(filter)for(const n of m.nodes)row(n)
 else if(node(0))row(node(0))
 if(count>900)box.append(el('p','Refine a busca para ver outros elementos.'))
 if(!count&&filter)box.append(el('p','Nenhum elemento encontrado.'))
 box.scrollTop=oldTop
 const choice=box.querySelector('.chosen')
 if(choice&&document.activeElement!==$('search')){
  const rect=choice.getBoundingClientRect(),bounds=box.getBoundingClientRect()
  if(rect.bottom>bounds.bottom)box.scrollTop+=rect.bottom-bounds.bottom
  else if(rect.top<bounds.top)box.scrollTop+=rect.top-bounds.top
 }
}
function origin(id){
 if(id==null){notice('Escolha um pagamento para localizar a origem.');return}
 say('origin',{id})
}
const descriptions={
 'Antes do pagamento':'Eventos que antecedem o pagamento.',
 'Evento atual':'Evento que está sendo analisado.',
 'Fechamento':'Consolidação do período.',
 'Outras origens possíveis':'Outras fontes do demonstrativo.',
 'S-1000':'Identificação do empregador.',
 'S-1200':'Remuneração dos trabalhadores.',
 'S-1202':'Remuneração de servidores do RPPS.',
 'S-1207':'Benefícios de entes públicos.',
 'S-1210':'Rendimentos pagos ao beneficiário.',
 'S-1299':'Fechamento dos eventos periódicos.',
 'S-2299':'Verbas de desligamento.',
 'S-2399':'Término de trabalhador sem vínculo.',
 'S-5002':'IRRF por trabalhador.',
 'S-5012':'IRRF consolidado do período.'
}
function labelIcon(container,kind,title,sub,code){
 const label=el('span',null,'label')
 const head=el('span',null,'rowTitle')
 if(code)head.append(el('b',code))
 head.append(title);label.append(head)
 if(sub)label.append(el('small',sub))
 container.append(icon(kind),label)
}
function related(){
 const box=$('related'),scroll=box.scrollTop;box.replaceChildren()
 if(!ev){for(const e of m.events)box.append(button(e.code+' · '+e.title,()=>select(e.id),'link'))
 if(!m.events.length)box.append(el('p','Sem evento reconhecido.'));return}
 const activePayment=pay(activeNode())
 for(const [group,rels] of Object.entries(ev.groups)){
  if(!rels.length||(pane==='summary'&&ev.payments.length&&group.startsWith('Outras')))continue
  const other=group.startsWith('Outras'),key=ev.code+group
  const d=el('details',null,'category')
  d.open=other?foldedSections.has(key):!foldedSections.has(key)
  const h=el('summary')
  h.append(icon('next'))
  const symbol=group==='Evento atual'?'calendar':group==='Fechamento'?'flag':'layers'
  labelIcon(h,symbol,other?'Outras origens':group,descriptions[group])
  h.title=group;d.append(h)
  d.ontoggle=()=>{if(other===d.open)foldedSections.add(key);else foldedSections.delete(key)}
  const branch=el('div',null,'limbs')
  for(const [code,text] of rels){
   const isReturn=code.startsWith('S-5')&&code!==ev.code,isCurrent=code===ev.code
   const list=other?[]:pageOf(ev.payments).filter(p=>p.source===code)
   const wrap=el('div',null,'eventline'+(isReturn?' reply':''))
   const b=button('',()=>go(code),'rel'+(isCurrent?' current':''),
     (isCurrent?'Evento aberto':isReturn?'Retorno previsto':'Evento relacionado')+' · '+text)
   const name=isReturn?'back':code==='S-1299'?'lock':isCurrent?'calendar':'file'
   labelIcon(b,name,text,descriptions[code],code)
   if(isCurrent)b.setAttribute('aria-current','true')
   if(list.length){
    const sub=el('div',null,'children'),id=key+code
    sub.hidden=foldedSections.has(id)
    const t=control('Demonstrativos de '+code,()=>{
      sub.hidden=!sub.hidden
      if(sub.hidden)foldedSections.add(id);else foldedSections.delete(id)
      t.replaceChildren(icon(sub.hidden?'next':'down'));t.setAttribute('aria-expanded',String(!sub.hidden))
    },sub.hidden?'next':'down','twisty')
    t.setAttribute('aria-expanded',String(!sub.hidden))
    wrap.append(t,b);branch.append(wrap)
    for(const p of list){
     const child=button('',()=>pane==='summary'?chooseSummary(p.id,true):select(p.id),'payment'+(activePayment?.id===p.id?' chosen':''),'Pagamento '+p.seq+(pane==='summary'&&hiddenMoney?'':' · '+p.amount))
     labelIcon(child,'file','Demonstrativo '+(p.dm||'—'),'Relação de rubricas e valores.')
     if(activePayment?.id===p.id)child.setAttribute('aria-current','true')
     sub.append(child)
    }
    branch.append(sub)
   }else{wrap.append(b);branch.append(wrap)}
  }
  d.append(branch);box.append(d)
 }
 box.scrollTop=scroll
}

function go(code){
 if(code===ev.code)return select(ev.id)
 const list=ev.payments.filter(x=>x.source===code)
 if(list.length===1||pay(activeNode())?.source===code)return origin((pay(activeNode())?.source===code?pay(activeNode()):list[0]).id)
 if(list.length>1){switchTab('summary');notice('Selecione a origem na linha do pagamento.');return}
 say('related',{id:ev.id,code})
}
function flow(){
 const box=$('graph');box.replaceChildren()
 if(!ev){box.append(el('p','Selecione um evento reconhecido.'));return}
 const top=el('div',null,'stages')
 const active=pay(activeNode())
 let split=false
 function card(code,name,returned=false){
  const current=code===ev.code
  const kind=current?'Evento aberto':returned?'Retorno previsto do eSocial':code==='S-1299'?'Etapa posterior do período':code===active?.source?'Origem do pagamento selecionado':'Etapa prevista'
  const title=kind+' · '+(descriptions[code]||name)
  const b=button('',()=>go(code),'event'+(current?' current':returned?' returned':''),title)
  b.setAttribute('aria-label',code+' '+name+'. '+title)
  if(current)b.setAttribute('aria-current','step')
  b.append(el('b',code),el('small',name))
  if(active?.source===code)b.classList.add('origin')
  return b
 }
 for(const group of ev.steps){
  if(!group.length)continue
  if(top.childElementCount)top.append(icon('arrow'))
  const col=el('div',null,'stack')
  for(const [code,name,ret] of group){
   col.append(card(code,name,code.startsWith('S-5')))
   if(ret){split=true;col.append(icon('return'),card(ret[0],ret[1],true))}
  }
  top.append(col)
 }
 const legend=el('div',null,'legend')
 legend.append(el('span','Envio'))
 if(top.querySelector('.returned')||ev.code.startsWith('S-5'))legend.append(el('span','Retorno'))
 box.className=split?'splitFlow':''
 top.setAttribute('aria-label','Relações previstas no leiaute. Consulte os arquivos para conferir o envio.')
 box.append(top,legend)
}
function moneyRow(p,selected){
 const b=button('',()=>select(p.id),'amount'+(selected?' chosen':''),'Pagamento '+p.seq+' de '+ev.payments.length+' · '+p.date+' · '+p.amount)
 b.setAttribute('aria-pressed',String(selected))
 b.append(el('span','Demonstrativo '+(p.dm||'—')),el('strong',p.amount));return b
}

function pageOf(payments){
 if(payments.length<=50)return payments
 const p=pay(activeNode()),start=Math.max(0,(p?.seq||1)-5)
 return payments.slice(start,start+10)
}
function attributeAt(id,offset){
 const n=node(id)
 if(!n||offset>=view[id].open)return
 return n.attrs.find(a=>{
  const start=view[id].start+offAttr(n,a)
  return offset>=start&&offset<start+normalize(raw.slice(a.start,a.end)).length
 })
}
function inspectAttribute(id,attr,keyboard=false){
 const n=node(id),a=n?.attrs.find(x=>x.name===attr)
 if(!a||editing||pending||dirty||!valid(id))return
 if(pane==='summary')switchTab('code')
 if(innerWidth<900)document.body.classList.remove('navToggle')
 for(const [k,marker] of foldMarks)if(k!==id&&contains(k,id)){marker.clear();foldMarks.delete(k)}
 const from=view[id].start+offAttr(n,a),to=from+normalize(raw.slice(a.start,a.end)).length
 locked=true;cm.focus();cm.setSelection(pt(from),pt(to),{scroll:false});cm.scrollIntoView(pt(from),12);locked=false
 selected=-1;inspect(id,true,attr);highlight()
 fieldTip.open(id,attr,keyboard);drawSoon()
}
function detailsBox(label,cls=''){
 const d=el('details',null,'bookDetails '+cls),s=el('summary',label)
 s.prepend(icon('next'));d.append(s);return d
}
function attributeLinks(n,box){
 if(!n.attrs.some(a=>a.name!==activeAttr))return
 const wrap=el('div',null,'fieldLinks')
 for(const a of n.attrs){
  if(a.name===activeAttr)continue
  const b=button('@'+a.name,()=>inspectAttribute(n.id,a.name),'chip')
  b.disabled=editing;b.title=editing?'Volte a inspecionar para selecionar um atributo':'Explicar '+a.name
  wrap.append(b)
 }
 box.append(wrap)
}
function fieldGuide(info,box,n,p){
 const f=info.field
 const crumb=button('',()=>select(activeAttr?n.id:p?.id===n.id?ev.id:p?.id??ev?.id??node(n.parent)?.id??n.id),'bookBack')
 crumb.append(icon('back'),el('span',activeAttr?'Voltar a '+n.name:p?'Pagamento '+p.seq+' de '+ev.payments.length:ev?ev.code+' · '+ev.title:'Voltar ao grupo'))
 const mark=el('div',null,'term');mark.append(icon('book'),el('code',activeAttr?info.tag:'<'+info.tag+'>'))
 box.append(crumb,mark,el('h1',info.title),el('p',info.purpose,'fieldPurpose'))
 if(!info.group&&!info.unsupported){
  const value=el('div',null,'fieldValue')
  value.append(el('small','Valor no XML'),el('code',info.val||'Vazio'))
  if(info.decoded)value.append(el('b',info.decoded))
  box.append(value)
 }
 if(info.why){
  const reason=el('section',null,'reason')
  reason.append(el('h3',info.group?'Neste grupo':'Por que este valor?'),el('p',info.why))
  if(info.limit)reason.append(el('p',info.limit,'caution'))
  box.append(reason)
 }
 if(info.checks.length){
  const list=el('ul',null,'checks')
  for(const line of info.checks)list.append(el('li',line))
  box.append(list)
 }
 if(p?.source)box.append(link('Ver evento de origem',()=>origin(p.id)))
 if(info.evidence.length){
  const links=el('div',null,'fieldLinks')
  box.append(el('h4',info.group?'Navegar pelo grupo':'Campos relacionados'),links)
  for(const e of info.evidence)links.append(button(e.label,()=>select(e.id),'chip'))
 }
 attributeLinks(n,box)
 if(f?.options&&Object.keys(f.options).length){
  const opts=Object.entries(f.options).sort(([a],[b])=>a.localeCompare(b,'pt-BR',{numeric:true}))
  const list=detailsBox((f.codes?.length?'Códigos do campo':'Códigos de referência')+' · '+opts.length,'codeList')
  for(const [code,title] of opts){
   const row=el('div',null,info.raw===code?'hit':'')
   row.append(el('code',code),el('span',title||'Sem tradução local'));list.append(row)
  }
  if(!f.codes?.length)list.append(el('p','Seleção de códigos para consulta. Verifique as condições do campo na revisão aplicável.','muted'))
  box.append(list)
 }
 const specs=detailsBox('Formato e preenchimento','formatDetails')
 specs.append(el('p',info.path,'fullPath'))
 for(const [k,v] of info.parts){
  const line=el('div',null,'spec')
  line.append(el('span',k),el('b',v));specs.append(line)
 }
 if(f?.refs?.length)specs.append(el('p',f.refs.join(' · '),'citation'))
 if(!info.unsupported)box.append(specs)
 if(f?.text||f?.extra?.length){
  const rules=detailsBox('Descrição e validação da fonte','sourceDetails')
  if(f.text)rules.append(el('p',f.text,'sourceText'))
  if(f.extra)rules.append(el('p',m.packageLabel,'citation'),el('p',f.extra.join('\n'),'sourceText'))
  box.append(rules)
 }
 const rules=Object.entries(f?.ruleNotes||{})
 const parentRules=Object.entries(m.guide.fields[m.guide.index[ev?.id]]?.ruleNotes||{})
 if(rules.length||parentRules.length){
  const d=detailsBox('Regras do leiaute','ruleDetails')
  d.append(el('p','Orientações para conferência. A presença de uma regra aqui não indica falha nem validação automática.','muted'))
  for(const [name,rs] of [['Campo',rules],['Evento',ev?.id===focus&&!activeAttr?[]:parentRules]]){
   if(!rs.length)continue
   d.append(el('h4',name))
   for(const [key,text] of rs)d.append(el('code',key),el('p',text||'Texto detalhado disponível com o anexo de regras.','sourceText'))
  }
  box.append(d)
 }
 if(ev)box.append(el('p',ev.code+' · '+ev.version+' · '+(info.source||'Caminho sem referência'),'citation'))
 if(!host.demo)box.append(button('Atualizar documentação',()=>act('book'),'bookAction'))
 box.append(link('Documentação oficial',()=>act('docs'),'external'))
}


function guide(){
 if(pane==='summary')return
 const box=$('guide'),scroll=$('side').scrollTop
 const n=node(focus),p=pay(focus)
 const info=explainField(m,focus,activeAttr)
 const overview=fieldTip.isOverview()&&!!ev
 const expanded=!overview&&!!(n&&info&&(activeAttr||fullGroup||(!n.children.length&&!n.self)||n.self))
 $('side').classList.toggle('readingField',expanded)
 const token=String(focus)+'|'+(activeAttr||'')+'|'+expanded
 const same=box.dataset.entry===token
 box.dataset.entry=token
 const keep=same&&box.querySelector('details[open]')
 box.replaceChildren()
 if(expanded){
  fieldGuide(info,box,n,p)
  $('side').scrollTop=same?scroll:0
  return
 }
 if(ev){
  const kind=ev.type==='Periódico'||ev.type==='Não periódico'?'Evento '+ev.type.toLowerCase():ev.type
  const cap=el('div',null,'kicker')
  cap.append(el('b',ev.code),el('span',kind))
  box.append(cap,el('h1',ev.title.replace(/ do Trabalho$/, ' do\u00a0Trabalho')))
  const period=el('div',null,'period')
  if(ev.month)period.append(icon('calendar'),el('span',ev.month))
  if(ev.env)period.append(el('small',ev.env))
  if(period.childElementCount)box.append(period)
  if(ev.code==='S-1210'&&ev.version==='S-1.3'){
   const total=el('div',null,'totals')
   total.append(el('span',ev.missing?'Subtotal parcial · '+ev.missing+' sem valor utilizável':'Total líquido'),el('strong',ev.total,'total'))
   total.setAttribute('aria-label','Total do evento · '+ev.total)
   box.append(total)
   if(ev.payments.length>50)box.append(button('Ver os '+ev.payments.length+' pagamentos',()=>switchTab('summary'),'link'))
   const amounts=el('div',null,'amounts')
   for(const data of pageOf(ev.payments))amounts.append(moneyRow(data,p===data))
   box.append(amounts)
   const current=amounts.querySelector('.chosen')
   if(current&&amounts.scrollHeight>amounts.clientHeight){
    const delta=current.getBoundingClientRect().top-amounts.getBoundingClientRect().top
    amounts.scrollTop=Math.max(0,delta-(amounts.clientHeight-current.offsetHeight)/2)
   }
  }
 }else box.append(el('h1',m.events.length?'Escolha um evento':'Estrutura XML'))
 if(overview){
  const ctx=el('section',null,'context aboutEvent')
  const title=el('h3','Sobre o evento')
  title.prepend(icon('book'))
  ctx.append(title,el('p',ev.code==='S-1210'?'Informa os pagamentos feitos ao beneficiário no período.':helpText(ev.id)||ev.title))
  box.append(ctx)
  const docs=link('Leiaute oficial  ·  '+ev.version,()=>act('docs'),'external')
  docs.prepend(icon('book'));docs.classList.add('docs');box.append(docs)
  $('side').scrollTop=0
  return
 }
 if(n){
  const ctx=el('section',null,'context')
  const head=el('div',null,'term')
  head.append(icon('book'),el('code','<'+n.name+'>'))
  let text=info?.purpose||helpText(focus)||'Descrição indisponível para esta versão.'
  if(p?.source&&n.local==='tpPgto')text='O código '+p.tp+' indica que o demonstrativo deste pagamento vem do '+p.source+'.'
  if(p?.dm&&n.local==='ideDmDev')text='Identifica o demonstrativo '+p.dm+' que originou este pagamento'+(p.source?' no '+p.source:'')+'.'
  if(p?.ref&&n.local==='perRef')text='O demonstrativo corresponde a '+p.ref+'. Essa referência pode ser anterior ao mês do pagamento.'
  if(p&&p.id===focus){
    const ordinal=['','primeiro','segundo','terceiro','quarto','quinto'][p.seq]
    text=ordinal?'Este bloco reúne os dados do '+ordinal+' pagamento.':'Este bloco reúne os dados do pagamento '+p.seq+'.'
  }
  ctx.append(head,el('h3','O que significa?'),el('p',text))
  if(p){
   const ref=el('span','Pagamento '+p.seq+' de '+ev.payments.length,'sequence')
   ref.title='Valor selecionado · '+p.amount
   head.append(ref)
   if(p.source)ctx.append(link('Ver evento de origem',()=>origin(p.id)))
  }
  box.append(ctx)
  if(!info?.unsupported){
   const b=button('Ficha do grupo',()=>{fullGroup=true;guide()},'openFacts')
   b.prepend(icon('list'));box.append(b)
  }
  attributeLinks(n,box)
 }
 if(ev){
  const docs=link('Leiaute oficial  ·  '+ev.version,()=>act('docs'),'external')
  docs.prepend(icon('book'));docs.classList.add('docs');box.append(docs)
 }
 if(n){
  const det=el('details',null,'technical')
  const title=el('summary','Detalhes técnicos');title.prepend(icon('next'));det.append(title)
  if(keep)det.open=true
  if(m.help[focus])det.append(el('b',m.help[focus][0]))
  if(p){
   det.append(el('p','Valor selecionado · '+p.amount+'\nReferência · '+p.ref+'\nOrigem prevista · '+(p.source||'Indefinida'),'lines'))
   if(p.id===focus)det.append(el('p',helpText(focus)))
  }
  const path=[];for(let i=n.id;i>=0;i=node(i).parent)path.unshift(node(i).name)
  det.append(el('p',path.join(' / '),'muted'))
  if(n.value)det.append(el('p','Valor · '+(m.options.mask&&/cpf|nrInsc|cnpj|nome|telefone|email/i.test(n.name)?'••••••':(info?.val||'').slice(0,200))))
  for(const a of n.attrs)det.append(el('p',a.name+' · '+(m.attrs[a.name]||'Atributo XML')+'\n'+(m.options.mask&&!a.name.startsWith('xmlns')?'••••••':a.value),'lines'))
  if(m.help[focus]?.[2])det.append(el('p',m.help[focus][2],'lines'))
  det.append(el('p',m.guide.revision+' · '+m.packageLabel,'muted'));box.append(det)
 }
 if(m.signed)box.append(button('Criar cópia de trabalho',()=>say('workcopy'),'link'))
 $('side').scrollTop=same?scroll:0
}

function dock(what){
 $('bottom').hidden=!what
 $('errors').hidden=what!=='errors';$('graph').hidden=what!=='graph'
 $('graphTab').setAttribute('aria-pressed',String(what==='graph'));$('errorsTab').setAttribute('aria-pressed',String(what==='errors'))
 $('collapse').replaceChildren(icon(what?'down':'up'));$('collapse').setAttribute('aria-expanded',String(!!what));drawSoon()
}
$('collapse').onclick=()=>dock($('bottom').hidden?'graph':'')
$('graphTab').onclick=()=>dock('graph');$('errorsTab').onclick=()=>dock('errors')
function nearest(offset){let i=m.nodes.length-1;while(i>=0&&m.nodes[i].start>offset)i--;return i}
function diagnose(){
 $('foxState').textContent=m.issues.length?'Atenção':m.xsd==='Válido'?'XSD válido':editing?'Edição':'Leitura'
 $('foxState').hidden=!m.issues.length&&m.xsd!=='Válido'&&!editing
 $('valid').textContent=(m.signed?'Assinatura presente · ':'')+'XSD · '+(m.xsd||'Não verificado')
 $('errorsTab').textContent=m.issues.length?'Problemas ('+m.issues.length+')':'Problemas'
 const box=$('errors');box.replaceChildren(el('p',m.packageLabel+' · '+$('valid').textContent))
 for(const issue of m.issues)box.append(button(issue.kind+' · '+(pane==='summary'&&hiddenMoney?'Abra o XML para conferir.':issue.message),()=>{const id=nearest(issue.at);if(valid(id))select(id);else setMode(false,false);if(!valid(id))cm.setCursor(pt(off(issue.at)))},'issue'))
 if(!m.issues.length)box.append(el('p','Nenhum problema local identificado. O aceite depende do eSocial.'))
}
dock('graph');say('ready')
