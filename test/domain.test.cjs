const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('fs'),path=require('path'),os=require('os')
const root=process.env.TEST_ROOT||process.cwd()
const X=require(root+'/dist/xml'),D=require(root+'/dist/domain'),S=require(root+'/dist/schema')
const opt={tab:4,hints:true,mask:true,inspect:true,fox:true,guides:true}
const load=f=>fs.readFileSync('dados/'+f+'.xml','utf8')
const parse=s=>D.analyze(s,1,opt)
const payment=load('edicao/S1210'),p=parse(payment).events[0]
const original=load('vinculos/origem_reduzida')
for(const c of require('../dados/selecao-esperada.json').casos){
 test('Intervalos exatos e mapa bidirecional · '+c.arquivo,()=>{
  const s=fs.readFileSync(c.arquivo,'utf8'),m=parse(s)
  assert.deepEqual(m.issues,[])
  assert.equal(m.events[0].total,'R$ 7.587,29')
  const ns=[...m.nodes.filter(n=>n.local==='infoPgto'),m.nodes.find(n=>n.local==='ideBenef')]
  ;[...c.infoPgto,c.ideBenef].forEach((b,j)=>{
   const n=ns[j],r=m.projection.ranges[n.id]
   assert.deepEqual([n.start,n.end],[b.inicioUTF16,b.fimExclusivoUTF16])
   assert.equal(s.slice(n.start,n.end),b.textoSelecionado)
   assert.equal(X.at(m.nodes,n.close+1),n.id)
   assert.equal(X.translate(m.projection.offsets,n.start),r.start)
   assert.equal(X.translate(m.projection.offsets,r.close,true),n.close)
  })
  assert.equal(parse(m.projection.text).projection.text,m.projection.text)
 })
}
test('Período, ambiente, pagamentos e origem do S-1210',()=>{
 assert.equal(p.month,'Setembro de 2026')
 assert.equal(p.env,'Produção restrita')
 assert.deepEqual(p.payments.map(x=>[x.date,x.dm,x.amount,x.source]),[['05/09/2026','1','R$ 6.027,92','S-1200'],['05/09/2026','2','R$ 1.559,37','S-1200']])
 assert.deepEqual(p.steps.flat(1).map(x=>x[2]?.[0]).filter(Boolean),['S-5002','S-5012'])
})
test('Valores, ausência e decimal incorreto',()=>{
 assert.equal(D.cents('0.29')+D.cents('0.01'),30n)
 assert.equal(D.cents(''),null);assert.equal(D.cents('1.321'),null)
 assert.equal(parse(load('diagnosticos/zero')).events[0].total,'R$ 1.559,37')
 for(const xml of [load('diagnosticos/valor_invalido'),payment.replace('<vrLiq>1559.37</vrLiq>','')]){
  const m=parse(xml)
  assert.equal(m.events[0].missing,1)
  assert.equal(m.events[0].total,'R$ 6.027,92');assert(m.issues.length)
 }
})
test('Tipo de pagamento 1 a 5, desconhecido e origem mista',()=>{
 for(const [i,expected] of ['S-1200','S-2299','S-2399','S-1202','S-1207',''].entries()){
  const m=parse(payment.replace('<tpPgto>1','<tpPgto>'+(i+1)))
  assert.equal(m.events[0].payments[0].source,expected)
  assert.equal(!!m.issues.length,!expected)
 }
 assert.equal(parse(load('diagnosticos/origem_mista')).events[0].steps[1].length,2)
})
test('Somente uma origem corresponde a todos os critérios',()=>{
 const list=fs.readdirSync('dados/vinculos').flatMap(f=>parse(fs.readFileSync('dados/vinculos/'+f,'utf8')).events)
 for(const pay of p.payments){
  const hits=D.locate(p,pay,list)
  assert.equal(hits.length,1)
  assert.equal(hits[0].event.uid,'ID1123456780000002026090509000000001')
  assert.equal(D.locate(p,{...pay,dm:'0'+pay.dm},list).length,0)
  assert.equal(D.locate(p,pay,list.concat(hits[0].event)).length,2)
 }
})
test('Desligamento, término, referência anual e informações de períodos anteriores',()=>{
 for(const [evt,grp,date,code] of [['evtDeslig','infoDeslig','dtDeslig','S-2299'],['evtTSVTermino','infoTSVTermino','dtTerm','S-2399']]){
  const s=original.replaceAll('evtRemun',evt).replaceAll('ideTrabalhador',evt==='evtDeslig'?'ideVinculo':'ideTrabSemVinculo').replace('<dmDev>','<'+grp+'><'+date+'>2026-08-30</'+date+'><dmDev>').replace('</'+evt+'>','</'+grp+'></'+evt+'>')
  assert.equal(D.locate(p,{...p.payments[0],source:code,ref:'2026-08'},parse(s).events).length,1)
 }
 const s=original.replace('2026-09','2026').replace('</dmDev>','<infoPerAnt><perRef>2024-01</perRef></infoPerAnt></dmDev>')
 assert.equal(D.locate(p,{...p.payments[0],ref:'2026'},parse(s).events).length,1)
 assert.equal(D.locate(p,{...p.payments[0],ref:'2024-01'},parse(s).events).length,0)
})
test('Retificação, exclusão e retorno com recibo divergente',()=>{
 const r=parse('<retornoEvento xmlns="http://www.esocial.gov.br/schema/evt/retornoEvento/v1" Id="'+p.uid+'"><recibo><nrRecibo>008</nrRecibo></recibo></retornoEvento>')
 assert.equal(r.receipts[0].nr,'008')
 for(const [prop,name] of [['removed','Exclusão'],['prior','Retificação']])assert(D.receiptState(p,p,[{[prop]:'008'}],r.receipts).includes(name))
 assert.equal(D.receiptState({base:'007'},p,[],r.receipts),'Incompatível')
 assert(D.receiptState({base:'008'},p,[],r.receipts).includes('vinculado'))
})
test('Envelope, namespace alheio e versão desconhecida',()=>{
 assert.equal(parse('<lote>'+payment+original+'</lote>').events.length,2)
 assert.equal(parse(load('diagnosticos/xml_comum')).events.length,0)
 assert.equal(parse(payment.replace('esocial.gov.br','dominio.local')).events.length,0)
 assert.equal(parse(payment.replace('v_S_01_03_00','v_S_01_05_00')).events[0].payments.length,0)
})
test('XML malformado, profundidade, DTD e XInclude',()=>{
 for(const raw of [load('diagnosticos/falta_fechamento'),'<a a="x" a="y"/>','<a><b></a>','<a'.repeat(20),'<a>'.repeat(180),'<a/><b/>','<!DOCTYPE a><a/>','<include xmlns="http://www.w3.org/2001/XInclude"/>','<a>&naoExiste;</a>'])assert(X.read(raw).issues.length,raw)
})
test('BOM, atributo multilinha, nome repetido, comentário, vazio, CDATA e espaços',()=>{
 const xml='\ufeff<?xml version="1.0"?><r><r\n k="a &amp; b"><r/></r><x xml:space="preserve">   <y/> </x><z>Misto <b/> A</z><q><!-- <r/> --><![CDATA[<v>]]></q></r>'
 const result=parse(xml)
 assert.deepEqual(result.issues,[]);assert.equal(result.nodes.filter(n=>n.local==='r').length,3)
 for(const part of ['<r\n k="a &amp; b">','<x xml:space="preserve">   <y/> </x>','<z>Misto <b/> A</z>','<q><!-- <r/> --><![CDATA[<v>]]></q>'])assert(result.projection.text.includes(part))
 assert.equal(result.projection.text[0],'\ufeff')
})
test('Assinatura pelo namespace e diferenças UTF-16',()=>{
 assert(parse('<r><d:Signature xmlns:d="http://www.w3.org/2000/09/xmldsig#"/></r>').signed)
 assert(!parse('<r><Signature/></r>').signed)
 const model=X.read('<r/>')
 assert.equal(X.at(model.nodes,-1),-1)
 const malformed='<r>'
 assert.deepEqual(X.project(malformed,X.read(malformed)),{text:malformed,ranges:X.read(malformed).nodes.map(({start,open,close,end})=>({start,open,close,end})),offsets:[{src:0,dst:0}]})
 assert.deepEqual(X.project('',X.read('')),{text:'',ranges:[],offsets:[{src:0,dst:0}]})
 for(const [before,after] of [['☘️🌾','☘️🌿'],['ac','abc'],['abc','ac'],['a\r\nc','a\r\nbc'],['','á']]){
  const d=X.difference(before,after);assert.equal(before.slice(0,d.a)+d.text+before.slice(d.b),after)
 }
})
test('JAXP · XSD de controle, tipo externo, formato inválido e ausência',async()=>{
 const pack=S.collect('test/schema')
 for(const n of ['1.22','-1','1.333','inválido']){
  const xml='<pagamento xmlns="urn:teste:bosque"><valor>'+n+'</valor></pagamento>'
  const v=await S.validate(pack,X.read(xml).nodes[0],xml)
  assert.equal(v.status,n==='1.22'?'Válido':'Incompatível')
 }
 assert.match((await S.validate(pack,X.read(payment).nodes[0],payment)).status,/Sem XSD/)
})
test('XSD não pode resolver um esquema fora do catálogo autorizado',async()=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'bosque-'))
 try{
  fs.mkdirSync(path.join(d,'x'))
  fs.writeFileSync(path.join(d,'x','teste.xsd'),fs.readFileSync('test/schema/teste.xsd','utf8').replace('tipos.xsd','../tipos.xsd'))
  fs.copyFileSync('test/schema/tipos.xsd',path.join(d,'tipos.xsd'))
  const doc='<pagamento xmlns="urn:teste:bosque"><valor>10</valor></pagamento>'
  const res=await S.validate(S.collect(path.join(d,'x')),X.read(doc).nodes[0],doc)
  assert.notEqual(res.status,'Válido')
 }finally{fs.rmSync(d,{force:true,recursive:true})}
})
test('Catálogo editorial possui 50 códigos distintos e detectáveis no namespace correto',()=>{
 const codes=new Set()
 for(const [name,[code]] of Object.entries(D.catalog)){
  const m=parse('<eSocial xmlns="http://www.esocial.gov.br/schema/evt/'+name+'/v_S_01_03_00"><'+name+'/></eSocial>')
  assert.equal(m.events[0].code,code);codes.add(code)
 }
 assert.equal(codes.size,50)
})
test('Importação de estrutura e campos locais por caminho e revisão',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bosque-import-'))
 try{
  const ns=p.key&&parse(payment).nodes[1].ns
  fs.writeFileSync(path.join(dir,'amostra.xsd'),'<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema" targetNamespace="'+ns+'"><xs:element name="eSocial"><xs:complexType><xs:sequence><xs:element name="evtPgtos"><xs:complexType><xs:sequence><xs:element name="ideEvento" minOccurs="1" type="xs:string"/></xs:sequence></xs:complexType></xs:element></xs:sequence></xs:complexType></xs:element></xs:schema>')
  const f=path.join(dir,'exemplo.html')
  fs.writeFileSync(f,'<h2>S-1210 - Teste</h2><tr><td>evtPgtos</td><td>eSocial</td></tr><tr><td>ideEvento</td><td>evtPgtos</td><td>Descrição importada de teste</td></tr>')
  require('child_process').execFileSync(process.execPath,['scripts/import.cjs',dir,'teste','2026-09-01','teste',f])
  const pack=S.collect(dir)
  assert(pack.extra.fields[ns+'|evtPgtos/ideEvento'].includes('Descrição importada de teste'))
  const m=D.analyze(payment,1,opt,pack.extra)
  assert(m.help[2][2].includes('xs:string'))
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
