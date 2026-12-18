const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'), assert=require('node:assert/strict')
const root=process.env.TEST_ROOT||process.cwd()
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
 const context=await browser.newContext({viewport:{width:1366,height:768},permissions:['clipboard-read','clipboard-write']})
 const page=await context.newPage()
 const errors=[]
 page.on('pageerror',e=>{errors.push(e);console.error(e.message,e.stack?.slice(0,320))})
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,220))})
 try{
 await page.addInitScript(()=>{window.sent=[];window.acquireVsCodeApi=()=>({getState:()=>null,setState:()=>{},postMessage:m=>window.sent.push(m)})})
 await page.route('https://local.test/**', async route=>{
   const f=path.basename(route.request().url())
   if(f==='view.html')return route.fulfill({contentType:'text/html',body:fs.readFileSync(root+'/media/view.html','utf8').replaceAll('{{nonce}}','ZXhhbXBsZQ==').replaceAll('{{origin}}',"'self'").replaceAll('{{base}}','.')})
   if(!fs.existsSync(root+'/media/'+f))return route.fulfill({status:204})
   return route.fulfill({path:root+'/media/'+f})
 })
 await page.goto('https://local.test/view.html')
 page.setDefaultTimeout(2800)
 await require('./ui-steps.cjs')(page)
 assert.equal(errors.length,0)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
