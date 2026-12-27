'use strict';
let copy=JSON.parse(document.getElementById("content").textContent);
const $=q=>document.querySelector(q),$$=q=>Array.from(document.querySelectorAll(q));
const previewMode='@@MODE@@';
let viewing=copy.look.startPage||'cover';
function page(){
 return previewMode==='inline'?viewing:location.hash?(['#invitation','#map'].includes(location.hash)?location.hash.slice(1):'cover'):viewing
}
function refresh(announce){
 const lang=document.documentElement.lang,dict=copy[lang],active=page();
 document.body.dataset.view=active;
 document.body.classList.toggle('personal',!!dict.guest);
 $('.salute').hidden=!dict.guest;
 $$('[data-word]').forEach(e=>{e.textContent=dict[e.dataset.word]||''});
 applyLook(dict,copy.look);
 $$('.languages button').forEach(e=>e.setAttribute('aria-pressed', String(e.id===lang)));
 $('#back').hidden=active==='cover';
 $('#back').href=active==='map'?'#invitation':'#cover';
 $('#back span').textContent=active==='map'?dict.back:dict.home;
 $('#calendar').hidden=!$('#calendar').getAttribute('href')||copy.look.showCalendar==='no';
 $('#map a').hidden=!$('#map a').getAttribute('href');
 document.title=dict.first+' & '+dict.second+' · '+dict.date;
 $$('.panel').forEach(e=>e.hidden=e.id!==active);
 if(announce){window.scrollTo(0,0);$('#'+active).focus({preventScroll:true})}
 if(previewMode==='inline'&&announce)parent.postMessage({type:'letter-page',active,lang},'*')
}
document.documentElement.lang=copy.look.webStart==='en'?'en':'km';
$$('.languages button').forEach(b=>b.addEventListener('click',()=>{
 document.documentElement.lang=b.id;refresh(false);
 if(previewMode==='inline')parent.postMessage({type:'letter-page',active:page(),lang:b.id},'*')
}));
if(previewMode==='inline'){
 $$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();viewing=a.hash.slice(1);refresh(true)}));
 window.addEventListener('message',e=>{
  if(e.source!==parent||e.data?.type!=='update-letter')return;
  const d=e.data,move=viewing!==d.page;
  copy=d.words;viewing=d.page;document.documentElement.lang=d.lang;
  $('#calendar').setAttribute('href',d.calendar);
  $('#map a').setAttribute('href',d.map);
  $$('time').forEach(t=>t.dateTime=d.eventTime);
  refresh(false);if(move)window.scrollTo(0,0)
 });
 parent.postMessage({type:'letter-ready'},'*')
}
/*EDIT_HANDLER*/
window.addEventListener('hashchange',()=>refresh(true));
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&page()!=='cover')$('#back').click()
});
refresh(false);
