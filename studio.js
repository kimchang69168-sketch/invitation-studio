'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const source=document.documentElement.outerHTML;
const paths={
  people:'M14 20v-2q0-4-6-4t-6 4v2M8 4a3.5 3.5 0 1 0 .01 0M16 5a3 3 0 0 1 0 6M17 14q5 0 5 5',
  sheet:'M4 3h16v18H4zM4 9h16M4 15h16M10 9v12',
  undo:'M9 4 4 9l5 5M4 9h10a6 6 0 0 1 0 12h-3',
  redo:'M15 4l5 5-5 5m5-5H10a6 6 0 0 0 0 12h3',
  save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h6',
  photo:'M3 4h18v16H3zM3 17l5-5 4 4 5-6 4 5M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0',
  text:'M4 8V5h16v3m-8-3v14m-4 0h8',
  palette:'M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3-1-2 0-3 2-3h2c6 0 6-12-5-12ZM8 9h.2M12 6.8h.2M16 9h.2M6.8 13h.2',
  portrait:'M6 3h12v18H6z',wide:'M3 6h18v12H3z',plus:'M5 12h14m-7-7v14',minus:'M5 12h14',
  check:'M5 12l5 5L20 6'
};
function icon(id){return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[id]+'"/></svg>'}
$$('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const original={
 ...letterDefaults(siteWords),
 mapPictureId:'',webPhotoId:'',
 wording:'full',when:'2027-01-17T17:00',enGroom:siteWords.en.first,enBride:siteWords.en.second,enPlace:siteWords.en.place,enCity:siteWords.en.town,enProvince:siteWords.en.province,
 mapUrl:'https://maps.app.goo.gl/asYBy8kW9y6xLMqG8',kmInvite:siteWords.km.text,enInvite:siteWords.en.text,kmMessage:siteWords.km.thanks,enMessage:siteWords.en.thanks,
 guest:'',showGuest:true,label:'សូមគោរពអញ្ជើញ',title:'សិរីសួស្តីអាពាហ៍ពិពាហ៍',first:'ឈុន ទីឡុង',second:'ឆេង លីហួង',
 intro:'ពិសាភោជនាហារប្រព្រឹត្តទៅ',lunar:'ថ្ងៃអាទិត្យ ១០កើត ខែបុស្ស ឆ្នាំមមី អដ្ឋស័ក ព.ស. ២៥៧០',
 prefix:'ត្រូវនឹង',date:'ថ្ងៃទី១៧ ខែមករា ឆ្នាំ២០២៧',time:'វេលាម៉ោង ៥ ល្ងាច',
 at:'ស្ថិតនៅភោជនីយដ្ឋាន',venue:'លីមាន',location:'ក្រុងសិរីសោភ័ណ ខេត្តបន្ទាយមានជ័យ',note:'(សូមពិនិត្យមើលប្លង់)',thanks:'សូមអរគុណ!',
 layout:0,bg:0,upload:'',wash:65,display:'moul',bodyFont:'khmer',guestFont:'khmer',size:100,bodySize:100,guestSize:100,names:'#6d341b',ink:'#492817',gold:'#ac671f',paper:'#fff6e4'
};
const initial=JSON.parse($('#initial').textContent),key='invitationStudio:v3:'+(initial.id||location.pathname);
let state={...original,...initial.values},dirty=false;
const saved=$('#saved'), cv=$('#poster'),ctx=cv.getContext('2d'), viewport=$('#viewport');
const before=[],after=[];
let timer,pending,zoom=1,last='',lastTime=0,ready=false,over=false,toastTimer,spots=[];
function toast(msg){const n=$('#alert');n.textContent=msg;n.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,3200)}
function status(ok){saved.innerHTML=ok?icon('check')+'Saved on this device':'Use Save a copy'}
try{const s=localStorage.getItem(key);if(s)state={...state,...JSON.parse(s)};status(true)}catch{status(false)}
function persist(){
 if(!dirty)return;
 clearTimeout(timer);
 try{localStorage.setItem(key,JSON.stringify(state));status(true);dirty=false}
 catch{status(false);toast('Use Save a copy to keep this version.')}
}
window.addEventListener('pagehide',persist);
document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()});
function change(update,field=''){
 if(Object.entries(update).every(([k,v])=>state[k]===v))return;
 const now=Date.now();
 if(!field||field!==last||now-lastTime>850){before.push({...state});if(before.length>65)before.shift()}
 last=field;lastTime=now;after.length=0;
 Object.assign(state,update);sync();
}
function step(stack,opposite){
 if(!stack.length)return;
 opposite.push({...state});state=stack.pop();last='';sync()
}
$('#undo').onclick=()=>step(before,after);
$('#redo').onclick=()=>step(after,before);
$('#reset').onclick=()=>{change(original);zoom=1;toast('Original invitation restored. Undo is available.')};
function tab(design){
 const panel=design==='list'?'list':design==='letter'?'letter':design?'style':'content';
 for(const id of ['content','letter','style','list']){
  $('#'+id+'Tab').setAttribute('aria-pressed',panel===id);
  $('#'+id+'Fields').hidden=panel!==id;
 }
 $('#reset').hidden=panel==='list';
 switchWorkspace(panel);
 $('#fields').scrollTop=0;refresh()
}
$('#contentTab').onclick=()=>tab(false);
$('#styleTab').onclick=()=>tab(true);
const inputs=$$('[data-key]');
for(const el of inputs)el.oninput=()=>{
 const field=el.dataset.key;
 const value=el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value;
 const update={[field]:value};if(field==='guest'&&value)update.showGuest=true;
 if(field==='date'||field==='time'||field==='when')syncDateFields(update,field);
 change(update,el.type==='checkbox'?'':field)
};
const assets="ASSETS";
const images=assets.map(src=>{let img=new Image();img.src=src;return img});
let uploaded=null;
function customImage(){
 const img=new Image();img.onload=refresh;img.onerror=()=>toast('Choose a different background image.');img.src=state.upload;
 uploaded=img;
}
$('#thumb0').src=assets[0];$('#thumb1').src=assets[2];
$$('[data-bg]').forEach(el=>el.onclick=()=>change({bg:+el.dataset.bg}));
$$('[data-layout]').forEach(el=>el.onclick=()=>{zoom=1;change({layout:+el.dataset.layout});fit()});
$('#upload').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{
  if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error();
  const pic=await createImageBitmap(file);
  const scratch=document.createElement('canvas'),k=Math.min(1,2400/Math.max(pic.width,pic.height));
  scratch.width=Math.max(1,Math.round(pic.width*k));scratch.height=Math.max(1,Math.round(pic.height*k));
  scratch.getContext('2d').drawImage(pic,0,0,scratch.width,scratch.height);pic.close();
  change({bg:3,upload:scratch.toDataURL('image/webp',.92)})
 }catch{toast('Please choose a valid JPG, PNG or WebP image.')}
};
function sync(save=true){
 for(const el of inputs){
  const value=state[el.dataset.key];
  if(el.type==='checkbox')el.checked=value;
  else if(el.value!==String(value))el.value=value;
 }
 for(const field of ['size','bodySize','guestSize'])$('#'+field+'Out').value=state[field]+'%';
 $$('.templates button').forEach(el=>el.setAttribute('aria-pressed',state.bg===+el.dataset.bg));
 $$('[data-layout]').forEach(el=>el.setAttribute('aria-pressed',state.layout===+el.dataset.layout));
 $('.paper').style.background=state.paper;$('#washGroup').hidden=state.bg!==3;
 $('#uploadHint').textContent=state.bg===3?'Custom image selected. The edges crop to fit.':'Choose a JPG, PNG or WebP from your device.';
 $('#undo').disabled=!before.length;$('#redo').disabled=!after.length;
 if(state.bg===3&&state.upload&&uploaded?.src!==state.upload)customImage();
 if(save){syncLetter();updateLinks();dirty=true;saved.textContent='Saving…';clearTimeout(timer);timer=setTimeout(persist,330)}
 refresh()
}
function fit(){
 const sm=matchMedia('(max-width:720px)').matches;
 const ratio=Math.min((viewport.clientWidth-(sm?18:56))/cv.width,(viewport.clientHeight-(sm?12:30))/cv.height);
 cv.style.width=Math.max(10,Math.floor(cv.width*ratio*zoom))+'px';
 $('#fit').textContent=zoom===1?'Fit':Math.round(100*zoom)+'%';
 $('#minus').disabled=zoom<=.75;$('#plus').disabled=zoom>=4
}
function setZoom(z){zoom=Math.max(.75,Math.min(4,z));fit();viewport.scrollTo((viewport.scrollWidth-viewport.clientWidth)/2,(viewport.scrollHeight-viewport.clientHeight)/2)}
$('#plus').onclick=()=>setZoom(zoom+.25);$('#minus').onclick=()=>setZoom(zoom-.25);$('#fit').onclick=()=>setZoom(1);
new ResizeObserver(fit).observe(viewport);
function pick(e){const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*cv.width/r.width/2,y=(e.clientY-r.top)*cv.height/r.height/2;
 return spots.find(p=>Math.abs(x-p.x)<p.w/2&&Math.abs(y-p.y)<p.h/2)?.id}
cv.onpointermove=e=>{cv.style.cursor=pick(e)?'text':'default'};
cv.onclick=e=>{
 const k=pick(e);if(!k)return;
 if(k==='guest'&&previewName()){ $('#namesBox').focus();return }
 const input=$('[data-key="'+k+'"]');if(!input)return;
 tab(false);input.focus({preventScroll:true});input.select();input.scrollIntoView({block:'nearest'})
};
function refresh(){if(ready){cancelAnimationFrame(pending);pending=requestAnimationFrame(draw)}}
const families={moul:'moul, Georgia, khmer, serif',khmer:'khmer, Georgia, serif',serif:'Cormorant, khmer, Georgia',grace:'grace, moul, khmer, cursive'};
function style(f,size,italic=false){ctx.font=(italic?'italic ':'')+size+'px '+families[f]}
function textLine(id,text,x,y,w,h,sz,font,color){
 if(!text)return;
 style(font,sz);
 let m=ctx.measureText(text);
 const factor=Math.min(1,w/Math.max(m.width,m.actualBoundingBoxLeft+m.actualBoundingBoxRight,1),h/Math.max(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,1));
 if(factor<.6)over=true;
 if(factor<1){style(font,sz*factor);m=ctx.measureText(text)}
 ctx.fillStyle=color;
 ctx.fillText(text,x-m.width/2,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
 spots.push({id,x,y,w,h})
}
function reception(x,ys,widths,sz,wide){
 const s=state,field=(id,em=0,t=s[id])=>({id,t:t.trim().replace(/\s+/g,' '),em});
 const join=(list)=>list.filter(t=>t.t).flatMap((v,i)=>i?[{t:' ',em:0,id:v.id},v]:[v]);
 const date=join([field('prefix'),field('date',1),field('time')]);
 const ti=date.findIndex(seg=>seg.id==='time'&&seg.t.trim());
 if(ti>=0&&date[ti].t==='វេលាម៉ោង ៥ ល្ងាច')date.splice(ti,1,field('time',0,'វេលាម៉ោង'),{id:'time',t:' ៥ ',em:1},field('time',0,'ល្ងាច'));
 if(s.prefix.trim()==='ត្រូវនឹង'&&date[1]?.id==='date')date.splice(1,1);
 const place=join([field('at'),field('venue',1)]),note=join([field('note'),field('thanks',2)]);
 let l=s.lunar.trim().split(/\s+/);let br=l.findIndex(t=>t.startsWith('ឆ្នាំ'));if(br<0)br=Math.ceil(l.length/2);
 const rows=wide?[join([field('intro'),field('lunar')]),[...date,{t:' ',id:'at',em:0},...place],[field('location'),{t:' ',id:'note',em:0},...note]]:
 [join([field('intro'),field('lunar',0,l.slice(0,br).join(' '))]),[field('lunar',0,l.slice(br).join(' '))],date,place,[field('location')],note];
 const visible=rows.filter(row=>row.some(seg=>seg.t.trim()));
 const leading=ys[1]-ys[0];
 visible.forEach((row,i)=>{
  const n=i+Math.floor((ys.length-visible.length)/2);
  const y=ys[n]+((ys.length-visible.length)%2?leading/2:0);
  const font=seg=>seg.em===1?'moul':s.bodyFont;
  const set=(seg,k)=>style(font(seg),sz*s.bodySize/100*k*(seg.em===1?.952:1),seg.em===2);
  let width=0,top=0,bot=0;
  for(const seg of row){set(seg,1);const m=ctx.measureText(seg.t);width+=m.width;top=Math.max(top,m.actualBoundingBoxAscent);bot=Math.max(bot,m.actualBoundingBoxDescent)}
  const k=Math.min(1,widths[n]/Math.max(width,1),leading*.91/Math.max(top+bot,1));if(k<.66)over=true;
  let left=x-width*k/2;
  for(const seg of row){
   set(seg,k);ctx.fillStyle=seg.em?s.names:s.ink;
   const w=ctx.measureText(seg.t).width;ctx.fillText(seg.t,left,y+(top-bot)*k/2);
   if(seg.t.trim())spots.push({id:seg.id,x:left+w/2,y,w,h:leading});left+=w
  }
 })
}
function guestBox(x,y,w,h,fs){
 const s=state;
 ctx.save();ctx.strokeStyle=s.gold;
 for(const [d,th] of [[5,1],[0,2]]){
  ctx.beginPath();ctx.roundRect(x-w/2-d,y-d,w+d*2,h+d*2,13+d);ctx.lineWidth=th;
  if(!d){ctx.fillStyle='#fffdf327';ctx.fill()}ctx.stroke()
 }
 if(s.label.trim()){
  style(s.display,fs);
  const labelWidth=Math.min(w-106,ctx.measureText(s.label.trim()).width);
  const span=labelWidth+82;ctx.fillStyle=s.bg===1?'#ffebce':s.paper;ctx.fillRect(x-span/2,y-10,span,18);
  for(const d of [-1,1]){ctx.save();ctx.translate(x+d*(span/2-17),y-2);ctx.rotate(Math.PI/4);ctx.fillStyle=s.gold;ctx.fillRect(-3,-3,6,6);ctx.restore()}
  textLine('label',s.label,x,y-2,w-106,fs*1.62,fs,s.display,s.names)
 }
 ctx.restore();
 const cy=y+h*(s.label.trim()?.567:.5);
 textLine('guest',s.guest.trim(),x,cy,w-42,h*.66,h*.365*s.guestSize/100,s.guestFont,s.names);
 spots.push({id:'guest',x,y:cy,w,h:h*.8})
}
function draw(){
 const name=previewName(),baseState=state;
 try{if(name)state={...baseState,guest:name,showGuest:true};paint()}
 finally{state=baseState}
}
function paint(){
 const s=state,wide=!!s.layout,ill=s.bg===1;
 const w=wide?(ill?1820:1536):1024,h=wide?1024:(ill?2080:1536);
 if(cv.width!==w*2||cv.height!==h*2){cv.width=w*2;cv.height=h*2;fit()}
 $('#resolution').textContent=cv.width+' × '+cv.height+' px';
 over=false;spots=[];
 ctx.setTransform(2,0,0,2,0,0);ctx.imageSmoothingQuality='high';
 ctx.fillStyle=s.paper;ctx.fillRect(0,0,w,h);
 if(!s.bg||ill){
  const image=images[s.bg*2+s.layout];
  if(ill&&!wide){
   const iw=image.naturalWidth,ih=image.naturalHeight;
   ctx.drawImage(image,0,0,iw,878,0,0,w,955);
   ctx.drawImage(image,0,878,iw,530,0,955,w,h-1242);
   ctx.drawImage(image,0,1408,iw,ih-1408,0,h-287,w,287);
  }else ctx.drawImage(image,0,0,w,h)
 }else if(s.bg===3&&uploaded?.naturalWidth){
  const ratio=Math.max(w/uploaded.width,h/uploaded.height),iw=uploaded.width*ratio,ih=uploaded.height*ratio;
  ctx.drawImage(uploaded,(w-iw)/2,(h-ih)/2,iw,ih);ctx.globalAlpha=s.wash/100;ctx.fillStyle=s.paper;ctx.fillRect(0,0,w,h);ctx.globalAlpha=1
 }
 const x=ill&&wide?1315:w/2;
 const a=wide?(ill?[172,273,356,438,537,683,737,791]:[254,353,427,497,585,720,770,820]):(ill?[991,1104,1185,1266,1381,1534,1584,1634,1684,1734,1784]:[274,423,523,629,770,960,1022,1094,1165,1229,1292]);
 const short=s.wording==='short';
 if(short){
  a.splice(0,5,...(wide?(ill?[186,310,412,506,624]:[254,371,460,546,649]):(ill?[1028,1184,1281,1378,1528]:[330,504,642,779,973])));
 }
 const shift=s.showGuest?0:wide?38:60;
 const f=short?(wide?71:ill?80:103):(wide?64:ill?70:88);
 const maxWidth=wide?(ill?685:960):820;
 textLine('title',s.title,x,a[0]+shift,maxWidth,wide?61:76,wide?38:ill?41:46,s.display,s.names);
 for(const [id,n] of [['first',1],['second',3]])textLine(id,s[id],x,a[n]+shift,maxWidth,short?f*1.71:wide?109:ill?117:154,f*s.size/100,s.display,s.names);
 const ampY=a[2]+shift;
 ctx.drawImage(images[4],x-f*1.84,ampY-f*.29,f*3.68,f*.58);
 textLine('amp','&',x,ampY,f*.66,f*.58,f*.56,'khmer',s.gold);
 if(s.showGuest)guestBox(x,a[4],wide?(ill?655:678):736,wide?88:ill?100:119,wide?23:28);
 const ys=a.slice(5).map(v=>v-shift);
 if(short){
  const day=dayOnCard(s),date=dateOnCard(s);
  textLine('date',[day,date].filter(Boolean).join('   ◆   '),x,(wide?(ill?782:798):ill?1740:1210)-shift,wide&&ill?730:836,wide?56:70,(wide?31:36)*s.bodySize/100,s.bodyFont,s.ink);
 }else reception(x,ys,wide?(ill?[712,722,700]:[1070,975,807]):[872,873,883,878,820,725],wide?(ill?23:26):ill?26:32,wide);
 $('#notice').hidden=!over;$('#notice').textContent='Some text is small. Shorten the longest line for easier reading.';
}
function download(blob,filename){
 const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=filename;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),45000)
}
function fileName(usePreview=true){return ['Invitation',(usePreview&&previewName())||state.guest.trim(),state.layout?'Landscape':'Portrait'].filter(Boolean).join('-').replace(/[<>:"/\\|?*\u0000-\u001F]/g,'-').slice(0,128)}
$('#saveCopy').onclick=()=>{
 const json=JSON.stringify({id:Date.now()+'-'+Math.random().toString(36).slice(2),values:state}).replaceAll('<','\\u003c');
 const html='<!doctype html>\n'+source.replace(/(<script id="initial" type="application\/json">)[^<]*/,(_,tag)=>tag+json);
 download(new Blob([html],{type:'text/html;charset=utf-8'}),fileName(false)+'-Editable.html');
 toast('Open the downloaded HTML file to edit this copy.')
};
function closeMenu(){$('#exports').hidden=true;$('#export').setAttribute('aria-expanded',false)}
$('#export').onclick=()=>{const closed=$('#exports').hidden;$('#exports').hidden=!closed;$('#export').setAttribute('aria-expanded',closed)};
document.addEventListener('click',e=>{if(!e.target.closest('.menu'))closeMenu()});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')closeMenu();
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='s'){e.preventDefault();$('#saveCopy').click()}
 if((e.metaKey||e.ctrlKey)&&!e.target.matches('input,textarea')&&['y','z'].includes(e.key.toLowerCase())){
   e.preventDefault();$(e.shiftKey||e.key.toLowerCase()==='y'?'#redo':'#undo').click()
 }
});
function pdfFile(jpg,width,height){
 const parts=[],offsets=[0],encoder=new TextEncoder();let cursor=0;
 function add(val){const data=typeof val==='string'?encoder.encode(val):val;parts.push(data);cursor+=data.byteLength}
 function obj(id,body){offsets[id]=cursor;add(id+' 0 obj\n'+body+'\nendobj\n')}
 const w=width/4,h=height/4;
 add('%PDF-1.4\n%âãÏÓ\n');
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
 obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
 obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+h+'] /Resources << /XObject << /Poster 4 0 R >> >> /Contents 5 0 R >>');
 offsets[4]=cursor;add('4 0 obj\n<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n');
 add(jpg);add('\nendstream\nendobj\n');
 const cmd='q\n'+w+' 0 0 '+h+' 0 0 cm\n/Poster Do\nQ\n';
 obj(5,'<< /Length '+cmd.length+' >>\nstream\n'+cmd+'endstream');
 const start=cursor;add('xref\n0 6\n0000000000 65535 f \n');
 offsets.slice(1).forEach(n=>add(String(n).padStart(10,'0')+' 00000 n \n'));
 add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF');
 return new Blob(parts,{type:'application/pdf'})
}
async function exportFile(pdf){
 closeMenu();$('#export').disabled=true;
 try{
  if(state.bg===3)await uploaded.decode();
  draw();
  const w=cv.width,h=cv.height,name=fileName();
  const blob=await new Promise(resolve=>cv.toBlob(resolve,pdf?'image/jpeg':'image/png',.985));
  if(!blob)throw Error('Image unavailable');
  download(pdf?pdfFile(new Uint8Array(await blob.arrayBuffer()),w,h):blob,name+(pdf?'.pdf':'.png'))
 }catch{toast('Could not export. Please retry with a smaller image.')}
 finally{$('#export').disabled=false}
}
$('#png').onclick=()=>exportFile(false);$('#pdf').onclick=()=>exportFile(true);
sync(false);
Promise.all([...images.map(i=>i.decode()),...Array.from(document.fonts,f=>f.load())]).then(()=>{
 ready=true;draw();fit();$('#export').disabled=false
}).catch(()=>toast('Please open this HTML file in an up-to-date web browser.'));

