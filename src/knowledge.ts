import type { Elm } from './xml'
export type Field={kind:string,type:string,count:string,size?:string,dec?:string,conditional?:string,keys?:string[],rules?:string[],depends?:string[],tables?:string[],events?:string[],codes?:string[],text?:string,definitions?:Record<string,string>,condition?:string}
export type Book={revision:string,source:string,fields:Record<string,Field>,tables:Record<string,Record<string,string>>,rules:Record<string,string>}
type Corpus={fields:Record<string,Field>,labels:Record<string,string>,tables:Record<string,string>,dates:Record<string,Record<string,string[]>>,revision:string,source:string}
const corpus:Corpus=require('../vendor/leiaute.json')
const definitions:Record<string,Record<string,string>>=require('../vendor/codigos.json')
const aliases:Record<string,string>={categOrig:'codCateg',tpInscTrab:'tpInsc',tpInscContrat:'tpInsc',tpInscProp:'tpInsc',sexoDep:'sexo',tpProcRRA:'tpProc',tpProcRet:'tpProc',utilizEPC:'utilizEPI',CRMen:'tpCR',CRDia:'tpCR'}
const actions:Record<string,string>={
 REGRA_ADMISSAO_POSTERIOR_INICIO_ATIVIDADES:'Compare a admissão ou transferência com a abertura do empregador e com a data cadastral do primeiro vínculo.',
 REGRA_ADMISSAO_VALIDA_DT_ADM:'Confira os limites para a data de entrada. A categoria e a forma de admissão influem nessa verificação.',
 REGRA_ADMISSAO_VALIDA_DURACAO_CONTRATO:'Confronte o prazo entre admissão e término com a categoria do contrato.',
 REGRA_AFASTAMENTO:'Verifique a sequência de inícios e retornos, os motivos e eventuais períodos sobrepostos.',
 REGRA_ALTERA_CATEG:'Compare as categorias anterior e nova com as transições permitidas.',
 REGRA_ALTERA_TIPO_BENEFICIO:'Compare a espécie do benefício antes e depois da mudança.',
 REGRA_AMBIENTE_TRABALHO:'Confira onde houve a exposição e a inscrição que identifica esse local.',
 REGRA_ANOTACAO_JUDICIAL:'Relacione o vínculo anotado pela Justiça com os registros existentes.',
 REGRA_BAIXA_JUDICIAL:'Confirme se a decisão se refere ao vínculo e à data de encerramento informados.',
 REGRA_BAIXA_TRABALHADOR_AFASTADO:'Confronte a baixa com os períodos em que o trabalhador estava afastado.',
 REGRA_BENEFICIO_ATIVO_NA_DTEVENTO:'Compare a data com a concessão, o encerramento e as reativações do benefício.',
 REGRA_BENEFICIO_VALIDA_NUMERO:'Confira o número do benefício nos registros do órgão.',
 REGRA_BLOQUEIA_USO_CPF_EMPREGADOR:'Verifique se o CPF do próprio empregador foi usado no papel de trabalhador.',
 REGRA_CARACTERE_ESPECIAL:'Examine espaços, sinais e caracteres não permitidos na identificação.',
 REGRA_COMPATIBILIDADE_CATEGORIA_CLASSTRIB:'Cruze a categoria do trabalhador com a classificação tributária vigente do empregador.',
 REGRA_COMPATIB_CATEG_EVENTO:'Verifique se a categoria informada pertence ao conjunto aceito neste evento.',
 REGRA_COMPATIB_REGIME_PREV:'Compare o regime previdenciário cadastrado com o evento enviado.',
 REGRA_CONVIVENCIA_VERSAO_PIS:'Verifique o indicador de PIS/Pasep no S-1000 e a versão dos eventos da mesma folha.',
 REGRA_DESLIG_EXCLUI_DESLIGAMENTO_REINTEG:'Antes de remover a saída, verifique se existe reintegração ligada a ela.',
 REGRA_DESLIG_EXCLUSAO_EVENTO:'Revise o histórico do contrato afetado pela exclusão do desligamento.',
 REGRA_DESLIG_EXISTE_EVENTO_POSTERIOR:'Compare os eventos posteriores com a data da saída e o fim projetado do aviso.',
 REGRA_DESLIG_JA_EXISTE_BAIXA:'Procure uma baixa já registrada para esta matrícula.',
 REGRA_DESLIG_TRABALHADOR_AFASTADO:'Confira motivo e datas de afastamento em relação ao desligamento.',
 REGRA_ENDERECO_EXTERIOR:'Confira o país de residência e os dados do endereço fora do Brasil.',
 REGRA_EVENTO_EXT_SEM_IMPACTO_FOPAG:'Este caso trata de envio retroativo sem impacto na integridade da folha fechada.',
 REGRA_EVENTO_POSTERIOR_CAT_OBITO:'Compare a data de eventos posteriores à CAT com o óbito comunicado.',
 REGRA_EVETRAB_VALIDA_OPCAO_FGTS:'Confira a data de opção pelo FGTS e o início do contrato.',
 REGRA_EVE_EXCLUSAO_VALIDA_NRRECIBO:'Localize o recibo e compare o evento que ele identifica com o alvo da exclusão.',
 REGRA_EVE_FOPAG_COMERC_PROD:'Procure outra declaração de comercialização para o mesmo CAEPF e competência.',
 REGRA_EVE_FOPAG_IND_RETIFICACAO:'Confira o recibo referenciado, a apuração e o estado do fechamento antes de corrigir a folha.',
 REGRA_EVE_FOPAG_INFO_COMPAT_CLASSTRIB:'Verifique a compatibilidade dos grupos da folha com a classificação no S-1000.',
 REGRA_EVE_FOPAG_PERMITE_EXCLUSAO:'Confira se a folha ainda está aberta e quais registros dependem do evento.',
 REGRA_EXC_RET_2501:'Verifique o histórico do processo e a consolidação antes de corrigir ou excluir o S-2501.',
 REGRA_EXCLUI_EVENTO_AFASTAMENTO:'Confira se a remoção preserva os pares de afastamento e retorno.',
 REGRA_EXCLUI_EVENTO_CAT:'Verifique se existem comunicações de reabertura ou óbito ligadas à CAT.',
 REGRA_EXCLUI_EVENTO_CESSAO:'Compare a cessão e o retorno antes de remover uma das movimentações.',
 REGRA_EXCLUSAO_ADMISSAO_TSVE_INICIO:'Localize eventos dependentes antes de excluir a admissão ou o início do trabalho sem vínculo.',
 REGRA_EXISTE_2501:'Busque o S-2501 do mesmo processo e apuração de pagamento com sequência preenchida.',
 REGRA_EXISTE_EVENTO_AFASTAMENTO:'Pesquise o afastamento correspondente e confira o intervalo registrado.',
 REGRA_EXISTE_EVENTO_BENEFICIO_TERMINO:'Verifique o histórico de término para o número do benefício informado.',
 REGRA_EXISTE_EVENTO_CESSAO:'Consulte as cessões já registradas para o vínculo no período.',
 REGRA_EXISTE_EVENTO_DESLIGAMENTO:'Localize o desligamento correspondente no histórico do contrato.',
 REGRA_EXISTE_EVENTO_TSV_INICIO:'Localize o S-2300 de início do trabalho sem vínculo.',
 REGRA_EXTEMP_DOMESTICO:'Verifique o histórico e a versão dos eventos posteriores do trabalhador doméstico.',
 REGRA_EXTEMP_REATIVACAO:'Ordene os eventos do benefício para verificar o efeito de uma reativação retroativa.',
 REGRA_EXTEMP_REINTEGRACAO:'Confira os registros posteriores ao retorno retroativo do trabalhador.',
 REGRA_GERAL_VALIDA_DADOS_TABCONTRIB:'Compare a competência da operação com a vigência das tabelas do contribuinte.',
 REGRA_INFO_EMP_PERIODO_CONFLITANTE:'Procure sobreposição entre as vigências do cadastro do empregador.',
 REGRA_INFO_EMP_VALIDA_CLASSTRIB_NATJURID:'Cruze a natureza jurídica cadastrada com o enquadramento tributário.',
 REGRA_INFO_EMP_VALIDA_DTINICIAL:'Confira o marco inicial do cadastro do empregador e o início da obrigatoriedade.',
 REGRA_INFO_IDESEQTRAB:'Compare a sequência do trabalhador entre os registros do mesmo processo.',
 REGRA_MUDANCA_CATEG_NAT_ATIV:'Reconstitua as mudanças de categoria ou atividade na ordem das datas do contrato.',
 REGRA_MUDANCA_CPF:'Verifique os vínculos do CPF anterior e do novo, além da data de mudança.',
 REGRA_PERIODO_EXPOSICAO_RISCO:'Compare o início da exposição com o vínculo e os períodos ambientais já declarados.',
 REGRA_PERMITE_ALT_EXCL_CODSUSP:'Procure referências ao código de suspensão antes de alterá-lo ou excluí-lo.',
 REGRA_REATIVACAO_EXCLUSAO_EVENTO:'Confira os registros posteriores da mesma prestação antes de excluir a reativação.',
 REGRA_REGISTRO_PRELIMINAR:'Confronte a admissão ou o início de atividade com os dados enviados no registro preliminar.',
 REGRA_REINTEG_EXCLUSAO_EVENTO:'Verifique os efeitos de retirar a reintegração sobre os registros posteriores do vínculo.',
 REGRA_REMUN_ANUAL_DEZEMBRO:'Para uma apuração anual, compare o envio com o início de dezembro do ano declarado.',
 REGRA_REMUN_BENEFICIO_EXISTENTE_RET:'Verifique se o benefício informado consta no registro de eventos trabalhistas.',
 REGRA_REMUN_CATEG_COMPATIVEL_TPLOTACAO:'Compare a categoria com o tipo de lotação tributária da remuneração.',
 REGRA_REMUN_CATEG_EXISTENTE_RET:'Confira a categoria no histórico do trabalhador durante a apuração.',
 REGRA_REMUN_FGTS_ANTERIOR_ESOCIAL:'Separe as referências de FGTS anteriores ao início de uso do eSocial.',
 REGRA_REMUN_IND_RETIFICACAO:'Confronte o recibo, a pessoa e a competência da remuneração a corrigir.',
 REGRA_REMUN_JA_EXISTE_DESLIGAMENTO:'Verifique o término do contrato e o período a que pertencem as verbas.',
 REGRA_REMUN_PERMITE_EXCLUSAO:'Confira pagamentos que usam os demonstrativos e o estado do fechamento.',
 REGRA_REMUN_TRAB_EXISTENTE_RET:'Procure o trabalhador no histórico do declarante para a competência indicada.',
 REGRA_REMUN_VALIDA_INFO_COMPLEMENTAR:'Confira nome e nascimento dos dados complementares no cadastro de CPF.',
 REGRA_RETIFICA_DT_ACIDENTE:'Compare as datas do acidente na comunicação original e na retificação.',
 REGRA_RETIFICA_IDENTIFICADOR:'Confirme as chaves originais antes de transmitir a correção.',
 REGRA_RETIFICA_MESMO_BENEFICIO:'Compare o número do benefício da correção com o do evento original.',
 REGRA_RETIFICA_MESMO_VINCULO:'Confira se o original e a retificação apontam para o mesmo contrato.',
 REGRA_RUBRICA_ECONSIGNADO:'Confira a rubrica de consignado, sua incidência de FGTS e os dados do desconto.',
 REGRA_TABESTAB_VALIDA_ESTABELECIMENTO:'Compare a inscrição da unidade com a do empregador e o cadastro do estabelecimento.',
 REGRA_TABESTAB_VALIDA_INFO_CNO:'Confira o número da obra e os dados de responsabilidade no CNO.',
 REGRA_TABGERAL_ALTERACAO_PERIODO_CONFLITANTE:'Compare a nova vigência com os demais intervalos da mesma chave.',
 REGRA_TABGERAL_EXISTE_REGISTRO_ALTERADO:'Localize a versão cadastrada pela chave e pela vigência anteriores à mudança.',
 REGRA_TABGERAL_EXISTE_REGISTRO_EXCLUIDO:'Confirme se a combinação de código e vigência a excluir existe na tabela.',
 REGRA_TABGERAL_INCLUSAO_PERIODO_CONFLITANTE:'Procure outra linha com a mesma chave e intervalo sobreposto.',
 REGRA_TABLOTACAO_VALIDA_FPASTERCEIROS:'Confronte FPAS e terceiros com a lotação e a classificação do contribuinte.',
 REGRA_TSV_ATIVO_NA_DTEVENTO:'Confira se o trabalho sem vínculo estava ativo na data, pela matrícula ou categoria aplicável.',
 REGRA_TSV_VERIFICA_DUPLICIDADE:'Verifique se já há outro início de trabalho sem vínculo com a mesma identificação.',
 REGRA_UNICIDADE_CONTRATUAL:'Compare os períodos reunidos pela decisão judicial com os contratos originais.',
 REGRA_VALIDA_ADMISSAO_PRELIMINAR:'Verifique CPF, matrícula, data e registro anterior para a entrada preliminar.',
 REGRA_VALIDA_CNPJ:'A situação da inscrição precisa ser conferida na base da Receita Federal.',
 REGRA_VALIDA_CODINCCP_EXC_SEGURADO:'Confira a natureza da rubrica para as incidências previdenciárias 15 e 16.',
 REGRA_VALIDA_DT_FUTURA:'Confira se as datas de vigência da tabela ultrapassam o limite futuro aplicável.',
 REGRA_VALIDA_PERIODO_APURACAO:'Compare o período da folha com a data de envio e o início da obrigação.',
 REGRA_VALIDA_PROC_TRAB:'Relacione o processo ao contrato e confira as referências judiciais na admissão ou no início do trabalho.',
 REGRA_VALIDA_PROCESSO:'Confronte o número e a origem do processo com o tipo e a matéria declarados.',
 REGRA_VINCULO_ATIVO_NA_DTEVENTO:'Confirme que o CPF e a matrícula identificam um vínculo ativo na data indicada.',
 REGRA_DESCONTO_IRRF_POSITIVO:'Compare os descontos de IR com os proventos de mesma incidência, usando os tipos definidos na tabela de rubricas.',
 REGRA_PAGTO_IND_RETIFICACAO:'Em uma retificação, confronte o beneficiário com o recibo original e confira se a competência já foi fechada.',
 REGRA_PAGTO_PERMITE_EXCLUSAO:'Se o período já foi fechado, confira o evento de reabertura S-1298 antes da exclusão.',
 REGRA_VALIDA_PERANT_1210:'Antes de alterar o pagamento, verifique se outro S-1210 referencia seu recibo no ajuste de período anterior.',
 REGRA_EMPREGADO_DOMESTICO:'Confira as restrições do canal de envio para empregadores domésticos.',
 REGRA_ENVIO_PROC_FECHAMENTO:'Confira se ainda existe fechamento em processamento para o período.',
 REGRA_EVE_FOPAG_SIMPLIFICADO:'Verifique o uso de módulos simplificados pelo declarante na competência.',
 REGRA_EVENTOS_EXTEMP:'Reveja a sequência dos eventos já enviados se o movimento é retroativo.',
 REGRA_DEMONSTRATIVO:'Confira o identificador do demonstrativo por trabalhador e período e seus vínculos com pagamentos.',
 REGRA_TABRUBR_INCLUSAO:'Compare a nova vigência com a anterior e identifique quais dados da rubrica mudaram.',
 REGRA_TAB_PERMITE_EXCLUSAO:'Confira se existem eventos dependentes do cadastro que se pretende excluir.',
 REGRA_EXISTE_VINCULO:'Localize o registro do trabalhador e a matrícula correspondente no período.',
 REGRA_EXISTE_TRABALHADOR:'Confira a identificação do trabalhador nos cadastros anteriores.',
 REGRA_VALIDA_MATRICULA:'Verifique o identificador do vínculo no histórico deste empregador.',
 REGRA_VALIDA_TRABALHADOR_BASE_CPF:'A consistência cadastral depende de confronto com a base de CPF.',
 REGRA_RUBRICA_COMPATIVEL_CATEGORIA:'Compare a natureza da verba e as incidências à categoria informada.',
 REGRA_RUBRICA_COMPATIVEL_DECTERCEIRO:'Confira se a rubrica pode compor a folha de décimo terceiro.',
 REGRA_RUBRICA_COMPATIVEL_RESC:'Confira a utilização da rubrica em verbas de rescisão.',
 REGRA_VALIDA_FECHAMENTO_FOPAG:'Compare os indicadores do fechamento com os eventos efetivamente informados.',
 REGRA_REABERTURA_VALIDA_PERIODO_APURACAO:'Confira a periodicidade e o fechamento correspondente ao movimento que será reaberto.',
 REGRA_VALIDA_ID_EVENTO:'Leia os 36 caracteres da esquerda para a direita. As posições 1 e 2 contêm ID. A posição 3 identifica o tipo de inscrição (1 para CNPJ e 2 para CPF). Da 4ª à 17ª posição vem a inscrição do declarante, completada com zeros à direita até ocupar 14 posições. Compare com tpInsc e nrInsc em ideEmpregador. As posições 18 a 25 trazem a data de geração em AAAAMMDD e as posições 26 a 31, a hora em HHMMSS. Os cinco últimos dígitos formam a sequência que diferencia eventos gerados no mesmo segundo. A geração pode ocorrer em data diferente do pagamento.',
 REGRA_VALIDA_DT_PGTO:'Na remuneração ou benefício, compare o mês pago à referência. Nas rescisões, confira a data do término na origem.',
 REGRA_VALIDA_PER_APUR_PGTO:'Confira o período de apuração dos pagamentos e as condições do envio.',
 REGRA_EXISTE_INFO_EMPREGADOR:'Verifique o cadastro do declarante e a vigência do S-1000.',
 REGRA_CONTROLE_DUPLICIDADE:'Confira se a mesma chave já foi enviada antes de gerar outro original.',
 REGRA_MESMO_PROCEMI:'Confira a compatibilidade do emissor com as demais informações do movimento.',
 REGRA_VALIDA_EMPREGADOR:'O enquadramento e a inscrição do declarante dependem do cadastro do empregador.'
}
const flag:Record<string,string>={S:'Sim',N:'Não'}
function names(key:string,name:string,field:Field){
 if(name==='tpValor'||name==='tpValorE'||name==='tpVrPerRef')return definitions[key.startsWith('evtBasesTrab/')?'tpValorCP':'tpValorFGTS']
 if(name==='indIncid'||name==='indIncidE')return definitions[key.startsWith('evtCS/')?'indIncidCS':'indIncidFGTS']
 if(name.startsWith('uf'))return definitions.uf
 if(key==='evtProcTrab/ideTrab/infoContr/tpContr')return {'1':'Vínculo sem troca de datas','2':'Mudança da admissão','3':'Inclusão ou mudança da saída','4':'Mudança da admissão e da saída','5':'Vínculo reconhecido','6':'Sem reconhecimento de emprego','7':'Vínculo de antes do eSocial','8':'Responsabilidade indireta','9':'Unificação de contratos'}
 if(field.codes?.length&&field.codes.every(k=>k==='S'||k==='N'))return flag
 return definitions[aliases[name]||name]||{}
}
export type GuideInfo=Field & {title:string,label:string,source:string,options:Record<string,string>,refs:string[],ruleNotes:Record<string,string>,extra?:string[]}
type Lookup={index:Record<number,string>,fields:Record<string,GuideInfo>,revision:string,values:Record<string,{label?:string,dates?:string[]}>}
export function lookup(book?:Book):Lookup{
 return {index:{},fields:Object.create(null),values:Object.create(null),revision:book?.revision||corpus.revision}
}
export function record(guide:Lookup,key:string,n:Elm,name:string,value:string,book?:Book,extra?:string[],title?:string){
 const info=book?.fields[key]||(!book?corpus.fields[key]:undefined)
 if(!info&&!extra)return
 if(!guide.fields[key]){
  const field:Field=info||{kind:key.includes('/@')?'A':'E',type:'-',count:'—'}
  const options:Record<string,string>=Object.create(null)
  const codes=field.codes||[],base:Record<string,string>=names(key,name,field)
  for(const code of codes)options[code]=field.definitions?.[code]||base[code]||''
  if(!codes.length)Object.assign(options,base)
  const note:Record<string,string>=Object.create(null)
  for(const rule of field.rules||[])note[rule]=book?.rules[rule]||actions[rule]||''
  const refs=(field.tables||[]).map(t=>'Tabela '+t+(corpus.tables[t]?' · '+corpus.tables[t]:''))
  const label=info?(book?.revision||corpus.revision):'XSD local'
  const short=key==='evtProcTrab/ideTrab/infoContr/tpContr'?'Situação do contrato no processo':corpus.labels[name]
  guide.fields[key]={...field,label,source:book?.source||corpus.source,refs,options,ruleNotes:note,extra,
    title:title||short||name}
 }
 if(value&&value.length<=24&&info?.tables){
  for(const t of info.tables){
   const label=book?.tables[t]?.[value]
   const dates=book?undefined:corpus.dates[t][value]
   if(label||dates)guide.values[t+'|'+value]={label,dates}
  }
 }
}
export function includeNode(guide:Lookup,n:Elm,key:string,ns:string,local?:Record<string,string[]>,book?:Book,title?:string){
 guide.index[n.id]=key
 record(guide,key,n,n.local,n.value,book,local?.[ns+'|'+key],title)
 for(const a of n.attrs)if(!a.name.includes(':')&&a.name!=='xmlns'){
  const attr=key+'/@'+a.name
  record(guide,attr,n,a.name,a.value,book,local?.[ns+'|'+attr])
 }
}

