
// Local guest list. Imported data is deliberately separate from autosaved design settings.
const guestsUI=$('#namesBox'),who=$('#who'),batchBtn=$('#batchSave'),drop=$('#dropzone'),working=$('#working');
let guests=[],book=null,grid=[],batchName='',reading=0,processing=false,stopRequested=false;
const utf8=new TextEncoder(),decodeUtf8=new TextDecoder();
const crcTable=Uint32Array.from({length:256},(_,c)=>{
 for(let i=0;i<8;i++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;
 return c>>>0
});
function crc32(a){
 let c=0xffffffff;
 for(let i=0;i<a.length;i++)c=(c>>>8)^crcTable[(c^a[i])&255];
 return (c^0xffffffff)>>>0
}
function xml(raw){
 if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error('Please export the guest sheet as CSV.');
 const doc=new DOMParser().parseFromString(raw,'application/xml');
 if(doc.getElementsByTagName('parsererror').length)throw Error('Unreadable worksheet. Save a new Excel copy or a UTF-8 CSV.');
 return doc
}
const nodes=(el,name)=>Array.from(el.getElementsByTagNameNS('*',name));
const cleanName=v=>String(v??'').replace(/[\t\r\n]+/g,' ').replace(/^[\s\u200b]+|[\s\u200b]+$/g,'');
function colName(n){let s='';for(n++;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s}
const cellText=el=>nodes(el,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('').replace(/_x([0-9a-f]{4})_/gi,(_,hex)=>String.fromCharCode(parseInt(hex,16)));
function readArchive(buf){
 const view=new DataView(buf),short=i=>view.getUint16(i,true),long=i=>view.getUint32(i,true);
 let tail=buf.byteLength-22;const end=Math.max(0,tail-65535);
 while(tail>=end&&long(tail)!==0x06054b50)tail--;
 if(tail<end)throw Error('Choose an unencrypted .xlsx file or save the sheet as CSV.');
 const items=new Map();
 let at=long(tail+16);
 for(let i=0;i<short(tail+10);i++){
  if(long(at)!==0x02014b50)throw Error('The workbook appears incomplete.');
  const n=short(at+28),path=decodeUtf8.decode(new Uint8Array(buf,at+46,n));
  items.set(path,{offset:long(at+42),method:short(at+10),len:long(at+20),size:long(at+24),crc:long(at+16)});
  at+=46+n+short(at+30)+short(at+32)
 }
 return async(path,optional=false)=>{
  const f=items.get(path);if(!f&&optional)return null;
  if(!f||long(f.offset)!==0x04034b50)throw Error('This workbook is missing a required worksheet. Try exporting a CSV.');
  if(f.size>48*1024*1024)throw Error('This sheet is too large. Save just the name column as a CSV.');
  const start=f.offset+30+short(f.offset+26)+short(f.offset+28);
  let bytes=new Uint8Array(buf,start,f.len);
  if(f.method===8){
   let stream;
   try{stream=new DecompressionStream('deflate-raw')}catch{throw Error('Open the editor in a recent Edge or Chrome browser, or import a CSV.')}
   const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader();
   bytes=new Uint8Array(f.size);let p=0;
   for(;;){const {value,done}=await reader.read();if(done)break;
    if(p+value.length>f.size){await reader.cancel();throw Error('Invalid worksheet size.')}
    bytes.set(value,p);p+=value.length
   }
  }else if(f.method!==0)throw Error('Unsupported Excel compression. Save as .xlsx or CSV.');
  if(bytes.length!==f.size||crc32(bytes)!==f.crc)throw Error('This workbook is damaged. Please resave it.');
  return xml(decodeUtf8.decode(bytes))
 }
}
async function excel(buf){
 const get=readArchive(buf);
 const meta=await get('xl/workbook.xml'),links=nodes(await get('xl/_rels/workbook.xml.rels'),'Relationship');
 const lookup=new Map();
 for(const r of links){
  const target=r.getAttribute('Target');
  if(!target||r.getAttribute('TargetMode')==='External'||!r.getAttribute('Type')?.endsWith('/worksheet'))continue;
  const parts=target.startsWith('/')?[]:['xl'];
  for(const k of target.split('/')){if(k==='..')parts.pop();else if(k&&k!=='.')parts.push(k)}
  lookup.set(r.getAttribute('Id'),parts.join('/'))
 }
 const sheets=nodes(meta,'sheet').map(n=>({name:n.getAttribute('name'),path:lookup.get(Array.from(n.attributes).find(a=>a.localName==='id')?.value),hidden:['hidden','veryHidden'].includes(n.getAttribute('state'))})).filter(s=>s.path);
 if(!sheets.length)throw Error('No readable worksheets found.');
 const shared=await get('xl/sharedStrings.xml',true),strings=shared?nodes(shared,'si').map(cellText):[];
 return {sheets,async read(num){
  const doc=await get(sheets[num].path),out=[];
  let rn=0;
  for(const row of nodes(doc,'row')){
   rn=Number(row.getAttribute('r'))||rn+1;
   const cells=new Map();let col=-1;
   for(const c of row.children){
    if(c.localName!=='c')continue;
    const ref=c.getAttribute('r')?.match(/^[A-Z]+/i)?.[0]?.toUpperCase();
    col=ref?Array.from(ref).reduce((v,k)=>v*26+k.charCodeAt(0)-64,0)-1:col+1;
    const type=c.getAttribute('t'),v=nodes(c,'v')[0]?.textContent;
    if(type==='e'||type==='b')continue;
    const t=cleanName(type==='inlineStr'?cellText(c):type==='s'?strings[Number(v)]:v);
    if(t)cells.set(col,t)
   }
   if(cells.size)out.push({row:rn,cells})
  }
  return out
 }}
}
function csvBook(buf,name){
 const raw=new Uint8Array(buf);
 let text=new TextDecoder(raw[0]===255&&raw[1]===254?'utf-16le':raw[0]===254&&raw[1]===255?'utf-16be':'utf-8').decode(buf);
 if(text.includes('\ufffd'))throw Error('Save the list as CSV UTF-8 to preserve the names.');
 const sep=text.match(/^sep=(.)\r?\n/i);
 if(sep)text=text.slice(sep[0].length);
 const first=text.split(/\r?\n/,1)[0].replace(/"(?:[^"]|"")*"/g,'');
 const delim=sep?.[1]||(/\.tsv$/i.test(name)?'\t':[',','\t',';'].sort((a,b)=>first.split(b).length-first.split(a).length)[0]);
 const out=[];let field='',quoted=false,r=1,c=0,cells=new Map();
 for(let i=0;i<=text.length;i++){
  const ch=text[i]??'\n';
  if(ch==='"'&&(quoted||!field)){
   if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted
  }else if(!quoted&&[delim,'\n','\r'].includes(ch)){
   const t=cleanName(field);if(t)cells.set(c,t);c++;field='';
   if(ch!==delim){
    if(cells.size)out.push({row:r,cells});
    r++;c=0;cells=new Map();if(ch==='\r'&&text[i+1]==='\n')i++
   }
  }else field+=ch
 }
 if(quoted)throw Error('Check the quotation marks in the CSV file.');
 return {sheets:[{name:'Guests'}],read:async()=>out}
}
function validHeader(s){
 const v=s.replace(/[\s\u200b_.:()\-]/g,'').toLowerCase();
 return /^(?:guestnames?|guests?|names?|fullnames?|guestfullnames?|invitedguest|invitees?|attendeenames?|ឈ្មោះ|ឈ្មោះភ្ញៀវ|នាមភ្ញៀវ|ឈ្មោះភ្ញៀវកិត្តិយស|គោត្តនាមនិងនាម|គោត្តនាមនាម|ឈ្មោះពេញ)$/.test(v)
}
function suggest(rows){
 for(let i=0;i<Math.min(15,rows.length);i++){
  for(const [col,t] of rows[i].cells)if(validHeader(t))return {col,first:rows[i].row+1,label:i}
 }
 const stats=new Map();
 for(const r of rows.slice(0,60))for(const [col,v] of r.cells)stats.set(col,(stats.get(col)||0)+(/[a-z\u1780-\u17ff]/i.test(v)?1:0));
 const col=[...stats].sort((a,b)=>b[1]-a[1])[0][0];
 return {col,first:rows[0].row,label:0}
}
function setOptions(el,options){
 const frag=document.createDocumentFragment();for(const [val,label] of options)frag.append(new Option(label,String(val)));
 el.replaceChildren(frag)
}
function errorMsg(msg=''){$('#listError').textContent=msg;$('#listError').hidden=!msg}
function previewName(){return batchName||(!$('#listFields').hidden&&guests[who.selectedIndex])||''}
function preview(){
 updateLinks();
 $('#prevGuest').disabled=who.selectedIndex<=0;
 $('#nextGuest').disabled=who.selectedIndex>=guests.length-1;
 refresh()
}
function namesChanged(reset=false){
 const prev=reset?0:Math.max(0,who.selectedIndex);
 guests=guestsUI.value.split(/\r?\n/).map(cleanName).filter(Boolean);
 const n=guests.length,dup=n-new Set(guests).size;
 $('#count').textContent=n+' guest'+(n===1?'':'s');$('#previewGroup').hidden=!n;
 $('#duplicateInfo').hidden=!dup;$('#duplicateInfo').textContent='Repeated names are kept. Each row has a different link.';
 $('#listClear').hidden=!book&&!guestsUI.value;
 batchBtn.disabled=!n||processing;
 batchButton();
 setOptions(who,guests.map((v,i)=>[i,(i+1)+' · '+v]));
 if(n)who.selectedIndex=Math.min(n-1,prev);
 preview()
}
function mapColumn(){
 const c=+$('#colList').value,from=Math.max(1,Math.floor(+$('#startAt').value||1));
 const list=grid.filter(r=>r.row>=from).map(r=>r.cells.get(c)).filter(Boolean);
 guestsUI.value=list.join('\n');
 $('#rowInfo').textContent=list.length?'Check that the first line is a guest’s name. Blank cells are skipped.':'No names here. Check the column and starting row.';
 namesChanged(true)
}
async function chooseSheet(i){
 const seq=++reading;grid=[];errorMsg();
 $('#listOptions').hidden=true;guestsUI.value='';namesChanged(true);
 try{
  const rows=await book.read(i);
  if(seq!==reading)return;
  if(!rows.length)throw Error('This sheet is empty. Choose another worksheet.');
  grid=rows;
  const hint=suggest(rows),cols=new Map();
  for(const r of rows)for(const [col,v] of r.cells)if(!cols.has(col))cols.set(col,v);
  setOptions($('#colList'),[...cols].sort((a,b)=>a[0]-b[0]).map(([n,v])=>[n,colName(n)+' · '+(rows[hint.label].cells.get(n)||v).slice(0,48)]));
  $('#colList').value=hint.col;$('#startAt').value=hint.first;
  $('#listOptions').hidden=false;mapColumn()
 }catch(e){if(seq===reading)errorMsg(e.message)}
}
async function readList(file){
 if(!file||processing)return;
 const seq=++reading;errorMsg();drop.disabled=true;$('#newlist').disabled=true;
 try{
  if(file.size>50*1024*1024)throw Error('Please save the guest column as a smaller .xlsx or CSV under 50 MB.');
  const ext=file.name.split('.').pop().toLowerCase();
  if(!['xlsx','xlsm','csv','tsv'].includes(ext))throw Error('Please save as .xlsx or CSV UTF-8 in Excel, then try again.');
  const buf=await file.arrayBuffer();
  const next=['csv','tsv'].includes(ext)?csvBook(buf,file.name):await excel(buf);
  if(seq!==reading)return;
  book=next;
  $('#listFilename').textContent=file.name;$('#listSettings').hidden=$('#listSource').hidden=false;drop.hidden=true;
  setOptions($('#sheetList'),book.sheets.map((s,i)=>[i,s.name+(s.hidden?' (hidden)':'')]));
  $('#sheetSelector').hidden=book.sheets.length===1;
  const index=Math.max(0,book.sheets.findIndex(s=>!s.hidden));$('#sheetList').value=index;
  await chooseSheet(index);
 }catch(e){if(seq===reading)errorMsg(e instanceof RangeError?'Please resave this list as .xlsx or CSV.':e.message)}
 finally{drop.disabled=false;$('#newlist').disabled=false}
}
$('#listTab').onclick=()=>tab('list');
$('#listShortcut').onclick=()=>{tab('list');if(!book&&!guests.length)$('#listFile').click()};
drop.onclick=$('#newlist').onclick=()=>$('#listFile').click();
$('#listFile').onchange=e=>{readList(e.target.files[0]);e.target.value=''};
drop.ondragover=e=>{e.preventDefault();drop.classList.add('dragging')};
drop.ondragleave=()=>drop.classList.remove('dragging');
drop.ondrop=e=>{e.preventDefault();drop.classList.remove('dragging');readList(e.dataTransfer.files[0])};
$('#sheetList').onchange=e=>chooseSheet(+e.target.value);
$('#colList').onchange=mapColumn;
$('#startAt').oninput=mapColumn;
guestsUI.oninput=()=>{errorMsg();namesChanged()};
guestsUI.onpaste=e=>{
 const t=e.clipboardData?.getData('text/plain');
 if(!t||!t.includes('\t'))return;
 e.preventDefault();guestsUI.setRangeText(t.split(/\r?\n/).map(r=>r.split('\t')[0]).join('\n'),guestsUI.selectionStart,guestsUI.selectionEnd,'end');namesChanged();
 toast('Pasted the first column.')
};
who.onchange=preview;
$('#prevGuest').onclick=()=>{who.selectedIndex--;preview()};
$('#nextGuest').onclick=()=>{who.selectedIndex++;preview()};
$('#listClear').onclick=()=>{
 reading++;book=null;grid=[];guestsUI.value='';drop.hidden=false;
 $('#listSettings').hidden=$('#listSource').hidden=true;
 $('#listFilename').textContent='';$('#sheetList').replaceChildren();$('#colList').replaceChildren();
 clearDownloads();errorMsg();namesChanged(true)
};

// Store already compressed artwork directly in a UTF-8 ZIP. No second image compression.
function zipWriter(){
 let chunks=[],directory=[],offset=0,count=0;
 const now=new Date(),stamp=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1),date=((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
 const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)];
 return {get size(){return offset},get count(){return count},add(filename,data){
  const name=utf8.encode(filename),n=data.length;
  const fields=[...u16(20),...u16(0x800),...u16(0),...u16(stamp),...u16(date),...u32(crc32(data)),...u32(n),...u32(n),...u16(name.length),0,0];
  const local=new Uint8Array([...u32(0x04034b50),...fields,...name]);
  directory.push(new Uint8Array([...u32(0x02014b50),...u16(20),...fields,...u16(0),...u16(0),...u16(0),...u32(0),...u32(offset),...name]));
  chunks.push(local,new Blob([data]));offset+=local.length+n;count++
 },finish(){
  const directorySize=directory.reduce((total,b)=>total+b.length,0);
  const tail=new Uint8Array([...u32(0x06054b50),...u32(0),...u16(count),...u16(count),...u32(directorySize),...u32(offset),0,0]);
  return new Blob([...chunks,...directory,tail],{type:'application/zip'})
 }}
}
const filesMade=$('#downloads');
function clearDownloads(){
 for(const a of filesMade.querySelectorAll('a'))URL.revokeObjectURL(a.href);
 filesMade.replaceChildren();filesMade.hidden=true
}
function offerPart(zip,first,end,ext){
 const link=document.createElement('a');
 link.download='Invitations-'+(state.layout?'Landscape':'Portrait')+'-'+first+'-'+end+'-'+ext+'.zip';
 link.href=URL.createObjectURL(zip.finish());link.textContent='Save ZIP · '+first+'–'+end+' ('+(zip.size/1048576).toFixed(1)+' MB)';
 filesMade.append(link);filesMade.hidden=false;link.click()
}
const cancelBatch=()=>{stopRequested=true;$('#stop').disabled=true;$('#progressText').textContent='Stopping…'};
$('#stop').onclick=cancelBatch;
working.oncancel=e=>{e.preventDefault();cancelBatch()};
batchBtn.onclick=async()=>{
 if(processing||!ready||!guests.length)return;
 const list=guests.slice(),ext=$('#batchFormat').value,progress=$('#progress');
 let zip=zipWriter(),start=1,count=0,small=0;
 processing=true;stopRequested=false;batchBtn.disabled=true;$('#stop').disabled=false;
 progress.value=0;progress.max=list.length;
 $('#progressText').textContent='Preparing…';$('#progressName').textContent='';
 const web=ext==='html';
 $('#workingTitle').textContent=web?'Creating guest websites':'Creating guest posters';
 clearDownloads();working.showModal();
 try{
  if(state.bg===3)await uploaded.decode();
  for(const [i,name] of list.entries()){
   if(stopRequested)break;
   batchName=name;
   $('#progressName').textContent=name;$('#progressText').textContent=(i+1)+' of '+list.length;
   let bytes;
   if(web){bytes=utf8.encode(renderWebsite(name,false))}
   else{
    draw();if(over)small++;
    const w=cv.width,h=cv.height;
    const blob=await new Promise(resolve=>cv.toBlob(resolve,ext==='png'?'image/png':'image/jpeg',ext==='pdf'?.985:.93));
    if(!blob)throw Error('Unable to render. Try JPG format.');
    bytes=new Uint8Array(await blob.arrayBuffer());
    if(ext==='pdf')bytes=new Uint8Array(await pdfFile(bytes,w,h).arrayBuffer());
   }
   if(stopRequested)break;
   if(zip.size+bytes.length>300*1024*1024||zip.count>=10000){
    offerPart(zip,start,count,ext);zip=zipWriter();start=i+1
   }
   const filename=Array.from(name.replace(/[<>:"/\\|?*\u0000-\u001f]/g,'-')).slice(0,70).join('').replace(/[. ]+$/g,'');
   const number=String(i+1).padStart(Math.max(3,String(list.length).length),'0');
   zip.add(number+' - '+(filename||'Guest')+'.'+ext,bytes);
   count++;progress.value=count;
   await new Promise(r=>setTimeout(r,0))
  }
  if(!stopRequested&&zip.count)offerPart(zip,start,count,ext);
  const result=document.createElement('p');result.className='hint';
  result.textContent=stopRequested?'Canceled. Only completed ZIP parts are available.':count+(web?' website':' poster')+(count===1?'':'s')+' ready. Use the links below if a download was blocked.'+(small?' Check small text on '+small+' poster(s).':'');
  filesMade.prepend(result);filesMade.hidden=false;
 }catch(e){toast(e.message||'Could not finish. Try a smaller list.')}
 finally{
  batchName='';processing=false;batchBtn.disabled=false;
  working.close();$('#progressName').textContent='';refresh();
  if(!filesMade.hidden)filesMade.scrollIntoView({block:'nearest'})
 }
};

