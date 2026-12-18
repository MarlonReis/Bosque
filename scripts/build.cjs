const fs=require('node:fs'),path=require('node:path'),{stripTypeScriptTypes}=require('node:module'),{createHash}=require('node:crypto')
process.chdir(path.resolve(__dirname,'..'))
for(const line of fs.readFileSync('scripts/vendor.sha256','utf8').trim().split('\n')){
 const [sha,file]=line.split(/\s+/)
 if(createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==sha) throw Error('Confira a dependência local '+file)
}
fs.mkdirSync('dist',{recursive:true})
for(const name of fs.readdirSync('src').filter(x=>x.endsWith('.ts'))){
 const out=[], code=stripTypeScriptTypes(fs.readFileSync('src/'+name,'utf8'))
 .replace(/^import \* as (\w+) from '([^']+)'/gm, "const $1 = require('$2')")
 .replace(/^import \{(.*?)\} from '([^']+)'/gm,"const {$1} = require('$2')")
 .replace(/^export ((?:async )?(?:class|const|function)) (\w+)/gm,(_,k,n)=>{out.push(n);return k+' '+n})
 const result="'use strict';\n"+code+'\nmodule.exports={'+out.join(',')+'};\n'
 new (require('node:vm').Script)(result,{filename:name})
 fs.writeFileSync('dist/'+name.slice(0,-3)+'.js',result)
}
new (require('node:vm').Script)(fs.readFileSync('media/view.js','utf8'))
console.log('Compilação local concluída.')
