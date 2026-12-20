// Teste de aprovação do leitor XML: árvore, intervalos, projeção, posição e diferença de textos.
// Para regravar depois de uma mudança intencional: BOSQUE_SNAPSHOT=1 node --test test/aprovacao-xml.test.cjs
const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),path=require('node:path')
const root=process.env.TEST_ROOT||process.cwd()
const X=require(root+'/dist/xml')
const file=path.join(__dirname,'snapshots','xml.json')
const dsig='http://www.w3.org/2000/09/xmldsig#'
const corpus=[
 '','<?xml version="1.0"?>','   ','<a/>','<a></a>','<a>texto</a>','<a>  com espaços  </a>',
 '<a><b/><c/></a>','<a> <b/> </a>','<a>\n  <b>1</b>\n  <c/>\n</a>','<a>\r\n<b/>\r\n</a>','<a><b/>x</a>','<a>x<b/></a>',
 '<a><b/><!--c--></a>','<a><!--c--><b/></a>','<a><b/><?pi x?></a>','<a><![CDATA[<v>]]></a>','<a><b><c><d/></c></b><e/></a>',
 '<r><x/><x/><y/><x/></r>','<r><p:ab xmlns:p="urn:x"/><q:b xmlns:q="urn:xa"/><p:ab xmlns:p="urn:x"/></r>',
 '<r xmlns="urn:d"><s/><t xmlns=""/></r>','<a  b = "1"\tc=\'xy\' d="e=\'f\'"/>','<a b="x>y"/>','<a b="&amp;&lt;"/>',
 '<a xml:space="preserve"> <b/> </a>','<a xml:space="default"> <b/> </a>','<a k="preserve"> <b/> </a>','<a xml:space="preserve"><b> <c/> </b></a>','<a xml:space="preserve"><b xml:space="default"> <c/> </b></a>',
 '<r><d:Signature xmlns:d="'+dsig+'"/></r>','<r><d:Other xmlns:d="'+dsig+'"/></r>','<r><Signature/></r>',
 '\ufeff<a/>','<a/>\n<!-- fim -->\n','<!-- início --><a/>','<a>\u0001</a>','<a>\ufffe</a>','<a>\u0009\u000a\u000d</a>',
 '<a>&copy;</a>','<a>&naoExiste;</a>','<!DOCTYPE a><a/>','<!FOO><a/>','<a><!FOO></a>','<include xmlns="http://www.w3.org/2001/XInclude"/>',
 '<a a="x" a="y"/>','<a/><b/>','<a><b></a>','<a><b>','<a','<a><b></b','texto','<a>☘️<b>🌾</b></a>',
 '<a>'.repeat(150)+'</a>'.repeat(150),'<a>'.repeat(151)+'</a>'.repeat(151),
]
const pairs=[
 ['',''],['','a'],['a',''],['abc','abc'],['ab','aab'],['abb','ab'],['ab','abb'],['aba','ab'],['ac','abc'],['abc','ac'],['abc','xbc'],['xbc','abc'],['abc','abd'],
 ['a\r\nb','a\r\nxb'],['x\r\ny','x\rz\ny'],['a\nb','aX\nb'],['a\rbc','a\rxbc'],['a\r\nc','a\rbc'],['a\r','a\rb'],['\r','\r\n'],['\r\n','\n'],
 ['\ud83c\udf40','\ud83c\udf41'],['\ud83c\udf40x','\ud83c\udf41x'],['A\ud83c\udf40B','A\ud83c\udf41B'],['\ud83d\ude80x','\ud83d\ude80y'],['☘️🌾','☘️🌿'],['x\udc00','y\udc00'],['\udc00','\udc00a'],
 ['aaaa','aa'],['aa','aaaa'],['abab','ab'],['ba','ab'],['abcde','abXde'],
]
function view(xml){
 const m=X.read(xml),out={nodes:m.nodes,issues:m.issues,signed:m.signed}
 if(xml.length>200)return {count:m.nodes.length,issues:m.issues}
 out.project=X.project(xml,m)
 out.projectTab=X.project(xml,m,'\t').text
 const pos=[]
 for(let i=-1;i<=xml.length+1;i++)pos.push(X.at(m.nodes,i))
 out.at=pos
 if(m.nodes.length)out.paths=m.nodes.map(n=>X.pathOf(m.nodes,n.id).map(x=>x.id))
 const o=out.project.offsets,fw=[],bw=[]
 for(let i=-1;i<=xml.length+2;i++)fw.push(X.translate(o,i))
 for(let i=-1;i<=out.project.text.length+2;i++)bw.push(X.translate(o,i,true))
 out.translate=[fw,bw]
 return out
}
function compute(){
 const docs={}
 corpus.forEach((xml,i)=>{docs[i+' '+JSON.stringify(xml).slice(0,100)]=view(xml)})
 const diff={}
 for(const [a,b] of pairs)diff[JSON.stringify([a,b])]=X.difference(a,b)
 const rule={nodes:X.read('<a><b/></a>').nodes,issues:[{at:0,kind:'Regra local',message:'x'}],signed:false}
 return JSON.parse(JSON.stringify({docs,diff,rule:X.project('<a><b/></a>',rule)}))
}
test('XML · corpus de aprovação',()=>{
 const now=compute()
 if(process.env.BOSQUE_SNAPSHOT==='1'){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(now)+'\n')}
 const saved=JSON.parse(fs.readFileSync(file,'utf8'))
 assert.deepEqual(Object.keys(now.docs),Object.keys(saved.docs))
 for(const k of Object.keys(saved.docs))assert.deepEqual(now.docs[k],saved.docs[k],k)
 for(const k of Object.keys(saved.diff))assert.deepEqual(now.diff[k],saved.diff[k],k)
 assert.deepEqual(now,saved)
 for(const [a,b] of pairs){const d=X.difference(a,b);assert.equal(a.slice(0,d.a)+d.text+a.slice(d.b),b)}
})
test('XML · limite de elementos e erros fora do sax',()=>{
 const many='<r>'+'<a/>'.repeat(159999)+'</r>'
 assert.deepEqual(X.read(many).issues,[])
 const over=X.read('<r>'+'<a/>'.repeat(160000)+'</r>')
 assert.equal(over.nodes.length,160000)
 assert.deepEqual(over.issues.map(i=>i.message),['Limite de profundidade ou de elementos atingido. Último grupo aberto na posição 1.'])
 const thrown=v=>X.read({toString(){throw v},slice:()=>'',length:3}).issues
 assert.deepEqual(thrown('texto'),[{at:0,kind:'XML',message:'XML incompleto ou malformado.'}])
 assert.deepEqual(thrown(new Error('falha')),[{at:0,kind:'XML',message:'XML incompleto ou malformado.'}])
})
