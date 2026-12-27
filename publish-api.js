import { get,put } from '@vercel/blob';
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
/*APP*/
const escapeHTML=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pathname=id=>'versions/'+id+'.json';
function decodePath(value){
 if(typeof value!=='string'||value.length>8000||!/^[-_a-zA-Z0-9]+x$/.test(value))throw Error();
 const raw=value.slice(0,-1),bytes=Buffer.from(raw,'base64url');
 if(bytes.toString('base64url')!==raw)throw Error();
 return new TextDecoder('utf-8',{fatal:true}).decode(bytes)
}
function pageFor(data,guest){
 const date=new Date(data.when+'Z');
 // Leave space during font loading and in clients with scripts disabled.
 let width=0;
 for(const c of guest)width+=/\s/u.test(c)?.26:/\p{Mark}/u.test(c)?.2:/[a-z0-9]/.test(c)?.56:/[A-Z]/.test(c)?.8:/[ក-ឳ]/.test(c)?.82:1;
 const fields={
  TITLE:data.first+' & '+data.second,DESCRIPTION:[data.title,data.date,data.time].join(' · '),
  title:data.title,first:data.first,second:data.second,honor:data.label,guest,
  day:data.kmDay||['ថ្ងៃអាទិត្យ','ថ្ងៃចន្ទ','ថ្ងៃអង្គារ','ថ្ងៃពុធ','ថ្ងៃព្រហស្បតិ៍','ថ្ងៃសុក្រ','ថ្ងៃសៅរ៍'][date.getUTCDay()]||'',
  coverDate:data.kmCoverDate||data.date.replace(/^ថ្ងៃទី/,'').replace('ខែ','').replace('ឆ្នាំ','')+' '+data.time.replace(/\s+/g,'')
 };
 return template.replace(/@@(\w+)@@/g,(_,k)=>{
  if(k==='RECORD')return JSON.stringify(data).replaceAll('<','\\u003c');
  if(k==='BODY')return guest?' class="personal"':'';
  if(k==='HIDDEN')return guest?'':' hidden';
  if(k==='SCALE')return String(Math.min(1,12.1/Math.max(1,width)));
  return escapeHTML(fields[k]||'')
 })
}
function validate(data){
 if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).length!==shareFields.length)return false;
 for(const k of shareFields){
  if(typeof data[k]!=='string')return false;
  if(pictureFields.includes(k)){if(data[k]&&!validImageData(data[k]))return false}
  else if(data[k].length>4500)return false
 }
 if((data.webTheme==='photo'&&!data.webPhoto)||(data.mapMode==='photo'&&!data.mapPicture))return false;
 return (!data.mapUrl||isMapLink(data.mapUrl))&&(!data.when||/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(data.when));
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Access-Control-Allow-Origin','*');
 res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
 res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');
 res.setHeader('Access-Control-Max-Age','600');
 if(req.method==='OPTIONS')return res.status(204).end();
 try{
  if(req.method==='POST'){
   const token=req.headers.authorization||'';
   if(!token.startsWith('Bearer ')||!timingSafeEqual(createHash('sha256').update(token.slice(7)).digest(),Buffer.from(publisher,'hex')))return res.status(401).json({error:'private_editor_required'});
   const payload={...defaults,...req.body};
   if(!/^application\/json\b/i.test(req.headers['content-type']||'')||!baseFields.every(k=>typeof req.body?.[k]==='string')||!validate(payload))return res.status(400).json({error:'check_fields'});
   const data=JSON.stringify(payload);
   if(Buffer.byteLength(data)>2500000)return res.status(413).json({error:'too_long'});
   const id=randomBytes(15).toString('base64url');
   await put(pathname(id),data,{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'});
   return res.status(201).json({id});
  }
  if(!['GET','HEAD'].includes(req.method))return res.status(405).end();
  const {id,person,details}=req.query;
  let data={...defaults},guest='';
  try{
   if(person!==undefined){
    if(typeof person!=='string'||!/^[a-z0-9]+-/.test(person))throw Error();
    guest=decodePath(person.slice(person.indexOf('-')+1)).trim();
    if(!guest||guest.length>600)throw Error()
   }
   if(details!==undefined){
    if(!guest||id!=='base')throw Error();
    const edits=JSON.parse(decodePath(details));
    for(const key of shareFields)if(!pictureFields.includes(key)&&typeof edits[key]==='string')data[key]=edits[key];
    if(!validate(data))throw Error()
   }
  }catch{return res.status(400).send('This invitation link is incomplete. Please open the full link.')}
  if(id!=='base'){
   if(typeof id!=='string'||!/^[A-Za-z0-9_-]{20}$/.test(id))return res.status(404).send('This invitation link is incomplete.');
   const file=await get(pathname(id),{access:'private'});
   if(file?.statusCode!==200)return res.status(404).send('Invitation not found. Please check your link.');
   data={...defaults,...await new Response(file.stream).json()}
  }
  const html=pageFor(data,guest);
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.setHeader('Cache-Control',guest?'private, no-store':'public, max-age=300, s-maxage=86400');
  return res.status(200).end(html);
 }catch(e){console.error('Invitation storage error',e?.name,e?.statusCode);return res.status(503).send('Invitation storage is temporarily unavailable. Please try again.')}
}
