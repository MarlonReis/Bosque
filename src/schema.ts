import * as fs from 'node:fs'
import * as path from 'node:path'
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { read, attr } from './xml'
import { catalog } from './domain'
import type { Elm } from './xml'
import type { Additions } from './domain'
type Package={root:string,hash:string,files:Record<string,string>,extra:Additions,count:number}
export function collect(folder:string):Package{
 const root=fs.realpathSync(folder),hash=createHash('sha256'),files:Record<string,string>=Object.create(null)
 const events:Additions['events']=Object.create(null),fields:Additions['fields']=Object.create(null)
 const docs:{ns:string,els:Elm[],file:string}[]=[]
 const types=new Map<string,Elm[]>()
 let bytes=0
 function visit(dir:string,depth:number){
  if(depth>6)throw Error('Pasta muito profunda.')
  for(const part of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
   const file=path.join(dir,part.name)
   if(part.isDirectory())visit(file,depth+1)
   if(!part.isFile()||!part.name.toLowerCase().endsWith('.xsd'))continue
   bytes+=fs.statSync(file).size
   if(bytes>70000000||docs.length>=500)throw Error('Pacote XSD grande demais.')
   const src=fs.readFileSync(file)
   hash.update(path.relative(root,file).split(path.sep).join('/')).update('\0').update(src)
   const {nodes,issues}=read(src.toString('utf8'))
   if(issues.length||nodes[0].local!=='schema')throw Error('XSD ilegível. Confira a pasta escolhida.')
   const ns=attr(nodes[0],'targetNamespace')
   docs.push({ns,els:nodes,file})
   for(const n of nodes.filter(x=>x.level===1&&['simpleType','complexType'].includes(x.local))){
    types.set(ns+'|'+attr(n,'name'),[n,...nodes.slice(n.id+1,n.id+65).filter(x=>x.start<n.end)])
   }
  }
 }
 visit(root,0)
 if(!docs.length)throw Error('Nenhum esquema XSD encontrado.')
 const sum=hash.digest('hex')
 const data=path.join(root,'catalogo.json')
 let revision='Revisão não declarada'
 if(fs.existsSync(data)&&fs.lstatSync(data).isFile()&&fs.statSync(data).size<5000000){
  const meta=JSON.parse(fs.readFileSync(data).toString())
  if(meta.sha256&&meta.sha256!==sum)throw Error('Revisão modificada depois da importação.')
  revision=[meta.revisao,meta.vigencia,meta.ambiente].filter(v=>typeof v==='string').join(' · ').slice(0,180)||revision
  for(const [key,value] of Object.entries(meta.campos||{}))if(Array.isArray(value)&&value.every(v=>typeof v==='string'))fields[key]=value
  for(const [key,value] of Object.entries(meta.eventos||{}))if(Array.isArray(value)&&value.length===2&&value.every(v=>typeof v==='string'))events[key]=[value[0],value[1]]
 }
 for(const {ns,els,file} of docs){
  for(const r of els.filter(n=>n.level===1&&n.local==='element')){
   const tag=attr(r,'name'),key=ns+'|'+tag
   if(files[key])throw Error('Mais de uma revisão na pasta. Selecione somente um pacote.')
   files[key]=file
   const eventName=ns.split('/').at(-2)
   if(tag!=='eSocial'||!eventName?.startsWith('evt'))continue
   if(!events[ns])events[ns]=catalog[eventName]||[eventName,'Evento do pacote local']
   const walk=(n:Elm,segments:string[])=>{
    if(n.local==='element'&&n.id!==r.id){
     const name=attr(n,'name')||attr(n,'ref').split(':').pop()||'?'
     segments=segments.concat(name)
     const key=ns+'|'+segments.join('/')
     const t=attr(n,'type'),parts:string[]=[]
     if(t)parts.push('Tipo '+t)
     parts.push('Ocorrências locais '+(attr(n,'minOccurs')||'1')+' a '+(attr(n,'maxOccurs')||'1')+'. Considere as condições do grupo pai.')
     const describe=(item:Elm)=>{
      if(item.local==='documentation'&&item.value)parts.push(item.value.slice(0,550))
      if(['enumeration','length','maxLength','minLength','fractionDigits','totalDigits','pattern','minInclusive','maxInclusive'].includes(item.local))parts.push(item.local+' · '+attr(item,'value').slice(0,100))
     }
     for(let i=n.id+1;i<els.length&&els[i].start<n.end&&i<n.id+70;i++){
      if(els[i].local==='element')break
      describe(els[i])
     }
     types.get(ns+'|'+t.split(':').pop())?.forEach(describe)
     fields[key]=[...(fields[key]||[]),...parts]
    }
    for(const c of n.children)walk(els[c],segments)
   }
   walk(r,[])
  }
 }
 const extra:Additions={label:revision+' · '+docs.length+' XSD · SHA-256 '+sum.slice(0,12),events,fields}
 return {root,hash:sum,extra,files,count:docs.length}
}
export type Pack=ReturnType<typeof collect>
export async function validate(pack:Pack,n:Elm,text:string,limit=16000):Promise<{status:string,at?:number,reason?:string}>{
 const file=pack.files[n.ns+'|'+n.local]
 if(!file)return {status:'Sem XSD para esta raiz'}
 const classpath=path.resolve(__dirname,'../vendor')
 return new Promise(resolve=>{
  const java=process.env.JAVA_HOME?path.join(process.env.JAVA_HOME,'bin',process.platform==='win32'?'java.exe':'java'):'java'
  // Stryker disable next-line BooleanLiteral: windowsHide só tem efeito no Windows, fora do ambiente da mutação
  const child=spawn(java,['-Xmx192m','-cp',classpath,'Validator',pack.root,file],{windowsHide:true,cwd:classpath,stdio:['pipe','pipe','ignore']})
  let answer=''
  const tid=setTimeout(()=>{child.kill();resolve({status:'Tempo limite do XSD'})},limit)
  child.on('error',()=>{clearTimeout(tid);resolve({status:'Java 11+ indisponível'})})
  child.stdin.on('error',()=>{})
  child.stdout.on('data',b=>answer+=b)
  child.on('close',()=>{
    clearTimeout(tid)
    if(answer.trim()==='OK')return resolve({status:'Válido'})
    const m=/^INVALID (\d+) (\d+) ([\w.-]+)/.exec(answer)
    if(!m)return resolve({status:'Confira o pacote e o Java 11+'})
    let at=0
    for(let i=1;i<+m[1];i++){const k=text.indexOf('\n',at);if(k<0)break;at=k+1}
    const reason=/cvc-complex-type/.test(m[3])?'Confira a ordem, os grupos e os campos exigidos.':'Confira o tipo, os limites e o formato do valor.'
    resolve({status:'Incompatível',at:Math.min(text.length,at+Math.max(0,Number(m[2])-2)),reason:reason+' Regra '+m[3]+'.'})
  })
  child.stdin.end(text)
 })
}
