// Importação por iniciativa do usuário. Nenhum dado do editor participa das requisições.
import * as fs from 'node:fs'
import * as path from 'node:path'
import * as https from 'node:https'
import { createHash, randomBytes } from 'node:crypto'
import type { Book, Field } from './knowledge'
const source='https://www.gov.br/esocial/pt-br/documentacao-tecnica/leiautes-esocial-versao-s-1-3-nt-08-2026/'
const allowed=['index.html','tabelas.html','regras.html']
const max=12*1024*1024
function simple(value:string){
 const entities:Record<string,string>={lt:'<',gt:'>',quot:'"',apos:"'",amp:'&',nbsp:' ',ordm:'º',ndash:'–',mdash:'—',aacute:'á',eacute:'é',atilde:'ã',ccedil:'ç',oacute:'ó',otilde:'õ',iacute:'í',uacute:'ú',ecirc:'ê',ocirc:'ô',acirc:'â'}
 return value.replace(/<br\b[^>]*>|<\/(?:div|p|li)>/gi,'\n').replace(/<[^>]*>/g,'')
  .replace(/&(#x?[\da-f]+|[a-z]+);/gi,(s,t:string)=>{
    if(t[0]==='#'){
     const c=t[1].toLowerCase()==='x'?parseInt(t.slice(2),16):Number(t.slice(1))
     return Number.isInteger(c)&&c>0&&c<=0x10ffff?String.fromCodePoint(c):''
    }
    return Object.hasOwn(entities,t)?entities[t]:s
  }).replace(/[^\S\n]+/g,' ').replace(/ *\n+ */g,'\n').trim()
}
function* rows(html:string){
 if(html.length>max)throw Error('Arquivo grande demais')
 const safe=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'')
 let table=''
 for(const r of safe.matchAll(/<(tr|caption|h[1-6])\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)){
  const cells=[...r[2].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]\s*>/gi)].map(c=>simple(c[1]))
  const title=(cells[0]||simple(r[2])).match(/^\s*(?:\d+\.?\s+)?Tabela\s+(\d{2})\s*[-–—]/i)
  if(title){table=title[1];continue}
  if(cells.length)yield {cells,table}
 }
}
function parseTable(s:string,book:Book){
 for(const {cells,table} of rows(s)){
  if(!table)continue
  const id=table==='01'&&cells.length>=5?1:0
  const k=cells[id],meaning=cells[id+1]
  if(/^c[oó]digo|^tipo$|^grupo$|^nome$/i.test(k)||!meaning||!/^[A-Za-z0-9.-]{1,16}$/.test(k)||k==='---'||!/\w/.test(meaning))continue
  if(!book.tables[table])book.tables[table]=Object.create(null)
  const info=cells.slice(id+1).filter(v=>v&&v!=='-'&&v!=='^').join(' · ')
  const before=book.tables[table][k]
  book.tables[table][k]=(before?before+'\n':'')+info
 }
}
function parseRules(s:string,book:Book){
 for(const {cells} of rows(s)){
  const at=cells.findIndex(k=>/^REGRA_[A-Z0-9_]+$/.test(k))
  if(at<0)continue
  const text=cells.slice(at+1).join('\n')
  if(text)book.rules[cells[at]]=text
 }
}
function parseLayout(s:string,book:Book){
 let ancestors:string[]=[],tree:string[]=[]
 const conditions:Record<string,string>=Object.create(null)
 for(const {cells} of rows(s)){
  const start=cells.findIndex((x,i)=>x==='eSocial'&&i<=1||i<=1&&/^[a-zA-Z]\w*$/.test(x)&&/^(?:G|CG|E|A|\d+)$/.test(cells[i+2]||''))
  if(start<0)continue
  const [name,parent,kind,type,count,size,dec,...rest]=cells.slice(start)
  if(/^\d+$/.test(kind)){
   const level=Number(kind)
   if(name==='eSocial')tree=['eSocial']
   else if(tree[level-2]===parent){
    tree=tree.slice(0,level-1).concat(name)
    conditions[tree.slice(1).join('/')]=dec
   }
   continue
  }
  if(!['G','CG','E','A'].includes(kind))continue
  if(name==='eSocial'){ancestors=['eSocial'];continue}
  while(ancestors.length&&ancestors.at(-1)!==parent)ancestors.pop()
  if(!ancestors.length)throw Error('Hierarquia inconsistente')
  const key=ancestors.slice(1).concat(kind==='A'?'@'+name:name).join('/')
  if(kind.endsWith('G'))ancestors.push(name)
  const text=rest.join(' ').trim()
  if(!text||book.fields[key])throw Error('Registro incompleto ou duplicado')
  const f:Field={kind,type,count,text}
  if(size&&size!=='-')f.size=size
  if(dec&&dec!=='-')f.dec=dec
  if(conditions[key])f.condition='Condição do grupo · '+conditions[key]
  f.rules=[...new Set(text.match(/\bREGRA_[A-Z0-9_]+/g)||[])]
  f.tables=[...new Set([...text.matchAll(/Tabela\s+(\d\d)\b/gi)].map(m=>m[1]))]
  f.events=[...new Set(text.match(/\bS-\d{4}\b/g)||[])]
  const values=text.split(/Valores? válidos?:/i)[1]?.split(/Validação:|Observação:|Regras? de validação/i)[0]
  if(values){
   const map:Record<string,string>=Object.create(null)
   for(const v of values.trim().matchAll(/^([A-Z0-9.]{1,14})\s*[-–]\s*(.+)$/gm))map[v[1]]=v[2]
   if(Object.keys(map).length){f.codes=Object.keys(map);f.definitions=map}
  }
  book.fields[key]=f
 }
}
export function compileBook(files:string[],origin:string){
 const [layout,tables,rules]=files
 const header=simple(layout.slice(0,36000))
 const rev=header.match(/\bNT\s*(\d{2}\s*\/\s*20\d{2}(?:\s*rev\.?)?)/i)?.[1]?.replace(/\s*\/\s*/g,'/')
 if(!/S-1\.3\b/i.test(header))throw Error('Esperada versão S-1.3')
 for(const file of files.slice(1)){
  const head=simple(file.slice(0,36000))
  const other=head.match(/\bNT\s*(\d{2}\s*\/\s*20\d{2})/i)?.[1]?.replace(/\s*\/\s*/g,'/')
  if(!/S-1\.3\b/i.test(head)||other&&rev&&!rev.startsWith(other))throw Error('Revisão incompatível')
 }
 const hash=createHash('sha256').update(files.join('\0')).digest('hex')
 const book:Book={revision:(rev?'NT '+rev:'S-1.3 · revisão não indicada')+' · '+hash.slice(0,10),source:origin,fields:Object.create(null),tables:Object.create(null),rules:Object.create(null)}
 parseLayout(layout,book);parseTable(tables,book);parseRules(rules,book)
 return book
}
function verify(book:Book){
 const names=Object.keys(book.fields)
 const events=names.filter(k=>/^evt\w+$/.test(k)).length
 const tables=Object.keys(book.tables).length,rules=Object.keys(book.rules).length
 if(events<50||names.length<2600||!book.fields['evtPgtos/ideBenef/infoPgto/vrLiq']||!book.fields['evtPgtos/@Id']||tables<25||rules<105||!book.tables['01']?.['101']||!book.tables['21']?.['11']||!book.rules.REGRA_VALIDA_ID_EVENTO)throw Error('Anexos incompletos')
 return {events,fields:names.length,tables,rules,revision:book.revision}
}
function fetchPage(address:string,redirects=0){
 if(!address.startsWith(source))throw Error('Endereço fora do catálogo')
 return new Promise<string>((resolve,reject)=>{
  const req=https.get(address,{headers:{Accept:'text/html,application/octet-stream','User-Agent':'eSocial-Explorer/0.3'}},res=>{
   if(res.statusCode&&[301,302,303,307,308].includes(res.statusCode)&&res.headers.location&&redirects<3){
    res.resume()
    try{
     const next=new URL(res.headers.location,address)
     if(!next.href.startsWith(source)||next.search||next.hash)throw Error('Redirecionamento externo')
     resolve(fetchPage(next.href,redirects+1))
    }catch{reject(Error('Redirecionamento inválido'))}
    return
   }
   if(res.statusCode!==200){res.resume();reject(Error('Resposta do portal indisponível'));return}
   const parts:Buffer[]=[]
   let size=0
   res.on('error',reject)
   res.on('data',(data:Buffer)=>{
    size+=data.length
    if(size>max)res.destroy(Error('Limite excedido'))
    else parts.push(data)
   })
   res.on('end',()=>{
    const b=Buffer.concat(parts)
    const html=b.toString('utf8')
    if(!/<table\b/i.test(html)||!/<tr\b/i.test(html)){reject(Error('Sem dados estruturados'));return}
    resolve(html.includes('\ufffd')?new TextDecoder('windows-1252').decode(b):html)
   })
  })
  req.setTimeout(11000,()=>req.destroy(Error('Tempo limite')))
  req.on('error',reject)
 })
}
async function readSource(name:string,folder?:string){
 if(folder){
  const f=path.join(folder,name),stat=fs.lstatSync(f)
  if(!stat.isFile()||stat.size>max)throw Error('Confira a pasta dos três HTML')
  const buf=fs.readFileSync(f),text=buf.toString('utf8')
  return text.includes('\ufffd')?new TextDecoder('windows-1252').decode(buf):text
 }
 for(const suffix of ['/@@download/file','/%40%40download/file','','/@@display-file/file']){
  try{return await fetchPage(source+name+suffix)}catch{}
 }
 throw Error('Documentação indisponível')
}
export async function installBook(destination:string,folder?:string){
 const files=await Promise.all(allowed.map(name=>readSource(name,folder)))
 const book=compileBook(files,folder?'Três HTML locais':source)
 const stats=verify(book)
 if(!folder&&!book.revision.startsWith('NT 08/2026'))throw Error('Revisão inesperada')
 const tmp=destination+'.'+randomBytes(8).toString('hex')
 fs.mkdirSync(path.dirname(destination),{recursive:true})
 try{
  fs.writeFileSync(tmp,JSON.stringify(book),{flag:'wx'})
  fs.renameSync(tmp,destination)
 }finally{fs.rmSync(tmp,{force:true})}
 return stats
}
export function readBook(file?:string):Book|undefined{
 if(!file||!fs.existsSync(file))return
 const stat=fs.lstatSync(file)
 if(!stat.isFile()||stat.size>50*1024*1024)throw Error('Catálogo inválido')
 const b=JSON.parse(fs.readFileSync(file,'utf8'))
 verify(b)
 return b
}

