/* O mesmo interpretador atende o guia interativo e o hover nativo. */
'use strict'
function explainField(m,id,attribute){
 const n=m.nodes[id]
 if(!n)return
 const a=attribute&&n.attrs.find(v=>v.name===attribute)
 if(attribute&&!a)return
 const own=(o,k)=>!!o&&Object.prototype.hasOwnProperty.call(o,k)
 const lookup=m.guide,branch=lookup?.index[id],key=branch+(a?'/@'+a.name:'')
 const f=branch&&own(lookup.fields,key)?lookup.fields[key]:null
 const isNS=a&&(a.name==='xmlns'||a.name.startsWith('xmlns:'))
 const path=[],ancestry=[]
 for(let k=id;k>=0;k=m.nodes[k].parent){
  const z=m.nodes[k];ancestry.unshift(z)
  path.unshift(z.name+(z.order>1?'['+z.order+']':''))
 }
 if(a)path.push('@'+a.name)
 const event=m.events.find(e=>ancestry.some(v=>v.id===e.id)||m.nodes[e.id].parent===n.id)
 const payment=event?.payments.find(p=>ancestry.some(x=>x.id===p.id))
 const name=a?a.name:n.local,tag=a?'@'+a.name:n.name,raw=a?a.value:n.value
 const group=!a&&(n.children.length>0||f?.kind.endsWith('G'))
 const sensitive=m.options.mask&&!isNS&&(/cpf|cnpj|^nrInsc|matric|nome|^nm|fone|telef|email|endereco|nif|respdir|registro|^id$|^nr|lograd|bairro|cep|nascto|codpostal|codcid/i.test(name)||(!f&&a))
 const val=sensitive&&raw?'••••••':raw.slice(0,300)
 const by=(v,t)=>v?.children.map(k=>m.nodes[k]).find(x=>x.local===t&&x.ns===v.ns)
 const parent=m.nodes[n.parent],groupNode=a?n:parent
 const head=by(m.nodes[event?.id],'ideEvento'),issuer=by(head,'procEmi'),period=by(head,'perApur')
 const sibling=t=>by(groupNode,t)
 const title=(isNS?'Namespace XML':f?.title)||(!a&&m.help[id]?.[0])||(isNS?'Namespace XML':a?'Atributo XML':tag)
 const evidence=[],checks=[],parts=[]
 let identifier
 const rel=(z,label)=>{
  if(z&&z.id!==id&&!evidence.some(v=>v.id===z.id))evidence.push({id:z.id,label:label||z.name})
 }
 const refTable=(f?.tables||[]).map(t=>lookup.values[t+'|'+raw]).find(Boolean)
 let decoded=refTable?.label||(own(f?.options,raw)?f.options[raw]:'')
 const plan=(!a&&m.help[id]?.[1])||''
 const permitted=!!f||isNS||branch==='eSocial'&&!a
 const unknown='Descrição indisponível para esta versão ou caminho.'
 const parentTitle=lookup?.fields[lookup.index[groupNode?.id]]?.title||groupNode?.name||'evento'
 const definition=f?.text?.split(/\n|Validação:|Valores válidos:|REGRA_/)[0]?.trim()
 let purpose=plan||(definition&&definition!==title?definition:'')||'',why='',limit=''
 const type={D:'Data · AAAA-MM-DD',C:'Texto',N:'Numérico','-':group?'Grupo':'XML'}
 const dates=refTable?.dates
 if(dates?.length)parts.push(['Vigência da tabela',(dates[0]?'Desde '+dates[0]:'')+(dates[1]?' até '+dates[1]:'')])
 if(!permitted){
  return {tag,title,masked:!!sensitive,path:path.join(' / '),val,purpose:unknown,why:'Não há correspondência exata entre evento, namespace e campo no guia ativo.',parts,checks,evidence,unsupported:true}
 }
 if(isNS){
  purpose='Associa elementos XML a uma família de documentos. O endereço identifica o leiaute e não envia o arquivo ao governo.'
  const prefix=a.name.includes(':')?a.name.split(':')[1]:''
  const evt=event&&raw===m.nodes[event.id]?.ns
  why=(prefix?'O prefixo '+prefix+' usa esta identificação. ':'O namespace vale para os elementos sem prefixo deste escopo. ')+(evt?'Aqui ele identifica '+event.code+' na família '+event.version+'.':'')
  limit='O namespace pode ser igual em várias notas técnicas. Ele não determina a revisão usada na geração.'
 }else if(!a&&branch==='eSocial'){
  purpose='Envolve o evento e define o contexto XML para a leitura dos campos.'
  why=event?'O elemento '+m.nodes[event.id].name+' e o namespace identificam '+event.code+'.':''
 }else if(a&&a.name==='Id'&&event?.id===id){
  purpose='Distingue este envio dos demais eventos do empregador.'
  const found=/^ID([12])([0-9A-Z]{14})(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{5})$/.exec(raw)
  if(found){
   const [,kind,num,year,mm,day,h,min,s,seq]=found
   const employer=by(n,'ideEmpregador'),insc=by(employer,'nrInsc'),tp=by(employer,'tpInsc')
   const doc=kind==='1'?'CNPJ':'CPF'
   const timestamp=year+'-'+mm+'-'+day+'T'+h+':'+min+':'+s+'Z'
   const validTime=Number.isFinite(Date.parse(timestamp))&&new Date(timestamp).toISOString().slice(0,19)===timestamp.slice(0,19)
   identifier={doc,inscription:sensitive?doc+' mascarado':doc+' · '+num,
    generated:validTime?day+'/'+mm+'/'+year+' às '+h+':'+min+':'+s:'Confira a data e a hora',validTime,sequence:seq}
   why=validTime?'A chave indica '+doc+', geração em '+identifier.generated+' e sequência '+seq+'.':'O Id contém uma data ou hora inválida. Confira os dígitos de geração.'
   parts.push(['Inscrição na chave',sensitive?'••••••':num])
   if(tp&&insc){
    checks.push(tp.value===kind&&insc.value.padEnd(14,'0')===num?'A inscrição da chave confere com ideEmpregador.':'Há diferença entre a chave e ideEmpregador. Confira o tipo, o número e os zeros à direita.')
    rel(insc);rel(tp)
   }
   limit='A data de geração do identificador pode diferir da competência e da transmissão. O aceite depende de retorno.'
  }else{why='A chave não pôde ser separada nos componentes previstos. Confira o prefixo ID, a inscrição, a data, a hora e a sequência.'}
 }else if(group){
  const sets=[...new Set(n.children.map(k=>m.nodes[k].name))]
  if(!purpose)purpose='Agrupa '+title.toLowerCase()+' em '+parentTitle+'.'
  why=payment?.id===id?'Pagamento '+payment.seq+' de '+event.payments.length+' · '+payment.date+' · '+payment.amount+'.':
   sets.length?'O XML reúne '+n.children.length+' elemento(s) diretamente neste grupo.':'Este grupo está vazio.'
  if(f?.keys?.length)parts.push(['Chaves do grupo',f.keys.join(' · ')])
  if(f?.kind==='CG')checks.push('As alternativas deste grupo dependem da operação informada.')
  for(const k of n.children.slice(0,8))rel(m.nodes[k])
 }else{
  const code=event?.code
  const k=key.split('/').pop().replace(/^@/,'')
  const genericCodes=f?.codes?.length||f?.tables?.length
  const purposes={
    tpRubr:'Distingue o que aumenta, diminui ou apenas informa valores na folha.',
    natRubr:'Relaciona a verba usada pelo empregador a uma natureza padronizada na tabela 03.',
    codIncCP:'Indica o tratamento da verba para a contribuição previdenciária.',
    codIncFGTS:'Indica como a verba participa da base ou de outros valores do FGTS.',
    codIncIRRF:'Classifica a verba para o imposto de renda, incluindo rendimentos, retenções e deduções.',
    codCateg:'Indica a categoria usada para enquadrar o trabalhador neste registro.',
    classTrib:'Identifica o enquadramento tributário declarado pelo empregador.',
    tpInfoIR:'Diz qual parcela de imposto, rendimento, dedução ou isenção o valor ao lado representa.',
    tpValor:'Define o significado da parcela apurada neste grupo do retorno.',
    tpCR:'Identifica a receita à qual o montante deste grupo está associado.',
    nrRecArqBase:'Liga o retorno ao recibo do arquivo que o originou.',
    indApuracao:'Diferencia a folha mensal da apuração anual do décimo terceiro.',
    matricula:'Distingue contratos de uma mesma pessoa com o empregador.',
    indApurIR:'Indica o critério de apuração do imposto de renda da verba.',
    dtAdm:'Marca a data de admissão usada para situar o início do vínculo.',
    dtDeslig:'Situa o encerramento do vínculo e a referência das verbas rescisórias.',
    iniValid:'Define a primeira competência de vigência deste registro.',
    fimValid:'Define a última competência para a qual esta versão do registro vale.',
    vrBcCpMensal:'Informa a base previdenciária mensal da referência apurada no processo.',
    vrBcCp13:'Separa a base previdenciária do décimo terceiro no processo.'
  }
  if(!purpose&&own(purposes,k))purpose=purposes[k]
  if(!purpose){
   if(f?.type==='D')purpose='Registra quando ocorreu o fato indicado por “'+title+'” neste grupo.'
   else if(genericCodes)purpose='Classifica “'+title+'” no contexto de '+parentTitle+' para a leitura do evento.'
   else if(/^(vr|vlr)/.test(k))purpose='Registra a parcela de '+title.toLowerCase()+' vinculada a '+parentTitle+'.'
   else if(/^(cpf|cnpj|cod|ide|nr|matric)/.test(k))purpose='Identifica o registro de '+parentTitle+' por meio de '+title.toLowerCase()+'.'
   else purpose='Informa '+title.toLowerCase()+' para detalhar '+parentTitle+'.'
  }
  if(decoded)why='O código '+val+' indica '+decoded+'.'
  else if(!raw)why='O campo existe, mas não contém valor.'
  else if(f?.codes?.length&&!f.codes.includes(raw))why='O valor não consta entre os códigos identificados nesta referência. Confira a revisão e o contexto.'
  else if(f?.codes?.includes(raw))why='Código enumerado nesta referência, sem tradução local.'
  else if(f?.type==='D'&&/^\d{4}-\d\d-\d\d$/.test(raw)&&!sensitive)why='A data declarada é '+raw.split('-').reverse().join('/')+'.'
  else if(refTable)why='O código consta no índice local da tabela. A descrição detalhada depende do anexo carregado.'
  else if(f?.tables?.length)why='O XML declara este código. A tradução específica não está disponível na tabela local.'
  else why='O emissor informou este dado no grupo '+groupNode.name+'.'
  const known=!!decoded
  if(k==='tpAmb'&&known){
    why=raw==='2'?'O emissor direcionou este XML ao ambiente de testes do eSocial. O valor 2 significa produção restrita.':raw==='1'?'O emissor marcou este arquivo para o ambiente oficial de produção.':why
    limit='O destino informado não comprova que houve transmissão ou aceite.'
    rel(issuer);rel(by(head,'verProc'))
  }else if(k==='indRetif'){
   const receipt=sibling('nrRecibo')
   if(raw==='1')why='O emissor apresenta o evento como original.'+(receipt?' Confira por que há um recibo de retificação.':' Não há indicação de retificação.')
   if(raw==='2')why=receipt?'O envio retifica o evento cujo recibo aparece em nrRecibo.':'O envio indica retificação. Confira a ausência de nrRecibo.'
   if(receipt)rel(receipt)
  }else if(k==='nrRecibo'){
   rel(sibling('indRetif'))
   if(sibling('indRetif')?.value==='2')why='O indicador 2 pede um vínculo com o envio anterior. Este recibo identifica o envio retificado.'
  }else if(k==='procEmi'){
   if(raw==='1')why='O código 1 informa que a geração foi feita por um sistema do empregador. A versão está em verProc.'
   rel(sibling('verProc'));limit='O código não identifica por si só o fabricante ou o produto usado.'
  }else if(k==='verProc'){
   why='É a versão declarada pelo programa que gerou este XML. A família do leiaute aparece no namespace.'
   rel(issuer)
  }else if(k==='tpInsc'||k==='nrInsc'){
   const t=sibling('tpInsc'),g=sibling('nrInsc')
   if(k==='nrInsc'&&t?.value==='1'&&groupNode.local==='ideEmpregador'){
    why='tpInsc = 1 identifica CNPJ. '+(raw.length===8?'Foram declaradas as oito posições da raiz.':raw.length===14?'Foram declaradas as 14 posições da inscrição.':'Confira a quantidade de posições para este declarante.')
   }else if(k==='nrInsc'&&t?.value==='2')why='tpInsc = 2 indica que a inscrição se refere a uma pessoa física.'
   rel(t);rel(g)
   limit='O enquadramento do declarante e a titularidade exigem conferência cadastral.'
  }else if(k==='perApur'){
   const annual=sibling('indApuracao')
   if(code==='S-1210'){
    const match=event.payments.filter(p=>by(m.nodes[p.id],'dtPgto')?.value.slice(0,7)===raw).length
    why='A competência declarada é '+event.month+'. '+match+' de '+event.payments.length+' pagamentos têm data nesse mês.'
    for(const p of event.payments.slice(0,4))rel(by(m.nodes[p.id],'dtPgto'),'Pagamento '+p.seq)
   }else if(annual){why='indApuracao = '+annual.value+' indica '+(annual.value==='2'?'apuração anual do 13º.':annual.value==='1'?'apuração mensal.':'uma periodicidade a conferir.');rel(annual)}
  }else if(payment&&code==='S-1210'){
   const p=payment,base=m.nodes[p.id],source=p.source||'origem ainda não identificada'
   if(k==='dtPgto'){
    const month=raw.slice(0,7)
    why='O pagamento '+p.seq+' foi declarado em '+p.date+'.'
    if(period)checks.push(month===period.value?'O mês coincide com perApur.':['2','4','22'].includes(issuer?.value)?'O emissor está entre as exceções à comparação com perApur na referência.':'O mês difere de perApur. Confira a data e o emissor.')
    if(['1','4','5'].includes(p.tp)&&p.ref){
     const ref=p.ref.length===4?p.ref+'-12':p.ref
     checks.push(month<ref?'Pagamento anterior à referência. Confira a regra de data.':'O mês não antecede a referência considerada.')
    }
    if(['2','3'].includes(p.tp))checks.push('Confira a data de término diretamente no '+source+'.')
    rel(period);rel(issuer)
   }
   if(k==='tpPgto'&&p.source){
    why='O código '+p.tp+' direciona a busca do demonstrativo '+(p.dm||'sem identificador')+' para o '+source+', na referência '+(p.ref||'não declarada')+'.'
    limit='Essa origem é indicada pelo XML. Use a busca local para conferir o demonstrativo.'
   }
   if(k==='perRef'){
    why='O valor aponta para '+(p.tp==='2'?'o mês de dtDeslig no S-2299':p.tp==='3'?'o mês de dtTerm no S-2399':'a apuração do demonstrativo em '+source)+'.'
    if(p.ref.length===4)checks.push('A referência tem somente o ano. Confira a apuração do 13º na origem.')
    if(period)checks.push(p.ref===period.value?'Referência e apuração do pagamento coincidem.':'A referência difere do mês pago. Essa diferença, isoladamente, não indica erro.')
    rel(period)
   }
   if(k==='ideDmDev'){
    why='O emissor usou “'+val+'” como chave para localizar o demonstrativo do '+source+' em '+(p.ref||'referência ausente')+'.'
    limit='O código é textual. Ele não equivale à posição do pagamento na lista. Confira também empregador e beneficiário.'
   }
   if(k==='vrLiq'){
    why='O emissor declarou '+p.amount+' no pagamento '+p.seq+', associado ao demonstrativo '+(p.dm||'não informado')+'.'
    if(event.payments.length<=5&&!event.missing)checks.push(event.payments.map(q=>q.amount).join(' + ')+' = '+event.total+' no evento.')
    limit='Para explicar o cálculo, confira proventos, descontos e retenções na folha de origem. Só o S-1210 não demonstra essa composição.'
   }
   for(const t of ['tpPgto','ideDmDev','perRef','dtPgto','vrLiq'])rel(by(base,t))
  }else if(k==='cpfBenef'&&code==='S-1210'){
   why='Os pagamentos deste grupo pertencem à pessoa indicada. A busca compara esse CPF ao do evento de origem.'
   limit='O arquivo isolado não comprova a titularidade do CPF.'
  }else if((k==='valor'||k==='remFGTS'||k==='baseFGTS'||k==='dpsFGTS'||k==='vrFGTS')&&['S-5001','S-5002','S-5003','S-5013'].includes(code)){
   const classifier=sibling('tpInfoIR')||sibling('tpValor')
   const typeField=lookup.fields[lookup.index[classifier?.id]]
   const label=typeField?.options?.[classifier?.value]
   if(classifier&&label&&typeof label==='string'){
    why='Neste grupo, '+classifier.local+' = '+classifier.value+' classifica a parcela como “'+label+'”.'
    limit='Para identificar as verbas que compõem o valor, confronte o evento de origem e as incidências das rubricas na competência.'
   }
   rel(classifier);rel(sibling('indIncid'));rel(by(head,'nrRecArqBase'))
  }else if(code==='S-5001'&&['vrCpSeg','vrDescSeg'].includes(k)){
   why=k==='vrCpSeg'?'É a contribuição do segurado calculada neste retorno para o código de receita do grupo.':'É o desconto previdenciário informado para o segurado, agrupado pelo código de receita.'
   rel(sibling('tpCR'));rel(sibling('vrCpSeg'));rel(sibling('vrDescSeg'))
   limit='Se os valores diferirem, confira as remunerações, os demais vínculos e os descontos de origem.'
  }else if(code==='S-2501'&&a){
   const related=n.attrs.find(v=>v.name==='tpCR'||v.name==='perRef')
   if(related&&related.name!==a.name&&/^(vr|vlr)/.test(k))why='O valor foi declarado para '+related.name+' = '+related.value+' neste mesmo grupo do processo.'
   limit='Confira a decisão e a memória de cálculo do processo para confirmar o enquadramento.'
  }else if(['iniValid','fimValid'].includes(k)){
   rel(sibling('iniValid'));rel(sibling('fimValid'))
   why='O registro tem início em '+(sibling('iniValid')?.value||'competência não indicada')+(sibling('fimValid')?' e término em '+sibling('fimValid').value+'.':'. O grupo não informa o fim da vigência.')
  }else if(k==='codRubr'||k==='ideTabRubr'){
   why='O par codRubr e ideTabRubr identifica a rubrica. Confira no S-1010 a vigência que inclui a competência analisada.'
   rel(sibling('codRubr'));rel(sibling('ideTabRubr'))
  }else if(k==='vrRubr'){
   why='É o valor lançado para a rubrica '+(sibling('codRubr')?.value||'indicada no grupo')+'. O tipo e as incidências vêm do S-1010.'
   rel(sibling('codRubr'));rel(sibling('ideTabRubr'));rel(sibling('qtdRubr'));rel(sibling('fatorRubr'))
   limit='A fórmula da folha depende da parametrização do sistema emissor.'
  }else if(code==='S-1010'&&(k.startsWith('codInc')||k==='tpRubr'||k==='natRubr')){
   rel(sibling('tpRubr'));rel(sibling('natRubr'));rel(sibling('dscRubr'))
   for(const name of ['codIncCP','codIncIRRF','codIncFGTS'])rel(sibling(name))
   const valid=by(by(m.nodes[parent?.parent],'ideRubrica'),'iniValid')
   if(valid)rel(valid)
   if(dates?.[1]&&valid&&/^\d{2}\/\d{2}\/\d{4}$/.test(dates[1])&&valid.value>dates[1].split('/').reverse().join('-').slice(0,7))checks.push('O início de validade da rubrica é posterior ao término indicado para este código. Confira a revisão adotada.')
   limit='A classificação foi declarada no cadastro da rubrica. Para justificar a escolha, confira a natureza da verba e a configuração da folha.'
  }
  for(const t of f?.depends||[])rel(sibling(t))
  if(['tpInfoIR','tpValor'].includes(k))for(const t of ['valor','remFGTS','dpsFGTS','baseFGTS','vrFGTS','indIncid'])rel(sibling(t))
  if(['N','S'].includes(raw)&&decoded&&title!==tag)why='Para “'+title+'”, o emissor indicou '+decoded.toLowerCase()+'.'
  if(f?.dec==='2'&&/^(?:vr|vlr|valor|remFGTS|baseFGTS|dpsFGTS)/.test(k)&&/^-?\d{1,13}(?:\.\d{1,2})?$/.test(raw)&&!sensitive)
    parts.push(['Em reais',Number(raw).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})])
  if(!limit&&!known&&!payment&&!group&&!['perApur','indRetif','nrRecibo','verProc'].includes(k))limit='O motivo da escolha pelo emissor não está demonstrado neste campo.'
 }
 if(f){
  const count=f.count==='1'?'1 por grupo presente':f.count.replace('-',' a ')
  parts.push(['Tipo',type[f.type]||f.type],['Ocorrências',count])
  if(f.size)parts.push(['Tamanho',f.size.replace('-',' a ')+' posições'])
  if(f.dec)parts.push(['Casas decimais',f.dec])
  if(f.condition)checks.push(f.condition)
  else if(f.conditional==='O')parts.push(['Presença','Obrigatória no contexto do grupo'])
  else if(f.conditional==='F')parts.push(['Presença','Facultativa'])
  else if(f.count==='1'&&!f.conditional)parts.push(['Presença','Obrigatória no grupo presente'])
  else if(f.conditional==='depends')checks.push('O preenchimento depende de outras condições. O intervalo de ocorrências, sozinho, não define a obrigatoriedade.')
  if(f.events?.length)parts.push(['Eventos citados',f.events.join(' · ')])
 }
 if(f?.text&&!purpose)purpose=f.text
 return {key,tag,title,identifier,masked:!!sensitive,path:path.join(' / '),group,raw:!sensitive?raw:undefined,val,decoded,purpose,why,limit,parts,checks,evidence,field:f,source:f?.label||lookup.revision}
}
if(typeof module!=='undefined')module.exports={explainField}

