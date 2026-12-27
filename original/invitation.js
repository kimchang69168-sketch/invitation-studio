'use strict';
const copy=JSON.parse(document.getElementById("content").textContent);
const $=q=>document.querySelector(q);
const $$=q=>document.querySelectorAll(q);
function page(){
 return ['#invitation','#map'].includes(location.hash) ? location.hash.slice(1) : 'cover';
}
function refresh(announce){
 const lang=document.documentElement.lang, dict=copy[lang], active=page();
 document.body.dataset.view=active;
 $$('[data-word]').forEach(e=>{e.textContent=dict[e.dataset.word]||''});
 $$('[data-parent]').forEach(e=>{e.innerHTML=dict.parents[+e.dataset.parent]});
 $$('.languages button').forEach(e=>e.setAttribute('aria-pressed', String(e.id===lang)));
 $('#back').hidden=active==='cover';
 $('#back').href=active==='map'?'#invitation':'#cover';
 $('#back span').textContent=active==='map'?dict.back:dict.home;
 $('.route').setAttribute('aria-label',dict.location+' — '+dict.place);
 $('title').textContent=dict.first+' & '+dict.second+' · '+dict.date;
 $$('.panel').forEach(e=>e.hidden=e.id!==active);
 if(announce){
  window.scrollTo(0,0);
  $('#'+active).focus({preventScroll:true});
 }
}
$$('.languages button').forEach(b=>b.addEventListener('click',()=>{
 let url=new URL(location.href);
 url.searchParams.set('lang',b.id);
 history.replaceState(null,'',url);
 document.documentElement.lang=b.id;
 refresh(false);
}));
window.addEventListener('hashchange',()=>refresh(true));
window.addEventListener('keydown',e=>{
 if(e.key==='Escape' && page()!=='cover')location.hash=page()==='map'?'invitation':'cover';
});
refresh(false);