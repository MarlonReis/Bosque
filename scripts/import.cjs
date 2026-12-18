// Use sobre uma pasta separada por revisão, já descompactada.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {collect}=require('../dist/schema')
const {catalog}=require('../dist/domain')
const [folder,revision,validFrom,environment,...files]=process.argv.slice(2)
if(!folder||!revision||!validFrom||!environment){
 console.error('npm run catalog -- pasta "NT e revisão" AAAA-MM-DD ambiente [leiaute.html tabelas.html regras.html complementos.json]')
 process.exit(2)
}
const root=fs.realpathSync(folder),pack=collect(root)
const meta={revisao:revision,vigencia:validFrom,ambiente:environment,importado:new Date().toISOString(),
 fonte:'https://www.gov.br/esocial/pt-br/documentacao-tecnica',sha256:pack.hash,documentos:[],eventos:{},campos:{}}
const map=new Map()
for(const key of Object.keys(pack.files)){
 const ns=key.split('|')[0],name=ns.split('/').at(-2)
 if(!name?.startsWith('evt'))continue
 map.set(name,ns)
 if(Object.hasOwn(catalog,name))meta.eventos[ns]=catalog[name]
}
const simple=s=>s.replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim()
const paths=Object.keys(pack.extra.fields)
for(const f of files){
 const buf=fs.readFileSync(f)
 const src=buf.toString('utf8')
 meta.documentos.push({arquivo:path.basename(f),sha256:crypto.createHash('sha256').update(buf).digest('hex')})
 if(f.endsWith('.json')){
  const supplement=JSON.parse(src)
  for(const [key,value] of Object.entries(supplement.campos||{}))if(paths.includes(key)&&Array.isArray(value))meta.campos[key]=value
  for(const [ns,value] of Object.entries(supplement.eventos||{}))if([...map.values()].includes(ns)&&Array.isArray(value))meta.eventos[ns]=value
  continue
 }
 // Somente linhas com evento e caminho inequívocos. Conserve os demais documentos no inventário para revisão.
 let section='',event=''
 for(const match of src.matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>|<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
  if(match[1]){
   const title=simple(match[1]);if(/\bS-\d{4}\b/.test(title)){section=title;event=''}
   continue
  }
  const cells=[...match[2].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(x=>simple(x[1]))
  const pos=cells.findIndex(k=>map.has(k))
  if(pos>=0&&cells[pos+1]==='eSocial'){
    event=map.get(cells[pos])
    const header=section.match(/(S-\d{4})\s*[-–—]\s*(.*)/)
    if(header&&!meta.eventos[event])meta.eventos[event]=[header[1],header[2]]
  }
  if(!event)continue
  const start=/^\d+$/.test(cells[0])?1:0
  const [name,parent]=cells.slice(start)
  if(!name||!parent)continue
  const candidates=paths.filter(x=>x.startsWith(event+'|')&&(x.endsWith('/'+parent+'/'+name)||x===event+'|'+parent+'/'+name))
  if(candidates.length===1){
   const desc=cells.slice(start+2).filter(t=>t.length>12).join(' · ').slice(0,900)
   if(desc)meta.campos[candidates[0]]=[desc]
  }
 }
}
const out=path.join(root,'catalogo.json')
if(fs.existsSync(out))throw Error('Use uma nova pasta de revisão para comparar antes de substituir o catálogo existente.')
fs.writeFileSync(out,JSON.stringify(meta,null,2),{flag:'wx'})
console.log(pack.count+' esquemas · '+paths.length+' caminhos XSD · '+Object.keys(meta.campos).length+' explicações importadas. Confira cobertura e revisão antes de usar.')
