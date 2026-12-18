/* Exportação local. Não lê arquivos, não usa rede nem interpreta conteúdo do XML como código. */
'use strict'
const reportExport=(()=>{
 const enc=new TextEncoder()
 const bytes=t=>enc.encode(t)
 const crcTable=Array.from({length:256},(_,i)=>{
  for(let j=0;j<8;j++)i=i&1?(i>>>1)^0xedb88320:i>>>1
  return i>>>0
 })
 function crc32(b){
  let crc=-1
  for(const c of b)crc=crcTable[(crc^c)&255]^(crc>>>8)
  return (crc^-1)>>>0
 }
 // ZIP com entradas sem compressão, nomes fixos e tamanhos conhecidos.
 function zip(files){
  const main=[],tail=[]
  let offset=0,length=0
  function header(size){
   const b=new Uint8Array(size),data=new DataView(b.buffer)
   return {b,w:(pos,n)=>data.setUint16(pos,n,true),d:(pos,n)=>data.setUint32(pos,n,true)}
  }
  for(const [filename,xml] of Object.entries(files)){
   const key=bytes(filename),data=bytes(xml),crc=crc32(data)
   const local=header(30),dir=header(46)
   for(const [h,k] of [[local,0],[dir,2]]){
    h.d(0,k?0x02014b50:0x04034b50);h.w(4,20);h.w(4+k,20);h.w(12+k,0x5c21)
    h.d(14+k,crc);h.d(18+k,data.length);h.d(22+k,data.length);h.w(26+k,key.length)
   }
   dir.d(42,offset)
   main.push(local.b,key,data);tail.push(dir.b,key)
   offset+=30+key.length+data.length;length+=46+key.length
  }
  const end=header(22),n=Object.keys(files).length
  end.d(0,0x06054b50);end.w(8,n);end.w(10,n);end.d(12,length);end.d(16,offset)
  const out=new Uint8Array(offset+length+22)
  let cursor=0
  for(const b of [...main,...tail,end.b]){out.set(b,cursor);cursor+=b.length}
  return out
 }
 function escapeXml(s){
  if(s.length>32767)throw Error('Um campo excede o tamanho de célula do Excel.')
  return s.replace(/_x[0-9a-f]{4}_/gi,t=>'_x005F_'+t.slice(1)).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
 }
 const xns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
 function sheet(data,widths,filter=false){
  const cols=widths.map((width,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+width+'" customWidth="1"/>').join('')
  const rows=data.map((cells,i)=>{
   const items=cells.map((value,j)=>{
    const cell=String.fromCharCode(65+j)+(i+1)
    if(typeof value==='object')return '<c r="'+cell+'" s="2" t="n"><v>'+value.numeric+'</v></c>'
    return '<c r="'+cell+'" s="'+(!i?1:i%2?0:3)+'" t="inlineStr"><is><t xml:space="preserve">'+escapeXml(String(value))+'</t></is></c>'
   }).join('')
   return '<row r="'+(i+1)+'"'+(!i?' ht="25" customHeight="1"':'')+'>'+items+'</row>'
  }).join('')
  const auto=filter?'<autoFilter ref="A1:'+String.fromCharCode(64+widths.length)+data.length+'"/>':''
  return '<worksheet xmlns="'+xns+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+cols+'</cols><sheetData>'+rows+'</sheetData>'+auto+'</worksheet>'
 }
 const styles='<styleSheet xmlns="'+xns+'"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;R$&quot; #,##0.00"/></numFmts>'+
 '<fonts count="2"><font><sz val="11"/><color rgb="FF123934"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFE1FFEC"/><name val="Calibri"/></font></fonts>'+
 '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF123934"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEAF7F1"/></patternFill></fill></fills>'+
 '<borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
 '<cellXfs count="4">'+[[0,0,0],[1,2,0],[0,0,164],[0,3,0]].map(([font,fill,num])=>'<xf xfId="0" borderId="0" numFmtId="'+num+'" fontId="'+font+'" fillId="'+fill+'" applyFill="1" applyFont="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>').join('')+
 '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
 function relations(pairs){
  return '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+pairs.map(([type,path],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+type+'" Target="'+path+'"/>').join('')+'</Relationships>'
 }
 function excel(r,rows,scope){
  const types=['workbook','styles','worksheets/sheet1','worksheets/sheet2'].map(path=>'<Override PartName="/xl/'+path+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+(path==='workbook'?'sheet.main':path==='styles'?'styles':'worksheet')+'+xml"/>')
  const meta=[['eSocial Explorer · Bosque','Resumo do evento'],['Evento',r.code+' · '+r.title],['Leiaute',r.version],['Ambiente',r.env||'—'],['Período',r.month||'—'],
   [r.metric+' · evento completo',r.total],['Registros exportados',scope],...r.checks.map(c=>[c.label,c.value])]
  const numeric=raw=>/^-?\d{1,24}(?:\.\d{1,2})?$/.test(raw)&&raw.replace(/\D/g,'').length<=15
  const table=[r.columns,...rows.map(x=>x.cells.map((v,i)=>i===r.money&&v!=='Indisponível'&&numeric(x.raw)?{numeric:x.raw}:v))]
  const widths=r.kind==='pay'?[30,20,19,17,23]:r.kind==='items'?[26,19,62,24]:[36,45,64]
  return zip({
   '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+types.join('')+'</Types>',
   '_rels/.rels':relations([['officeDocument','xl/workbook.xml']]),
   'xl/workbook.xml':'<workbook xmlns="'+xns+'" xmlns:r="'+rel+'"><sheets><sheet name="Resumo" sheetId="1" r:id="rId1"/><sheet name="Registros" sheetId="2" r:id="rId2"/></sheets></workbook>',
   'xl/_rels/workbook.xml.rels':relations([['worksheet','worksheets/sheet1.xml'],['worksheet','worksheets/sheet2.xml'],['styles','styles.xml']]),
   'xl/styles.xml':styles,'xl/worksheets/sheet1.xml':sheet(meta,[41,72]),'xl/worksheets/sheet2.xml':sheet(table,widths,true)
  })
 }
 // PDF 1.4 com fontes padrão, larguras fixas e quebras entre as páginas.
 const win={'•':149,'–':150,'—':151,'‘':145,'’':146,'“':147,'”':148,'…':133,'€':128}
 const printable=t=>Array.from(String(t),c=>/[\r\n\t]/.test(c)?' ':c.charCodeAt(0)<=255||win[c]?c:'[U+'+c.codePointAt(0).toString(16).toUpperCase()+']').join('')
 const pdfText=t=>printable(t).replace(/[^\x20-\x7e]|[()\\]/g,c=>'\\'+(win[c]||c.charCodeAt(0)).toString(8).padStart(3,'0'))
 function pdf(r,rows,scope){
  const sheets=[]
  const deep='0.06 0.20 0.19',green='0.09 0.38 0.31',white='1 1 1',pale='0.91 0.97 0.94'
  let stream='',y=0
  function box(x,top,w,h,color){stream+=color+' rg '+x+' '+(842-top-h)+' '+w+' '+h+' re f\n'}
  function put(x,top,text,size=10,font=1,ink=deep){
   stream+='BT /F'+font+' '+size+' Tf '+ink+' rg '+x+' '+(842-top)+' Td ('+pdfText(text)+') Tj ET\n'
  }
  const col=r.kind==='pay'?[142,94,87,75,125]:r.kind==='items'?[118,70,218,117]:[145,164,214]
  function begin(continued=false){
   stream=''
   box(0,0,595,105,deep)
   put(36,28,'eSocial Explorer   /   Bosque                                     '+r.version,11,2,'0.59 0.92 0.74')
   put(36,58,r.code+'   '+r.title,Math.min(16,Math.floor(845/(r.title.length+10))),2,white)
   put(36,84,[r.month,r.env,scope].filter(Boolean).join('   |   '),10,1,white)
   y=122
   if(!continued){
    box(36,y,523,56,pale)
    put(48,y+18,r.metric+' · evento completo',10,2,green)
    put(48,y+42,r.total,16,2)
    y+=83
    put(36,y,'Conferência do evento',13,2)
    for(const check of r.checks){
     y+=18;put(36,y,check.label);put(345,y,check.value,10,2,check.ok?green:'0.55 0.29 0.10')
    }
    y+=24
   }
   put(36,y+9,r.heading+(continued?' · continuação':''),13,2);y+=21
   box(36,y,523,24,green)
   let left=43
   r.columns.forEach((c,i)=>{put(left,y+16,c,9,2,white);left+=col[i]})
   y+=24
  }
  function close(){
   box(36,798,523,1,pale)
   put(36,816,'Resumo local do XML. O aceite depende do eSocial.',9,1,green)
   put(484,816,'Página '+(sheets.length+1),9,2)
   sheets.push(stream)
  }
  begin()
  for(const [idx,row] of rows.entries()){
   const lines=row.cells.map((s,i)=>{
    const cap=Math.max(1,Math.floor((col[i]-14)/5.4)),line=[]
    const text=printable(s)
    for(let j=0;j<text.length;j+=cap)line.push(text.slice(j,j+cap))
    return line
   })
   const count=Math.max(1,...lines.map(a=>a.length))
   let start=0
   while(start<count){
    const room=Math.floor((783-y-12)/12)
    if(room<1||(start===0&&room<count&&count<=45)){close();begin(true);continue}
    const amount=Math.min(room,count-start),height=amount*12+12
    if(idx%2===0)box(36,y,523,height,pale)
    let x=43
    lines.forEach((arr,j)=>{
     for(let k=0;k<amount;k++)if(arr[start+k])put(x,y+15+k*12,arr[start+k],9,3)
     x+=col[j]
    })
    start+=amount;y+=height
   }
  }
  close()
  const body=['','<< /Type /Catalog /Pages 2 0 R >>','',
   ...['Helvetica','Helvetica-Bold','Courier'].map(f=>'<< /Type /Font /Subtype /Type1 /BaseFont /'+f+' /Encoding /WinAnsiEncoding >>')]
  const kids=[]
  for(const page of sheets){
   const n=body.length
   kids.push(n+' 0 R')
   body.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents '+(n+1)+' 0 R >>',
    '<< /Length '+page.length+' >>\nstream\n'+page+'endstream')
  }
  body[2]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+kids.length+' >>'
  let out='%PDF-1.4\n',xref='xref\n0 '+body.length+'\n0000000000 65535 f \n'
  for(let j=1;j<body.length;j++){
   xref+=String(out.length).padStart(10,'0')+' 00000 n \n'
   out+=j+' 0 obj\n'+body[j]+'\nendobj\n'
  }
  return bytes(out+xref+'trailer\n<< /Size '+body.length+' /Root 1 0 R >>\nstartxref\n'+out.length+'\n%%EOF\n')
 }
 function create(r,rows,format){
  if(!['pdf','xlsx'].includes(format)||!rows.length)throw Error('Confira os filtros e o formato.')
  if(rows.length>50000)throw Error('Refine o filtro até 50.000 registros por arquivo.')
  const scope=rows.length+' de '+r.rows.length+' registros'+(rows.length!==r.rows.length?' (filtro ativo)':'')
  return (format==='pdf'?pdf:excel)(r,rows,scope)
 }
 function name(r,format){return ['Resumo',r.code,r.period].filter(Boolean).join('-').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,100)+'.'+format}
 return {name,create}
})()
if(typeof module!=='undefined')module.exports=reportExport
