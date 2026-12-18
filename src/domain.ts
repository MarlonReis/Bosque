import { read, attr, project, pathOf } from './xml'
import { lookup, includeNode } from './knowledge'
import type { Book } from './knowledge'
import type { Elm, Issue } from './xml'
export const catalog:Record<string,[string,string]>={
 evtToxic:['S-2221','Exame toxicológico de motorista profissional'],
 evtCdBenefIn:['S-2400','Beneficiário de ente público · cadastro'],evtCdBenefAlt:['S-2405','Beneficiário de ente público · alteração'],
 evtCdBenIn:['S-2410','Benefício de ente público · cadastro'],evtCdBenAlt:['S-2416','Benefício de ente público · alteração'],
 evtReativBen:['S-2418','Benefício de ente público · reativação'],evtCdBenTerm:['S-2420','Benefício de ente público · término'],
 evtConsolidContProc:['S-2555','Solicitação de consolidação de tributos de processo trabalhista'],
 evtTribProcTrab:['S-5501','Tributos consolidados de processo trabalhista'],evtFGTSProcTrab:['S-5503','FGTS por trabalhador em processo trabalhista'],
 evtAnotJud:['S-8200','Anotação judicial do vínculo'],evtBaixa:['S-8299','Baixa judicial do vínculo'],
 evtInfoEmpregador:['S-1000','Informações do Empregador'],
 evtTabEstab:['S-1005','Estabelecimentos e obras'],evtTabRubrica:['S-1010','Tabela de rubricas'],
 evtTabLotacao:['S-1020','Lotações tributárias'],evtTabProcesso:['S-1070','Processos administrativos e judiciais'],
 evtRemun:['S-1200','Remuneração de trabalhador do RGPS'],evtRmnRPPS:['S-1202','Remuneração de servidor do RPPS'],
 evtBenPrRP:['S-1207','Benefícios de entes públicos'],evtPgtos:['S-1210','Pagamentos de Rendimentos do Trabalho'],
 evtComProd:['S-1260','Comercialização da produção rural'],evtContratAvNP:['S-1270','Avulsos não portuários'],
 evtInfoComplPer:['S-1280','Informações complementares aos eventos periódicos'],
 evtReabreEvPer:['S-1298','Reabertura dos eventos periódicos'],evtFechaEvPer:['S-1299','Fechamento dos eventos periódicos'],
 evtAdmPrelim:['S-2190','Registro preliminar de trabalhador'],evtAdmissao:['S-2200','Admissão e cadastramento do vínculo'],
 evtAltCadastral:['S-2205','Alteração cadastral'],evtAltContratual:['S-2206','Alteração contratual'],
 evtCAT:['S-2210','Comunicação de acidente de trabalho'],evtMonit:['S-2220','Monitoramento da saúde'],
 evtAfastTemp:['S-2230','Afastamento temporário'],evtCessao:['S-2231','Cessão ou exercício em outro órgão'],
 evtExpRisco:['S-2240','Condições ambientais do trabalho'],evtReintegr:['S-2298','Reintegração'],
 evtDeslig:['S-2299','Desligamento'],evtTSVInicio:['S-2300','Trabalhador sem vínculo · início'],
 evtTSVAltContr:['S-2306','Trabalhador sem vínculo · alteração'],evtTSVTermino:['S-2399','Trabalhador sem vínculo · término'],
 evtProcTrab:['S-2500','Processo trabalhista'],evtContProc:['S-2501','Tributos de processo trabalhista'],
 evtExclusao:['S-3000','Exclusão de eventos'],evtExcProcTrab:['S-3500','Exclusão de processo trabalhista'],
 evtBasesTrab:['S-5001','Contribuições sociais por trabalhador'],evtIrrfBenef:['S-5002','IRRF por trabalhador'],
 evtBasesFGTS:['S-5003','FGTS por trabalhador'],evtCS:['S-5011','Contribuições sociais consolidadas'],
 evtIrrf:['S-5012','IRRF consolidado'],evtFGTS:['S-5013','FGTS consolidado']
}
export const source:Record<string,string>={'1':'S-1200','2':'S-2299','3':'S-2399','4':'S-1202','5':'S-1207'}
const short:Record<string,string>={'S-1200':'Remuneração','S-1202':'Servidor RPPS','S-1207':'Benefícios','S-2299':'Desligamento','S-2399':'Término TSVE','S-1210':'Pagamentos','S-1000':'Empregador','S-1299':'Fechamento','S-5002':'IRRF individual','S-5012':'IRRF consolidado','S-5011':'Contribuições','S-5013':'FGTS consolidado','S-1298':'Reabertura','S-3000':'Exclusão'}
const common:Record<string,string[]>={
 eSocial:['Documento eSocial','O namespace identifica a família do leiaute. A revisão aplicável depende do pacote de esquemas.'],
 ideEvento:['Identificação do evento','Agrupa o ambiente, período e informações de geração do evento.'],
 indRetif:['Tipo de envio','1 indica envio original. 2 indica retificação de um evento anterior.'],
 nrRecibo:['Recibo','Identifica a transmissão anterior referenciada neste contexto.'],
 tpAmb:['Ambiente','1 corresponde a produção e 2 a produção restrita para testes.'],
 procEmi:['Processo de emissão','Identifica o sistema emissor. O código 1 indica o aplicativo do empregador.'],
 verProc:['Versão do emissor','Versão do sistema que gerou o arquivo.'],
 ideEmpregador:['Empregador','Agrupa o tipo e o número de inscrição do declarante.'],
 tpInsc:['Tipo de inscrição','Neste grupo, 1 representa CNPJ e 2 representa CPF.'],
 nrInsc:['Inscrição do empregador','Identifica o declarante conforme o tipo de inscrição. Preserve zeros à esquerda.'],
 perApur:['Apuração','Período ao qual se refere a declaração. Pode ser diferente da data de envio.'],
 ideBenef:['Beneficiário','Pessoa que recebeu o pagamento.'],
 cpfBenef:['CPF do beneficiário','Identifica a pessoa física que recebeu os valores.'],
 cpfTrab:['CPF do trabalhador','Identifica o trabalhador no evento de origem.'],
 ideTrabalhador:['Trabalhador','Agrupa os dados que identificam a pessoa vinculada à remuneração.'],
 dmDev:['Demonstrativo','Reúne os valores declarados sob um mesmo identificador.'],
 infoPerAnt:['Períodos anteriores','Detalha valores de competências anteriores. Mantenha a referência do demonstrativo original.'],
 infoPerApur:['Período atual','Detalha valores do período de apuração.'],
 ideDmDev:['Demonstrativo','Identifica o demonstrativo dentro do contexto da pessoa, empregador e período.'],
 codRubr:['Rubrica','Código que identifica a rubrica na tabela correspondente.'],
 vrRubr:['Valor da rubrica','Valor declarado para este item. A natureza e a incidência dependem da rubrica.']
}
const paymentHelp:Record<string,string[]>={
 infoPgto:['Dados do pagamento','Este bloco reúne a data, a origem, a referência e o valor líquido de um pagamento.'],
 dtPgto:['Data do pagamento','Dia em que o beneficiário recebeu o valor.','Formato AAAA-MM-DD.'],
 tpPgto:['Tipo de pagamento','O código indica qual evento contém o demonstrativo original.','1 · S-1200\n2 · S-2299\n3 · S-2399\n4 · S-1202\n5 · S-1207'],
 perRef:['Mês de referência','Período do demonstrativo de origem. Pode ser anterior ao mês do pagamento.'],
 ideDmDev:['Demonstrativo','Liga o pagamento ao demonstrativo do evento de origem. Use o código, a pessoa e o período para encontrar o registro correto.'],
 vrLiq:['Valor líquido','Quanto o beneficiário recebeu neste pagamento. Este campo não informa o imposto retido.'],
 perApur:['Mês de apuração','Mês dos pagamentos informados no S-1210.'],
 infoIRComplem:['Informações de IR','Grupo de informações complementares do imposto de renda.']
}
const attrs={xmlns:'Identifica o esquema XML e a família do leiaute.',Id:'Identificador único deste evento.'}
export type Options={tab:number,spaces?:boolean,mask:boolean,fox:boolean,hints:boolean,guides:boolean,inspect:boolean}
export type Additions={label:string,events:Record<string,[string,string]>,fields:Record<string,string[]>}
export function cents(s:string){
 if(!/^\d{1,24}(?:\.\d{1,2})?$/.test(s))return null
 const [whole,frac='']=s.split('.')
 return BigInt(whole)*100n+BigInt(frac.padEnd(2,'0'))
}
export function money(v:bigint){return 'R$ '+(v/100n).toLocaleString('pt-BR')+','+String(v%100n).padStart(2,'0')}
export function get(nodes:Elm[],n:Elm|undefined,route:string):Elm|undefined{
 for(const name of route.split('/')){
   if(!n)return
   const ns:string=n.ns
   n=n.children.map(id=>nodes[id]).find(v=>v.ns===ns&&v.local===name)
 }
 return n
}
function month(s:string){
 const months='Janeiro Fevereiro Março Abril Maio Junho Julho Agosto Setembro Outubro Novembro Dezembro'.split(' ')
 return /^\d{4}-(0[1-9]|1[0-2])$/.test(s)?months[+s.slice(5)-1]+' de '+s.slice(0,4):s
}
export function identify(n:Elm,extra?:Additions){
 const r=n.ns.match(/^https?:\/\/www\.esocial\.gov\.br\/schema\/evt\/([^/]+)\/v_S_(\d+)_(\d+)_(\d+)$/)
 if(!r||r[1]!==n.local||!n.local.startsWith('evt'))return
 const found=extra?.events[n.ns]||catalog[n.local]
 const [code,title]=found||[n.local,'Evento sem código catalogado']
 const number=Number(code.slice(2)),type=number>=8000?'Judicial':number>=5000?'Retorno':number>=3000?'Exclusão':number>=2500?'Processo trabalhista':number>=2000?'Não periódico':number>=1200?'Periódico':number>=1000?'Cadastro ou tabela':'Evento'
 return {code,title,type,version:'S-'+Number(r[2])+'.'+Number(r[3])+(r[4]==='00'?'':'.'+r[4])}
}
export type Pay={id:number,seq:number,dm:string,tp:string,ref:string,date:string,source:string,amount:string}
type Step=[string,string,[string,string]?]
function relations(code:string,title:string,payments:Pay[],flags:string[]){
 const groups:Record<string,Step[]>={},steps:Step[][]=[]
 function row(c:string,fallback?:string):Step{return [c,short[c]||fallback||c]}
 const origins=[...new Set(payments.map(p=>p.source).filter(Boolean))]
 const current=row(code,title)
 if(code==='S-1210'){
  const first=row('S-1000'),last=row('S-1299')
  const from=origins.map(c=>row(c))
  current[2]=['S-5002',short['S-5002']];last[2]=['S-5012',short['S-5012']]
  groups['Antes do pagamento']=[first,...from]
  groups['Evento atual']=[current,row('S-5002')]
  groups['Fechamento']=[last,row('S-5012')]
  groups['Outras origens possíveis']=Object.values(source).filter(k=>!origins.includes(k)).map(c=>row(c))
  steps.push([first],from,[current],[last])
 }else{
  const before=code==='S-5002'?['S-1210']:['S-5012','S-5011','S-5013','S-1298'].includes(code)?['S-1299']:Object.values(source).includes(code)?['S-1000']:[]
  const after=code==='S-1200'?['S-1210','S-5001','S-5003']:Object.values(source).includes(code)?['S-1210']:code==='S-1299'?['S-5011','S-5012','S-5013']:code==='S-1298'?['S-1299']:[]
  if(before.length)steps.push(groups['Origem prevista']=before.map(c=>row(c)))
  steps.push(groups['Evento atual']=[current])
  if(after.length)steps.push(groups[code==='S-1299'?'Retornos previstos':'Etapa possível']=after.filter(c=>code!=='S-1200'||c==='S-1210').map(c=>row(c)))
  if(code==='S-1200')groups['Retornos possíveis']=[row('S-5001','Contribuições sociais'),row('S-5003','FGTS individual')]
 }
 if(flags.length)groups['Situação informada']=flags.map(f=>[code,f])
 return {groups,steps}
}
export function analyze(text:string,version:number,options:Options,extra?:Additions,book?:Book){
 const guide=lookup(book)
 const model=read(text),{nodes,issues}=model
 const projection=project(text,model,options.spaces===false?'\t':' '.repeat(options.tab))
 const receipts:{uid:string,nr:string}[]=[]
 for(const item of nodes){
   if(item.local!=='retornoEvento'||!item.ns.includes('esocial.gov.br/schema/'))continue
   const nr=get(nodes,item,'recibo/nrRecibo')?.value,uid=attr(item,'Id')
   if(uid&&nr)receipts.push({uid,nr})
 }
 const events=[],help:Record<number,string[]>={},hints:Record<number,string>={}
 const warn=(n:Elm,message:string)=>issues.push({at:n.start,kind:'Regra local',message})
 for(const n of nodes){
  const info=identify(n,extra)
  if(!info||n.end<0||n.parent<0||nodes[n.parent].local!=='eSocial'||nodes[n.parent].ns!==n.ns)continue
  const code=info.code
  if(info.version==='S-1.3'){
   guide.index[n.parent]='eSocial'
   includeNode(guide,n,n.local,n.ns,extra?.fields,book,info.title)
  }
  const v=(path:string,from:Elm=n)=>get(nodes,from,path)?.value||''
  const period=v('ideEvento/perApur'),amb=v('ideEvento/tpAmb')
  const env=amb==='1'?'Produção':amb==='2'?'Produção restrita':amb?'Ambiente '+amb:''
  const payments:Pay[]=[]
  let total=0n,missing=0
  if(code==='S-1210'&&info.version==='S-1.3'){
   const ben=get(nodes,n,'ideBenef')
   const list=(ben?.children||[]).map(i=>nodes[i]).filter(c=>c.local==='infoPgto'&&c.ns===n.ns)
   if(!ben)warn(n,'Grupo ideBenef ausente. Confira a identificação do beneficiário.')
   for(const block of list){
    const tp=v('tpPgto',block),dm=v('ideDmDev',block),ref=v('perRef',block),date=v('dtPgto',block),amt=cents(v('vrLiq',block))
    if(amt===null){missing++;warn(get(nodes,block,'vrLiq')||block,'Valor líquido ausente ou inválido. Confira o decimal em vrLiq.')}
    else total+=amt
    if(!source[tp]||!Object.hasOwn(source,tp))warn(get(nodes,block,'tpPgto')||block,'Origem desconhecida. Confira tpPgto no leiaute aplicável.')
    if(!dm||!ref)warn(block,'Vínculo incompleto. Confira ideDmDev e perRef.')
    if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)
      warn(get(nodes,block,'dtPgto')||block,'Confira a data de pagamento.')
    else if(period&&date.slice(0,7)!==period&&!['2','4','22'].includes(v('ideEvento/procEmi')))issues.push({at:block.start,kind:'Conferência',warning:true,message:'Confira dtPgto e perApur. Os meses diferem.'})
    payments.push({id:block.id,seq:payments.length+1,tp,source:Object.hasOwn(source,tp)?source[tp]:'',dm,ref,date:date.split('-').reverse().join('/'),amount:amt===null?'Indisponível':money(amt)})
   }
  }
  const flags=[]
  if(v('ideEvento/indRetif')==='2')flags.push('Retificação')
  if(code==='S-3000')flags.push('Exclusão de '+v('infoExclusao/tpEvento'))
  if(v('ideEvento/indRetif')==='2'&&!v('ideEvento/nrRecibo')&&code==='S-1210')warn(n,'Retificação sem o recibo do evento anterior. Confira nrRecibo.')
  const ref=code==='S-2299'?v('infoDeslig/dtDeslig').slice(0,7):code==='S-2399'?v('infoTSVTermino/dtTerm').slice(0,7):period
  const party=v('ideBenef/cpfBenef')||v('ideTrabalhador/cpfTrab')||v('ideVinculo/cpfTrab')||v('ideTrabSemVinculo/cpfTrab')||v('ideBeneficio/cpfBenef')||v('ideTrabalhador/cpfBenef')
  const employer=[amb,v('ideEmpregador/tpInsc'),v('ideEmpregador/nrInsc')]
  const key=employer.concat(party)
  const demos:{id:number,dm:string}[]=[]
  for(let j=n.id+1;j<nodes.length&&nodes[j].start<n.end;j++){
    const d=nodes[j]
    if(d.local==='dmDev'&&d.ns===n.ns)demos.push({id:d.id,dm:v('ideDmDev',d)})
  }
  events.push({...info,id:n.id,env,month:month(period||ref),period,ref,key,demos,uid:attr(n,'Id'),prior:v('ideEvento/nrRecibo'),removed:v('infoExclusao/nrRecEvt'),base:v('ideEvento/nrRecArqBase'),payments,total:payments.length>missing?money(total):'Sem valores',missing,...relations(code,info.title,payments,flags)})
  help[n.id]=[info.code,info.code==='S-1210'?'Informa quando e quanto o beneficiário recebeu. Cada pagamento aponta para o demonstrativo de origem.':info.title]
  if(n.parent>=0)help[n.parent]=common.eSocial
  for(let j=n.id+1;j<nodes.length&&nodes[j].start<n.end;j++){
    const c=nodes[j]
    if(c.ns!==n.ns)continue
    const ancestors=pathOf(nodes,j).slice(n.level)
    if(ancestors.some(a=>a.ns!==n.ns))continue
    const path=ancestors.map(x=>x.local).join('/')
    if(info.version==='S-1.3')includeNode(guide,c,path,n.ns,extra?.fields,book)
    const detail=extra?.fields[n.ns+'|'+path]
    let doc=info.version==='S-1.3'?common[c.local]:undefined
    if((c.local==='nrInsc'||c.local==='tpInsc')&&nodes[c.parent]?.local!=='ideEmpregador')doc=undefined
    if(code==='S-1210'&&info.version==='S-1.3'&&(path.includes('/ideBenef/infoPgto/')||['evtPgtos/ideBenef/infoPgto','evtPgtos/ideEvento/perApur','evtPgtos/infoIRComplem'].includes(path)))doc=paymentHelp[c.local]||doc
    if(!Array.isArray(doc))doc=undefined
    if(!doc&&guide.fields[path]&&info.version==='S-1.3')doc=[guide.fields[path].title]
    if(doc||detail)help[j]=[doc?.[0]||c.local,doc?.[1]||'',[doc?.[2],...(detail||[])].filter(Boolean).join('\n')]
    if(doc&&['dtPgto','tpPgto','perRef','ideDmDev','vrLiq','tpAmb','indRetif','cpfBenef','perApur'].includes(c.local))hints[j]=c.local==='tpPgto'&&Object.hasOwn(source,c.value)?'Origem · '+source[c.value]:doc[0]
  }
 }
 return {type:'load',guide,version,options,text,nodes,receipts,issues,signed:model.signed,projection,events,attrs,hints,help,xsd:'Não verificado',packageLabel:extra?.label||'XSD não escolhido'}
}
export type Data=ReturnType<typeof analyze>
export type RecordEvent=Data['events'][number]
export function locate(base:RecordEvent,p:Pay,events:RecordEvent[]){
 if(!base.key.every(Boolean)||!p.source||!p.dm||!p.ref)return []
 return events.filter(e=>e.code===p.source&&e.ref===p.ref&&e.version===base.version&&e.key.every((s,i)=>s===base.key[i])).flatMap(e=>e.demos.filter(d=>d.dm===p.dm).map(d=>({event:e,id:d.id})))
}

export function receiptState(e:RecordEvent,base:RecordEvent,records:RecordEvent[],receipts:Data['receipts']){
 const own=receipts.find(r=>r.uid===e.uid)?.nr
 const parent=receipts.find(r=>r.uid===base.uid)?.nr
 if(own&&records.some(x=>x.removed===own))return 'Exclusão referenciada · confira o retorno'
 if(own&&records.some(x=>x.prior===own))return 'Retificação referenciada · confira o retorno'
 if(e.base&&parent)return e.base===parent?'Retorno localizado · recibo vinculado':'Incompatível'
 if(base.base&&own)return base.base===own?'Arquivo localizado · recibo vinculado':'Incompatível'
 if(e.prior)return 'Retificação · confira o recibo'
 if(e.code.startsWith('S-5'))return 'Retorno candidato · confira o recibo'
 return 'Arquivo localizado'
}
