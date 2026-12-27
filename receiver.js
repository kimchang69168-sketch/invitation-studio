const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s));
function decode(s){
 const bytes=Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
 return new TextDecoder('utf-8',{fatal:true}).decode(bytes)
}
function show(){
 const hash=new URLSearchParams(location.hash.slice(1));
 const code=hash.get('g')||'';
 let guest='',settings={...original};
 if(/^[0-9a-z]+\.[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)?$/.test(code)&&code.length<=14000){
  try{
   const [,encoded,extra]=code.split('.');
   const name=decode(encoded);
   if(name.length>600)throw Error();
   const changes=extra?JSON.parse(decode(extra)):{};
   for(const key of shareFields){
    const value=changes[key];
    if(typeof value!=='string'||value.length>4500)continue;
    if(key==='mapUrl'&&value&&!isMapLink(value))continue;
    if(key==='when'&&value&&!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value))continue;
    settings[key]=value
   }
   guest=name;
  }catch{settings={...original}}
 }
 const {words,map,eventTime,calendar}=invitationContent(guest,settings);
 if(!locale&&!document.body.dataset.view&&settings.webStart==='en')document.documentElement.lang='en';
 const lang=document.documentElement.lang,dict=words[lang];
 const page=['invitation','map'].includes(hash.get('p'))?hash.get('p'):'cover';
 const href=target=>'#'+(code?'g='+encodeURIComponent(code)+'&':'')+'p='+target;
 document.body.dataset.view=page;
 document.body.classList.toggle('personal',!!guest);
 $('.salute').hidden=!guest;
 $$('[data-word]').forEach(e=>{e.textContent=dict[e.dataset.word]||''});
 applyLook(dict,words.look);
 $$('.languages button').forEach(b=>b.setAttribute('aria-pressed',String(b.id===lang)));
 $('#back').hidden=page==='cover';
 $('#back').href=href(page==='map'?'invitation':'cover');
 $('#back span').textContent=page==='map'?dict.back:dict.home;
 $('#cover a').href=href('invitation');
 $$('#invitation a:not(#calendar)').forEach(a=>a.href=href('map'));
 $('#calendar').hidden=!calendar||settings.showCalendar==='no';$('#calendar').href=calendar;
 $('#map a').hidden=!map;$('#map a').href=map;
 $$('time').forEach(t=>t.dateTime=eventTime);
 $('.route').setAttribute('aria-label',dict.location+' — '+dict.place);
 document.title=dict.first+' & '+dict.second+' · '+dict.date;
 $$('.panel').forEach(el=>el.hidden=el.id!==page)
}
$$('.languages button').forEach(b=>b.addEventListener('click',()=>{document.documentElement.lang=b.id;show()}));
window.addEventListener('hashchange',()=>{show();window.scrollTo(0,0);$('.panel:not([hidden])').focus({preventScroll:true})});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#back').hidden)$('#back').click()});
const locale=new URLSearchParams(location.search).get('lang');
if(locale==='en'||locale==='km')document.documentElement.lang=locale;else document.documentElement.lang=(typeof record!=='undefined'&&record.webStart==='en')?'en':'km';
show();
