/* global host, m, $, pane, ev, el, icon, control, button, link, inspect, pay, select, act, origin, remember, focus, contains, hiddenMoney, reportModel, reportExport */
'use strict'
let summaryState=null
const summaryPageSize=50
function summaryElement(tag,id,cls,text){
 const b=el(tag,text,cls);b.id=id;return b
}
function summaryIcon(kind,text,cls){
 const b=el('span',null,cls);b.append(icon(kind),el('span',text));return b
}
function summaryCombo(label,pairs,current,change){
 const b=el('select');b.setAttribute('aria-label',label)
 for(const [k,v] of pairs){const o=el('option',v);o.value=k;b.append(o)}
 b.value=current;b.onchange=()=>change(b.value);return b
}
function report(keep=false){
 const box=$('report'),side=$('side')
 const scroll=box.scrollTop
 box.replaceChildren();$('guide').replaceChildren();side.classList.remove('readingField')
 if(!ev)ev=m.events[0]
 if(!ev){
  box.append(el('h1','Nenhum evento identificado'),el('p','Confira a estrutura do XML e o namespace do eSocial.'))
  related();tree();flow();return
 }
 const r=reportModel.build(m,ev)
 const near=r.rows.find(x=>contains(x.id,focus))||r.rows[0]
 const previous=keep&&summaryState?.r.id===r.id?summaryState:null
 const s=summaryState=previous||{query:'',group:'',page:Math.floor(Math.max(0,r.rows.indexOf(near))/summaryPageSize),active:near?.id}
 s.r=r
 if(m.events.length>1){
  box.append(summaryCombo('Evento do documento',m.events.map((x,i)=>[x.id,(i+1)+' · '+x.code+' · '+(x.month||x.title)]),ev.id,id=>{
   ev=m.events.find(x=>x.id===Number(id));report()
  }))
 }
 const head=el('div',null,'reportHead')
 const intro=el('div',null,'reportIntro')
 const type=r.category==='Evento'?'Evento':'Evento '+r.category.toLowerCase()
 intro.append(el('b',r.code),el('span',type))
 if(r.env)intro.append(summaryIcon(r.env==='Produção restrita'?'flask':'building',r.env,'reportEnv'))
 const meta=el('div',null,'reportMeta')
 if(r.month)meta.append(summaryIcon('calendar',r.month))
 meta.append(el('span','Leiaute '+r.version))
 const menu=el('div',null,'exportArea')
 const open=button('Exportar',()=>openSummaryMenu('exports'),'borderButton')
 open.id='exportButton';open.prepend(icon('export'));open.setAttribute('aria-expanded','false')
 const options=summaryElement('div','exports','reportPopover')
 options.hidden=true
 for(const [format,name] of [['xlsx','Excel (.xlsx)'],['pdf','PDF (.pdf)']]){
  const btn=button(name,()=>exportSummary(format))
  btn.dataset.format=format;btn.prepend(icon('file'));options.append(btn)
 }
 menu.append(open,options);meta.append(menu)
 head.append(intro,el('h1',r.title),meta);box.append(head)
 const hero=el('div',null,'reportHero')
 if(m.options.fox){
  const bg=el('div',null,'forest')
  const trees=el('img');trees.src=$('fox').querySelector('img').src;trees.alt='';bg.append(trees);hero.append(bg)
 }
 const total=el('div',null,'reportValue')
 total.append(el('strong',hiddenMoney&&r.kind==='pay'?'R$ ••••••':r.total))
 if(r.mask.length){
  const eye=control(hiddenMoney?'Mostrar valores no resumo':'Ocultar valores no resumo',()=>{
   hiddenMoney=!hiddenMoney;remember();s.query='';notice('');diagnose();report(true)
   $('privacy').focus({preventScroll:true})
  },hiddenMoney?'blind':'eye')
  eye.id='privacy';eye.setAttribute('aria-pressed',String(hiddenMoney));total.append(eye)
 }
 const facts=el('div',null,'reportStats')
 r.stats.forEach((t,i)=>facts.append(summaryIcon(r.kind==='pay'?'user':i?'layers':'file',t)))
 hero.append(el('h2',r.metric),total,facts)
 box.append(hero)
 const bar=el('div',null,'reportBar'),heading=el('h2')
 heading.append(icon('layers'),el('span',r.heading),summaryElement('span','reportCount'))
 const search=el('label',null,'reportSearch'),input=summaryElement('input','reportQuery')
 input.type='search';input.value=s.query;input.maxLength=150;input.placeholder=r.placeholder;input.setAttribute('aria-label',r.placeholder)
 input.oninput=()=>{s.query=input.value;s.page=0;fillSummary()}
 search.append(icon('search'),input)
 const filters=el('div',null,'reportFilters')
 const filter=control('Filtrar por '+r.filter.toLowerCase(),()=>openSummaryMenu('filters'),'filter','borderButton')
 filter.id='filterButton';filter.setAttribute('aria-expanded','false')
 const pop=summaryElement('div','filters','reportPopover')
 pop.hidden=true
 const groups=[...new Set(r.rows.map(x=>x.group))]
 const combo=summaryCombo(r.filter,[['','Todos'],...groups.map(x=>[x,x])],s.group,v=>{
  s.group=v;s.page=0;fillSummary();closeSummaryMenus();filter.focus()
 })
 pop.append(el('b',r.filter),combo,button('Limpar filtros',()=>{clearSummaryFilter();fillSummary();closeSummaryMenus()}))
 filters.append(filter,pop)
 bar.append(heading,search,filters)
 const strip=summaryElement('div','filterStrip')
 const list=summaryElement('div','reportRows')
 const status=summaryElement('div','summaryAnnouncement','summaryAnnounce')
 status.setAttribute('aria-live','polite')
 box.append(bar,strip,list,status)
 const checks=el('section',null,'reportChecks')
 const caption=el('h2','Conferência do evento');caption.prepend(icon('audit'));checks.append(caption)
 for(const item of r.checks){
  const row=el('div',null,item.ok?'reportOK':'reportReview')
  row.append(icon(item.ok?'pass':'clock'),el('span',item.label))
  const value=item.xsd&&!host.demo?button(item.value,()=>act(m.xsd==='Escolha a pasta XSD'?'schema':'check'),'checkAction',m.xsd==='Escolha a pasta XSD'?'Escolher pasta XSD':'Validar XML com o pacote XSD local'):el('span',item.value)
  row.append(value)
  if(item.label==='Demonstrativos identificados')row.title='Identificador, referência e tipo informados. Abra a origem para conferir o vínculo.'
  checks.append(row)
 }
 box.append(checks)
 fillSummary()
 box.scrollTop=previous?scroll:0
}
function closeSummaryMenus(){
 for(const b of document.querySelectorAll('.reportPopover')){
  b.hidden=true;b.previousElementSibling.setAttribute('aria-expanded','false')
 }
}
function openSummaryMenu(name){
 const p=$(name),open=p.hidden
 closeSummaryMenus()
 if(open){p.hidden=false;p.previousElementSibling.setAttribute('aria-expanded','true');p.querySelector('button,select').focus()}
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.exportArea,.reportFilters'))closeSummaryMenus()})
document.addEventListener('focusin',e=>{if(!e.target.closest('.exportArea,.reportFilters'))closeSummaryMenus()})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  document.querySelector('.reportPopover:not([hidden])')?.previousElementSibling.focus()
  closeSummaryMenus()
 }
})
function clearSummaryFilter(){
 const s=summaryState
 s.query=s.group='';s.page=0;$('reportQuery').value='';$('filters').querySelector('select').value=''
}
function chooseSummary(id,fromTree=false){
 const s=summaryState
 if(!s)return
 if(fromTree)clearSummaryFilter()
 s.active=id
 if(fromTree)s.page=Math.floor(Math.max(0,s.r.rows.findIndex(x=>x.id===id))/summaryPageSize)
 const hadFocus=document.activeElement?.classList.contains('rowButton')
 fillSummary()
 if(hadFocus)$('reportRows').querySelector('.isActive .rowButton')?.focus({preventScroll:true})
 if(innerWidth<900)document.body.classList.remove('navToggle')
 if(innerWidth<720)document.body.classList.add('sideToggle')
}
function fillSummary(){
 const s=summaryState,r=s.r
 const rows=reportModel.matches(r,s.query,s.group,hiddenMoney)
 const pages=Math.ceil(rows.length/summaryPageSize)
 s.page=Math.min(s.page,Math.max(0,pages-1))
 const part=rows.slice(s.page*summaryPageSize,(s.page+1)*summaryPageSize)
 const active=part.find(x=>x.id===s.active)||part[0]
 s.active=active?.id
 $('reportCount').textContent=rows.length===r.rows.length?rows.length:rows.length+'/'+r.rows.length
 $('filterButton').classList.toggle('applied',!!s.group)
 const strip=$('filterStrip')
 strip.hidden=!s.group;strip.replaceChildren()
 if(s.group)strip.append(button(r.filter+' · '+s.group+'  ×',()=>{clearSummaryFilter();fillSummary()}))
 const exp=$('exportButton')
 exp.disabled=hiddenMoney&&!!r.mask.length||!rows.length
 exp.title=exp.disabled&&hiddenMoney?'Mostre os valores para exportar.':'Exportar os registros filtrados de todas as páginas'
 const box=$('reportRows')
 box.replaceChildren()
 const table=el('table',null,'reportTable '+r.kind),thead=el('thead'),top=el('tr')
 table.setAttribute('aria-label',r.heading)
 for(const name of r.columns){const th=el('th',name);th.scope='col';top.append(th)}
 thead.append(top);table.append(thead)
 const tbody=el('tbody')
 for(const row of part){
  const on=active===row
  const line=el('tr',null,on?'isActive':'')
  line.onclick=()=>chooseSummary(row.id)
  row.cells.forEach((v,i)=>{
   const cell=el('td');cell.dataset.caption=r.columns[i]
   const value=hiddenMoney&&r.mask.includes(i)?'••••••':v
   if(!i){
    const pick=button(value,evt=>{evt.stopPropagation();chooseSummary(row.id)},'rowButton')
    pick.setAttribute('aria-pressed',String(on));pick.prepend(el('i',null,'bullet'));cell.append(pick)
   }else if(i===3&&row.source){
    const b=link(row.source,evt=>{evt.stopPropagation();origin(row.id)},'external')
    b.title='Localizar a origem de '+row.title
    cell.append(b)
   }else cell.append(el('span',value))
   if(i===row.cells.length-1)cell.append(icon('next'))
   line.append(cell)
  })
  tbody.append(line)
 }
 table.append(tbody)
 if(rows.length)box.append(table)
 else{
  box.append(el('p',r.rows.length?'Nenhum resultado para esta busca.':'Nenhum registro disponível.'))
  if(r.rows.length)box.append(button('Limpar filtros',()=>{clearSummaryFilter();fillSummary()},'link'))
 }
 if(pages>1){
  const nav=el('div',null,'reportPages')
  const prev=button('‹ Anterior',()=>{s.page--;fillSummary();box.scrollIntoView({block:'start'})})
  const next=button('Próxima ›',()=>{s.page++;fillSummary();box.scrollIntoView({block:'start'})})
  prev.disabled=!s.page;next.disabled=s.page+1===pages
  nav.append(prev,el('span',(s.page+1)+' de '+pages),next);box.append(nav)
 }
 $('summaryAnnouncement').textContent=rows.length+' registros. '+(active?.title||'')
 summaryInspector(r,active)
 if(active)for(let k=node(active.id).parent;k>=0;k=node(k).parent)openGroups.add(k)
 related();tree();flow()
 if(s.lastNotified!==activeNode()){
  s.lastNotified=activeNode();say('focus',{id:s.lastNotified,selected:false})
 }
}
function summaryInspector(r,x){
 const box=$('guide');box.replaceChildren();$('side').scrollTop=0
 if(!x){
  box.append(el('h2','Detalhes do evento'),el('p','Selecione um registro para ver os detalhes.'),button('Ver evento no XML',()=>select(r.id),'xmlButton'))
  return
 }
 const payment=r.kind==='pay',amount=r.money>=0
 const marker=el('div',(payment?'Pagamento ':'Registro ')+(x.seq||r.rows.indexOf(x)+1)+' de '+r.rows.length,'reportMarker')
 marker.prepend(el('i',null,'bullet'));box.append(marker,el('h1',x.title))
 if(amount)box.append(el('strong',hiddenMoney?'R$ ••••••':x.cells[r.money],'detailAmount'))
 const add=(name,value,symbol)=>{
  const row=el('div',null,'dataPair')
  row.append(icon(symbol),el('span',name),typeof value==='string'?el('span',value):value);box.append(row)
 }
 if(payment){
  add('Data do pagamento',x.cells[1],'calendar')
  add('Referência',x.cells[2],'calendar')
  add('Tipo',x.type,'layers')
  add('Origem',x.source?button(x.source,()=>origin(x.id),'originLink','Procurar o demonstrativo de origem'):'—','chain')
 }else{
  r.columns.forEach((name,i)=>{if(i!==r.money)add(name,hiddenMoney&&r.mask.includes(i)?'••••••':x.cells[i],i?'layers':'file')})
 }
 const info=explainField(m,x.fieldId??x.id),card=el('section',null,'detailCard')
 const tagName=el('div',null,'detailTag');tagName.append(icon('book'),el('code','<'+node(x.id).name+'>'))
 const explain=payment?x.detail:hiddenMoney&&r.mask.length?'Consulte a descrição do campo no XML.':info.purpose||info.title
 card.append(tagName,el('p',explain))
 const xml=button('Ver trecho no XML',()=>select(x.id),'xmlButton')
 xml.prepend(icon('code'));card.append(xml)
 if(x.source)card.append(link('Abrir '+x.source,()=>origin(x.id),'external'))
 box.append(card)
 const details=el('details',null,'reportTech'),title=el('summary','Detalhes técnicos')
 title.prepend(icon('next'));details.append(title,el('p',info.path))
 for(const id of node(x.id).children){
  const n=node(id)
  const label=payment&&!hiddenMoney&&['ideDmDev','dtPgto','perRef','vrLiq','tpPgto'].includes(n.local)?n.name+' · '+n.value:n.name
  details.append(button(label,()=>select(id)))
 }
 if(!node(x.id).children.length)details.append(button('Consultar campo',()=>select(x.id)))
 box.append(details)
}
function exportSummary(format){
 closeSummaryMenus()
 const s=summaryState
 if(!s||hiddenMoney&&s.r.mask.length)return
 const {r,group,query}=s
 if(!host.demo)return say('exportReport',{format,id:r.id,group,query})
 try{
  const bytes=reportExport.create(r,reportModel.matches(r,query,group),format)
  const file=new Blob([bytes],{type:format==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
  const a=el('a');a.download=reportExport.name(r,format);a.href=URL.createObjectURL(file)
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch(err){notice('Falha ao exportar. '+err.message)}
}
