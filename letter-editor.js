let letterPage='invitation',letterPart='invitation',letterLang='km',phone=true,inlineUrl='',inlineReady=false,previewHandle=0;
const form=$('#letterForm'),live=$('#liveLetter');
function sizeLetter(){
 if($('#letterStage').hidden)return;
 const box=$('#letterSpace'),roomW=box.clientWidth-20,roomH=box.clientHeight-8;
 const w=phone?390:1160,h=phone?780:788;
 const ratio=Math.min(roomW/w,roomH/h,1.15);
 live.style.width=w+'px';live.style.height=h+'px';
 live.style.transform='translate(-50%,-50%) scale('+Math.max(.15,ratio)+')'
}
new ResizeObserver(sizeLetter).observe($('#letterSpace'));
function chooseSize(value){
 phone=value;$('#phoneSize').setAttribute('aria-pressed',phone);$('#wideSize').setAttribute('aria-pressed',!phone);sizeLetter()
}
$('#phoneSize').onclick=()=>chooseSize(true);
$('#wideSize').onclick=()=>chooseSize(false);
$('#fullLetter').onclick=present;
function previewLetter(){
 if($('#letterFields').hidden)return;
 cancelAnimationFrame(previewHandle);
 previewHandle=requestAnimationFrame(()=>{
  if($('#letterFields').hidden)return;
  if(!inlineUrl){
   inlineUrl=URL.createObjectURL(new Blob([renderWebsite(guestName(),'inline',letterPage,letterLang)],{type:'text/html;charset=utf-8'}));
   live.src=inlineUrl;live.hidden=false;sizeLetter()
  }else if(inlineReady){
   live.contentWindow.postMessage({type:'update-letter',page:letterPage,lang:letterLang,...invitationContent(guestName(),state)},'*')
  }
 })
}
window.addEventListener('message',e=>{
 if(e.source!==live.contentWindow||!inlineUrl)return;
 if(e.data?.type==='letter-ready'){inlineReady=true;previewLetter()}
 if(e.data?.type==='letter-page'&&['cover','invitation','map'].includes(e.data.active)&&['km','en'].includes(e.data.lang)){
  letterLang=e.data.lang;letterPage=e.data.active;
  if(letterPart!=='theme')letterPart=letterPage;
  drawForm()
 }
});
function switchWorkspace(panel){
 const on=panel==='letter';
 $('#stage').hidden=on;$('#letterStage').hidden=!on;
 if(on){drawForm();sizeLetter()}
 else{
  if(inlineUrl){URL.revokeObjectURL(inlineUrl);inlineUrl='';live.hidden=true;live.removeAttribute('src');inlineReady=false}
  requestAnimationFrame(fit)
 }
}
function openLetter(part,lang=letterLang){
 letterPart=part;letterLang=lang;
 if(part!=='theme')letterPage=part;
 tab('letter')
}
$('#letterTab').onclick=()=>openLetter(letterPart);
$('#letterShortcut').onclick=()=>openLetter('invitation');
$('#themeShortcut').onclick=()=>openLetter('theme');
$$('[data-part]').forEach(b=>b.onclick=()=>openLetter(b.dataset.part));
$$('[data-locale]').forEach(b=>b.onclick=()=>openLetter(letterPart,b.dataset.locale));
$$('[data-see]').forEach(b=>b.onclick=()=>{
 letterPage=b.dataset.see;
 if(letterPart==='theme')syncLetter();else openLetter(letterPage)
});
function drawForm(){
 $('#fields').scrollTop=0;
 const L=letterLang,km=L==='km',blocks=[];
 const field=(key,label,rows=0,auto='',type='text')=>{
  const attr='data-edit="'+key+'"'+(auto?' data-auto="'+auto+'"':'');
  return '<label>'+label+(rows?'<textarea rows="'+rows+'" maxlength="4500" '+attr+'></textarea>':'<input type="'+type+'" maxlength="'+(type==='url'?2500:200)+'" '+attr+'>')+'</label>'
 };
 const select=(key,label,options)=>'<label>'+label+'<select data-edit="'+key+'">'+Object.entries(options).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label>';
 const yes=(k,label)=>select(k,label,{yes:'Show',no:'Hide'});
 const pair=(a,b)=>'<div class="pair">'+a+b+'</div>';
 const add=(title,...items)=>blocks.push('<section><h2>'+title+'</h2>'+items.join('')+'</section>');
 const hint=t=>'<p class="hint">'+t+'</p>';
 const autoHint=hint('Faint text follows the wedding details. Type to override it, or clear the field to restore it.');
 const img=(key,title)=>'<img hidden id="photoPreview" alt="Selected '+title+'"><input id="'+key+'File" type="file" accept="image/png,image/jpeg,image/webp" hidden><div class="row"><button class="outline" id="choosePhoto" data-upload="'+key+'">Choose '+title+'</button><button id="removePhoto" hidden>Remove</button></div><p id="imageStatus" class="hint">JPG, PNG or WebP. Publish a new website to share uploaded images.</p>';
 const names=pair(field(km?'first':'enGroom','Groom'),field(km?'second':'enBride','Bride'));
 if(letterPart==='cover'){
  add('Cover',field(km?'title':'enTitle','Wedding heading'),names,field(L+'Amp','Symbol between names'),yes('webOrnament','Decorative flourish'),field(L+'Open','Open invitation button'));
  add('Guest name',field('guest','Guest for this preview'),field(km?'label':'enHonor','Invitation label'),select('webGuests','Name frame',{box:'Double gold border',simple:'No border'}),hint('Use Guests for your Excel list. The preview name stays out of the published wedding details.'));
  add('Cover date',field('when','Calendar date and time · Cambodia',0,'','datetime-local'),autoHint,field(L+'Day','Day of the week',0,'day'),field(L+'CoverDate','Date and time',0,'coverDate'));
  add('Languages',select('webStart','Open the website in',{km:'Khmer',en:'English'}),pair(field('webKM','Khmer button'),field('webEN','English button')))
 }else if(letterPart==='invitation'){
  const family=(i,title)=>'<div class="parentLine">'+field(L+'Honor'+i,'Title')+field(L+'Parent'+i,title)+'</div>';
  add('Invitation letter',field(L+'LetterTitle','Letter heading'),field(L+'Invite','Invitation message',5));
  add('Parents',yes('showParents','Family names'),family(0,'Groom’s father'),family(1,'Groom’s mother'),family(2,'Bride’s father'),family(3,'Bride’s mother'));
  add('Couple',names,pair(field(L+'GroomLabel','Groom label'),field(L+'BrideLabel','Bride label')),field(L+'Join','Between the names'));
  add('Reception',field('when','Calendar date and time · Cambodia',0,'','datetime-local'),autoHint,
   km?field('kmLunarLine','Introduction and lunar date',2,'lunar')+field('kmFormalLine','Formal date and time',2,'formalDate'):field('enEventDay','Wedding date',0,'eventDay')+field('enClock','Time',0,'time'),
   field(L+'Details','Venue and closing line',3,'details'),km?'':field('enMapNote','Map note'));
  add('Actions',field(L+'Home','Back to cover'),field(L+'Map','Map button'),yes('showCalendar','Calendar button'),field(L+'Calendar','Calendar button text'),field('calendarTitle','Calendar event title',0,'calendarTitle'),field('calendarPlace','Calendar location',2,'calendarPlace'))
 }else if(letterPart==='map'){
  add('Venue map',field('mapUrl','Google Maps link',0,'','url'),'<a id="visitMap" target="_blank" rel="noopener noreferrer">Test Google Maps link ↗</a><p id="mapWarn" class="warn" hidden></p>',select('mapMode','Map picture',{drawing:'Original directions drawing',photo:'Uploaded map',none:'No picture'}),img('mapPicture','map picture'));
  add('Venue',field(L+'Location','Map heading'),km?field('venue','Restaurant or venue')+field('location','City and province',2):field('enPlace','Venue')+field('enCity','City')+field('enProvince','Province'),autoHint,field(L+'PlaceLine','Map venue line',0,'place'),field(L+'Address','Map address',2,'address'));
  add('Map labels',field(L+'OpenMap','Google Maps button'),field(L+'Back','Back to invitation'),'<div id="directionFields">'+field(L+'Pin','Pin label',0,'shortPlace')+field(L+'North','Compass')+field(L+'Round','Landmark')+field(L+'Road','Road')+'</div>');
  add('Thank-you',field(L+'Message','Closing message',6),yes('webRings','Wedding rings'))
 }else{
  const choices={classic:'Gold',rose:'Rose',jade:'Jade',lilac:'Lilac',linen:'Linen',photo:'Photo'};
  add('Website theme','<div class="palettes">'+Object.entries(choices).map(([k,v])=>'<button data-palette="'+k+'"><i style="background:'+siteThemes[k][4]+';color:'+siteThemes[k][0]+'"><img alt=""><b>Aa</b></i>'+v+'</button>').join('')+'</div>',hint('The theme applies to all three pages. Poster controls are under Design.'),img('webPhoto','background'),'<label id="washPhoto">Lighten background<input data-edit="webWash" type="range" min="0" max="100"></label>');
  add('Colors','<div class="pair">'+paletteFields.map((k,i)=>'<label class="color"><input data-edit="'+k+'" type="color">'+['Headings','Text','Accents','Buttons','Paper','Button text'][i]+'</label>').join('')+'</div>',select('webShape','Button style',{round:'Pill',soft:'Soft corners',square:'Square'}));
  add('Typography',select('webType','Names and headings',{original:'Original · Moul & Great Vibes',book:'Book · Noto & Cormorant',formal:'Formal · Moul & Cormorant',script:'Script · Noto & Great Vibes'}),select('webGuestFont','Guest names',{original:'Original',display:'Moul',serif:'Noto Serif Khmer',script:'Great Vibes'}),'<label>Letter size <output id="webSizeValue"></output><input type="range" data-edit="webSize" min="75" max="130"></label>',select('webGuests','Name frame',{box:'Double border',simple:'No border'}))
 }
 form.innerHTML=blocks.join('');
 $('#localeRow').hidden=letterPart==='theme';
 $$('[data-palette]').forEach(b=>{
  const choice=b.dataset.palette;
  b.onclick=()=>{
   if(choice==='photo'&&!state.webPhoto){$('#choosePhoto').click();return}
   change(themeValues(choice))
  }
 });
 $$('[data-edit]').forEach(el=>el.oninput=()=>{
  const k=el.dataset.edit;
  const update={[k]:el.type==='url'?el.value.trim():el.value};
  if(k==='guest'&&el.value)update.showGuest=true;
  if(k==='when')syncDateFields(update,k);
  if(k==='mapMode'&&el.value==='photo'&&!state.mapPicture){el.value=state.mapMode;$('#choosePhoto').click();return}
  change(update,el.type==='color'||el.type==='range'||el.tagName!=='SELECT'?k:'')
 });
 const picker=$('#choosePhoto');
 if(picker){
  const key=picker.dataset.upload,f=$('#'+key+'File');
  picker.onclick=()=>f.click();
  f.onchange=()=>{const file=f.files[0];f.value='';if(file)loadLetterImage(key,file,picker)};
  $('#removePhoto').onclick=()=>change(key==='mapPicture'?{mapPicture:'',mapMode:'drawing'}:{webPhoto:'',...themeValues('classic')})
 }
 syncLetter()
}
function syncLetter(){
 if($('#letterFields').hidden)return;
 $$('[data-part]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.part===letterPart));
 $$('[data-see]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.see===letterPage));
 $$('[data-locale]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.locale===letterLang));
 const clean={...state};
 $$('[data-auto]').forEach(el=>clean[el.dataset.edit]='');
 const dict=invitationContent('',clean).words[letterLang];
 dict.address=[dict.town,dict.province].filter(Boolean).join(letterLang==='en'?', ':' ');
 dict.calendarTitle='Wedding of '+state.enGroom+' & '+state.enBride;
 dict.calendarPlace=[state.enPlace,state.enCity,state.enProvince,'Cambodia'].filter(Boolean).join(', ');
 $$('[data-edit]').forEach(el=>{
  const k=el.dataset.edit,v=String(state[k]??'');
  if(el.value!==v)el.value=v;
  if(el.dataset.auto)el.placeholder=dict[el.dataset.auto]||''
 });
 if($('#visitMap')){
  const url=safeMap(state.mapUrl);
  $('#visitMap').hidden=!url;$('#visitMap').href=url;
  $('#mapWarn').hidden=!!url;$('#mapWarn').textContent=state.mapUrl?'Paste an HTTPS Google Maps link or clear the field.':'The Google Maps button is hidden while the link is empty.';
  $('#directionFields').hidden=state.mapMode!=='drawing'
 }
 if($('#choosePhoto')){
  const value=state[$('#choosePhoto').dataset.upload],photo=$('#photoPreview');
  $('#removePhoto').hidden=photo.hidden=!value;
  if(value&&photo.getAttribute('src')!==value)photo.src=value;
  if(!value)photo.removeAttribute('src')
 }
 if($('#washPhoto')){
  $('#washPhoto').hidden=state.webTheme!=='photo';
  $('#webSizeValue').textContent=state.webSize+'%';
  $$('[data-palette]').forEach(b=>{
   const k=b.dataset.palette,img=b.querySelector('img'),src=k==='photo'?state.webPhoto:k==='linen'?'':assets[0];
   b.setAttribute('aria-pressed',state.webTheme===k);
   img.hidden=!src;if(src&&img.getAttribute('src')!==src)img.src=src;
   img.style.filter=({rose:'hue-rotate(-36deg) saturate(.83)',jade:'hue-rotate(94deg) saturate(.53)',lilac:'hue-rotate(238deg) saturate(.64)'})[k]||'none'
  })
 }
 previewLetter()
}
async function loadLetterImage(key,file,button){
 const status=$('#imageStatus');button.disabled=true;status.textContent='Preparing image…';
 let url='';
 try{
  if(file.size>35*1024*1024)throw Error();
  const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const tag=String.fromCharCode(...bytes);
  const mime=tag.startsWith('RIFF')&&tag.slice(8)==='WEBP'?'image/webp':tag.startsWith('\x89PNG\r\n\x1a\n')?'image/png':tag.startsWith('\xff\xd8\xff')?'image/jpeg':'';
  if(!mime)throw Error();
  url=URL.createObjectURL(file.slice(0,file.size,mime));
  const source=new Image();source.src=url;await source.decode();
  const c=document.createElement('canvas'),ctx=c.getContext('2d');
  let value='';
  for(const max of [1900,1500,1200,940]){
   const ratio=Math.min(1,max/Math.max(source.width,source.height));
   c.width=Math.max(1,Math.round(source.width*ratio));c.height=Math.max(1,Math.round(source.height*ratio));
   ctx.fillStyle='#ffffff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(source,0,0,c.width,c.height);
   value=c.toDataURL('image/webp',.91);
   if(!validImageData(value))value=c.toDataURL('image/jpeg',.86);
   if(validImageData(value))break
  }
  if(!validImageData(value))throw Error();
  const id=Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(36)).join('-');
  change(key==='mapPicture'?{mapMode:'photo',mapPicture:value,mapPictureId:id}:{...themeValues('photo'),webPhoto:value,webPhotoId:id});
  status.textContent='Image ready. Publish a new website to share this change.'
 }catch{status.textContent='Choose a valid PNG, JPG or WebP image up to 35 MB.';toast(status.textContent)}
 finally{if(url)URL.revokeObjectURL(url);button.disabled=false}
}
if(location.hash!=='#editor')present();
