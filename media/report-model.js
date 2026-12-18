/* Modelo compartilhado entre a aba Resumo e o exportador do processo da extensão. */
'use strict'
const reportModel=(()=>{
 const types={'1':'Remuneração','2':'Desligamento','3':'Término de TSVE','4':'Remuneração do RPPS','5':'Benefício'}
 const months='janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ')
 const ref=v=>/^\d{4}-(0[1-9]|1[0-2])$/.test(v)?v.slice(5)+'/'+v.slice(0,4):v||'—'
 const currency=v=>{
  if(!/^-?\d{1,24}(?:\.\d{1,2})?$/.test(v))return 'Indisponível'
  const [i,f='']=v.split('.')
  return 'R$ '+i.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+f.padEnd(2,'0')
 }
 const norm=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 const matches=(report,q='',group='',hide=false)=>{
  const query=norm(q)
  return report.rows.filter(r=>(!group||group===r.group)&&(!query||
   norm(r.cells.map((s,i)=>hide&&report.mask.includes(i)?'':s).join(' ')+' '+r.group).includes(query)))
 }
 function build(m,e){
  const root=m.nodes[e.id],ns=root.ns,rows=[],checks=[]
  const child=(n,name)=>{if(n)for(const i of n.children){const c=m.nodes[i];if(c.ns===ns&&c.local===name)return c}}
  const get=(n,name)=>child(n,name)?.value||''
  const up=(n,name)=>{for(let k=n;k&&k.id>=e.id;k=m.nodes[k.parent])if(k.local===name&&k.ns===ns)return k}
  function* contents(){
   for(let j=e.id+1;j<m.nodes.length&&m.nodes[j].start<root.end;j++)if(m.nodes[j].ns===ns)yield m.nodes[j]
  }
  const field=n=>n&&m.guide.fields[m.guide.index[n.id]]
  function decode(n){
   if(!n)return ''
   const f=field(n)
   const entry=f?.tables?.map(t=>m.guide.values[t+'|'+n.value]).find(Boolean)
   return entry?.label||(f?.options&&Object.prototype.hasOwnProperty.call(f.options,n.value)?f.options[n.value]:'')
  }
  const tally=(label,count,total)=>checks.push({label,value:count+' de '+total,ok:total>0&&count===total})
  const s13=e.version==='S-1.3'
  const r={id:e.id,code:e.code,title:e.title,category:e.type,version:e.version,month:e.month,env:e.env,rows,checks,
   kind:'fields',heading:'Campos',metric:'Campos no XML',columns:['Elemento','Descrição','Valor'],mask:[2],money:-1,
   placeholder:'Buscar campo',filter:'Grupo',stats:[],total:'',period:e.period||e.ref}
  if(s13&&e.code==='S-1210'){
   const count=e.payments.length,people=e.key[3]?1:0
   Object.assign(r,{kind:'pay',heading:'Pagamentos',metric:e.missing?'Subtotal parcial':'Total líquido',total:e.total,
    columns:['Demonstrativo','Pagamento','Referência','Origem','Valor líquido'],mask:[4],money:4,
    placeholder:'Buscar demonstrativo',filter:'Origem',stats:[count+(count===1?' pagamento':' pagamentos'),people+' beneficiário'+(people===1?'':'s')]})
   let dates=0,linked=0
   const special=['2','4','22'].includes(get(child(root,'ideEvento'),'procEmi'))
   for(const p of e.payments){
    const n=m.nodes[p.id],date=get(n,'dtPgto'),raw=get(n,'vrLiq')
    const src=p.source||'Sem origem'
    const validDate=/^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date
    if(validDate&&(special||date.slice(0,7)===e.period))dates++
    const okRef=/^\d{4}(?:-(0[1-9]|1[0-2]))?$/.test(p.ref)
    if(p.dm&&okRef&&p.source)linked++
    const title=p.dm?'Demonstrativo '+p.dm:'Sem identificador'
    const type=p.source?types[p.tp]:'Tipo não identificado'
    const when=okRef?(p.ref.length===7?months[Number(p.ref.slice(5))-1]+' de '+p.ref.slice(0,4):p.ref):''
    const detail=p.dm&&p.source&&when?'O XML indica o demonstrativo '+p.dm+' de '+type.toLowerCase()+', com referência em '+when+'.':'Confira o tipo, a referência e o identificador do demonstrativo no XML.'
    rows.push({id:p.id,seq:p.seq,title,source:p.source,group:src,type:p.tp?(p.tp+' · '+type):'—',detail,raw,
     cells:[title,p.date||'—',ref(p.ref),p.source||'—',p.amount]})
   }
   tally(special?'Datas de pagamento válidas':'Datas dentro da competência',dates,count)
   tally('Demonstrativos identificados',linked,count)
   if(e.missing)tally('Valores líquidos disponíveis',count-e.missing,count)
   if(!people)tally('Identificação do beneficiário',0,1)
  }else{
   if(s13&&e.code==='S-1010'){
    const tags={tpRubr:'Tipo de rubrica',natRubr:'Natureza',codIncCP:'Previdência',codIncFGTS:'FGTS',codIncIRRF:'IRRF',codIncCPRP:'Previdência própria',codIncPisPasep:'PIS/Pasep'}
    for(const n of contents())if(Object.prototype.hasOwnProperty.call(tags,n.local)&&m.nodes[n.parent].local==='dadosRubrica'){
     const label=tags[n.local],group=n.local.startsWith('codInc')?'Incidência':'Classificação'
     rows.push({id:n.id,group,title:label,cells:[label,n.value||'—',decode(n)||'Sem descrição no guia']})
    }
    if(rows.length){
     const key=[...contents()].find(n=>n.local==='ideRubrica')
     Object.assign(r,{kind:'tax',heading:'Incidências e classificação',metric:'Rubrica',columns:['Campo','Código','Significado'],mask:[],
      total:get(key,'codRubr')||'Sem código',stats:['Tabela '+(get(key,'ideTabRubr')||'—'),rows.filter(x=>x.group==='Incidência').length+' incidências']})
    }
   }
   const ir=e.code==='S-5002',cp=e.code==='S-5001'
   if(s13&&(ir||cp||['S-1200','S-1202','S-1207','S-2299','S-2399'].includes(e.code))){
    for(const n of contents()){
     if(ir?n.local!=='infoIR':cp?n.local!=='infoBaseCS':!['itensRemun','detVerbas'].includes(n.local))continue
     const dm=get(up(n,'dmDev'),'ideDmDev')||'—',raw=get(n,ir||cp?'valor':'vrRubr')
     const tag=child(n,ir?'tpInfoIR':cp?'tpValor':'codRubr'),code=tag?.value||'—'
     const label=ir||cp?decode(tag)||'Sem descrição no guia':get(n,'ideTabRubr')||'—'
     const bucket=cp?get(up(n,'infoCategIncid'),'codCateg')||'—':dm
     rows.push({id:n.id,group:bucket,raw,fieldId:tag?.id,title:(ir||cp?'Tipo ':'Rubrica ')+code,cells:[bucket,code,label,currency(raw)]})
    }
    if(rows.length){
     Object.assign(r,{kind:'items',heading:ir?'Informações de IRRF':cp?'Bases de contribuição':'Rubricas',
      metric:ir?'Registros de IRRF':cp?'Bases informadas':'Itens de remuneração',columns:[cp?'Categoria':'Demonstrativo',ir||cp?'Tipo':'Rubrica',ir||cp?'Descrição':'Tabela','Valor'],
      mask:[3],money:3,placeholder:'Buscar registro',filter:cp?'Categoria':'Demonstrativo',stats:[ir||cp?'Valores por tipo, sem somar bases distintas':'Valores informados por rubrica']})
     tally('Valores disponíveis',rows.filter(x=>x.cells[3]!=='Indisponível').length,rows.length)
    }
   }
   if(!rows.length){
    for(const n of contents())if(!n.children.length&&n.value){
     const f=field(n),title=f?.title||m.help[n.id]?.[0]||n.local
     const sensitive=m.options.mask&&(!f||/cpf|cnpj|matric|nome|^nm|fone|telef|email|endereco|nif|respdir|registro|^id$|^nr|lograd|bairro|cep|nascto|codpostal|codcid/i.test(n.local))
     rows.push({id:n.id,group:m.nodes[n.parent].local,title,cells:[n.local,title,sensitive?'••••••':n.value]})
    }
    r.stats=[new Set(rows.map(x=>x.group)).size+' grupos no XML']
   }
   if(!r.total)r.total=String(rows.length)
   if(!checks.length)tally('Campos com descrição no guia',rows.filter(x=>field(m.nodes[x.id])).length,rows.length)
  }
  const state=m.xsd||'Não verificado'
  checks.push({label:'Validação XSD',value:state==='Não verificado'?'Não verificada':state,ok:state==='Válido',xsd:true})
  return r
 }
 return {build,matches}
})()
if(typeof module!=='undefined')module.exports=reportModel
