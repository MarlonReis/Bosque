// Intervalos semiabertos, em unidades UTF-16 da fonte. A árvore usa índices, sem ciclos.
const sax = require('../vendor/sax')
export type Attr = {name:string, value:string, start:number, end:number}
export type Range4 = {start:number,open:number,close:number,end:number}
export type Elm = Range4 & {
  id:number; name:string; local:string; ns:string; parent:number; level:number; order:number
  children:number[]; attrs:Attr[]; value:string; keep:boolean; self:boolean
}
export type Issue = {at:number, message:string, kind:string, warning?:boolean}
export type Model = {nodes:Elm[], issues:Issue[], signed:boolean}
export function attr(n:Elm|undefined,k:string){return n?.attrs.find(a=>a.name===k)?.value||''}
export function read(xml:string):Model {
  const nodes:Elm[]=[], issues:Issue[]=[], stack:Elm[]=[], counts:Map<string,number>[]=[new Map()]
  const p=sax.parser(true,{xmlns:true,strictEntities:true,position:true})
  let signed=false
  const fail=(s:string)=>{throw new Error('!'+s)}
  p.ondoctype=()=>fail('DTD bloqueada. Use um XML sem declarações externas.')
  p.onsgmldeclaration=()=>fail('Declaração não permitida.')
  p.onopentag=(tag:{name:string,local:string,uri:string,isSelfClosing:boolean,attributes:Record<string,{value:string}>})=>{
    if(stack.length>=150 || nodes.length>=160000)fail('Limite de profundidade ou de elementos atingido.')
    if(!stack.length && nodes.length)fail('Há mais de um elemento raiz.')
    const parent=stack.at(-1),start=p.startTagPosition-1, open=p.position
    const attrs:Attr[]=[],seen=new Set<string>()
    const raw=xml.slice(start,open)
    for (const m of raw.matchAll(/([^\s=<>/]+)\s*=\s*("[^"]*"|'[^']*')/gu)){
      if(seen.has(m[1]))fail('Atributo repetido na mesma tag.')
      seen.add(m[1])
      const a=start+(m.index||0)
      attrs.push({name:m[1],start:a,end:a+m[0].length,value:tag.attributes[m[1]]?.value??m[2].slice(1,-1)})
    }
    const space=attrs.find(a=>a.name==='xml:space')?.value
    const ns=tag.uri||'', local=tag.local, bin=counts[stack.length], key=ns+'|'+local
    if(ns==='http://www.w3.org/2001/XInclude')fail('XInclude bloqueado por segurança.')
    if(ns==='http://www.w3.org/2000/09/xmldsig#'&&local==='Signature')signed=true
    const order=(bin.get(key)||0)+1
    bin.set(key,order)
    const n:Elm={id:nodes.length,name:tag.name,local,ns,attrs,order,start,open,close:-1,end:-1,
      parent:parent?.id??-1,children:[],level:stack.length,value:'',keep:space?space==='preserve':!!parent?.keep,self:tag.isSelfClosing}
    parent?.children.push(n.id)
    nodes.push(n); stack.push(n); counts.push(new Map())
  }
  p.ontext=p.oncdata=(t:string)=>{const n=stack.at(-1); if(n)n.value+=t}
  p.onclosetag=(name:string)=>{
    const n=stack.pop()
    counts.pop()
    if(n && n.name===name){
      n.close=n.self?n.open:p.startTagPosition-1
      n.end=p.position
      n.value=n.value.trim()
    }else fail('Fechamento incompatível com a abertura.')
  }
  p.onerror=()=>fail('Confira o fechamento das tags, os atributos, as entidades e os namespaces.')
  try {
    if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/.test(xml))fail('Caractere XML inválido.')
    p.write(xml).close()
    if(!nodes.length)fail('Elemento raiz ausente.')
  } catch(e) {
    const reason=e instanceof Error&&e.message.startsWith('!')?e.message.substring(1):'XML incompleto ou malformado.'
    const last=stack.at(-1)
    issues.push({at:Math.max(0,Math.min(xml.length-1,(p.position||1)-1)),kind:'XML',message:reason+(last?' Último grupo aberto na posição '+(last.start+1)+'.':'')})
  }
  return {nodes,issues,signed}
}
export function at(nodes:Range4[],pos:number,parents:Elm[]=nodes as Elm[]):number{
  let l=0,r=nodes.length
  while(l<r){const m=(l+r)>>>1;if(nodes[m].start<=pos)l=m+1;else r=m}
  for(let i=l-1;i>=0;i=parents[i].parent)if(pos<nodes[i].end || (nodes[i].end<0 && pos<nodes[i].open))return i
  return -1
}
export function pathOf(nodes:Elm[],id:number){
  const path:Elm[]=[]
  for(let i=id;i>=0;i=nodes[i].parent)path.unshift(nodes[i])
  return path
}
export function project(xml:string,model:Model,unit='    '){
  const ranges:Range4[]=[], offsets:{src:number,dst:number}[]=[]
  const chunks:string[]=[]
  let size=0,cursor=0
  const nl=xml.includes('\r\n')?'\r\n':'\n'
  function add(text:string){chunks.push(text);size+=text.length}
  function emit(end:number){
    if(end>cursor){offsets.push({src:cursor,dst:size});add(xml.slice(cursor,end));cursor=end}
  }
  function element(n:Elm){
    emit(n.start)
    const a={start:size,open:size+n.open-n.start,close:0,end:0}
    ranges.push(a)
    emit(n.open)
    const children=n.children.map(i=>model.nodes[i])
    let tidy=!!children.length && !n.keep && !n.value
    let prev=n.open
    for(const c of children){
      if(tidy&&!/^[\t\n\r ]*$/.test(xml.slice(prev,c.start)))tidy=false
      prev=c.end
    }
    if(tidy&&!/^[\t\n\r ]*$/.test(xml.slice(prev,n.close)))tidy=false
    for(const c of children){
      if(tidy){cursor=c.start;add(nl+unit.repeat(c.level))}
      element(c)
    }
    if(tidy){cursor=n.close;add(nl+unit.repeat(n.level))}
    emit(n.close)
    a.close=size;emit(n.end);a.end=size
  }
  if(model.issues.some(i=>i.kind==='XML')||!model.nodes[0]){
    return {text:xml,ranges:model.nodes.map(({start,open,close,end})=>({start,open,close,end})),offsets:[{src:0,dst:0}]}
  }
  element(model.nodes[0]);emit(xml.length)
  return {text:chunks.join(''),ranges,offsets}
}
export function translate(points:{src:number,dst:number}[],pos:number,reverse=false){
  const a=reverse?'dst':'src', b=reverse?'src':'dst'
  let l=0,r=points.length
  while(l<r){const m=(l+r)>>>1;if(points[m][a]<=pos)l=m+1;else r=m}
  const item=points[l-1]
  return item?Math.min(points[l]?.[b]??Infinity,item[b]+pos-item[a]):0
}
export function difference(old:string,next:string){
  let a=0,b=old.length,c=next.length
  while(a<b&&a<c&&old[a]===next[a])a++
  if(a&&(/[\uD800-\uDBFF]/.test(old[a-1])||old[a-1]==='\r'))a--
  while(b>a&&c>a&&old[b-1]===next[c-1]){b--;c--}
  if(b<old.length && (/[\uDC00-\uDFFF]/.test(old[b])||old[b]==='\n'&&old[b-1]==='\r')){b++;c++}
  return {a,b,text:next.slice(a,c)}
}
