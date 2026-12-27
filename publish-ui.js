const publishOrigin='https://tilong-lyhoung-invites.vercel.app',publishDialog=$('#publishDialog'),publishedKey=key+':websites';
const websiteURL=id=>publishOrigin+'/i/'+id;
const isWebsiteId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{20}$/.test(id);
let publications=[],publishing=false;
try{publications=JSON.parse(localStorage.getItem(publishedKey)||'[]').filter(r=>isWebsiteId(r.id)&&typeof r.data==='string')}catch{publications=[]}
function websiteData(compact=false,source=state){
 const data=Object.fromEntries(shareFields.map(k=>[k,source[k]]));
 if(data.mapMode!=='photo')data.mapPicture='';
 if(data.webTheme!=='photo')data.webPhoto='';
 if(compact)for(const k of pictureFields)if(data[k])data[k]='local:'+source[k+'Id'];
 return JSON.stringify(data)
}
for(const item of publications){
 try{
  const past=JSON.parse(item.data);
  if(!('webTheme' in past))item.data=websiteData(true,{...original,...past})
 }catch{}
}
function currentWebsite(){
 if(!publications.length)return '';
 const data=websiteData(true);
 const previous=publications.find(r=>r.data===data);
 return previous?websiteURL(previous.id):''
}
async function copyPublication(button,url){
 try{await navigator.clipboard.writeText(url)}
 catch{
  const field=document.createElement('textarea');field.value=url;publishDialog.append(field);field.select();
  let ok=false;try{ok=document.execCommand('copy')}catch{}
  if(!ok){field.onblur=()=>field.remove();return}
  field.remove()
 }
 const text=button.textContent;button.textContent='Copied ✓';setTimeout(()=>button.textContent=text,1600)
}
function recentWebsites(){
 $('#pubList').replaceChildren();$('#pubHistory').hidden=!publications.length;
 for(const item of publications){
  const row=document.createElement('div'),left=document.createElement('div'),a=document.createElement('a'),when=document.createElement('small'),copy=document.createElement('button');
  row.className='row';a.href=websiteURL(item.id);a.rel='noopener noreferrer';a.target='_blank';a.textContent=item.label;
  when.textContent=new Date(item.created).toLocaleString()+' · '+item.id.slice(0,6);
  copy.className='outline';copy.textContent='Copy link';copy.onclick=()=>copyPublication(copy,a.href);
  left.append(a,when);row.append(left,copy);$('#pubList').append(row)
 }
}
function displayPublication(url){
 $('#pubResult').hidden=!url;$('#pubURL').value=url;$('#pubOpen').href=url;
 const name=guestName().trim();
 $('#pubNamed').hidden=!name||name.length>600;
 const personal=url&&name&&name.length<=600?invitationURL(name,previewName()?Math.max(1,who.selectedIndex+1):0,url):'';
 $('#pubPerson').href=personal;
 $('#pubPerson').textContent='Open for '+name+' ↗';
 $('#pubURL').value=personal||url;
 $('#pubCopy').textContent=personal?'Copy guest link':'Copy link';
 $('#pubCopy').onclick=()=>copyPublication($('#pubCopy'),personal||url);
 $('#pubOpen').href=personal||url;
 $('#pubPlain').onclick=()=>copyPublication($('#pubPlain'),url)
}
$('#pubURL').onclick=e=>e.target.select();
$('#publish').onclick=()=>{
 closeMenu();persist();
 $('#pubPair').textContent=state.first+' & '+state.second;
 $('#pubWhen').textContent=[state.date,state.time,state.venue].filter(Boolean).join(' · ');
 $('#pubError').hidden=true;
 const current=currentWebsite();
 displayPublication(current);recentWebsites();
 $('#pubConfirm').textContent=current?'Publish another copy':'Publish new website';
 publishDialog.showModal()
};
$('#pubClose').onclick=()=>publishDialog.close();
publishDialog.oncancel=e=>{if(publishing)e.preventDefault()};
$('#pubGuests').onclick=()=>{publishDialog.close();tab('list');(guests.length?$('#sharePanel'):$('#dropzone')).scrollIntoView({block:'center'})};
$('#pubConfirm').onclick=async()=>{
 if(publishing)return;
 const btn=$('#pubConfirm'),err=$('#pubError');
 err.hidden=true;
 const data=websiteData(),reference=websiteData(true);
 publishing=true;btn.disabled=true;$('#pubClose').disabled=true;btn.textContent='Publishing…';
 try{
  if(state.mapUrl&&!isMapLink(state.mapUrl))throw Error('Use a secure Google Maps link for the venue or clear the map field.');
  const response=await fetch(publishOrigin+'/api/invitation',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer @@CAPABILITY@@'},body:data,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)});
  if(response.status===401)throw Error('Open your original private editor to publish.');
  if([400,413].includes(response.status))throw Error('Check the wedding date, map and text length before publishing.');
  if(!response.ok)throw Error('Publishing is temporarily unavailable. Try again in a moment.');
  const {id}=await response.json();
  if(!isWebsiteId(id))throw Error('The website address could not be confirmed.');
  publications.unshift({id,data:reference,created:Date.now(),label:state.first+' & '+state.second});
  publications=publications.slice(0,50);
  try{localStorage.setItem(publishedKey,JSON.stringify(publications))}
  catch{err.hidden=false;err.textContent='Your site is live. Copy the link now because browser storage is full or disabled.'}
  updateLinks();displayPublication(websiteURL(id));recentWebsites();
  $('#pubHistory').open=false;
  $('#pubResult').scrollIntoView({block:'nearest'})
 }catch(e){
  err.hidden=false;err.textContent=e instanceof TypeError||e.name==='TimeoutError'?'Could not reach the publisher. Check your internet connection, then try again.':e.message
 }finally{publishing=false;btn.disabled=false;$('#pubClose').disabled=false;btn.textContent=currentWebsite()?'Publish another copy':'Publish new website'}
};
