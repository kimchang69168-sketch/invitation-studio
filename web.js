
const monthsKM=['មករា','កុម្ភៈ','មីនា','មេសា','ឧសភា','មិថុនា','កក្កដា','សីហា','កញ្ញា','តុលា','វិច្ឆិកា','ធ្នូ'];
const daysKM=['ថ្ងៃអាទិត្យ','ថ្ងៃចន្ទ','ថ្ងៃអង្គារ','ថ្ងៃពុធ','ថ្ងៃព្រហស្បតិ៍','ថ្ងៃសុក្រ','ថ្ងៃសៅរ៍'];
const latinDigits=t=>t.replace(/[០-៩]/g,k=>String(k.charCodeAt(0)-0x17e0));
const kmDigits=n=>String(n).replace(/[0-9]/g,k=>String.fromCharCode(0x17e0+Number(k)));
const two=n=>String(n).padStart(2,'0');
function syncDateFields(update,field){
 if(field==='when'){
  if(!update.when)return;
  const [date,time]=update.when.split('T'),[y,m,d]=date.split('-').map(Number),[hr,min]=time.split(':').map(Number);
  update.date='ថ្ងៃទី'+kmDigits(d)+' ខែ'+monthsKM[m-1]+' ឆ្នាំ'+kmDigits(y);
  update.time='វេលាម៉ោង '+kmDigits(hr%12||12)+(min?':'+kmDigits(two(min)):'')+' '+(hr<12?'ព្រឹក':hr<16?'រសៀល':hr<19?'ល្ងាច':'យប់');
  if(update.date!==state.date){
   update.lunar=daysKM[new Date(date).getUTCDay()];
   toast('Date changed. Add the matching lunar date in Reception.')
  }
 }else{
  const date=latinDigits(update.date??state.date),time=latinDigits(update.time??state.time);
  const m=monthsKM.findIndex(n=>date.includes(n))+1;
  const day=date.match(/\d{1,2}/),year=date.match(/\d{4}/),t=time.match(/(\d{1,2})(?:[:.](\d{2}))?/);
  if(!m||!day||!year||!t){update.when='';return}
  let hours=Number(t[1]);
  if(hours<12&&/(រសៀល|ល្ងាច|យប់|pm)/i.test(time))hours+=12;
  if(hours===12&&/(ព្រឹក|am)/i.test(time))hours=0;
  const result=year[0]+'-'+two(m)+'-'+two(+day[0])+'T'+two(hours)+':'+(t[2]||'00');
  const dt=new Date(result+'Z');
  update.when=Number.isFinite(+dt)&&dt.toISOString().startsWith(result)?result:''
 }
}
function batchButton(){
 const web=$('#batchFormat').value==='html',n=guests.length;
 batchBtn.textContent='Download '+(n?n+' ':'')+(web?'website':'poster')+(n===1?'':'s')+' as ZIP';
 $('#batchHint').textContent=web?'One offline website per guest. Select Website above to preview the current name.':'One poster per guest in your chosen orientation. Each poster includes the guest name.'
}
$('#batchFormat').onchange=batchButton;batchButton();
function htmlEscape(s){return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')}
const safeMap=s=>isMapLink(s)?new URL(s).href:'';
function dayOnCard(s){const d=new Date(s.when+'Z');return daysKM[d.getUTCDay()]||s.lunar.match(/^ថ្ងៃ\S+/)?.[0]||''}
function dateOnCard(s){return [s.date.replace(/^ថ្ងៃទី/,'').replace('ខែ','').replace('ឆ្នាំ',''),s.time.replace(/\s+/g,'')].filter(Boolean).join(' ')}
function invitationContent(guest,s){
 const words=JSON.parse(JSON.stringify(siteWords)),km=words.km,en=words.en;
 const named=guest.trim(),map=safeMap(s.mapUrl);
 const dt=new Date(s.when+'Z'),valid=!!s.when&&Number.isFinite(+dt);
 const prettyDate=s.date.replace(/^ថ្ងៃទី/,'').replace('ខែ','').replace('ឆ្នាំ','');
 const placeKM=[s.at.replace(/^ស្ថិតនៅ/,''),s.venue].filter(Boolean).join(' ');
 const emptyLocation=s.location===original.location;
 const eventTime=valid?s.when+':00+07:00':'';
 Object.assign(km,{title:s.title,first:s.first,second:s.second,guest:named,honor:s.label,
  day:dayOnCard(s),date:prettyDate,coverDate:dateOnCard(s),
  text:s.kmInvite,thanks:s.kmMessage,lunar:(s.intro===original.intro?'ពិសាភោជនាហារពេលរាត្រីនៅ':s.intro)+' '+s.lunar,
  formalDate:s.prefix+s.date+' '+s.time,place:placeKM,shortPlace:s.venue,
  town:emptyLocation?km.town:s.location,province:emptyLocation?km.province:'',
  details:[s.at+s.venue.replace(/^./,v=>' '+v),s.location,s.note,s.thanks].filter(Boolean).join(' ')});
 Object.assign(en,{first:s.enGroom,second:s.enBride,guest:named,honor:'Respectfully invited',text:s.enInvite,thanks:s.enMessage,place:s.enPlace,shortPlace:s.enPlace,town:s.enCity,province:s.enProvince,details:'At The '+s.enPlace+' '+s.enCity+', '+s.enProvince+'.'});
 if(valid){
  const format=opts=>dt.toLocaleDateString('en-GB',{...opts,timeZone:'UTC'});
  en.date=format({day:'numeric',month:'long',year:'numeric'});
  en.day=format({weekday:'long'});
  en.time=dt.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'UTC',hour12:true});
  en.coverDate=en.date+' at '+en.time.replace(':00','').replace(' ','').toLowerCase()
 }else{en.day=km.day;en.time=s.time;en.date=prettyDate;en.coverDate=km.coverDate}
 en.eventDay=en.day+' '+en.date;
 en.title=s.enTitle;en.honor=s.enHonor;en.mapNote=s.enMapNote;
 km.lunar=s.kmLunarLine||km.lunar;km.formalDate=s.kmFormalLine||km.formalDate;
 en.eventDay=s.enEventDay||en.eventDay;en.time=s.enClock||en.time;
 for(const lang of ['km','en']){
  const dict=words[lang];
  dict.invite=s[lang+'LetterTitle'];
  for(const k of [...extraWords,'groomLabel','brideLabel','join','amp'])dict[k]=s[lang+k[0].toUpperCase()+k.slice(1)];
  dict.family=[0,1,2,3].map(i=>[s[lang+'Honor'+i],s[lang+'Parent'+i]]);
  delete dict.parents;
  for(const [key,word] of Object.entries({Day:'day',CoverDate:'coverDate',Details:'details',Pin:'shortPlace',PlaceLine:'place'}))if(s[lang+key])dict[word]=s[lang+key];
  if(s[lang+'Address']){dict.town=s[lang+'Address'];dict.province=''}
 }
 const look=words.look={};
 for(const k of shareFields)if(k.startsWith('web')||['mapPicture','mapMode','showParents','showCalendar'].includes(k))look[k]=s[k];
 if(look.mapMode!=='photo'||!validImageData(look.mapPicture))look.mapPicture='';
 if(look.webTheme!=='photo'||!validImageData(look.webPhoto))look.webPhoto='';

 let calendar='';
 if(valid){
  const esc=t=>t.replaceAll('\\','\\\\').replaceAll(',','\\,').replaceAll(';','\\;').replace(/\r?\n/g,'\\n');
  const stamp=t=>new Date(t).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
  const start=stamp(eventTime);
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','CALSCALE:GREGORIAN','PRODID:-//Tilong and Lyhoung//Wedding//EN','BEGIN:VEVENT','UID:'+start+'-wedding@tilong-lyhoung-2027.vercel.app','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+start,'SUMMARY:'+esc(s.calendarTitle||'Wedding of '+en.first+' & '+en.second),'LOCATION:'+esc(s.calendarPlace||[s.enPlace,s.enCity,s.enProvince,'Cambodia'].join(', ')),'DESCRIPTION:'+esc(en.eventDay+' at '+en.time+' (Cambodia)\n'+map),map?'URL:'+map:'','END:VEVENT','END:VCALENDAR'].filter(Boolean).join('\r\n')+'\r\n';
  calendar='data:text/calendar;charset=utf-8,'+encodeURIComponent(ics)
 }
 return {words,map,eventTime,calendar}
}
function renderWebsite(guest,editing,startPage="cover",language=""){
 const {words,map,eventTime,calendar}=invitationContent(guest,state);
 words.look.startPage=startPage;if(language)words.look.webStart=language;
 const edit=editing===true?'<button id="editSite" type="button" lang="en"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="m4 16 12-12q2-2 4 0t0 4L8 20l-5 1ZM14 6l4 4"/></svg>Edit</button>':'';
 const replacements={MODE:editing==='inline'?'inline':'full',PORTRAIT:assets[0],WIDE:assets[1],EDIT:edit,DATE:eventTime,MAP:htmlEscape(map),CALENDAR:calendar,WORDS:JSON.stringify(words).replaceAll('<','\\u003c')};
 return webTemplate.replace('/*EDIT_HANDLER*/',editing===true?"$('#editSite').onclick=()=>parent.postMessage({type:'open-invitation-editor',active:page(),lang:document.documentElement.lang},'*');":'').replace(/@@([A-Z]+)@@/g,(_,k)=>replacements[k])
}
const viewer=$('#webview');
let currentURL;
function guestName(){return previewName()||(state.showGuest?state.guest:'')}
function present(){
 closeMenu();
 const here=!$('#letterFields').hidden;
 const html=renderWebsite(guestName(),true,here?letterPage:'cover',here?letterLang:'');
 currentURL=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
 viewer.hidden=false;viewer.src=currentURL;
 document.querySelector('body > main').inert=true;document.querySelector('body > header').inert=true
}
function editAgain(){
 viewer.hidden=true;viewer.removeAttribute('src');
 URL.revokeObjectURL(currentURL);
 document.querySelector('body > main').inert=false;document.querySelector('body > header').inert=false;
 requestAnimationFrame(()=>{fit();refresh()})
}
window.addEventListener('message',e=>{if(e.source===viewer.contentWindow&&e.data?.type==='open-invitation-editor'){editAgain();if(e.data.active!=='cover'||!$('#letterFields').hidden)openLetter(e.data.active,e.data.lang)}});
$('#showWeb').onclick=present;
$('#webExport').onclick=()=>{
 closeMenu();const filename=fileName().replace(/-(Portrait|Landscape)$/,'');
 download(new Blob([renderWebsite(guestName(),false)],{type:'text/html;charset=utf-8'}),filename+'-Website.html')
};

