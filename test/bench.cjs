const root=process.env.TEST_ROOT||process.cwd()
const os=require('node:os'),X=require(root+'/dist/xml'),D=require(root+'/dist/domain'),R=require(root+'/media/report-model')
const input=require('node:fs').readFileSync('dados/edicao/S1210_uma_linha.xml','utf8')
console.log(os.cpus()[0].model,process.version,os.platform(),os.arch())
const block=input.slice(input.indexOf('<infoPgto>'),input.indexOf('</infoPgto>')+11)
for(const n of [1,999,7500]){
 const s=input.replace(block,block.repeat(n)),before=performance.now()
 const m=D.analyze(s,1,{tab:4})
 const duration=performance.now()-before
 const start=performance.now()
 const r=R.build(m,m.events[0])
 R.matches(r,'Demonstrativo 2','S-1200')
 const summary=performance.now()-start
 const a=performance.now()
 for(let j=0;j<100000;j++)X.at(m.nodes,(j*733)%s.length)
 console.log(JSON.stringify({bytes:Buffer.byteLength(s),nodes:m.nodes.length,msAnalise:+duration.toFixed(1),msResumoComFiltro:+summary.toFixed(1),usBusca:+((performance.now()-a)/100).toFixed(3),heapMiB:+(process.memoryUsage().heapUsed/1048576).toFixed(2)}))
}
