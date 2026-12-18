const {readFileSync, readdirSync}=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const dir of ['dist','media','scripts','test']){
 for(const file of readdirSync(dir).filter(n=>/\.c?js$/.test(n))){
   const text=readFileSync(dir+'/'+file,'utf8')
   new vm.Script(text,{filename:file})
   if(file!=='cm.js'&&['media','dist'].includes(dir))assert(!/innerHTML\s*=|\beval\s*\(|child_process\.exec\b/.test(text),file)
 }
}
const p=require('../package.json')
assert.equal(p.contributes.customEditors[0].priority,'option')
const ids=p.contributes.commands.map(x=>x.command)
assert.equal(ids.length,new Set(ids).size)
const html=readFileSync('media/view.html','utf8')
assert(html.includes("default-src 'none'")&&!html.includes('unsafe-inline'))
console.log('Sintaxe, manifesto, CSP e padrões de código verificados.')
