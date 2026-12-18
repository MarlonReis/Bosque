const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const root=process.env.TEST_ROOT||process.cwd()
const D=require(root+'/dist/domain'),{explainField:explain}=require(root+'/media/explain')
const {compileBook,installBook,readBook}=require(root+'/dist/official')
const corpus=require(root+'/vendor/leiaute.json')
const xml=fs.readFileSync('dados/edicao/S1210_uma_linha.xml','utf8')
const opts={tab:4,inspect:true,guides:true,hints:true,mask:true,fox:true}
const build=(s=xml,book)=>D.analyze(s,1,opts,undefined,book)
const node=(m,tag,i=0)=>m.nodes.filter(n=>n.local===tag)[i]
const ask=(m,tag,i=0)=>explain(m,node(m,tag,i).id)
const wrap=(tag,content)=>'<eSocial xmlns="http://www.esocial.gov.br/schema/evt/'+tag+'/v_S_01_03_00"><'+tag+'>'+content+'</'+tag+'></eSocial>'
test('Todo o catálogo integrado encontra o evento, os ancestrais e os atributos de cada caminho',()=>{
 const keys=Object.keys(corpus.fields)
 assert.equal(keys.length,2736)
 assert.equal(Object.keys(corpus.labels).length,863)
 assert.equal(keys.filter(k=>k.includes('/@')).length,109)
 const roots=keys.filter(k=>!k.includes('/'))
 assert.equal(roots.length,50)
 let visited=0
 for(const tag of roots){
  assert(D.catalog[tag])
  const parts={}
  for(const k of keys.filter(k=>k===tag||k.startsWith(tag+'/'))){
    const name=k.split('/').pop(),parent=k.slice(0,-name.length-1)
    if(name.startsWith('@'))parts[parent].attrs+=' '+name.slice(1)+'="1"'
    else{
     parts[k]={name,attrs:'',children:[]}
     if(k!==tag)parts[parent].children.push(k)
    }
  }
  const render=k=>{const p=parts[k];return '<'+p.name+p.attrs+'>'+p.children.map(render).join('')+'</'+p.name+'>'}
  const m=build('<eSocial xmlns="http://www.esocial.gov.br/schema/evt/'+tag+'/v_S_01_03_00">'+render(tag)+'</eSocial>')
  assert.equal(m.events.length,1,tag)
  for(const n of m.nodes.slice(1)){
   for(const attr of [undefined,...n.attrs.map(a=>a.name)]){
    const info=explain(m,n.id,attr)
    assert(info.field&&info.purpose&&info.title,tag+' '+info.path)
    assert.equal(info.key,info.path.replaceAll(' / ','/').slice(8))
    visited++
   }
  }
 }
 assert.equal(visited,keys.length)
})
test('S-1210 · guia de cada campo do exemplo, ambiente, emissor e contexto do pagamento 2',()=>{
 const m=build()
 for(const n of m.nodes){
  const info=explain(m,n.id)
  assert(!info.unsupported,info.path)
  assert(info.why&&info.purpose,n.name)
 }
 assert.match(ask(m,'tpAmb').decoded,/restrita/)
 assert.match(ask(m,'procEmi').decoded,/empregador/)
 assert.equal(ask(m,'tpInsc').val,'1')
 assert.equal(ask(m,'tpInsc').decoded,'CNPJ')
 assert.equal(ask(m,'cpfBenef').val,'••••••')
 assert.match(ask(m,'tpPgto',1).why,/demonstrativo 2.*S-1200/)
 assert.equal(ask(m,'tpPgto').field.codes.length,5)
 assert.match(ask(m,'ideDmDev',1).why,/“2”/)
 assert.match(ask(m,'vrLiq',1).why,/1\.559,37/)
 assert.match(ask(m,'vrLiq',1).checks.join(' '),/7\.587,29/)
 assert.equal(ask(m,'vrLiq').field.dec,'2')
 assert.match(ask(m,'vrLiq').limit,/descontos/)
 assert(ask(m,'dtPgto').checks.length>=2)
 assert.equal(ask(m,'tpPgto').evidence.find(x=>x.label==='ideDmDev').id,node(m,'ideDmDev').id)
})
test('Chave Id, namespace e atributo desconhecido com máscara de identificação',()=>{
 const m=build(xml.replace('<evtPgtos ','<evtPgtos outro="privado" '))
 assert.equal(explain(m,0,'xmlns').title,'Namespace XML')
 const key=explain(m,1,'Id')
 assert.match(key.why,/sequência 00001/)
 assert.match(key.why,/05\/09\/2026/)
 assert(!JSON.stringify(key).includes('12345678'))
 assert.equal(explain(m,1,'outro').unsupported,true)
 assert(!JSON.stringify(explain(m,1,'outro')).includes('privado'))
 assert.equal(explain(m,1,'outro').val,'••••••')
 const other=build(wrap('evtContProc','<ideTrab cpfTrab="00000000000"><calcTrib perRef="2026-04"/></ideTrab>'))
 assert.equal(explain(other,2,'cpfTrab').val,'••••••')
 assert.equal(explain(other,3,'perRef').field.type,'C')
})
test('Prefixos, namespace alheio, nome repetido em caminho incorreto e revisão não suportada',()=>{
 const pref=build(fs.readFileSync('dados/edicao/S1210_prefixo.xml','utf8'))
 assert.equal(ask(pref,'tpPgto').field.codes.length,5)
 const bad=build(wrap('evtPgtos','<ideEvento><tpPgto>1</tpPgto><tpAmb xmlns="urn:outro">2</tpAmb></ideEvento>'))
 assert(ask(bad,'tpPgto').unsupported)
 assert(ask(bad,'tpAmb').unsupported)
 assert(ask(build(xml.replace('v_S_01_03_00','v_S_01_02_00')),'tpPgto').unsupported)
})
test('A interpretação respeita grupo e caminho, inclusive entre dois campos tpContr e tpValor',()=>{
 const a=build(wrap('evtAdmissao','<vinculo><infoContrato><duracao><tpContr>1</tpContr></duracao></infoContrato></vinculo>'))
 const b=build(wrap('evtProcTrab','<ideTrab><infoContr><tpContr>1</tpContr></infoContr></ideTrab>'))
 assert.match(ask(a,'tpContr').decoded,/prazo/)
 assert.match(ask(b,'tpContr').decoded,/Vínculo/)
 const make=k=>build('<eSocial xmlns="http://www.esocial.gov.br/schema/evt/'+k[0]+'/v_S_01_03_00">'+k.reduceRight((content,n)=>'<'+n+'>'+content+'</'+n+'>','11')+'</eSocial>')
 for(const code of ['evtBasesTrab','evtBasesFGTS']){
  const path=Object.keys(corpus.fields).find(k=>k.startsWith(code+'/')&&k.endsWith('/tpValor'))
  assert.match(ask(make(path.split('/')),'tpValor').decoded,code==='evtBasesTrab'?/previdenciária/:/FGTS/)
 }
})
test('Tabela de rubricas, valores desconhecidos, regras de data e coerência do recibo',()=>{
 const table=build(wrap('evtTabRubrica','<infoRubrica><inclusao><dadosRubrica><tpRubr>2</tpRubr><codIncIRRF>11</codIncIRRF><codIncCP>00</codIncCP></dadosRubrica></inclusao></infoRubrica>'))
 assert.match(ask(table,'tpRubr').decoded,/Desconto/)
 assert.match(ask(table,'codIncCP').decoded,/Fora/)
 assert.match(ask(table,'codIncIRRF').decoded,/tributável/)
 const bad=build(xml.replace('<tpPgto>1','<tpPgto>7').replace('<indRetif>1','<indRetif>2'))
 assert.match(ask(bad,'tpPgto').why,/não consta/)
 assert.match(ask(bad,'indRetif').why,/ausência/)
 const special=build(xml.replace('<procEmi>1','<procEmi>22').replace('2026-09-05','2026-10-05'))
 assert(ask(special,'dtPgto').checks.some(s=>s.includes('exceções')))
 assert(!special.issues.some(x=>x.kind==='Conferência'))
})
const row=(...c)=>'<tr>'+c.map(v=>'<td>'+v+'</td>').join('')+'</tr>'
const start='<h1>eSocial S-1.3 · NT 08/2026</h1><table>'
const tiny=[start+row(1,'eSocial','','G','-','1','-','-','Documento')+row(2,'evtPgtos','eSocial','G','-','1','-','-','REGRA_EXEMPLO')+row(3,'Id','evtPgtos','A','C','1','36','-','Identificação')+row(4,'ideEvento','evtPgtos','G','-','1','-','-','Identificação')+row(5,'tpAmb','ideEvento','E','N','1','1','-','Ambiente<br>Valores válidos:<br>1 - Real<br>2 - Homologação<br>Validação: Tabela 01')+'</table>',start+row('Tabela 01 - Exemplo')+row('Grupo','2','Teste','2024','-')+'</table>',start+row('REGRA_EXEMPLO','Conferência local')+'</table>']
test('Importação de HTML e revisão ativa sem mesclar especificações de outra NT',()=>{
 const b=compileBook(tiny,'teste')
 const m=build(xml,b)
 assert.equal(ask(m,'tpAmb').field.options['2'],'Homologação')
 assert.equal(b.rules.REGRA_EXEMPLO,'Conferência local')
 assert.equal(b.tables['01']['2'],'Teste · 2024')
 assert.equal(b.fields['evtPgtos/@Id'].size,'36')
 assert.equal(ask(m,'tpPgto').unsupported,true)
 assert.throws(()=>compileBook([tiny[0],tiny[1].replace('08/2026','07/2026'),tiny[2]],'teste'))
})
test('Rejeita índice incompleto e mantém a cópia em uso',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bosque-doc-test-'))
 try{
  const dest=path.join(dir,'cache.json')
  fs.writeFileSync(dest,'preservado')
  const files=['index.html','tabelas.html','regras.html']
  files.forEach((name,i)=>fs.writeFileSync(path.join(dir,name),tiny[i]))
  await assert.rejects(()=>installBook(dest,dir))
  assert.equal(fs.readFileSync(dest,'utf8'),'preservado')
  const markup=start+Object.entries(corpus.fields).map(([path,f])=>{
   const keys=path.split('/'),name=keys.pop().replace('@',''),parent=keys.pop()||'eSocial'
   return (parent!=='eSocial'?'':row(1,'eSocial','','G','-','1','-','-','Raiz'))+row('',name,parent,f.kind,f.type,f.count,f.size||'-',f.dec||'-','Campo de teste')
  }).join('')+'</table>'
  fs.writeFileSync(path.join(dir,files[0]),markup)
  fs.writeFileSync(path.join(dir,files[1]),start+Object.keys(corpus.tables).map(code=>row('Tabela '+code+' - Amostra')+(code==='01'?row('GRUPO','101','Categoria de teste','',''):row('11','Amostra'))).join('')+'</table>')
  fs.writeFileSync(path.join(dir,files[2]),start+corpus.rules.map(k=>row(k,'Regra sintética')).join('')+'</table>')
  const r=await installBook(dest,dir)
  assert.equal(r.fields,2736);assert.equal(r.events,50);assert.equal(r.tables,29);assert.equal(r.rules,118)
  assert(readBook(dest).fields['evtPgtos/@Id'])
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
test('Traduções de todas as enumerações integradas, cinco tabelas de folha e notas de regra',()=>{
 const K=require(root+'/dist/knowledge'),g=K.lookup(),rules=new Set()
 let pairs=0
 for(const [path,f] of Object.entries(corpus.fields)){
  const name=path.split('/').pop().replace('@','')
  K.record(g,path,{},name,'')
  const card=g.fields[path]
  for(const id of f.codes||[]){
   assert(card.options[id],path+' = '+id)
   pairs++
  }
  for(const [id,note] of Object.entries(card.ruleNotes)){
   assert(note.length>10,id)
   rules.add(id)
  }
 }
 assert.equal(pairs,2651)
 assert.deepEqual([...rules].sort(),[...corpus.rules].sort())
 const codes=require(root+'/vendor/codigos.json')
 for(const [t,name] of [['01','codCateg'],['03','natRubr'],['08','classTrib'],['19','mtvDeslig'],['21','codIncIRRF']])
  for(const id of Object.keys(corpus.dates[t]))assert(codes[name][id],name+' = '+id)
 assert(ask(build(xml.replace('v_S_01_03_00','v_S_01_03_01')),'tpPgto').unsupported)
})
test('Valor em S-5002 usa o classificador do mesmo grupo e valor em S-2501 usa o atributo da referência',()=>{
 const m=build(wrap('evtIrrfBenef','<ideTrabalhador><dmDev><infoIR><tpInfoIR>11</tpInfoIR><valor>2500.00</valor></infoIR><infoIR><tpInfoIR>31</tpInfoIR><valor>150.00</valor></infoIR></dmDev></ideTrabalhador>'))
 const first=ask(m,'valor'),second=ask(m,'valor',1)
 assert.match(first.why,/tributável/)
 assert.match(second.why,/31.*Retenção/)
 assert.equal(second.evidence[0].id,node(m,'tpInfoIR',1).id)
 assert(second.parts.find(([name,value])=>name==='Em reais'&&value.includes('150,00')))
 const other=build(wrap('evtContProc','<ideTrab cpfTrab="00000000000"><calcTrib perRef="2026-04" vrBcCpMensal="1500.00"/></ideTrab>'))
 assert.match(explain(other,3,'vrBcCpMensal').why,/perRef = 2026-04/)
})
