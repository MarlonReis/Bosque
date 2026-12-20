// Teste de aprovação do domínio. Cada XML do corpus exercita um ramo da análise.
// Para regravar depois de uma mudança intencional: BOSQUE_SNAPSHOT=1 node --test test/aprovacao.test.cjs
const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),path=require('node:path')
const root=process.env.TEST_ROOT||process.cwd()
const D=require(root+'/dist/domain')
const file=path.join(__dirname,'snapshots','dominio.json')
const opt={tab:1,hints:true,mask:true,inspect:true,fox:true,guides:true}
const NS='http://www.esocial.gov.br/schema/evt/'
const ns=(evt,ver='v_S_01_03_00')=>NS+evt+'/'+ver
const doc=(evt,body,{ver,id='ID1',attrs=''}={})=>'<eSocial xmlns="'+ns(evt,ver)+'"><'+evt+' Id="'+id+'"'+attrs+'>'+body+'</'+evt+'></eSocial>'
const ide=({retif='1',recibo,per='2026-09',amb='2',proc='1'}={})=>'<ideEvento><indRetif>'+retif+'</indRetif>'+(recibo?'<nrRecibo>'+recibo+'</nrRecibo>':'')+(per?'<perApur>'+per+'</perApur>':'')+(amb?'<tpAmb>'+amb+'</tpAmb>':'')+'<procEmi>'+proc+'</procEmi><verProc>1</verProc></ideEvento>'
const emp='<ideEmpregador><tpInsc>1</tpInsc><nrInsc>12345678</nrInsc></ideEmpregador>'
const pg=({dt='2026-09-05',tp='1',ref='2026-09',dm='1',vr='10.00'}={})=>'<infoPgto>'+(dt===null?'':'<dtPgto>'+dt+'</dtPgto>')+(tp===null?'':'<tpPgto>'+tp+'</tpPgto>')+(ref===null?'':'<perRef>'+ref+'</perRef>')+(dm===null?'':'<ideDmDev>'+dm+'</ideDmDev>')+(vr===null?'':'<vrLiq>'+vr+'</vrLiq>')+'</infoPgto>'
const benef=(...p)=>'<ideBenef><cpfBenef>00000000000</cpfBenef>'+p.join('')+'</ideBenef>'
const s1210=(o={},...p)=>doc('evtPgtos',ide(o)+emp+benef(...(p.length?p:[pg()])),o)

const corpus={
 'S-1210 completo':s1210({},pg(),pg({dm:'2',vr:'1.99',tp:'2'}),'<x:infoPgto xmlns:x="urn:outro"><x:vrLiq>5</x:vrLiq></x:infoPgto>')+'',
 'S-1210 com IR e inscrição fora do empregador':doc('evtPgtos',ide()+emp+'<ideBenef><cpfBenef>1</cpfBenef><tpInsc>2</tpInsc><nrInsc>9</nrInsc>'+pg()+'</ideBenef><infoIRComplem><perAnt/></infoIRComplem>'),
 'S-1210 datas':s1210({},pg({dt:'2026-9-05'}),pg({dt:'x2026-09-05'}),pg({dt:'2026-09-05x'}),pg({dt:'2026-13-01'}),pg({dt:'2026-02-30'}),pg({dt:null}),pg({dt:'2026-10-01'})),
 'S-1210 emissor 2':s1210({proc:'2'},pg({dt:'2026-10-01'})),
 'S-1210 emissor 4':s1210({proc:'4'},pg({dt:'2026-10-01'})),
 'S-1210 emissor 22':s1210({proc:'22'},pg({dt:'2026-10-01'})),
 'S-1210 emissor 3':s1210({proc:'3'},pg({dt:'2026-10-01'})),
 'S-1210 sem apuração':s1210({per:''},pg({dt:'2026-10-01'})),
 'S-1210 origens e vínculos':s1210({},pg({tp:'9'}),pg({tp:'constructor'}),pg({tp:null}),pg({dm:null}),pg({ref:null}),pg({dm:'',ref:''}),pg({tp:'3'}),pg({tp:'4'}),pg({tp:'5'})),
 'S-1210 valores':s1210({},pg({vr:null}),pg({vr:'1,00'}),pg({vr:'0.01'})),
 'S-1210 sem valores':s1210({},pg({vr:null}),pg({vr:'x'})),
 'S-1210 sem pagamentos':s1210({},''),
 'S-1210 sem beneficiário':doc('evtPgtos',ide()+emp),
 'S-1210 retificação sem recibo':s1210({retif:'2'}),
 'S-1210 retificação com recibo':s1210({retif:'2',recibo:'1.2.3'}),
 'S-1200 retificação sem recibo':doc('evtRemun',ide({retif:'2'})+emp+'<ideTrabalhador><cpfTrab>1</cpfTrab></ideTrabalhador><dmDev><ideDmDev>A</ideDmDev></dmDev><dmDev><ideDmDev>B</ideDmDev><infoPerApur><ideEstabLot><itensRemun><codRubr>1</codRubr><vrRubr>2</vrRubr></itensRemun></ideEstabLot></infoPerApur><infoPerAnt/></dmDev><dmDev/><y:dmDev xmlns:y="urn:y"><y:ideDmDev>Z</y:ideDmDev></y:dmDev>'),
 'S-1210 revisão anterior':s1210({ver:'v_S_01_02_00'}),
 'S-1210 revisão 1.3.1':s1210({ver:'v_S_01_03_01'}),
 'Ambientes':'<lote>'+['1','2','3',''].map(amb=>doc('evtInfoEmpregador',ide({amb})+emp)).join('')+'</lote>',
 'S-1202':doc('evtRmnRPPS',ide()+emp+'<ideTrabalhador><cpfTrab>2</cpfTrab></ideTrabalhador>'),
 'S-1207':doc('evtBenPrRP',ide()+emp+'<ideBenef><cpfBenef>3</cpfBenef></ideBenef>'),
 'S-2299':doc('evtDeslig',ide({per:''})+emp+'<ideVinculo><cpfTrab>4</cpfTrab></ideVinculo><infoDeslig><dtDeslig>2026-08-30</dtDeslig></infoDeslig>'),
 'S-2399':doc('evtTSVTermino',ide({per:''})+emp+'<ideTrabSemVinculo><cpfTrab>5</cpfTrab></ideTrabSemVinculo><infoTSVTermino><dtTerm>2026-07-15</dtTerm></infoTSVTermino>'),
 'S-2416':doc('evtCdBenAlt',ide({per:''})+emp+'<ideBeneficio><cpfBenef>6</cpfBenef></ideBeneficio>'),
 'S-5001':doc('evtBasesTrab',ide()+emp+'<ideTrabalhador><cpfBenef>7</cpfBenef></ideTrabalhador>'),
 'S-5002':doc('evtIrrfBenef',ide()+emp),'S-5003':doc('evtBasesFGTS',ide()+emp),
 'S-5011':doc('evtCS',ide()+emp),'S-5012':doc('evtIrrf',ide()+emp),'S-5013':doc('evtFGTS',ide()+emp),
 'S-1298':doc('evtReabreEvPer',ide()+emp),'S-1299':doc('evtFechaEvPer',ide({retif:'2'})+emp),
 'S-1000':doc('evtInfoEmpregador',ide()+emp),'S-2200':doc('evtAdmissao',ide()+emp),
 'S-3000':doc('evtExclusao',ide()+emp+'<infoExclusao><tpEvento>S-1210</tpEvento><nrRecEvt>1.2.3</nrRecEvt></infoExclusao>'),
 'Recibos':'<lote><retornoEvento xmlns="http://www.esocial.gov.br/schema/evt/retornoEvento/v1" Id="A"><recibo><nrRecibo>1</nrRecibo></recibo></retornoEvento>'+
  '<retornoEvento xmlns="http://www.esocial.gov.br/schema/evt/retornoEvento/v1" Id="B"><recibo/></retornoEvento>'+
  '<retornoEvento xmlns="http://www.esocial.gov.br/schema/evt/retornoEvento/v1"><recibo><nrRecibo>3</nrRecibo></recibo></retornoEvento>'+
  '<retornoEvento xmlns="urn:x" Id="D"><recibo><nrRecibo>4</nrRecibo></recibo></retornoEvento>'+
  '<retorno xmlns="http://www.esocial.gov.br/schema/evt/retornoEvento/v1" Id="E"><recibo><nrRecibo>5</nrRecibo></recibo></retorno>'+
  '<retornoEvento xmlns="http://www.esocial.gov.br/schema/evt/retornoEvento/v1" Id="F"><recibo><x:nrRecibo xmlns:x="urn:x">6</x:nrRecibo></recibo></retornoEvento></lote>',
 'Arquivo base':doc('evtBasesTrab',ide()+'<nrRecArqBase>9</nrRecArqBase>'+emp).replace('<ideEvento><indRetif>1</indRetif>','<ideEvento><indRetif>1</indRetif><nrRecArqBase>9</nrRecArqBase>'),
 'Eventos vizinhos':'<lote>'+s1210({},pg())+doc('evtRemun',ide()+emp+'<dmDev><ideDmDev>7</ideDmDev></dmDev>')+'</lote>',
 'Raiz direta':'<evtPgtos xmlns="'+ns('evtPgtos')+'">'+ide()+'</evtPgtos>',
 'Pai diferente':'<lote xmlns="'+ns('evtPgtos')+'"><evtPgtos>'+ide()+'</evtPgtos></lote>',
 'eSocial de outro namespace':'<eSocial xmlns="urn:x"><evtPgtos xmlns="'+ns('evtPgtos')+'">'+ide()+'</evtPgtos></eSocial>',
 'Evento incompleto':'<eSocial xmlns="'+ns('evtPgtos')+'"><evtPgtos>'+ide(),
 'Namespaces':'<lote>'+[
  'https://www.esocial.gov.br/schema/evt/evtPgtos/v_S_01_03_00','xhttp://www.esocial.gov.br/schema/evt/evtPgtos/v_S_01_03_00',
  'http://www.esocial.gov.br/schema/evt/evtPgtos/v_S_01_03_00x','http://www.esocial.gov.br/schema/evt/evtRemun/v_S_01_03_00',
  'http://www.esocial.gov.br/schema/evt/evtPgtos/v_S_10_02_07'
 ].map(u=>'<eSocial xmlns="'+u+'"><evtPgtos>'+ide()+'</evtPgtos></eSocial>').join('')+'</lote>',
 'Elemento fora da convenção':'<eSocial xmlns="'+ns('pgtos')+'"><pgtos>'+ide()+'</pgtos></eSocial>',
 'Irmãos colados ao evento':'<eSocial xmlns="'+ns('evtRemun')+'"><dmDev/><evtRemun>'+ide()+emp+'<dmDev><ideDmDev>1</ideDmDev></dmDev></evtRemun><dmDev><ideDmDev>2</ideDmDev></dmDev></eSocial>',
 'Pagamento fora do S-1210':doc('evtBenPrRP',ide()+emp+'<ideBenef><cpfBenef>3</cpfBenef><infoPgto><vrLiq>1</vrLiq><ideDmDev>1</ideDmDev></infoPgto></ideBenef>'),
 'S-1210 campos de pagamento fora do grupo':doc('evtPgtos',ide()+emp+benef(pg())+'<infoIRComplem><perRef>2026-01</perRef><ideDmDev>9</ideDmDev><tpPgto>1</tpPgto></infoIRComplem>'),
 'Nomes do protótipo':doc('evtPgtos',ide()+emp+'<toString>1</toString><constructor>2</constructor>'+benef('<infoPgto><toString>1</toString><hasOwnProperty>2</hasOwnProperty><vrLiq>1.00</vrLiq></infoPgto>')),
 'Meses':'<lote>'+['2026','2026-00','2026-12','2026-13','x2026-01','2026-01x','202-01','2026-1'].map(per=>doc('evtInfoEmpregador',ide({per}))).join('')+'</lote>',
}
const extras={
 'Fronteiras de tipo':['S-0999','S-1000','S-1199','S-1200','S-1999','S-2000','S-2499','S-2500','S-2999','S-3000','S-4999','S-5000','S-7999','S-8000'],
}
function pick(m){
 const out={events:m.events,issues:m.issues,help:m.help,hints:m.hints,receipts:m.receipts,signed:m.signed,type:m.type,xsd:m.xsd,attrs:m.attrs,packageLabel:m.packageLabel,
  guideIndex:m.guide.index,guideFields:Object.keys(m.guide.fields)}
 return JSON.parse(JSON.stringify(out))
}
function compute(){
 const result={catalog:D.catalog,source:D.source,docs:{},types:{}}
 for(const [name,xml] of Object.entries(corpus))result.docs[name]=pick(D.analyze(xml,1,opt))
 for(const code of extras['Fronteiras de tipo']){
  const evt='evtTeste'
  const r=D.identify({ns:ns(evt),local:evt},{label:'',fields:{},events:{[ns(evt)]:[code,'Título '+code]}})
  result.types[code]=r.type
 }
 const plain=D.analyze(corpus['S-1210 completo'],3,{...opt,tab:2},{label:'Pacote X',events:{},fields:{}})
 result.extra={packageLabel:plain.packageLabel,version:plain.version,projection:plain.projection.text.split('\n').slice(0,4)}
 return JSON.parse(JSON.stringify(result))
}
test('Domínio · corpus de aprovação',()=>{
 const now=compute()
 if(process.env.BOSQUE_SNAPSHOT==='1'){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(now,null,1)+'\n')}
 const saved=JSON.parse(fs.readFileSync(file,'utf8'))
 assert.deepEqual(Object.keys(now.docs),Object.keys(saved.docs))
 for(const k of Object.keys(saved.docs))assert.deepEqual(now.docs[k],saved.docs[k],k)
 assert.deepEqual(now,saved)
})
