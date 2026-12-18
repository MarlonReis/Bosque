import * as v from 'vscode'
import * as path from 'node:path'
import * as fs from 'node:fs'
import { randomBytes } from 'node:crypto'
import { Worker } from 'node:worker_threads'
import { at, difference, pathOf } from './xml'
import { locate, receiptState } from './domain'
import { installBook } from './official'
import { validate } from './schema'
import type { Elm } from './xml'
import type { Data, RecordEvent } from './domain'
import type { Pack } from './schema'
const {explainField}=require('../media/explain')
const id='esocialExplorer',editorId=id+'.bosque'
const docs='https://www.gov.br/esocial/pt-br/documentacao-tecnica'
const cfg=()=>v.workspace.getConfiguration(id)
const xml=(d:v.TextDocument)=>d.languageId==='xml'||/\.xml$/i.test(d.fileName)
const limit=()=>cfg().get<number>('maxMB',5)*1048576
function options(uri:v.Uri){
 const c=cfg(),editor=v.workspace.getConfiguration('editor',{uri,languageId:'xml'})
 return {tab:c.get<number>('tabSize')||Number(editor.get('tabSize'))||4,spaces:editor.get('insertSpaces',true),
  guides:c.get('guides',true),hints:c.get('hints',true),mask:c.get('mask',true),fox:c.get('fox',true),inspect:c.get('inspect',true)}
}
type Session={doc:v.TextDocument,panel:v.WebviewPanel,focus:number,ready:boolean,disposed:boolean,go?:number}
type Snapshot={doc:v.TextDocument,data:Data}
type Row={title:string,description?:string,key?:number,code?:string,child?:Row[],parent?:Row}
const key=(d:v.TextDocument)=>d.uri.toString()
function range(doc:v.TextDocument,n:Elm){return new v.Range(doc.positionAt(n.start),doc.positionAt(n.end))}
function rowTitle(d:Data,i:number){
 const n=d.nodes[i]
 if(n.local==='infoPgto'){
  const p=d.events.flatMap(e=>e.payments).find(x=>x.id===i)
  if(p)return 'Pagamento '+p.seq+' · Demonstrativo '+p.dm
 }
 return n.name
}
class Tree implements v.TreeDataProvider<Row>{
 changed=new v.EventEmitter<Row|undefined>()
 onDidChangeTreeData=this.changed.event
 rows:Row[]=[]
 byId=new Map<number,Row>()
 getChildren(n?:Row){return n?n.child||[]:this.rows}
 getParent(n:Row){return n.parent}
 getTreeItem(n:Row){
  const t=new v.TreeItem(n.title,n.child?.length?(n.parent?v.TreeItemCollapsibleState.Collapsed:v.TreeItemCollapsibleState.Expanded):v.TreeItemCollapsibleState.None)
  t.description=n.description
  if(n.key!=null||n.code)t.command={command:id+'.jump',title:'Localizar',arguments:[n.key,n.code]}
  t.iconPath=new v.ThemeIcon(n.code?'references':n.child?.length?'symbol-namespace':'symbol-field')
  return t
 }
 update(d?:Data,related=false){
  this.byId.clear();this.rows=[]
  if(d&&related)for(const e of d.events)for(const [group,rels] of Object.entries(e.groups)){
    if(!rels.length)continue
    const root:Row={title:group,key:e.id,child:[]}
    this.rows.push(root)
    for(const [code,title] of rels){
     const child:Row={title:code,code,description:title,key:e.id,parent:root,child:[]}
     root.child!.push(child)
     for(const p of e.payments.filter(p=>p.source===code))child.child!.push({title:'Demonstrativo '+p.dm,key:p.id,parent:child})
    }
  }
  if(d&&!related)for(const n of d.nodes){
   const parent=this.byId.get(n.parent)
   const r:Row={title:rowTitle(d,n.id),key:n.id,child:[],parent}
   this.byId.set(n.id,r);(parent?.child||this.rows).push(r)
  }
  this.changed.fire(undefined)
 }
}
class AnalysisWorker{
 worker?:Worker
 next=0
 jobs=new Map<number,{ok:(r:any)=>void,fail:(e:Error)=>void,t:NodeJS.Timeout}>()
 request<T>(job:object):Promise<T>{
  if(!this.worker){
   const w=this.worker=new Worker(path.join(__dirname,'worker.js'))
   w.on('message',msg=>{
    const rec=this.jobs.get(msg.id);if(!rec)return
    clearTimeout(rec.t);this.jobs.delete(msg.id)
    if(msg.error)rec.fail(Error('Não foi possível analisar a entrada local.'));else rec.ok(msg.result)
   })
   w.on('error',()=>{if(this.worker===w)this.dispose()})
  }
  return new Promise((ok,fail)=>{
   const n=++this.next
   this.jobs.set(n,{ok,fail,t:setTimeout(()=>this.dispose(),25000)})
   this.worker!.postMessage({...job,id:n,trust:v.workspace.isTrusted})
  })
 }
 dispose(){
  this.worker?.terminate();this.worker=undefined
  for(const job of this.jobs.values()){clearTimeout(job.t);job.fail(Error('Análise interrompida.'))}
  this.jobs.clear()
 }
}
export function activate(ctx:v.ExtensionContext){
 const worker=new AnalysisWorker(),cache=new Map<string,{version:number,promise:Promise<Data>}>()
 const sessions=new Set<Session>(),timers=new Map<string,NodeJS.Timeout>()
 const index=new Map<string,Pick<Data,'events'|'receipts'>>(),trail:{uri:v.Uri,offset:number}[]=[]
 const diagnostics=v.languages.createDiagnosticCollection(id)
 const structure=new Tree(),events=new Tree()
 const xt=v.window.createTreeView(id+'.xml',{treeDataProvider:structure,showCollapseAll:true})
 const et=v.window.createTreeView(id+'.events',{treeDataProvider:events,showCollapseAll:true})
 const status=v.window.createStatusBarItem(v.StatusBarAlignment.Right,75)
 status.command=id+'.check'
 const bookPath=ctx.globalStorageUri?.fsPath?path.join(ctx.globalStorageUri.fsPath,'guia-s13.json'):undefined
 let snapshot:Snapshot|undefined,pack:Pack|undefined,focus=-1,serial=0
 const warn=(t:string)=>v.window.showWarningMessage('eSocial Explorer · '+t)
 const safe=(e:unknown)=>warn('A operação local falhou. Confira o documento, as permissões e os limites.')
 const active=()=>Array.from(sessions).find(s=>s.panel.active&&!s.disposed)
 const current=()=>active()?.doc||v.window.activeTextEditor?.document
 const post=(s:Session,msg:object)=>{if(!s.disposed&&s.ready)void s.panel.webview.postMessage(msg)}
 const broadcast=(d:v.TextDocument,msg:object)=>{for(const s of sessions)if(s.doc===d)post(s,msg)}
 const good=(d:v.TextDocument)=>Buffer.byteLength(d.getText())<=limit()
 function data(d:v.TextDocument):Promise<Data>{
  const k=key(d),prior=cache.get(k)
  if(prior?.version===d.version)return prior.promise
  if(!good(d))return Promise.reject(Error('Limite excedido'))
  const version=d.version
  const promise=worker.request<Data>({type:'model',text:d.getText(),version,options:options(d.uri)})
  cache.set(k,{version,promise})
  return promise
 }
 function diagnose(d:v.TextDocument,m:Data){
  if(d.version!==m.version||d.isClosed)return
  if(!m.events.length&&!m.nodes.some(n=>n.ns.includes('esocial.gov.br'))){diagnostics.delete(d.uri);return}
  diagnostics.set(d.uri,m.issues.slice(0,150).map(issue=>{
   const p=d.positionAt(issue.at),end=d.positionAt(issue.at+1)
   const diag=new v.Diagnostic(new v.Range(p,end),issue.message,issue.warning?v.DiagnosticSeverity.Warning:v.DiagnosticSeverity.Error)
   diag.source='eSocial · '+issue.kind;return diag
  }))
 }
 function clear(){
  snapshot=undefined;structure.update();events.update(undefined,true);status.hide();focus=-1
 }
 async function sync(d=current()){
  const token=++serial
  if(!d||!xml(d)||!good(d)){clear();return}
  const m=await data(d)
  if(token!==serial||d.version!==m.version||d.isClosed)return
  if(!m.events.length&&!active()&&!m.nodes.some(n=>n.ns.includes('esocial.gov.br'))){clear();return}
  if(snapshot?.data!==m||snapshot?.doc!==d){
    focus=active()?.focus??m.events[0]?.id??0
    snapshot={doc:d,data:m};structure.update(m);events.update(m,true)
  }
  diagnose(d,m)
  const label=m.events.map(e=>e.code).join(' · ')||'XML'
  const isBosque=!!active()
  status.text=isBosque?'$(symbol-namespace) '+label+'  ·  XSD '+m.xsd:'$(open-preview) Abrir no Bosque · '+label
  status.command=id+(isBosque?'.check':'.open')
  status.tooltip=isBosque?'Validar com o pacote selecionado':'Abrir o XML com árvores, guias e fluxo de eventos'
  status.show()
 }
 async function sendModel(s:Session){
  const d=s.doc
  if(!good(d)){post(s,{type:'notice',text:'Arquivo acima do limite configurado. Abrindo no editor nativo.'})
   if(s.panel.active)await v.commands.executeCommand('vscode.openWith',d.uri,'default')
   return}
  const m=await data(d)
  if(d.version!==m.version||d.isClosed)return
  post(s,{...m,fileName:path.basename(d.fileName)})
  if(s.go!==undefined){post(s,{type:'jump',id:s.go,version:d.version});s.go=undefined}
  diagnose(d,m)
  if(s.panel.active)await sync(d)
 }
 async function reload(){
  cache.clear();index.clear();pack=undefined
  const folder=v.workspace.isTrusted?cfg().get<string>('catalogPath',''):''
  try{pack=await worker.request<Pack>({type:'catalog',folder,book:bookPath})}
  catch{warn('Confira a pasta XSD e a revisão do guia. O Bosque continua com as referências disponíveis.')}
  for(const s of sessions)if(s.ready)void sendModel(s).catch(safe)
  await sync()
 }
 async function open(uri:v.Uri,offset?:number){
  const d=await v.workspace.openTextDocument(uri)
  if(!good(d)){warn('Tamanho acima do limite. Abrindo no editor de texto.');await v.window.showTextDocument(d);return}
  const model=await data(d)
  const target=offset==null?undefined:at(model.nodes,offset)
  const other=Array.from(sessions).find(s=>s.doc===d&&!s.disposed)
  if(other){other.panel.reveal();if(target!=null)post(other,{type:'jump',id:target,version:d.version});return}
  if(target!=null)pendingJump.set(uri.toString(),target)
  await v.commands.executeCommand('vscode.openWith',uri,editorId,{preview:false})
 }
 const pendingJump=new Map<string,number>()
 async function chooseBook(){
  if(!v.workspace.isTrusted||!bookPath)return warn('A atualização do guia requer uma área confiável. O guia integrado continua disponível.')
  const option=await v.window.showQuickPick([
   {key:'download',label:'Baixar do portal oficial · NT 08/2026',description:'Consulta somente os três documentos públicos da versão S-1.3. O XML permanece local.'},
   {key:'folder',label:'Importar HTML locais da S-1.3',description:'Selecione uma pasta com index.html, tabelas.html e regras.html da mesma revisão.'},
   {key:'reset',label:'Usar a referência integrada · NT 05/2025',description:'Remove a cópia atualizada do guia local.'}
  ],{placeHolder:'Documentação do eSocial · leiaute, tabelas e regras'})
  if(!option)return
  if(option.key==='reset'){
   fs.rmSync(bookPath,{force:true});await reload()
   return v.window.showInformationMessage('Guia integrado ativo · S-1.3 · NT 05/2025')
  }
  let folder:string|undefined
  if(option.key==='folder'){
   const pick=await v.window.showOpenDialog({canSelectFolders:true,canSelectFiles:false,canSelectMany:false,openLabel:'Importar documentação'})
   if(!pick?.[0]||pick[0].scheme!=='file')return
   folder=pick[0].fsPath
  }
  try{
   const result=await v.window.withProgress({location:v.ProgressLocation.Notification,title:'Conferindo o guia do eSocial'},()=>installBook(bookPath,folder))
   await reload()
   return v.window.showInformationMessage(result.revision+' · '+result.events+' eventos · '+result.fields+' caminhos · '+result.tables+' tabelas · '+result.rules+' regras')
  }catch{
   return warn('Não foi possível confirmar os três documentos. O guia anterior foi mantido. Confira a rede ou importe os HTML da mesma revisão pela pasta local.')
  }
 }
 async function chooseSchema(){
  if(!v.workspace.isTrusted)return warn('Selecione o catálogo em uma área de trabalho confiável.')
  const choice=await v.window.showOpenDialog({canSelectFolders:true,canSelectFiles:false,canSelectMany:false,openLabel:'Usar pacote XSD descompactado'})
  if(!choice?.[0]||choice[0].scheme!=='file')return
  const dir=choice[0].fsPath
  await cfg().update('catalogPath',dir,v.ConfigurationTarget.Global)
  await reload()
  if(pack)v.window.showInformationMessage('Catálogo carregado · '+pack.extra.label)
 }
 async function check(d:v.TextDocument,m:Data){
  let note=''
  m.issues=m.issues.filter(a=>a.kind!=='XSD')
  if(m.issues.some(i=>i.kind==='XML'))note='XML malformado ou bloqueado'
  else if(!v.workspace.isTrusted)note='Restrito ao documento'
  else if(!pack)note='Escolha a pasta XSD'
  else{
   const result=await validate(pack,m.nodes[0],m.text)
   if(d.version!==m.version)return
   note=result.status
   if(result.reason)m.issues.push({kind:'XSD',message:result.reason,at:result.at||0})
  }
  m.xsd=note
  broadcast(d,{type:'results',version:m.version,issues:m.issues,xsd:note});diagnose(d,m)
  if(current()===d)await sync(d)
  if(!active())v.window.showInformationMessage('Problemas locais · '+m.issues.length+'   XSD · '+note)
  if(note==='Escolha a pasta XSD'&&await v.window.showInformationMessage('Selecione uma revisão oficial descompactada para validar.','Escolher pasta')==='Escolher pasta')await chooseSchema()
 }
 async function lookup(d:v.TextDocument,m:Data,k:number,code?:string){
  const event=m.events.find(e=>e.id<=k&&m.nodes[e.id].end>=m.nodes[k]?.end)??m.events[0]
  if(!event)return warn('Selecione um evento do eSocial.')
  let payment=event.payments.find(p=>p.id<=k&&m.nodes[p.id].end>=m.nodes[k]?.end)
  if(code===event.code)return jump(d,m,event.id)
  if(!payment&&(!code||event.payments.some(p=>p.source===code))){
    const list=event.payments.filter(p=>!code||p.source===code)
    if(list.length===1)payment=list[0]
    else if(list.length)payment=(await v.window.showQuickPick(list.map(p=>({label:'Demonstrativo '+p.dm+' · '+p.ref+' · '+p.source,p})),{placeHolder:'Escolha um pagamento'}))?.p
    if(!payment)return
  }
  if(!v.workspace.isTrusted)return warn('Busca entre arquivos desativada no modo restrito.')
  if(!payment&&!code)return warn('Escolha o bloco de um pagamento.')
  const max=cfg().get('maxFiles',450),files=new Map<string,v.Uri>()
  const opened=new Map(v.workspace.textDocuments.filter(doc=>xml(doc)&&!doc.isClosed).map(doc=>[key(doc),doc]))
  for(const [u,doc] of opened)files.set(u,doc.uri)
  if(cfg().get('scope','workspace')==='workspace')for(const uri of await v.workspace.findFiles('**/*.[xX][mM][lL]','**/{.git,node_modules,dist,build}/**',max))files.set(uri.toString(),uri)
  const hits:{label:string,description:string,uri:v.Uri,offset:number}[]=[]
  let skipped=0,cancelled=false
  const records:RecordEvent[]=[],receipts:Data['receipts']=[]
  const candidates:{uri:v.Uri,event:RecordEvent,id:number}[]=[]
  await v.window.withProgress({location:v.ProgressLocation.Notification,title:'Procurando vínculos locais',cancellable:true},async(progress,token)=>{
   for(const [u,uri] of files){
    if(token.isCancellationRequested){cancelled=true;return}
    if(d.version!==m.version)return
    try{
     const doc=opened.get(u)
     let entry=index.get(u)
     if(doc&&good(doc))entry=await data(doc)
     if(!entry){
      if(doc||uri.scheme!=='file'||(await v.workspace.fs.stat(uri)).size>limit()){skipped++;continue}
      const xmlText=Buffer.from(await v.workspace.fs.readFile(uri)).toString('utf8')
      entry=await worker.request<Pick<Data,'events'|'receipts'>>({type:'index',text:xmlText,options:options(uri),version:0})
      index.set(u,entry)
     }
     const list=entry.events
     records.push(...list);receipts.push(...entry.receipts)
     const matches=payment?locate(event,payment,list):list.filter(e=>e.code===code&&e.key[1]&&e.key[2]&&e.key.slice(1,3).every((a,i)=>a===event.key[i+1])&&(!e.key[0]||!event.key[0]||e.key[0]===event.key[0])&&(!e.period||!event.period||e.period===event.period)&&(!e.key[3]||!event.key[3]||e.key[3]===event.key[3])).map(e=>({event:e,id:e.id}))
     for(const item of matches)candidates.push({uri,...item})
    }catch{skipped++}
   }
  })
  if(cancelled)return
  for(const item of candidates){
    const state=receiptState(item.event,event,records,receipts)
    if(state==='Incompatível')continue
    const uri=item.uri,other=await v.workspace.openTextDocument(uri),fresh=await data(other)
    if(!fresh.nodes[item.id]||!fresh.events.some(e=>e.id===item.event.id&&e.uid===item.event.uid))continue
    if(payment&&!locate(event,payment,fresh.events).some(x=>x.id===item.id))continue
    hits.push({uri,offset:fresh.nodes[item.id].start,label:item.event.code+' · '+path.basename(uri.fsPath),description:state+' · '+item.event.ref})
  }
  if(m.version!==d.version)return warn('O documento mudou. Refaça a busca.')
  if(files.size>=max)broadcast(d,{type:'notice',text:'A busca pode estar limitada. Confira o limite de arquivos nas configurações.'})
  if(!hits.length)return warn('Não localizado no escopo · '+(code||payment?.source||'origem')+'. Confira ambiente, inscrição, pessoa, período e demonstrativo.'+(skipped?' Arquivos não lidos · '+skipped:''))
  const hit=hits.length===1&&payment&&hits[0].description.startsWith('Arquivo localizado')?hits[0]:await v.window.showQuickPick(hits,{placeHolder:hits.length>1?'Várias correspondências · confira recibos e retificações':'Candidato local · o vínculo não comprova aceite'})
  if(!hit)return
  broadcast(d,{type:'notice',text:hit.description+' · correspondência local'})
  trail.push({uri:d.uri,offset:m.nodes[k]?.start??0})
  await open(hit.uri,hit.offset)
 }
 function jump(d:v.TextDocument,m:Data,n:number){
  if(!m.nodes[n]||m.nodes[n].end<0||d.version!==m.version)return
  const s=active()||Array.from(sessions).find(x=>x.doc===d&&x.panel.visible&&!v.window.activeTextEditor)
  if(s&&s.doc===d){s.focus=n;focus=n;post(s,{type:'jump',id:n,version:d.version});return}
  const editor=v.window.activeTextEditor
  if(editor?.document===d){
    const r=range(d,m.nodes[n]);editor.selection=new v.Selection(r.start,r.end);editor.revealRange(r,v.TextEditorRevealType.InCenterIfOutsideViewport)
  }else return open(d.uri,m.nodes[n].start)
 }
 async function action(name:string,s=active(),requested?:number,related?:string){
  if(name==='docs')return v.env.openExternal(v.Uri.parse(docs))
  if(name==='book')return chooseBook()
  if(name==='schema')return chooseSchema()
  if(name==='back'){const item=trail.pop();return item?open(item.uri,item.offset):warn('Não há evento anterior.')}
  const d=s?.doc||current()||snapshot?.doc
  if(!d||!xml(d))return
  if(s&&['select','parent','down','summary','copy','prettyCopy','flow','pretty','fold'].includes(name)){post(s,{type:'action',action:name});return}
  const m=await data(d)
  if(m.version!==d.version)return
  const activeEditor=v.window.activeTextEditor
  const offset=activeEditor?.document===d?d.offsetAt(activeEditor.selection.start):0
  const k=requested??s?.focus??at(m.nodes,offset)
  const n=m.nodes[k]
  if(name==='check')return check(d,m)
  if(name==='native')return v.commands.executeCommand('vscode.openWith',d.uri,'default')
  if(name==='origin')return lookup(d,m,k,related)
  if(name==='workcopy'){
   const copy=await v.workspace.openTextDocument({language:'xml',content:m.text})
   await v.window.showTextDocument(copy);return warn('Cópia não salva. Alterações podem invalidar a assinatura.')
  }
  if(name==='format'){
   if(m.signed||m.issues.some(a=>a.kind==='XML'))return warn('Arquivo assinado ou incompleto. Use a visualização indentada.')
   if(m.projection.text===m.text)return
   const delta=difference(m.text,m.projection.text),edit=new v.WorkspaceEdit()
   edit.replace(d.uri,new v.Range(d.positionAt(delta.a),d.positionAt(delta.b)),delta.text)
   return v.workspace.applyEdit(edit)
  }
  if(['flow','pretty','summary'].includes(name)){
   if(name!=='pretty')pendingAction.set(key(d),name)
   return open(d.uri,offset)
  }
  if(!n||n.end<0)return
  if(name==='fold')return v.commands.executeCommand('editor.toggleFold')
  if(name==='copy'||name==='prettyCopy'){
    const f=name==='copy'?n:m.projection.ranges[k]
    return v.env.clipboard.writeText((name==='copy'?m.text:m.projection.text).slice(f.start,f.end))
  }
  if(name==='select'||name==='parent'||name==='down')return jump(d,m,name==='parent'?n.parent:name==='down'?n.children[0]:k)
 }
 const pendingAction=new Map<string,string>()

 // Os dados do arquivo são reconstruídos a partir da versão ativa do XML.
 // A webview só escolhe evento, filtro e formato. O destino vem do diálogo do VS Code.
 async function exportReport(s:Session,msg:any){
  const d=s.doc,{format,query,group}=msg
  if(!s.panel.active||!Number.isSafeInteger(msg.id)||!['xlsx','pdf'].includes(format)||
    typeof query!=='string'||query.length>150||typeof group!=='string'||group.length>1024)return
  const m=await data(d)
  const event=m.events.find(e=>e.id===msg.id)
  if(!event||s.disposed||m.version!==msg.version||d.version!==m.version||!s.panel.active)return
  const model=require('../media/report-model'),report=require('../media/export')
  const r=model.build(m,event),rows=model.matches(r,query,group)
  const info=(text:string)=>post(s,{type:'notice',text})
  if(!rows.length)return info('Não há registros para os filtros selecionados.')
  const name=report.name(r,format)
  const output=await v.window.showSaveDialog({
   title:'Exportar resumo · '+rows.length+' de '+r.rows.length+' registros',
   defaultUri:d.uri.scheme==='file'?v.Uri.file(path.join(path.dirname(d.uri.fsPath),name)):undefined,
   filters:format==='xlsx'?{'Planilha Excel':['xlsx']}:{'Documento PDF':['pdf']},
   saveLabel:'Exportar'
  })
  if(!output||s.disposed)return
  if(output.toString()===d.uri.toString()||path.extname(output.fsPath).toLowerCase()!=='.'+format)
   return info('Escolha outro arquivo com a extensão .'+format+'.')
  if(d.isClosed||d.version!==m.version||cache.get(key(d))?.version!==m.version)
   return info('O XML mudou. Confira o resumo atualizado e tente novamente.')
  let content:Uint8Array
  try{content=report.create(r,rows,format)}
  catch(e){return info(e instanceof Error?e.message:'Falha ao gerar o arquivo.')}
  try{await v.workspace.fs.writeFile(output,content);info('Resumo exportado · '+path.basename(output.fsPath))}
  catch{return info('Não foi possível gravar o resumo. Confira as permissões da pasta.')}
 }
 async function receive(s:Session,msg:any){
  const d=s.doc
  if(!msg||typeof msg.type!=='string'||s.disposed)return
  if(msg.type==='ready'){
    s.ready=true;await sendModel(s)
    const a=pendingAction.get(key(d));if(a){pendingAction.delete(key(d));post(s,{type:'action',action:a})}
    return
  }
  if(msg.type==='conflict'&&typeof msg.text==='string'&&msg.text.length<=limit()){
   const copy=await v.workspace.openTextDocument({language:'xml',content:msg.text})
   return v.window.showTextDocument(copy,{viewColumn:v.ViewColumn.Beside,preview:false,preserveFocus:true})
  }
  if(msg.type==='copyField'&&Number.isSafeInteger(msg.request)){
   const reply=(ok:boolean)=>post(s,{type:'copyResult',request:msg.request,version:msg.version,ok})
   if(!s.panel.active||d.version!==msg.version||!Number.isInteger(msg.id)||msg.id<0)return reply(false)
   try{
    const model=await data(d),n=model.nodes[msg.id]
    if(!n||d.version!==model.version||d.version!==msg.version||!s.panel.active||s.disposed)return reply(false)
    const value=typeof msg.attr==='string'?n.attrs.find(a=>a.name===msg.attr)?.value:
      msg.attr==null&&!n.children.length?n.value:undefined
    if(!value)return reply(false)
    await v.env.clipboard.writeText(value)
    reply(true)
   }catch{reply(false)}
   return
  }
  if(d.version!==msg.version){if(msg.type==='edit')await sendModel(s);return}
  if(msg.type==='exportReport')return exportReport(s,msg)
  if(msg.type==='edit'){
    const {a,b,text}=msg
    if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<a||b>d.getText().length||typeof text!=='string'||text.length>limit())return sendModel(s)
    const base=await data(d)
    if(d.version!==msg.version||base.signed||Buffer.byteLength(base.text.slice(0,a)+text+base.text.slice(b))>limit())return sendModel(s)
    const edit=new v.WorkspaceEdit()
    edit.replace(d.uri,new v.Range(d.positionAt(a),d.positionAt(b)),text)
    if(!await v.workspace.applyEdit(edit))await sendModel(s)
    return
  }
  if(msg.type==='save')return d.save()
  if(['undo','redo'].includes(msg.type)&&s.panel.active)return v.commands.executeCommand(msg.type)
  if(msg.type==='copy'&&typeof msg.text==='string'&&msg.text.length<=limit()*3)return v.env.clipboard.writeText(msg.text)
  if(['focus','origin','related'].includes(msg.type)){
    const m=await data(d)
    if(!Number.isInteger(msg.id)||!m.nodes[msg.id]||m.version!==d.version)return
    if(msg.type==='focus'){
     s.focus=msg.id
     if(s.panel.active){
      focus=msg.id
      const r=structure.byId.get(focus)
      if(r&&xt.visible&&snapshot?.doc===d)void Promise.resolve(xt.reveal(r,{select:true,focus:false})).catch(()=>{})
     }
     return
    }
    return action('origin',s,msg.id,msg.type==='related'&&typeof msg.code==='string'?msg.code:undefined)
  }
  if(['book','schema','docs','check','back','native','workcopy','format'].includes(msg.type))return action(msg.type,s)
 }
 const custom:v.CustomTextEditorProvider={
  resolveCustomTextEditor(d,panel){
   const s:Session={doc:d,panel,focus:0,ready:false,disposed:false,go:pendingJump.get(key(d))}
   pendingJump.delete(key(d));sessions.add(s)
   const media=v.Uri.joinPath(ctx.extensionUri,'media'),web=panel.webview
   web.options={enableScripts:true,localResourceRoots:[media]}
   const listeners=[
    web.onDidReceiveMessage(msg=>{void receive(s,msg).catch(safe)}),
    panel.onDidChangeViewState(()=>{if(panel.active)void sync(d).catch(safe)})
   ]
   panel.onDidDispose(()=>{
    s.disposed=true;sessions.delete(s);listeners.forEach(x=>x.dispose())
    void sync().catch(safe)
   })
   web.html=fs.readFileSync(path.join(ctx.extensionPath,'media','view.html'),'utf8')
    .replaceAll('{{origin}}',web.cspSource).replaceAll('{{base}}',web.asWebviewUri(media).toString())
    .replaceAll('{{nonce}}',randomBytes(20).toString('base64'))
  }
 }
 const add=(...items:v.Disposable[])=>ctx.subscriptions.push(...items)
 add(worker,diagnostics,xt,et,structure.changed,events.changed,status,
     v.window.registerCustomEditorProvider(editorId,custom,{supportsMultipleEditorsPerDocument:true,webviewOptions:{retainContextWhenHidden:true}}))
 add(v.commands.registerCommand(id+'.open',(uri?:v.Uri)=>{const u=uri||current()?.uri;if(u)return open(u).catch(safe)}))
 add(v.commands.registerCommand(id+'.jump',(k:number,code?:string)=>{
   if(snapshot)return (code?lookup(snapshot.doc,snapshot.data,k,code):Promise.resolve(jump(snapshot.doc,snapshot.data,k))).catch(safe)
 }))
 for(const name of ['select','parent','down','pretty','format','copy','prettyCopy','summary','origin','back','flow','check','book','schema','docs','fold','workcopy']){
   add(v.commands.registerCommand(id+'.'+name,()=>action(name).catch(safe)))
 }
 const watch=v.workspace.createFileSystemWatcher('**/*.[xX][mM][lL]')
 const invalidate=(u:v.Uri)=>{index.delete(u.toString())}
 add(watch,watch.onDidChange(invalidate),watch.onDidCreate(invalidate),watch.onDidDelete(invalidate),
  v.workspace.onDidChangeTextDocument(e=>{
   if(!e.contentChanges.length||!xml(e.document))return
   const d=e.document,k=key(d)
   cache.delete(k);index.delete(k);clearTimeout(timers.get(k))
   timers.set(k,setTimeout(()=>{
    timers.delete(k)
    if(d.isClosed)return
    for(const s of sessions)if(s.doc===d&&s.ready)void sendModel(s).catch(safe)
    if(current()===d)void sync(d).catch(safe)
   },cfg().get<number>('delay',130)))
  }),
  v.window.onDidChangeActiveTextEditor(()=>{void sync().catch(safe)}),
  v.workspace.onDidCloseTextDocument(d=>{
    const k=key(d);clearTimeout(timers.get(k));timers.delete(k);cache.delete(k);index.delete(k);diagnostics.delete(d.uri)
    if(snapshot?.doc===d)clear()
  }),
  v.workspace.onDidChangeConfiguration(e=>{if(e.affectsConfiguration(id)||e.affectsConfiguration('editor.tabSize')||e.affectsConfiguration('editor.insertSpaces'))void reload().catch(safe)}),
  v.workspace.onDidGrantWorkspaceTrust(()=>{void reload().catch(safe)}),
  {dispose(){for(const timer of timers.values())clearTimeout(timer);cache.clear();index.clear()}}
 )
 const filter:v.DocumentSelector=[{language:'xml',scheme:'file'},{language:'xml',scheme:'untitled'}]
 async function provide(d:v.TextDocument){
  if(!good(d))return
  const m=await data(d)
  return m.version===d.version&&m.events.length?m:undefined
 }
 add(v.languages.registerCodeLensProvider(filter,{async provideCodeLenses(d){
  if(d.uri.scheme!=='file')return []
  const m=await provide(d)
  if(!m)return []
  const event=m.events[0],start=d.positionAt(0)
  return [new v.CodeLens(new v.Range(start,start),{
   command:id+'.open',arguments:[d.uri],title:'$(open-preview) Abrir no Bosque  ·  '+event.code+'  ·  '+event.title,
   tooltip:'Abrir no eSocial Explorer com o guia e o fluxo de eventos'
  })]
 }}),v.languages.registerHoverProvider(filter,{async provideHover(d,p){
  const m=await provide(d);if(!m)return
  const offset=d.offsetAt(p),k=at(m.nodes,offset),a=m.nodes[k]?.attrs.find(x=>x.start<=offset&&x.end>offset)
  const item=explainField(m,k,a?.name)
  if(!item)return
  const text=[item.tag+' · '+item.title,item.purpose,item.decoded,item.why,item.limit,...item.checks,item.path,item.source].filter(Boolean).join('\n\n')
  return new v.Hover(new v.MarkdownString().appendText(text))
 }}),v.languages.registerDocumentSymbolProvider(filter,{async provideDocumentSymbols(d){
  const m=await provide(d);if(!m)return
  function item(n:Elm):v.DocumentSymbol{
   const r=range(d,n)
   const o=new v.DocumentSymbol(rowTitle(m!,n.id),m!.help[n.id]?.[0]||'',v.SymbolKind.Field,r,new v.Range(r.start,d.positionAt(n.open)))
   o.children=n.children.filter(i=>m!.nodes[i].end>0).map(i=>item(m!.nodes[i]))
   return o
  }
  return m.nodes.filter(n=>n.parent<0&&n.end>0).map(item)
 }}),v.languages.registerSelectionRangeProvider(filter,{async provideSelectionRanges(d,positions){
  const m=await provide(d);if(!m)return
  return positions.map(p=>{
   let r:v.SelectionRange|undefined
   for(const n of pathOf(m.nodes,at(m.nodes,d.offsetAt(p))))if(n.end>0)r=new v.SelectionRange(range(d,n),r)
   return r||new v.SelectionRange(new v.Range(p,p))
  })
 }}),v.languages.registerFoldingRangeProvider(filter,{async provideFoldingRanges(d){
  const m=await provide(d);if(!m)return
  return m.nodes.filter(n=>n.end>0&&!n.self).map(n=>new v.FoldingRange(d.positionAt(n.start).line,Math.max(d.positionAt(n.start).line,d.positionAt(n.close).line-1))).filter(r=>r.end>r.start)
 }}),v.languages.registerInlayHintsProvider(filter,{async provideInlayHints(d,r){
  const m=await provide(d);if(!m?.options.hints)return
  return Object.entries(m.hints).flatMap(([k,t])=>{
    const n=m.nodes[+k],p=d.positionAt(n.end)
    if(n.end<0||!r.contains(p)||p.character!==d.lineAt(p).text.length)return []
    const hint=new v.InlayHint(p,t);hint.paddingLeft=true;return [hint]
  })
 }}))
 let formatter:v.Disposable|undefined
 function registerFormatter(){
  formatter?.dispose()
  if(cfg().get('nativeFormatting',false))formatter=v.languages.registerDocumentFormattingEditProvider(filter,{async provideDocumentFormattingEdits(d){
   const m=await provide(d)
   if(!m||m.signed||m.issues.some(i=>i.kind==='XML')||m.text===m.projection.text)return
   const delta=difference(m.text,m.projection.text)
   return [v.TextEdit.replace(new v.Range(d.positionAt(delta.a),d.positionAt(delta.b)),delta.text)]
  }})
 }
 registerFormatter()
 add({dispose:()=>formatter?.dispose()},v.workspace.onDidChangeConfiguration(e=>{if(e.affectsConfiguration(id+'.nativeFormatting'))registerFormatter()}))
 void reload().catch(safe)
}

