function applyLook(dict,look){
 const root=document.documentElement,css=root.style;
 const color=(key,fallback)=>/^#[0-9a-f]{6}$/i.test(look[key])?look[key]:fallback;
 const shades={webNames:['--brown','#6d341b'],webInk:['--ink','#4d2c1c'],webGold:['--gold','#ac641d'],webButton:['--button','#87441f'],webPaper:['--paper','#fff6e4'],webButtonText:['--button-ink','#fffaf1']};
 for(const [key,[variable,base]] of Object.entries(shades))css.setProperty(variable,color(key,base));
 const allowed=(key,opts)=>opts.includes(look[key])?look[key]:opts[0];
 root.dataset.theme=allowed('webTheme',['classic','rose','jade','lilac','linen','photo']);
 root.dataset.type=allowed('webType',['original','book','formal','script']);
 root.dataset.shape=allowed('webShape',['round','soft','square']);
 root.dataset.guest=allowed('webGuests',['box','simple']);
 root.dataset.guestfont=allowed('webGuestFont',['original','display','serif','script']);
 css.setProperty('--letter-scale',String(Math.min(130,Math.max(75,Number(look.webSize)||100))/100));
 css.setProperty('--wash',String(Math.min(100,Math.max(0,Number(look.webWash)||0))/100));
 if(root.dataset.theme==='photo'&&look.webPhoto)css.setProperty('--picture','url("'+look.webPhoto+'")');
 else css.removeProperty('--picture');
 $('meta[name=theme-color]').content=color('webPaper','#fff6e4');
 $('#km').textContent=look.webKM||'ខ្មែរ';$('#en').textContent=look.webEN||'English';
 const parents=$('.parents');parents.hidden=look.showParents==='no';
 $$('[data-parent]').forEach(el=>{
  const pair=dict.family[Number(el.dataset.parent)];
  const b=document.createElement('b');b.textContent=pair[1];
  el.replaceChildren(document.createTextNode(pair[0]+(pair[0]&&pair[1]?' ':'')),b);
  el.hidden=!pair[0]&&!pair[1]
 });
 $('.amp .swash').style.display=look.webOrnament==='no'?'none':'';
 $('.thanks svg').style.display=look.webRings==='no'?'none':'';
 const picture=$('#mapPicture'),photo=look.mapMode==='photo'&&!!look.mapPicture;
 $('.route').hidden=photo||look.mapMode==='none';
 picture.hidden=!photo;
 if(photo){
  if(picture.getAttribute('src')!==look.mapPicture)picture.src=look.mapPicture;
  picture.alt=[dict.location,dict.place,dict.town].filter(Boolean).join(' · ')
 }else picture.removeAttribute('src');
 $('.route').setAttribute('aria-label',dict.location+' — '+dict.place);
 $('#calendar').download='Wedding.ics';
 $('#cover .gem').hidden=!(dict.day&&dict.coverDate);
 $('#map .address .english-only').hidden=!(dict.town&&dict.province);
 $('.parents').hidden=look.showParents==='no'||!dict.family.flat().some(Boolean);
 $('.parents').querySelectorAll('div').forEach(group=>group.hidden=!group.querySelector('p:not([hidden])'));
 $('#invitation .pair').classList.toggle('long-pair',dict.first.length+dict.second.length>38);
 $('#cover .amp').hidden=!dict.amp&&look.webOrnament==='no';
}
