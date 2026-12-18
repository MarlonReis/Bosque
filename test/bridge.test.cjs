// Simula apenas a superfície pública do VS Code. O worker, a extensão e o XML são reais.
const {test}=require('node:test'), assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module')
const root=process.env.TEST_ROOT||process.cwd(),{setTimeout:wait}=require('node:timers/promises')
class Signal{
 callbacks=[]
 event=f=>{this.callbacks.push(f);return {dispose:()=>{}}}
 fire(x){for(const f of this.callbacks)f(x)}
 dispose(){}
}
const changes=new Signal(),base=path.resolve('dados/vinculos')
function file(s){return {scheme:'file',fsPath:s,toString:()=>s}}
const doc=s=>({uri:file(s),fileName:s,isClosed:false,languageId:'xml',version:1,text:fs.readFileSync(s,'utf8'),positionAt:i=>i,offsetAt:i=>i,getText(){return this.text}})
const d=doc(path.join(base,'pagamento.xml'))
const docs=[d],actions={},panels=[],calls=[],alerts=[]
let custom,clip,lenses
const disposable={dispose(){}},noop=()=>disposable
const vs={EventEmitter:Signal,StatusBarAlignment:{Right:0},Uri:{file,joinPath:(uri,f)=>file(path.join(uri.fsPath,f))},ProgressLocation:{Notification:1},ConfigurationTarget:{Global:1},ViewColumn:{Beside:2},
 CodeLens:class{constructor(range,command){this.range=range;this.command=command}},
 Range:class{constructor(start,end){this.start=start;this.end=end}},
 WorkspaceEdit:class{replace(uri,r,t){this.range=r;this.text=t}},
 env:{clipboard:{writeText:t=>{clip=t}}},
 languages:new Proxy({registerCodeLensProvider:(_,p)=>{lenses=p;return disposable},createDiagnosticCollection:()=>({...disposable,set(){},delete(){}})},{get:(target,k)=>target[k]||noop}),
 commands:{registerCommand:(id,f)=>{actions[id]=f;return disposable},executeCommand:(...args)=>{calls.push(args)}},
 window:{
   createTreeView:()=>({...disposable,visible:false}),createStatusBarItem:()=>({...disposable,show(){},hide(){}}),
   registerCustomEditorProvider:(_,p)=>{custom=p;return disposable},
   withProgress:async(_,f)=>f({},{}),showWarningMessage:s=>alerts.push(s),
   onDidChangeActiveTextEditor:noop,
   showQuickPick:async list=>list[0]
 },
 workspace:{isTrusted:true,textDocuments:docs,onDidGrantWorkspaceTrust:noop,onDidChangeConfiguration:noop,
  onDidCloseTextDocument:noop,onDidChangeTextDocument:changes.event,
  createFileSystemWatcher:()=>({...disposable,onDidChange:noop,onDidCreate:noop,onDidDelete:noop}),
  getConfiguration:()=>({get:(name,fallback)=>name==='delay'?30:fallback}),
  findFiles:async()=>fs.readdirSync(base).map(f=>file(path.join(base,f))),
  fs:{stat:async u=>fs.statSync(u.fsPath),readFile:async u=>fs.readFileSync(u.fsPath)},
  openTextDocument:async uri=>{let a=docs.find(t=>t.fileName===uri.fsPath);if(!a){a=doc(uri.fsPath);docs.push(a)}return a},
  applyEdit:async e=>{
   d.text=d.text.slice(0,e.range.start)+e.text+d.text.slice(e.range.end);d.version++
   changes.fire({document:d,contentChanges:[1]});return true
  }
 }}
function panel(){
 const rcv=new Signal(),close=new Signal(),msgs=[]
 const p={active:true,visible:true,onDidDispose:close.event,onDidChangeViewState:noop,
 webview:{postMessage:x=>{msgs.push(x);return Promise.resolve(true)},asWebviewUri:u=>u,cspSource:'test:',
 onDidReceiveMessage:rcv.event},send:x=>rcv.fire(x),msgs,close:()=>close.fire()}
 panels.push(p);return p
}
async function until(f){for(let i=0;i<160;i++){if(f())return;await wait(20)}throw Error('Sem resposta · '+alerts.join(' | '))}
test('Ponte com API simulada · ativação, worker, duas visões, edição, versão antiga, busca e modo restrito',async()=>{
 const subs=[],prev=Module._load
 Module._load=function(k,...args){if(k==='vscode')return vs;return prev.call(this,k,...args)}
 let main
 try{main=require(path.join(root,'dist/extension'))}finally{Module._load=prev}
 main.activate({extensionPath:root,extensionUri:file(root),subscriptions:subs})
 try{
 const a=panel(),b=panel()
 for(const p of [a,b]){
  custom.resolveCustomTextEditor(d,p)
  assert(!p.webview.html.includes('{{'));assert(p.webview.html.includes("default-src 'none'"))
  p.send({type:'ready'})
 }
 await until(()=>a.msgs[0]?.type==='load'&&b.msgs[0]?.type==='load')
 assert.equal(a.msgs[0].events[0].total,'R$ 7.587,29')
 assert.equal(a.msgs[0].fileName,'pagamento.xml')
 const [entry]=await lenses.provideCodeLenses(d)
 assert.equal(entry.command.command,'esocialExplorer.open')
 assert.equal(entry.command.arguments[0],d.uri)
 assert.match(entry.command.title,/Abrir no Bosque.*S-1210/)
 const plain={...d,uri:file('comum.xml'),text:'<root/>'}
 assert.deepEqual(await lenses.provideCodeLenses(plain),[])
 // O host usa o XML da versão ativa mesmo se a mensagem trouxer um texto diferente.
 const askCopy=async(request,params,ok)=>{
  a.send({type:'copyField',version:1,request,...params})
  await until(()=>a.msgs.some(x=>x.type==='copyResult'&&x.request===request))
  assert.equal(a.msgs.find(x=>x.request===request).ok,ok)
 }
 await askCopy(1,{id:1,attr:'Id',text:'substituição'},true)
 assert.equal(clip,d.text.match(/ Id="([^"]+)"/)[1]);assert.equal(clip.length,36)
 await askCopy(2,{id:0,attr:'xmlns'},true)
 assert.equal(clip,'http://www.esocial.gov.br/schema/evt/evtPgtos/v_S_01_03_00')
 await askCopy(3,{id:18},true);assert.equal(clip,'6027.92')
 await askCopy(4,{id:1,attr:'inexistente'},false)
 await askCopy(5,{id:1},false)
 await askCopy(6,{id:99,attr:'Id'},false)
 a.active=false;await askCopy(7,{id:1,attr:'Id'},false);a.active=true
 assert.equal(clip,'6027.92')
 const downloads=[],dialogs=[]
 let dest=file('relatorio.xlsx')
 vs.window.showSaveDialog=async options=>{dialogs.push(options);return dest}
 vs.workspace.fs.writeFile=async (u,bytes)=>{downloads.push([u,Buffer.from(bytes)])}
 const msg={type:'exportReport',version:1,id:1,format:'xlsx',group:'',query:'Demonstrativo 2',total:'TOTAL FALSO'}
 a.send(msg)
 await until(()=>downloads.length===1)
 assert.match(dialogs[0].defaultUri.fsPath,/Resumo-S-1210-2026-09\.xlsx$/)
 assert.equal(downloads[0][1].slice(0,2).toString(),'PK')
 assert(downloads[0][1].includes('1559.37')&&!downloads[0][1].includes('6027.92')&&!downloads[0][1].includes('TOTAL FALSO'))
 dest=d.uri;a.send(msg)
 await until(()=>a.msgs.some(x=>x.type==='notice'&&x.text.includes('outro arquivo')))
 dest=undefined;a.send(msg);await until(()=>dialogs.length===3)
 a.send({...msg,format:'xml'});a.send({...msg,version:0})
 a.active=false;a.send(msg);await wait(50);a.active=true
 assert.equal(dialogs.length,3);assert.equal(downloads.length,1)
 dest=file('relatorio.pdf');a.send({...msg,format:'pdf'})
 await until(()=>downloads.length===2)
 assert.equal(downloads[1][1].slice(0,5).toString(),'%PDF-')
 const start=d.text.indexOf('6027.92')
 a.send({type:'edit',version:1,a:start,b:start+7,text:'50.63'})
 await until(()=>b.msgs.at(-1)?.version===2)
 assert.equal(b.msgs.at(-1).events[0].total,'R$ 1.610,00')
 await askCopy(8,{id:1,attr:'Id'},false)
 assert.equal(clip,'6027.92')
 await askCopy(9,{id:18,version:2},true)
 assert.equal(clip,'50.63')
 b.send({type:'edit',version:1,a:0,b:1,text:'ERR'})
 await wait(100);assert.equal(d.version,2);assert.equal(d.text[0],'<')
 a.send({type:'origin',id:13,version:2});await until(()=>calls.some(c=>c[0]==='vscode.openWith'))
 assert.equal(path.basename(calls.at(-1)[1].fsPath),'origem_reduzida.xml')
 assert.equal(calls.at(-1)[2],'esocialExplorer.bosque')
 vs.workspace.isTrusted=false
 a.send({type:'origin',id:13,version:2});await until(()=>alerts.some(s=>s.includes('restrito')))
 assert.equal(calls.length,1)
 for(const c of require(root+'/package.json').contributes.commands)assert(actions[c.command],c.command)
 }finally{for(const p of panels)p.close();await wait(80);for(const s of subs.reverse())s.dispose()}
})
