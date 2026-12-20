// Casos de fronteira do núcleo: completam a cobertura de ramos e funções e matam mutantes do Stryker.
const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const root=process.env.TEST_ROOT||process.cwd()
const X=require(root+'/dist/xml'),D=require(root+'/dist/domain'),K=require(root+'/dist/knowledge'),S=require(root+'/dist/schema'),W=require(root+'/dist/worker')
const corpus=require(root+'/vendor/leiaute.json')
const opt={tab:4,hints:true,mask:true,inspect:true,fox:true,guides:true}
const parse=(s,extra,book)=>D.analyze(s,1,opt,extra,book)
const payment=fs.readFileSync('dados/edicao/S1210.xml','utf8')
const NS='http://www.esocial.gov.br/schema/evt/'
const wrap=(tag,content,ver='v_S_01_03_00')=>'<eSocial xmlns="'+NS+tag+'/'+ver+'"><'+tag+'>'+content+'</'+tag+'></eSocial>'
const tmp=f=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'bosque-nucleo-'));try{return f(d)}finally{fs.rmSync(d,{recursive:true,force:true})}}
const tmpAsync=async f=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'bosque-nucleo-'));try{return await f(d)}finally{fs.rmSync(d,{recursive:true,force:true})}}

test('Worker · catálogo, análise, índice, confiança e erro',()=>{
 assert.deepEqual(W.handle({id:1,type:'catalog'}),{id:1,result:null})
 const cat=W.handle({id:2,type:'catalog',folder:'test/schema',trust:true})
 assert.equal(cat.id,2)
 assert.equal(cat.result.count,2)
 assert.equal(cat.result.root,fs.realpathSync('test/schema'))
 assert.match(cat.result.hash,/^[0-9a-f]{64}$/)
 assert.deepEqual(Object.keys(cat.result.files),['urn:teste:bosque|pagamento'])
 assert.deepEqual(cat.result.extra.fields,{});assert.deepEqual(cat.result.extra.events,{})
 assert.match(cat.result.extra.label,/2 XSD/)
 const full=W.handle({id:3,type:'load',text:payment,version:7,options:opt,trust:true})
 assert.equal(full.result.version,7);assert.equal(full.result.packageLabel,cat.result.extra.label)
 assert.equal(W.handle({id:4,type:'load',text:payment,version:1,options:opt,trust:false}).result.packageLabel,'XSD não escolhido')
 const idx=W.handle({id:5,type:'index',text:payment,version:1,options:opt})
 assert.deepEqual(Object.keys(idx.result),['events','receipts'])
 assert.equal(idx.result.events[0].code,'S-1210')
 assert.deepEqual(W.handle({id:6,type:'catalog',folder:path.join(os.tmpdir(),'nao-existe-bosque')}),{id:6,error:true})
 // Uma pasta inválida descarta o pacote anterior
 assert.equal(W.handle({id:7,type:'load',text:payment,version:1,options:opt,trust:true}).result.packageLabel,'XSD não escolhido')
 assert.deepEqual(W.handle({id:8,type:'catalog',trust:true,book:path.join(os.tmpdir(),'nao-existe.json')}),{id:8,result:null})
 tmp(d=>{
  const f=path.join(d,'livro.json');fs.writeFileSync(f,'{}')
  assert.deepEqual(W.handle({id:9,type:'catalog',trust:true,book:f}),{id:9,error:true})
  assert.deepEqual(W.handle({id:10,type:'catalog',trust:false,book:f}),{id:10,result:null})
 })
})

test('Worker · thread real responde pela porta',async()=>{
 const {Worker}=require('node:worker_threads')
 const w=new Worker(path.join(root,'dist/worker.js'))
 try{
  const answer=await new Promise((ok,fail)=>{w.once('message',ok);w.once('error',fail);w.postMessage({id:42,type:'index',text:payment,version:1,options:opt})})
  assert.equal(answer.id,42);assert.equal(answer.result.events[0].code,'S-1210')
 }finally{await w.terminate()}
})

test('Domínio · evento fora do catálogo, título vazio, tabulação e namespaces aninhados',()=>{
 const odd=parse(wrap('evtNovo','<ideEvento><perApur>2026-02</perApur></ideEvento>'))
 assert.deepEqual([odd.events[0].code,odd.events[0].title,odd.events[0].type],['evtNovo','Evento sem código catalogado','Evento'])
 assert.equal(odd.events[0].month,'Fevereiro de 2026')
 const extra={label:'Pacote',events:{[NS+'evtNovo/v_S_01_03_00']:['S-9001','']},fields:{}}
 const named=parse(wrap('evtNovo',''),extra).events[0]
 assert.deepEqual([named.code,named.type],['S-9001','Judicial'])
 assert.deepEqual(named.groups['Evento atual'],[['S-9001','S-9001']])
 const tabbed=D.analyze('<a><b/></a>',1,{...opt,spaces:false})
 assert.equal(tabbed.projection.text,'<a>\n\t<b/>\n</a>')
 assert.equal(D.analyze('<a><b/></a>',1,{...opt,tab:2}).projection.text,'<a>\n  <b/>\n</a>')
 const mixed=parse(wrap('evtPgtos','<x:outro xmlns:x="urn:outro"><ideEvento xmlns="'+NS+'evtPgtos/v_S_01_03_00"><tpAmb>1</tpAmb></ideEvento></x:outro>'))
 const inner=mixed.nodes.find(n=>n.local==='tpAmb')
 assert.equal(mixed.help[inner.id],undefined)
 assert.equal(mixed.guide.index[inner.id],undefined)
})

test('Domínio · vínculo exige chave, origem, demonstrativo e referência',()=>{
 const p=parse(payment).events[0],pay=p.payments[0]
 const list=parse(fs.readFileSync('dados/vinculos/origem_reduzida.xml','utf8')).events
 assert.equal(D.locate(p,pay,list).length,1)
 for(const change of [{source:''},{dm:''},{ref:''}])assert.deepEqual(D.locate(p,{...pay,...change},list),[],JSON.stringify(change))
 for(let i=0;i<p.key.length;i++){
  const key=p.key.slice();key[i]=''
  assert.deepEqual(D.locate({...p,key},pay,list),[],'chave '+i)
 }
 assert.deepEqual(D.locate(p,pay,list.map(e=>({...e,version:'S-1.2'}))),[])
 assert.deepEqual(D.locate(p,pay,list.map(e=>({...e,ref:'2026-08'}))),[])
 assert.deepEqual(D.locate(p,pay,list.map(e=>({...e,code:'S-1202'}))),[])
 const hit=D.locate(p,pay,list)[0]
 assert.equal(hit.event,list[0]);assert.equal(hit.id,list[0].demos[0].id)
})

test('Domínio · estado do recibo em cada combinação',()=>{
 const R=[{uid:'A',nr:'100'},{uid:'B',nr:'200'}]
 const e=(o)=>({uid:'',base:'',prior:'',removed:'',code:'S-1200',...o})
 assert.equal(D.receiptState(e({uid:'A'}),e({uid:'B'}),[e({removed:'100'})],R),'Exclusão referenciada · confira o retorno')
 assert.equal(D.receiptState(e({uid:'A'}),e({uid:'B'}),[e({prior:'100'})],R),'Retificação referenciada · confira o retorno')
 assert.equal(D.receiptState(e({uid:'X'}),e({uid:'B'}),[e({removed:'100'}),e({prior:'100'})],R),'Arquivo localizado')
 assert.equal(D.receiptState(e({base:'200'}),e({uid:'B'}),[],R),'Retorno localizado · recibo vinculado')
 assert.equal(D.receiptState(e({base:'201'}),e({uid:'B'}),[],R),'Incompatível')
 assert.equal(D.receiptState(e({base:'200'}),e({uid:'Z'}),[],R),'Arquivo localizado')
 assert.equal(D.receiptState(e({uid:'A'}),e({base:'100'}),[],R),'Arquivo localizado · recibo vinculado')
 assert.equal(D.receiptState(e({uid:'A'}),e({base:'101'}),[],R),'Incompatível')
 assert.equal(D.receiptState(e({uid:'Q'}),e({base:'100'}),[],R),'Arquivo localizado')
 assert.equal(D.receiptState(e({prior:'9'}),e({}),[],R),'Retificação · confira o recibo')
 assert.equal(D.receiptState(e({code:'S-5002'}),e({}),[],R),'Retorno candidato · confira o recibo')
 assert.equal(D.receiptState(e({code:'S-1500'}),e({}),[],R),'Arquivo localizado')
})

test('Domínio · ajuda vinda somente do pacote local em outra revisão',()=>{
 const ns=NS+'evtPgtos/v_S_01_02_00'
 const extra={label:'L',events:{},fields:{[ns+'|evtPgtos/campoX']:['Tipo xs:string','Ocorrências locais 1 a 1.']}}
 const m=parse(wrap('evtPgtos','<campoX>1</campoX><outro>2</outro>','v_S_01_02_00'),extra)
 const x=m.nodes.find(n=>n.local==='campoX'),y=m.nodes.find(n=>n.local==='outro')
 assert.equal(m.events[0].version,'S-1.2')
 assert.deepEqual(m.help[x.id],['campoX','','Tipo xs:string\nOcorrências locais 1 a 1.'])
 assert.equal(m.help[y.id],undefined)
 assert.equal(m.hints[x.id],undefined)
 assert.deepEqual(Object.keys(m.guide.fields),[])
})

test('Conhecimento · campo só do XSD local, códigos sem definição e tabela sem nome',()=>{
 const g=K.lookup()
 K.record(g,'evtNovo/@Chave',{},'Chave','v',undefined,['Linha local'])
 assert.deepEqual([g.fields['evtNovo/@Chave'].kind,g.fields['evtNovo/@Chave'].type,g.fields['evtNovo/@Chave'].count,g.fields['evtNovo/@Chave'].label,g.fields['evtNovo/@Chave'].title],['A','-','—','XSD local','Chave'])
 assert.deepEqual(g.fields['evtNovo/@Chave'].extra,['Linha local'])
 assert.deepEqual(g.fields['evtNovo/@Chave'].refs,[])
 assert.deepEqual(Object.keys(g.fields['evtNovo/@Chave'].ruleNotes),[])
 K.record(g,'evtNovo/item',{},'item','',undefined,[])
 assert.equal(g.fields['evtNovo/item'].kind,'E')
 assert.equal(K.record(g,'evtNovo/nada',{},'nada',''),undefined)
 assert.equal(g.fields['evtNovo/nada'],undefined)
 const book={revision:'NT teste',source:'Fonte teste',rules:{R1:'Regra do livro'},tables:{'77':{'5':'Cinco'}},fields:{
  'evtX/a':{kind:'E',type:'N',count:'1',codes:['1','2','999'],definitions:{'1':'Um'},rules:['R1','REGRA_VALIDA_CNPJ','R_DESCONHECIDA'],tables:['77','01']},
 }}
 K.record(g,'evtX/a',{},'tpInsc','5',book)
 const f=g.fields['evtX/a']
 assert.deepEqual({...f.options},{'1':'Um','2':'CPF','999':''})
 assert.deepEqual({...f.ruleNotes},{R1:'Regra do livro',REGRA_VALIDA_CNPJ:'A situação da inscrição precisa ser conferida na base da Receita Federal.',R_DESCONHECIDA:''})
 assert.deepEqual(f.refs,['Tabela 77','Tabela 01 · '+corpus.tables['01']])
 assert.equal(f.label,'NT teste');assert.equal(f.source,'Fonte teste')
 assert.deepEqual(g.values['77|5'],{label:'Cinco',dates:undefined})
 assert.equal(g.values['01|5'],undefined)
 const plain=K.lookup({revision:'',source:'',rules:{},tables:{},fields:{'evtX/a':{kind:'E',type:'N',count:'1'}}})
 assert.equal(plain.revision,corpus.revision)
})

const XS='<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema" targetNamespace="'
const evtNs=NS+'evtPgtos/v_S_01_03_00'
const evtXsd=XS+evtNs+'"><xs:element name="eSocial"><xs:complexType><xs:sequence><xs:element name="evtPgtos"><xs:annotation><xs:documentation>Grupo de pagamentos</xs:documentation></xs:annotation><xs:complexType><xs:sequence>'+
 '<xs:element name="ideEvento" minOccurs="0" maxOccurs="2" type="TS_ide"/>'+
 '<xs:element ref="t:extra"/><xs:element/>'+
 '<xs:element name="vrLiq"><xs:simpleType><xs:restriction base="xs:decimal"><xs:totalDigits value="14"/><xs:fractionDigits value="2"/></xs:restriction></xs:simpleType></xs:element>'+
 '</xs:sequence></xs:complexType></xs:element></xs:sequence></xs:complexType></xs:element>'+
 '<xs:simpleType name="TS_ide"><xs:restriction base="xs:string"><xs:enumeration value="A"/><xs:pattern value="[A-Z]"/><xs:length value="1"/></xs:restriction></xs:simpleType></xs:schema>'
const write=(d,f,s)=>{fs.mkdirSync(path.dirname(path.join(d,f)),{recursive:true});fs.writeFileSync(path.join(d,f),s)}

test('Esquemas · leitura recursiva, campos, tipos, referências e metadados',()=>tmp(d=>{
 write(d,'evt/evtPgtos.xsd',evtXsd)
 write(d,'tipos/sem-raiz.xsd',XS+'urn:tipos"><xs:simpleType name="X"><xs:restriction base="xs:string"/></xs:simpleType></xs:schema>')
 write(d,'outro.xsd',XS+'urn:outro"><xs:element name="eSocial"/></xs:schema>')
 write(d,'barras.xsd',XS+'http://x/y/z"><xs:element name="eSocial"/></xs:schema>')
 write(d,'leia.txt','ignorado')
 write(d,'novo.xsd',XS+NS+'evtNovo/v_S_01_03_00"><xs:element name="eSocial"/></xs:schema>')
 const pack=S.collect(d)
 assert.equal(pack.count,5)
 assert.equal(pack.root,fs.realpathSync(d))
 assert.deepEqual(Object.keys(pack.files).sort(),['urn:outro|eSocial','http://x/y/z|eSocial',evtNs+'|eSocial',NS+'evtNovo/v_S_01_03_00|eSocial'].sort())
 assert.equal(pack.extra.events['http://x/y/z'],undefined)
 assert.deepEqual(pack.extra.events[NS+'evtNovo/v_S_01_03_00'],['evtNovo','Evento do pacote local'])
 assert.equal(pack.files[evtNs+'|eSocial'],path.join(fs.realpathSync(d),'evt','evtPgtos.xsd'))
 assert.deepEqual(pack.extra.events[evtNs],D.catalog.evtPgtos)
 assert.equal(pack.extra.events['urn:outro'],undefined)
 const f=pack.extra.fields
 assert.deepEqual(f[evtNs+'|evtPgtos'],['Ocorrências locais 1 a 1. Considere as condições do grupo pai.','Grupo de pagamentos'])
 assert.deepEqual(f[evtNs+'|evtPgtos/ideEvento'],['Tipo TS_ide','Ocorrências locais 0 a 2. Considere as condições do grupo pai.','enumeration · A','pattern · [A-Z]','length · 1'])
 assert.deepEqual(f[evtNs+'|evtPgtos/extra'],['Ocorrências locais 1 a 1. Considere as condições do grupo pai.'])
 assert.deepEqual(f[evtNs+'|evtPgtos/?'],['Ocorrências locais 1 a 1. Considere as condições do grupo pai.'])
 assert.deepEqual(f[evtNs+'|evtPgtos/vrLiq'],['Ocorrências locais 1 a 1. Considere as condições do grupo pai.','totalDigits · 14','fractionDigits · 2'])
 assert.match(pack.extra.label,/^Revisão não declarada · 5 XSD · SHA-256 [0-9a-f]{12}$/)
 assert.equal(pack.extra.label.slice(-12),pack.hash.slice(0,12))
 // O hash depende do caminho relativo e do conteúdo
 const again=S.collect(d)
 assert.equal(again.hash,pack.hash)
 write(d,'leia.xsd.bak','x')
 assert.equal(S.collect(d).hash,pack.hash)
 write(d,'catalogo.json',JSON.stringify({sha256:pack.hash,revisao:'NT 01',vigencia:'2026-01-01',ambiente:7,
  campos:{a:['x'],b:'texto',c:[1],[evtNs+'|evtPgtos']:['Importado']},eventos:{e1:['S-1','T'],e2:['S-1'],e3:[1,2],e4:'x',[evtNs]:['S-1210','Importado']}}))
 const meta=S.collect(d)
 assert.equal(meta.extra.label.split(' · ').slice(0,3).join(' · '),'NT 01 · 2026-01-01 · 5 XSD')
 assert.deepEqual(meta.extra.fields.a,['x']);assert.equal(meta.extra.fields.b,undefined);assert.equal(meta.extra.fields.c,undefined)
 assert.deepEqual(meta.extra.fields[evtNs+'|evtPgtos'],['Importado','Ocorrências locais 1 a 1. Considere as condições do grupo pai.','Grupo de pagamentos'])
 assert.deepEqual(meta.extra.events.e1,['S-1','T']);for(const k of ['e2','e3','e4'])assert.equal(meta.extra.events[k],undefined)
 assert.deepEqual(meta.extra.events[evtNs],['S-1210','Importado'])
 write(d,'catalogo.json',JSON.stringify({revisao:'R'.repeat(300)}))
 assert.equal(S.collect(d).extra.label.indexOf(' · 5 XSD'),180)
 write(d,'catalogo.json',JSON.stringify({}))
 assert.match(S.collect(d).extra.label,/^Revisão não declarada/)
 write(d,'catalogo.json',JSON.stringify({sha256:'0'.repeat(64)}))
 assert.throws(()=>S.collect(d),/Revisão modificada/)
 fs.rmSync(path.join(d,'catalogo.json'));fs.mkdirSync(path.join(d,'catalogo.json'))
 assert.match(S.collect(d).extra.label,/^Revisão não declarada/)
}))

test('Esquemas · pastas inválidas',()=>tmp(d=>{
 assert.throws(()=>S.collect(d),/Nenhum esquema/)
 write(d,'a/b/c/d/e/f/g/h.xsd',evtXsd)
 assert.throws(()=>S.collect(d),/muito profunda/)
 fs.rmSync(path.join(d,'a'),{recursive:true})
 write(d,'a/b/c/d/e/f/ok.xsd',XS+'urn:x"/>')
 assert.equal(S.collect(d).count,1)
 write(d,'ruim.xsd','<xs:schema')
 assert.throws(()=>S.collect(d),/XSD ilegível/)
 write(d,'ruim.xsd','<outro/>')
 assert.throws(()=>S.collect(d),/XSD ilegível/)
 write(d,'ruim.xsd',XS+'urn:x"><xs:element name="r"/></xs:schema>')
 write(d,'dup.xsd',XS+'urn:x"><xs:element name="r"/></xs:schema>')
 assert.throws(()=>S.collect(d),/Mais de uma revisão/)
}))

test('Esquemas · limite de arquivos',()=>tmp(d=>{
 for(let i=0;i<500;i++)write(d,'s'+String(i).padStart(3,'0')+'.xsd',XS+'urn:'+i+'"/>')
 assert.equal(S.collect(d).count,500)
 write(d,'s500.xsd',XS+'urn:500"/>')
 assert.throws(()=>S.collect(d),/grande demais/)
}))

test('Esquemas · limite de bytes sem ler o arquivo grande',()=>tmp(d=>{
 write(d,'a.xsd',XS+'urn:a"/>')
 fs.closeSync(fs.openSync(path.join(d,'b.xsd'),'w'));fs.truncateSync(path.join(d,'b.xsd'),70000000-fs.statSync(path.join(d,'a.xsd')).size)
 assert.throws(()=>S.collect(d),/XSD ilegível/)
 fs.truncateSync(path.join(d,'b.xsd'),70000001-fs.statSync(path.join(d,'a.xsd')).size)
 assert.throws(()=>S.collect(d),/grande demais/)
}))

const unix={skip:process.platform==='win32'&&'Java simulado por script de shell'}
async function fakeJava(script,run){
 return tmpAsync(async d=>{
  if(script!==null){fs.mkdirSync(path.join(d,'bin'));fs.writeFileSync(path.join(d,'bin','java'),'#!/bin/sh\n'+script+'\n',{mode:0o755})}
  const before=process.env.JAVA_HOME
  process.env.JAVA_HOME=d
  try{return await run()}finally{if(before===undefined)delete process.env.JAVA_HOME;else process.env.JAVA_HOME=before}
 })
}
test('Validação · respostas do processo Java',unix,async()=>{
 const pack=S.collect('test/schema'),doc='<pagamento xmlns="urn:teste:bosque">\n<valor>\nx</valor></pagamento>',n=X.read(doc).nodes[0]
 const run=(script,limit)=>fakeJava(script,()=>S.validate(pack,n,doc,limit))
 assert.deepEqual(await run('cat >/dev/null; echo "  OK  "'),{status:'Válido'})
 assert.deepEqual(await run('cat >/dev/null; echo "OK!"'),{status:'Confira o pacote e o Java 11+'})
 assert.deepEqual(await run('cat >/dev/null; echo "x INVALID 1 1 a"'),{status:'Confira o pacote e o Java 11+'})
 assert.deepEqual(await run('cat >/dev/null; echo "INVALID 3 2 cvc-complex-type.2.4.a"'),{status:'Incompatível',at:doc.lastIndexOf('x'),reason:'Confira a ordem, os grupos e os campos exigidos. Regra cvc-complex-type.2.4.a.'})
 assert.deepEqual(await run('cat >/dev/null; echo "INVALID 2 1 cvc-datatype-valid.1.2.1"'),{status:'Incompatível',at:doc.indexOf('<valor>'),reason:'Confira o tipo, os limites e o formato do valor. Regra cvc-datatype-valid.1.2.1.'})
 assert.equal((await run('cat >/dev/null; echo "INVALID 9 900 x"')).at,doc.length)
 assert.equal((await run('cat >/dev/null; echo "INVALID 1 5 x"')).at,3)
 assert.equal((await run('echo "OK"; echo "parcial" 1>&2'))?.status,'Válido')
 assert.deepEqual(await run('exec sleep 5',150),{status:'Tempo limite do XSD'})
 assert.deepEqual(await run(null),{status:'Java 11+ indisponível'})
 const big='<pagamento xmlns="urn:teste:bosque"><valor>'+'1'.repeat(3000000)+'</valor></pagamento>'
 assert.deepEqual(await fakeJava('exec 0<&-; sleep 0.3',()=>S.validate(pack,X.read(big).nodes[0],big)),{status:'Confira o pacote e o Java 11+'})
 await tmpAsync(async out=>{
  const file=path.join(out,'args')
  process.env.BOSQUE_ARGS=file
  try{assert.deepEqual(await fakeJava('printf "%s\\n" "$@" "$(pwd)" > "$BOSQUE_ARGS"; cat > "$BOSQUE_ARGS.in"; echo OK',()=>S.validate(pack,n,doc)),{status:'Válido'})}
  finally{delete process.env.BOSQUE_ARGS}
  assert.deepEqual(fs.readFileSync(file,'utf8').trim().split('\n'),['-Xmx192m','-cp',path.join(root,'vendor'),'Validator',pack.root,pack.files['urn:teste:bosque|pagamento'],fs.realpathSync(path.join(root,'vendor'))])
  assert.equal(fs.readFileSync(file+'.in','utf8'),doc)
 })
})
test('Validação · executável do Windows e Java do PATH',unix,async()=>{
 const pack=S.collect('test/schema'),doc='<pagamento xmlns="urn:teste:bosque"><valor>1</valor></pagamento>',n=X.read(doc).nodes[0]
 const platform=Object.getOwnPropertyDescriptor(process,'platform')
 Object.defineProperty(process,'platform',{value:'win32'})
 try{assert.deepEqual(await fakeJava('echo OK',()=>S.validate(pack,n,doc)),{status:'Java 11+ indisponível'})}
 finally{Object.defineProperty(process,'platform',platform)}
 const before=process.env.JAVA_HOME,pathBefore=process.env.PATH
 delete process.env.JAVA_HOME
 try{
  process.env.PATH=''
  assert.deepEqual(await S.validate(pack,n,doc),{status:'Java 11+ indisponível'})
 }finally{if(before!==undefined)process.env.JAVA_HOME=before;process.env.PATH=pathBefore}
})

test('XML · declaração SGML, fechamento trocado, comentários entre filhos e CRLF',()=>{
 assert.deepEqual(X.read('<!FOO><a/>').issues.map(i=>i.message),['Declaração não permitida.'])
 assert.deepEqual(X.read('<a><!FOO></a>').issues,[{at:8,kind:'XML',message:'Declaração não permitida. Último grupo aberto na posição 1.'}])
 const swapped=X.read('<a><b></a></b>')
 assert.equal(swapped.issues.length,1)
 assert.match(swapped.issues[0].message,/^Confira o fechamento das tags.*Último grupo aberto na posição 4\.$/)
 const r=X.read('<a  b = "1"\tc=\'2\'/>')
 assert.deepEqual(r.nodes[0].attrs,[{name:'b',start:4,end:11,value:'1'},{name:'c',start:12,end:17,value:'2'}])
 for(const xml of ['<a><b/><!--c--></a>','<a><!--c--><b/></a>','<a><b/><?pi x?></a>'])assert.equal(X.project(xml,X.read(xml)).text,xml)
 assert.equal(X.project('<a> <b/> </a>',X.read('<a> <b/> </a>')).text,'<a>\n    <b/>\n</a>')
 const d=X.difference('x\r\ny','x\rz\ny')
 assert.deepEqual(d,{a:1,b:3,text:'\rz\n'})
 assert.deepEqual(X.difference('a\nb','aX\nb'),{a:1,b:1,text:'X'})
 assert.deepEqual(X.difference('\ud83c\udf40','\ud83c\udf41'),{a:0,b:2,text:'\ud83c\udf41'})
 assert.equal(X.translate([{src:0,dst:0},{src:10,dst:20}],15),25)
 assert.equal(X.translate([{src:0,dst:0},{src:10,dst:20}],8),8)
 assert.equal(X.translate([{src:0,dst:0},{src:10,dst:12}],11),13)
 assert.equal(X.translate([{src:5,dst:0}],2),0)
})

test('Conhecimento · sinônimos, incidências, título, repetição, valores de tabela e atributos',()=>{
 const g=K.lookup()
 const categ=Object.keys(corpus.fields).find(k=>k.endsWith('/categOrig'))
 K.record(g,categ,{},'categOrig','')
 assert.equal(g.fields[categ].options['101'],require(root+'/vendor/codigos.json').codCateg['101'])
 const defs=require(root+'/vendor/codigos.json')
 const cs='evtCS/infoCS/ideEstab/ideLotacao/basesRemun/indIncid',fgts=Object.keys(corpus.fields).find(k=>k.startsWith('evtBasesFGTS/')&&k.endsWith('/indIncid'))
 K.record(g,cs,{},'indIncid','');K.record(g,fgts,{},'indIncid','')
 assert.notDeepEqual(defs.indIncidCS,defs.indIncidFGTS)
 for(const [k,d] of [[cs,defs.indIncidCS],[fgts,defs.indIncidFGTS]])for(const c of corpus.fields[k].codes||Object.keys(d))assert.equal(g.fields[k].options[c],d[c]||'',k+' '+c)
 const contr='evtProcTrab/ideTrab/infoContr/tpContr'
 K.record(g,contr,{},'tpContr','')
 assert.equal(g.fields[contr].title,'Situação do contrato no processo')
 assert.equal(g.fields[contr].options['9'],'Unificação de contratos')
 const other=Object.keys(corpus.fields).find(k=>k!==contr&&k.endsWith('/tpContr'))
 K.record(g,other,{},'tpContr','')
 assert.equal(g.fields[other].title,corpus.labels.tpContr)
 assert.notEqual(g.fields[other].title,'Situação do contrato no processo')
 K.record(g,'evtPgtos/ideEvento/tpAmb',{},'tpAmb','',undefined,undefined,'Título dado')
 K.record(g,'evtPgtos/ideEvento/tpAmb',{},'tpAmb','',undefined,undefined,'Outro título')
 assert.equal(g.fields['evtPgtos/ideEvento/tpAmb'].title,'Título dado')
 K.record(g,'evtPgtos/ideEvento/procEmi',{},'semRotulo','')
 assert.equal(g.fields['evtPgtos/ideEvento/procEmi'].title,'semRotulo')
 assert.deepEqual(Object.keys(g.fields['evtPgtos/ideEvento/procEmi'].ruleNotes),[])
 // Valores das tabelas: limite de 24 caracteres
 const key='evtInfoEmpregador/ideEmpregador/tpInsc',t=corpus.fields[key].tables[0]
 const v24='x'.repeat(24),v25='x'.repeat(25)
 const book={revision:'R',source:'F',rules:{},fields:{[key]:corpus.fields[key]},tables:{[t]:{[v24]:'Vinte e quatro',[v25]:'Vinte e cinco','1':'Um'}}}
 const gb=K.lookup(book)
 K.record(gb,key,{},'tpInsc',v24,book);K.record(gb,key,{},'tpInsc',v25,book);K.record(gb,key,{},'tpInsc','',book);K.record(gb,key,{},'tpInsc','1',book)
 assert.deepEqual(Object.keys(gb.values).sort(),[t+'|1',t+'|'+v24].sort())
 assert.deepEqual(gb.values[t+'|1'],{label:'Um',dates:undefined})
 const gc=K.lookup(),code=Object.keys(corpus.dates[t])[0]
 K.record(gc,key,{},'tpInsc',code);K.record(gc,key,{},'tpInsc','nada')
 assert.deepEqual(Object.keys(gc.values),[t+'|'+code])
 assert.deepEqual(gc.values[t+'|'+code],{label:undefined,dates:corpus.dates[t][code]})
 K.record(gc,'evtNovo/sem',{},'sem','1',undefined,['local'])
 assert.deepEqual(Object.keys(gc.values),[t+'|'+code])
 // Atributos: sem prefixo e sem xmlns
 const gi=K.lookup(),ns='urn:ns'
 const n={id:5,local:'raiz',value:'',attrs:['xmlns','xmlns:x','x:y','Id','b'].map(name=>({name,value:'v'}))}
 const local={}
 for(const k of ['raiz','raiz/@xmlns','raiz/@xmlns:x','raiz/@x:y','raiz/@Id','raiz/@b'])local[ns+'|'+k]=['l '+k]
 local['raiz/@Id']=['sem namespace']
 K.includeNode(gi,n,'raiz',ns,local,undefined,'Raiz')
 assert.deepEqual(gi.index,{5:'raiz'})
 assert.deepEqual(Object.keys(gi.fields).sort(),['raiz','raiz/@Id','raiz/@b'])
 assert.deepEqual(gi.fields['raiz/@Id'].extra,['l raiz/@Id'])
 assert.equal(gi.fields.raiz.title,'Raiz')
 assert.equal(gi.fields['raiz/@b'].title,'b')
})

test('Esquemas · hash ordenado por caminho relativo e conteúdo',()=>tmp(d=>{
 const names=['c','a','B','é','f','Z'].map(x=>x+'.xsd')
 for(const n of names)write(d,n,XS+'urn:'+n+'"/>')
 write(d,'sub/z.xsd',XS+'urn:z"/>')
 const {createHash}=require('node:crypto'),h=createHash('sha256')
 for(const rel of [...names].sort().concat('sub/z.xsd').sort((a,b)=>a.localeCompare(b,'en')))h.update(rel).update('\0').update(fs.readFileSync(path.join(d,rel)))
 assert.equal(S.collect(d).hash,h.digest('hex'))
}))

test('Esquemas · tipos nomeados, irmãos colados, limites do grupo e textos longos',()=>tmp(d=>{
 const long='D'.repeat(600),val='V'.repeat(150)
 const enums=Array.from({length:80},(_,i)=>'<xs:enumeration value="e'+i+'"/>').join('')
 write(d,'a.xsd',XS+evtNs+'"><xs:element name="eSocial"><xs:complexType><xs:sequence>'+
  '<xs:element name="tc" type="Tc"/><xs:documentation>Colado</xs:documentation>'+
  '<xs:element name="ts" type="x:Ta"/>'+
  '<xs:element name="muitos"><xs:simpleType><xs:restriction base="xs:string">'+enums+'</xs:restriction></xs:simpleType></xs:element>'+
  '<xs:element name="docs"><xs:annotation><xs:documentation>'+long+'</xs:documentation><xs:documentation/><xs:appinfo>Info</xs:appinfo></xs:annotation>'+
  '<xs:simpleType><xs:restriction base="xs:string"><xs:maxLength value="'+val+'"/><xs:minLength value="1"/><xs:minInclusive value="0"/><xs:maxInclusive value="9"/></xs:restriction></xs:simpleType></xs:element>'+
  '</xs:sequence></xs:complexType></xs:element>'+
  '<xs:complexType name="Tc"><xs:annotation><xs:documentation>Complexo</xs:documentation></xs:annotation></xs:complexType>'+
  '<xs:simpleType name="Ta"/><xs:documentation>Solta</xs:documentation><xs:simpleType name="Tb"><xs:restriction base="xs:string"><xs:enumeration value="B"/></xs:restriction></xs:simpleType>'+
  '</xs:schema>')
 write(d,'b.xsd',XS+NS+'evtRemun/v_S_01_03_00"><xs:element name="outro"><xs:complexType><xs:sequence><xs:element name="x"/></xs:sequence></xs:complexType></xs:element></xs:schema>')
 const p=S.collect(d),f=p.extra.fields,occ='Ocorrências locais 1 a 1. Considere as condições do grupo pai.'
 assert.deepEqual(f[evtNs+'|tc'],['Tipo Tc',occ,'Complexo'])
 assert.deepEqual(f[evtNs+'|ts'],['Tipo x:Ta',occ])
 assert.equal(f[evtNs+'|muitos'].length,1+67)
 assert.equal(f[evtNs+'|muitos'].at(-1),'enumeration · e66')
 assert.deepEqual(f[evtNs+'|docs'],[occ,'D'.repeat(550),'maxLength · '+'V'.repeat(100),'minLength · 1','minInclusive · 0','maxInclusive · 9'])
 assert.equal(p.extra.events[NS+'evtRemun/v_S_01_03_00'],undefined)
 assert.deepEqual(Object.keys(f).filter(k=>k.includes('evtRemun')),[])
 assert.deepEqual(Object.keys(p.files).sort(),[evtNs+'|eSocial',NS+'evtRemun/v_S_01_03_00|outro'].sort())
}))

test('Esquemas · metadados com tipos mistos e limite de tamanho',()=>tmp(d=>{
 write(d,'a.xsd',XS+'urn:a"/>')
 write(d,'catalogo.json',JSON.stringify({campos:{d:['x',1],e:[1,'x'],ok:['y']},eventos:{e5:['S-1',2],e6:[2,'S-1'],e7:['S-2','T']}}))
 const m=S.collect(d)
 assert.deepEqual(Object.keys(m.extra.fields),['ok']);assert.deepEqual(Object.keys(m.extra.events),['e7'])
 const pad=(s,n=5000000)=>s+' '.repeat(n-Buffer.byteLength(s))
 write(d,'catalogo.json',pad(JSON.stringify({sha256:'0'})))
 assert.equal(fs.statSync(path.join(d,'catalogo.json')).size,5000000)
 assert.match(S.collect(d).extra.label,/^Revisão não declarada/)
 write(d,'catalogo.json',pad(JSON.stringify({sha256:'0'}),4999999))
 assert.throws(()=>S.collect(d),/Revisão modificada/)
}))

test('Validação · Windows, saída de erro ignorada, processo encerrado e temporizador liberado',unix,async()=>{
 const pack=S.collect('test/schema'),doc='<pagamento xmlns="urn:teste:bosque"><valor>1</valor></pagamento>',n=X.read(doc).nodes[0]
 await tmpAsync(async d=>{
  fs.mkdirSync(path.join(d,'bin'));fs.writeFileSync(path.join(d,'bin','java.exe'),'#!/bin/sh\ncat >/dev/null; echo OK\n',{mode:0o755})
  const platform=Object.getOwnPropertyDescriptor(process,'platform'),before=process.env.JAVA_HOME
  Object.defineProperty(process,'platform',{value:'win32'});process.env.JAVA_HOME=d
  try{assert.deepEqual(await S.validate(pack,n,doc),{status:'Válido'})}
  finally{Object.defineProperty(process,'platform',platform);if(before===undefined)delete process.env.JAVA_HOME;else process.env.JAVA_HOME=before}
 })
 assert.deepEqual(await fakeJava('cat >/dev/null; head -c 300000 /dev/zero 1>&2; echo OK',()=>S.validate(pack,n,doc,4000)),{status:'Válido'})
 await tmpAsync(async out=>{
  const pidFile=path.join(out,'pid')
  process.env.BOSQUE_PID=pidFile
  try{assert.deepEqual(await fakeJava('echo $$ > "$BOSQUE_PID"; exec sleep 3',()=>S.validate(pack,n,doc,150)),{status:'Tempo limite do XSD'})}
  finally{delete process.env.BOSQUE_PID}
  const pid=+fs.readFileSync(pidFile,'utf8')
  const alive=()=>{try{process.kill(pid,0);return true}catch{return false}}
  for(let i=0;i<40&&alive();i++)await new Promise(ok=>setTimeout(ok,10))
  assert.equal(alive(),false)
 })
 const real={set:global.setTimeout,clear:global.clearTimeout},made=[],cleared=[]
 global.setTimeout=(...a)=>{const t=real.set(...a);made.push(t);return t}
 global.clearTimeout=t=>{cleared.push(t);real.clear(t)}
 try{
  await fakeJava('cat >/dev/null; echo OK',()=>S.validate(pack,n,doc,60000))
  await fakeJava(null,()=>S.validate(pack,n,doc,60000))
 }finally{global.setTimeout=real.set;global.clearTimeout=real.clear}
 assert.equal(made.length,2);assert.deepEqual(cleared,made)
})

test('Validação · linhas com vários dígitos e linha além do fim',unix,async()=>{
 const pack=S.collect('test/schema'),n=X.read('<pagamento xmlns="urn:teste:bosque"/>').nodes[0]
 const doc=Array.from({length:14},(_,i)=>'L'+i).join('\n')
 const run=(line,col,text=doc)=>fakeJava('cat >/dev/null; echo "INVALID '+line+' '+col+' x"',()=>S.validate(pack,n,text))
 assert.equal((await run(12,2)).at,doc.indexOf('L11'))
 assert.equal((await run(20,1)).at,doc.indexOf('L13'))
 assert.equal((await run(2,1,'\n<a/>')).at,1)
 assert.equal((await run(3,1,'\n<a/>')).at,1)
})

test('Domínio · guardas do vínculo valem mesmo quando o candidato repete os vazios',()=>{
 const key=['2','1','123','999']
 const ev=(o={})=>({code:'S-1200',ref:'2026-09',version:'S-1.3',key,demos:[{dm:'1',id:7}],...o})
 const base={key,version:'S-1.3'},pay={source:'S-1200',dm:'1',ref:'2026-09'}
 assert.deepEqual(D.locate(base,pay,[ev()]).map(h=>h.id),[7])
 const blank=['2','','123','999']
 assert.deepEqual(D.locate({...base,key:blank},pay,[ev({key:blank})]),[])
 assert.deepEqual(D.locate(base,{...pay,source:''},[ev({code:''})]),[])
 assert.deepEqual(D.locate(base,{...pay,dm:''},[ev({demos:[{dm:'',id:8}]})]),[])
 assert.deepEqual(D.locate(base,{...pay,ref:''},[ev({ref:''})]),[])
 const R=[{uid:'A',nr:'100'}],e=o=>({uid:'',base:'',prior:'',removed:'',code:'S-1200',...o})
 assert.equal(D.receiptState(e({uid:'A'}),e({}),[e({prior:'999'}),e({removed:'998'})],R),'Arquivo localizado')
})
