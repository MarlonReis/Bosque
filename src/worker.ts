import { parentPort } from 'node:worker_threads'
import { analyze } from './domain'
import { readBook } from './official'
import type { Book } from './knowledge'
import { collect } from './schema'
import type { Pack } from './schema'
let pack:Pack|undefined,book:Book|undefined
parentPort?.on('message',job=>{
 try{
  let result
  if(job.type==='catalog'){
   pack=undefined;book=undefined
   if(job.trust&&job.book)book=readBook(job.book)
   if(job.folder)pack=collect(job.folder)
   result=pack?{root:pack.root,hash:pack.hash,count:pack.count,files:pack.files,extra:{label:pack.extra.label,fields:{},events:{}}}:null
  }else{
   const m=analyze(job.text,job.version,job.options,job.trust?pack?.extra:undefined,job.trust?book:undefined)
   result=job.type==='index'?{events:m.events,receipts:m.receipts}:m
  }
  parentPort?.postMessage({id:job.id,result})
 }catch{parentPort?.postMessage({id:job.id,error:true})}
})
