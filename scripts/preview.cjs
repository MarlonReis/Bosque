// Executa a própria webview fora do VS Code com dois documentos de teste somente leitura.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {randomBytes}=require('node:crypto')
const {analyze,locate}=require('../dist/domain')
const root=path.join(__dirname,'..')
const read=f=>fs.readFileSync(path.join(root,f),'utf8')
const media=f=>read('media/'+f)
const opts={tab:4,inspect:true,mask:true,fox:true,guides:true,hints:true}
// O demonstrativo é de setembro. A chave de exemplo foi gerada em novembro.
const pay=analyze(read('dados/edicao/S1210_uma_linha.xml').replace('2026090512000000001','2026110615215500001'),1,opts)
const from=analyze(read('dados/vinculos/origem_reduzida.xml'),2,opts)
const matches={}
for(const p of pay.events[0].payments){
 const hits=locate(pay.events[0],p,from.events)
 assert.equal(hits.length,1)
 matches[p.id]=hits[0].id
}
pay.fileName=pay.events[0].code+'.xml'
from.fileName=from.events[0].code+'.xml'
function transport(payment,originModel,matches){
 let version=0,backId,current
 function open(data,id){
  current=data
  window.postMessage({...data,version:++version},'*')
  if(id!=null)window.postMessage({type:'jump',id,version},'*')
 }
 function event(msg){
  if(msg.type==='ready')return open(payment)
  if(msg.type==='origin'&&Object.prototype.hasOwnProperty.call(matches,msg.id)){
   backId=msg.id
   return open(originModel,matches[msg.id])
  }
  if(msg.type==='back'||(msg.type==='related'&&msg.code===payment.events[0].code))return open(payment,backId)
  if(msg.type==='docs')return window.open('https://www.gov.br/esocial/pt-br/documentacao-tecnica','_blank','noopener,noreferrer')
  if(msg.type==='copyField'){
   const {id,attr,request}=msg
   const n=current.nodes[id]
   const value=attr?n?.attrs.find(a=>a.name===attr)?.value:n?.value
   const reply=ok=>window.postMessage({type:'copyResult',request,version:msg.version,ok},'*')
   if(!value||msg.version!==version)return reply(false)
   const fallback=()=>{
    const prev=document.activeElement,box=document.createElement('textarea')
    box.value=value;box.style.position='fixed';box.style.opacity='0'
    document.body.append(box);box.select()
    let success=false
    try{success=document.execCommand('copy')}catch{}
    box.remove();prev?.focus();reply(success)
   }
   if(navigator.clipboard?.writeText)navigator.clipboard.writeText(value).then(()=>reply(true),fallback)
   else fallback()
   return
  }
  if(msg.type==='copy'){
   const fallback=()=>notice('Use Ctrl+C no bloco selecionado para copiar o XML original.')
   if(navigator.clipboard)navigator.clipboard.writeText(msg.text).catch(fallback)
   else setTimeout(fallback,20)
  }
  if(msg.type==='related')notice('O exemplo local inclui apenas o pagamento S-1210 e a remuneração S-1200.')
 }
 window.acquireVsCodeApi=()=>({demo:true,getState:()=>null,setState:()=>{},postMessage:event})
 window.addEventListener('message',e=>{
  if(e.data?.type!=='load')return
  setTimeout(()=>{
  const canReturn=e.data.fileName===originModel.fileName
  document.querySelector('[data-act="back"]').hidden=!canReturn
  const b=document.getElementById('edit')
  b.hidden=!canReturn;b.textContent='Voltar';b.title='Voltar ao pagamento';b.onclick=()=>event({type:'back'})
  document.getElementById('valid').textContent='Dados de exemplo'
  document.getElementById('mode').textContent='Demonstração · Leitura'
  if(e.data.version===1){select(payment.events[0].payments[1].id,false,false);switchTab('summary')}
  })
 })
}
const nonce=randomBytes(18).toString('base64')
const serialize=x=>JSON.stringify(x).replaceAll('<','\\u003c')
const bridge='('+transport.toString()+')('+[pay,from,matches].map(serialize).join(',')+')'
const script=txt=>'<script nonce="'+nonce+'">'+txt.replace(/<\/script/gi,'<\\/script')+'</script>'
const style=txt=>'<style nonce="'+nonce+'">'+txt+'</style>'
const preview=media('view.html')
 .replace('<title>','<title>Prévia interativa · ')
 .replace('img-src {{origin}}; font-src {{origin}}; style-src {{origin}};', "img-src data:; style-src 'nonce-"+nonce+"';")
 .replace(/<link rel="stylesheet" href="{{base}}\/(.*?)">/g,(_,f)=>style(media(f)))
 .replace('{{base}}/foxy.png','data:image/png;base64,'+fs.readFileSync(path.join(root,'media/foxy.png')).toString('base64'))
 .replace('{{base}}/bosque.webp','data:image/webp;base64,'+fs.readFileSync(path.join(root,'media/bosque.webp')).toString('base64'))
 .replace(/<button (id="check"|data-act="(book|schema|native|format)")/g,'<button hidden $1')
 .replace(/<script nonce="{{nonce}}" src="{{base}}\/cm.js"><\/script>/,()=>script(media('cm.js')))
 .replace(/<script nonce="{{nonce}}" src="{{base}}\/view.js"><\/script>/,()=>script(bridge)+script(media('view.js')))
 .replace('<script nonce="{{nonce}}" src="{{base}}/explain.js"></script>',()=>script(media('explain.js')))
 .replace('<script nonce="{{nonce}}" src="{{base}}/tooltip.js"></script>',()=>script(media('tooltip.js')))
 .replace('<script nonce="{{nonce}}" src="{{base}}/report-model.js"></script>',()=>script(media('report-model.js'))+script(media('export.js')))
 .replace('<script nonce="{{nonce}}" src="{{base}}/summary.js"></script>',()=>script(media('summary.js')))
 .replaceAll('{{nonce}}',nonce)
 .replace('</body>',()=>'<!--\n'+read('vendor/LICENSE-CodeMirror.txt').replaceAll('--','–')+'\n-->\n</body>')
assert(!preview.includes('{{base}}'))
const out=path.join(root,'release','Bosque-'+require('../package.json').version+'.html')
fs.mkdirSync(path.dirname(out),{recursive:true})
fs.writeFileSync(out,preview)
console.log(out)
