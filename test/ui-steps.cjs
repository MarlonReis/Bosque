const fs=require('node:fs'),path=require('node:path'), assert=require('node:assert/strict')
const root=process.env.TEST_ROOT||process.cwd()
function build(c,version=1){
 const text=fs.readFileSync(c.arquivo,'utf8')
 const options={tab:4,fox:true,inspect:true,guides:true,hints:true,mask:true}
 return require(root+'/dist/domain').analyze(text,version,options)
}
const nodeName=(data,id)=>data.nodes[id].name
module.exports=async function steps(page){
 const cases=require('../dados/selecao-esperada.json').casos
 let version=0
 const load=async c=>{
   const data=build(c,++version)
   await page.evaluate(m=>window.postMessage(m,'*'),data)
   await page.waitForFunction(v=>window.sent.some(x=>x.type==='ready')&&m?.version===v,version)
   await page.waitForTimeout(100)
   return data
 }
 for(const c of cases){
  const data=await load(c)
  const ids=data.nodes.filter(n=>n.local==='infoPgto').map(n=>n.id)
  const group=data.nodes.find(n=>n.local==='ideBenef').id
  if(version===1){
   const initial=await page.evaluate(()=>({
    selected,tips:[...document.querySelectorAll('.hint')].map(e=>e.offsetLeft),
    lines:document.querySelectorAll('.selbg').length,
    flow:[...document.querySelectorAll('.event.returned b')].map(e=>e.innerText),
    total:document.querySelector('.total').innerText,
    title:document.querySelector('.context h3').innerText
   }))
   assert.equal(initial.selected,ids[0])
   assert.equal(initial.lines,7)
   assert.equal(initial.tips.length,5)
   assert.equal(new Set(initial.tips).size,1)
   assert.deepEqual(initial.flow,['S-5002','S-5012'])
   assert.equal(initial.total,'R$ 7.587,29')
   assert.equal(initial.title,'O que significa?')
   for(const [id,attr,match] of [[1,'Id',/Sequência/],[0,'xmlns',/Namespace/i],[5,'',/restrita/],[15,'',/S-1200/],[18,'',/6.027,92/]]){
    const offset=attr?data.nodes[id].attrs[0].start-data.nodes[id].start+1:2
    const point=await page.evaluate(({id,offset})=>{
      const loc=pt(view[id].start+offset)
      cm.scrollIntoView(loc,48)
      const p=cm.charCoords(loc,'window')
      return [p.left+1,(p.top+p.bottom)/2]
    },{id,offset})
    await page.mouse.click(...point)
    await page.waitForFunction(()=>fieldTip.isOpen())
    assert.equal(await page.evaluate(()=>activeAttr||''),attr)
    assert.match(await page.locator('#fieldTip').innerText(),match)
    assert.equal(await page.evaluate(()=>document.querySelector('.fieldActive').textContent),attr||nodeName(data,id))
    if(attr==='Id'){
     const text=await page.locator('#fieldTip').innerText()
     assert.match(text,/CNPJ mascarado/);assert(!text.includes('12345678'))
     await page.locator('.tipCopy').click()
     await page.waitForFunction(()=>window.sent.some(m=>m.type==='copyField'))
     const job=await page.evaluate(()=>window.sent.find(m=>m.type==='copyField'))
     assert.equal(job.id,1);assert.equal(job.attr,'Id');assert(!('text' in job))
     await page.evaluate(job=>receive({...job,type:'copyResult',ok:true}),job)
     assert.equal(await page.locator('.tipCopy').innerText(),'Copiado!')
     await page.locator('.tipDetails').click()
     await page.waitForFunction(()=>document.querySelector('.ruleDetails')?.open)
     assert.match(await page.locator('.ruleDetails').innerText(),/REGRA_VALIDA_ID_EVENTO/)
     await page.evaluate(()=>cm.focus());await page.keyboard.press('Alt+i')
     await page.waitForFunction(()=>fieldTip.isOpen())
     await page.locator('.tipPin').click()
     const head=await page.locator('.tipHead').boundingBox()
     const x=head.x+head.width/2,y=head.y+head.height/2
     await page.mouse.move(x,y);await page.mouse.down()
     await page.mouse.move(x-120,y+24,{steps:4});await page.mouse.up()
     await page.waitForTimeout(90)
     assert(Math.abs((await page.locator('.tipHead').boundingBox()).x-head.x+120)<3)
     await page.evaluate(()=>select(18))
     assert(await page.evaluate(()=>fieldTip.pinned()&&focus===18))
     assert.match(await page.locator('#fieldTip').innerText(),/Identificador único/)
     await page.locator('.tipClose').click()
    }else await page.keyboard.press('Escape')
    assert(!await page.evaluate(()=>fieldTip.isOpen()))
    console.log('OK · cartão',attr||nodeName(data,id))
   }
   await page.evaluate(id=>select(id),ids[0])
   const before=await page.evaluate(()=>cm.getScrollInfo().top)
   await page.locator('#summary').click()
   assert(await page.evaluate(()=>$('bottom').hidden&&summaryState.active===13&&document.querySelector('.foxyBrand').naturalWidth>=128))
   await page.locator('.rowButton').nth(1).click()
   assert.equal(await page.locator('.detailAmount').innerText(),'R$ 1.559,37')
   assert.match(await page.locator('.entry.chosen').innerText(),/infoPgto \[2\]/)
   await page.locator('#privacy').click()
   assert(await page.evaluate(()=>$('exportButton').disabled&&!/7\.587|1\.559|6\.027/.test(document.body.innerText)))
   await page.locator('#privacy').click()
   await page.evaluate(()=>{$('reportQuery').value='indisponível';$('reportQuery').oninput()})
   assert.match(await page.locator('#reportRows').innerText(),/Nenhum resultado/)
   await page.evaluate(()=>{$('reportQuery').value='Demonstrativo 2';$('reportQuery').oninput()})
   await page.locator('#filterButton').click()
   await page.evaluate(()=>{const combo=$('filters').querySelector('select');combo.value='S-1200';combo.onchange()})
   assert.equal(await page.locator('#reportCount').innerText(),'1/2')
   await page.locator('#exportButton').click()
   await page.locator('[data-format="xlsx"]').click()
   const request=await page.evaluate(()=>window.sent.find(x=>x.type==='exportReport'))
   assert.deepEqual(request,{type:'exportReport',version:1,format:'xlsx',query:'Demonstrativo 2',group:'S-1200',id:1})
   await page.locator('.checkAction').click()
   assert(await page.evaluate(()=>window.sent.some(x=>x.type==='check')))
   await page.evaluate(()=>receive({type:'results',xsd:'Válido',issues:[],version:m.version}))
   assert.equal(await page.locator('.checkAction').innerText(),'Válido')
   assert.equal(await page.locator('#reportCount').innerText(),'1/2')
   await page.locator('#code').click()
   console.log('OK · seleção, filtro, privacidade, exportação e retorno da validação na aba Resumo')
   assert(Math.abs(before-await page.evaluate(()=>cm.getScrollInfo().top))<=1)
   assert.equal(await page.evaluate(()=>selected),ids[0])
   await page.locator('#summary').click()
   await page.locator('.rowButton').nth(1).click()
   await page.locator('.xmlButton').click()
   assert.equal(await page.evaluate(()=>selected),ids[1])
   assert(await page.evaluate(()=>cm.getSelection().includes('1559.37')&&!cm.getSelection().includes('6027.92')))
   await page.locator('.amount').nth(1).click()
   assert.equal(await page.evaluate(()=>selected),ids[1])
   assert.equal(await page.locator('.sequence').innerText(),'Pagamento 2 de 2')
   await page.locator('.payment').first().click()
   assert.equal(await page.evaluate(()=>selected),ids[0])
  }
  // Clique dentro do valor do atributo no XML original, CRLF, prefixado e compactado.
  const key=await page.evaluate(()=>{
   const attr=node(1).attrs.find(a=>a.name==='Id')
   const loc=pt(view[1].start+offAttr(node(1),attr)+9)
   cm.scrollIntoView(loc,48)
   return cm.charCoords(loc,'window')
  })
  await page.mouse.click(key.left+1,(key.bottom+key.top)/2)
  await page.waitForFunction(()=>fieldTip.isOpen()&&activeAttr==='Id')
  assert.match(await page.locator('#fieldTip').innerText(),/00001/)
  await page.keyboard.press('Escape')
  async function clickPos(id,end=false){
   const p=await page.evaluate(({id,end})=>{
    const loc=pt((end?view[id].close:view[id].start)+3)
    cm.scrollIntoView(loc,50)
    return cm.charCoords(loc,'window')
   },{id,end})
   await page.mouse.click(p.left+2,(p.top+p.bottom)/2)
   await page.waitForTimeout(100)
  }
  async function verify(id,block){
    const r=await page.evaluate(()=>({selected,selection:cm.getSelection(),title:$('sel').textContent}))
    assert.equal(r.selected,id,c.arquivo+' • '+r.title+' '+r.selected+' ≠ '+id)
    assert.equal(r.selection.replace(/^\s+/gm,''),data.projection.text.slice(data.projection.ranges[id].start,data.projection.ranges[id].end).replace(/\r/g,'').replace(/^\s+/gm,''))
    await page.keyboard.press('Control+c')
    await page.waitForTimeout(60)
    const clip=await page.evaluate(()=>navigator.clipboard.readText())
    assert.equal(clip.replace(/\r\n/g,'\n'),block.textoSelecionado.replace(/\r\n/g,'\n'))
    if(id!==group)assert.equal(r.title,'7 linhas selecionadas')
  }
  await clickPos(ids[0])
  await verify(ids[0],c.infoPgto[0])

  await clickPos(ids[0],true);await verify(ids[0],c.infoPgto[0])
  for(const [j,id] of [ids[0],ids[1],group].entries()){
   await page.evaluate(id=>{cm.scrollIntoView({from:pt(view[id].start),to:pt(view[id].end)},0);draw()},id)
   await page.waitForTimeout(100)
   const g=await page.locator('.guide[data-id="'+id+'"]').boundingBox()
   const bounds=await page.locator('#pane').boundingBox()
   assert(g)
   for(const f of (j===0?[0.02,0.5,0.98]:[0.5])){
     const y=Math.min(Math.max(g.y+f*g.height,bounds.y+5),bounds.y+bounds.height-6)
     await page.mouse.click(g.x+6,y)
     await verify(id,j===2?c.ideBenef:c.infoPgto[j])
   }
  }
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(()=>cm.getSelection()),'')
  assert.equal(await page.evaluate(()=>window.sent.some(x=>x.type==='edit')),false)
  await page.locator('#summary').click()
  assert.match(await page.locator('#report').innerText(),/7\.587,29/)
  await page.locator('#code').click()
  console.log('OK · clique, guia, fechamento, pai, irmãos, Ctrl+C e Esc',c.arquivo)
 }
 await page.evaluate(()=>inspectAttribute(1,'Id'))
 for(const [width,height] of [[350,430],[480,560],[720,580],[900,640],[980,680],[1366,768],[1920,1080]]){

  await page.setViewportSize({width,height})
  await page.waitForTimeout(130)
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  const t=await page.locator('#fieldTip').boundingBox()
  assert(t&&t.width>0&&t.height>0&&t.x>=0&&t.y>=0&&t.x+t.width<=width+1&&t.y+t.height<=height+1)
  console.log('OK · janela',width,height)
  if(width>=900)for(const key of ['#left','#middle','#side'])assert(await page.locator(key).isVisible())
 }
 await page.locator('#edit').click()
 assert(await page.evaluate(()=>editing&&!fieldTip.isOpen()))
 await page.evaluate(()=>cm.setCursor(pt(view[1].start+14)))
 assert(!await page.evaluate(()=>fieldTip.isOpen()))
 await page.locator('#edit').click()
 await page.evaluate(()=>inspectAttribute(1,'Id'))
 await page.locator('.tipPin').click()
 await load(cases[0])
 assert(!await page.evaluate(()=>fieldTip.isOpen()))
 console.log('OK · edição, troca de versão e descarte do cartão fixado')
}
