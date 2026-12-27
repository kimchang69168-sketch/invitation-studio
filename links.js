function encodeGuestPart(value){
 const bytes=new TextEncoder().encode(value);
 let binary='';
 for(const b of bytes)binary+=String.fromCharCode(b);
 return btoa(binary).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
function linkSettings(){
 const published=currentWebsite();
 if(published)return published;
 const changes={};
 for(const field of shareFields){
  const v=state[field];
  if(typeof v!=='string'||v===original[field])continue;
  if(pictureFields.includes(field)){
   if((field==='mapPicture'&&state.mapMode==='photo')||(field==='webPhoto'&&state.webTheme==='photo'))throw Error('Publish as New Website first to include your uploaded pictures. Then copy the guest links.');
   continue
  }
  if(v.length>4500)throw Error('Shorten the wedding text before sharing.');
  if(field==='mapUrl'&&v&&!isMapLink(v))throw Error('Use a secure Google Maps link for the venue, or clear the map field.');
  changes[field]=v
 }
 return Object.keys(changes).length?'.'+encodeGuestPart(JSON.stringify(changes)):''
}
function invitationURL(name,row,extra){
 if(!name||name.length>600)throw Error('Check the guest name'+(row?' in entry '+row:'')+'. Use up to 600 characters.');
 const live=extra.startsWith('https://');
 const url=(live?extra:publishOrigin)+'/g/'+row.toString(36)+'-'+encodeGuestPart(name)+'x'+(!live&&extra?'/'+extra.slice(1)+'x':'');
 if(url.length>8000)throw Error('Choose Publish as New Website to make a shorter link for these details.');
 return url
}
function linkWarning(id,msg){
 const el=$(id);el.textContent=msg;el.hidden=!msg
}
function updateLinks(){
 function showLink(name,row,panel,field,open,copy,alert){
  let value='',error='';
  $(panel).hidden=!name;
  if(name)try{value=invitationURL(name,row,linkSettings())}catch(e){error=e.message}
  $(field).value=value;$(copy).disabled=!value;$(open).hidden=!value;
  if(value)$(open).href=value;else $(open).removeAttribute('href');
  linkWarning(alert,error)
 }
 showLink(state.showGuest&&state.guest.trim(),0,'#singleLinks','#singleUrl','#singleOpen','#singleCopy','#singleWarn');
 showLink(guests[who.selectedIndex],who.selectedIndex+1,'#sharePanel','#guestUrl','#openLink','#copyGuest','#shareError')
}
function bindCopy(button,field){
 const el=$(field);
 el.onclick=()=>el.select();
 $(button).onclick=async()=>{
  if(!el.value)return;
  try{await navigator.clipboard.writeText(el.value)}
  catch{
   el.focus();el.select();
   try{if(!document.execCommand('copy'))throw Error()}
   catch{toast('Link selected. Use Copy or press Ctrl+C.');return}
  }
  toast('Invitation link copied')
 }
}
bindCopy('#copyGuest','#guestUrl');bindCopy('#singleCopy','#singleUrl');
$('#getCsv').onclick=()=>{
 if(!guests.length)return;
 try{
  const extra=linkSettings();
  const quote=s=>'"'+s.replaceAll('"','""')+'"';
  const rows=guests.map((name,i)=>{
   const display=/^[\s\uFEFF]*[=+@-]/.test(name)?"'"+name:name;
   return [i+1,quote(display),quote(invitationURL(name,i+1,extra))].join(',')
  });
  download(new Blob(['\uFEFFNo.,Guest name,Invitation link\r\n',rows.join('\r\n'),'\r\n'],{type:'text/csv;charset=utf-8'}),'Wedding guest links.csv');
  linkWarning('#shareError','');toast('Downloaded links for '+rows.length+' guests')
 }catch(e){linkWarning('#shareError',e.message)}
};
updateLinks();
