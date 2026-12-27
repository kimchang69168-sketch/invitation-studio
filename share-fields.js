const baseFields=['title','first','second','label','date','time','when','intro','lunar','at','venue','location','prefix','note','thanks','enGroom','enBride','enPlace','enCity','enProvince','kmMessage','enMessage','kmInvite','enInvite','mapUrl'];
const extraWords=['open','home','back','calendar','map','openMap','north','round','road','location'];
const siteThemes={
 classic:['#6d341b','#4d2c1c','#ac641d','#87441f','#fff6e4','#fffaf1'],
 rose:['#7b3047','#4b2731','#b76579','#853b50','#fff1f3','#fff9f9'],
 jade:['#164a40','#233e35','#9d702b','#235349','#f6f8ef','#fafff9'],
 lilac:['#553563','#392e44','#926f9a','#60406b','#faf2ff','#ffffff'],
 linen:['#423d30','#433a2e','#aa8846','#574d36','#fffaf0','#fffbf2'],
 photo:['#49321f','#392e24','#a56b30','#67442c','#fffbf2','#ffffff']
};
const paletteFields=['webNames','webInk','webGold','webButton','webPaper','webButtonText'];
function themeValues(name){
 return {webTheme:name,...Object.fromEntries(paletteFields.map((k,i)=>[k,siteThemes[name][i]]))}
}
function letterDefaults(source={}){
 const v={...themeValues('classic'),mapPicture:'',mapMode:'drawing',webPhoto:'',webWash:'74',webType:'original',webSize:'100',webShape:'round',webGuestFont:'original',webGuests:'box',webStart:'km',webKM:'ខ្មែរ',webEN:'English',
  enTitle:source.en?.title||'',enHonor:'Respectfully invited',kmGroomLabel:'កូនប្រុសនាម',kmBrideLabel:'កូនស្រីនាម',kmJoin:'ជាគូនឹង',enJoin:'&',enGroomLabel:'',enBrideLabel:'',enMapNote:'(Please see map)',kmLunarLine:'',kmFormalLine:'',enEventDay:'',enClock:'',showParents:'yes',showCalendar:'yes',webOrnament:'yes',webRings:'yes',calendarTitle:'',calendarPlace:''};
 for(const lang of ['km','en']){
  const src=source[lang];
  v[lang+'LetterTitle']=src?.invite||'';
  for(const k of extraWords)v[lang+k[0].toUpperCase()+k.slice(1)]=src?.[k]||'';
  for(let i=0;i<4;i++){
   const [honor,full]=(src?.parents?.[i]||'').split('<b>');
   v[lang+'Honor'+i]=honor.trim();v[lang+'Parent'+i]=(full||'').replace('</b>','')
  }
  for(const k of ['Day','CoverDate','Details','Pin','Address','PlaceLine'])v[lang+k]='';
  v[lang+'Amp']='&'
 }
 return v
}
const shareFields=baseFields.concat(Object.keys(letterDefaults()));
const pictureFields=['mapPicture','webPhoto'];
function validImageData(v){return typeof v==='string'&&v.length<=1080000&&/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(v)}
function isMapLink(v){
 try{
  const u=new URL(v);
  return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&
   (['maps.app.goo.gl','maps.google.com','maps.google.com.kh'].includes(u.hostname)||
    (['google.com','www.google.com','google.com.kh','www.google.com.kh','goo.gl'].includes(u.hostname)&&/^\/maps(\/|$)/.test(u.pathname)))
 }catch{return false}
}
