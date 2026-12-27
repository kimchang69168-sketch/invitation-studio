const fs=require('node:fs'),crypto=require('node:crypto');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
const out=(name,value)=>fs.writeFileSync('publisher/'+name,value);
fs.mkdirSync('publisher/api',{recursive:true});
if(!fs.existsSync('publisher-local.key'))fs.writeFileSync('publisher-local.key',crypto.randomBytes(32).toString('base64url'),{flag:'wx'});
const hash=crypto.createHash('sha256').update(read('publisher-local.key')).digest('hex');
const base=read('site/index.html');
const template=base.replace('let guest=\'\',settings={...original};','let guest=pinnedGuest,settings={...original,...record};')
 .replace('function show(){','const record=@@RECORD@@;\nconst pinnedGuest=document.querySelector(".salute b").textContent;\nfunction show(){')
 .replace("const code=hash.get('g')||'';", "const code=pinnedGuest?'':hash.get('g')||'';")
 .replace('const [,encoded,extra]=code.split(\'.\');',"const [,encoded]=code.split('.');")
 .replace(/   const changes=extra\?[\s\S]*?   guest=name;/,'   guest=name;')
 .replace('catch{settings={...original}}','catch{guest=pinnedGuest}')
 .replace('<body>','<body@@BODY@@>')
 .replace('class="salute" hidden','class="salute"@@HIDDEN@@')
 .replace('<b data-word="guest">','<b style="--fit:@@SCALE@@" data-word="guest">')
 .replace(/(data-word="(guest|honor|title|first|second|day|coverDate)">)[^<]*/g,'$1@@$2@@')
 .replaceAll('"portrait.webp"','"/portrait.webp"').replaceAll('"art.webp"','"/art.webp"')
 .replace(/<meta property="og:title"[\s\S]*?<\/title>/,'<meta property="og:title" content="@@TITLE@@"><meta property="og:description" content="@@DESCRIPTION@@"><meta property="og:image" content="https://tilong-lyhoung-invites.vercel.app/portrait.webp"><meta property="og:type" content="website"><title>@@TITLE@@</title>');
if(!template.includes('@@RECORD@@')||!template.includes('...record')||!template.includes('@@TITLE@@')||template.includes('const changes=extra')||!template.includes('/portrait.webp'))throw Error('Template mismatch');
const defaults=JSON.parse(base.match(/,original=(\{[^\n]+\});\n/)[1]);
if(!template.includes('@@guest@@')||!template.includes('guest=pinnedGuest')||!defaults.label)throw Error('Missing cover');
const logic=read('share-fields.js')+'\nconst defaults='+JSON.stringify(defaults)+',template='+JSON.stringify(template)+',publisher="'+hash+'";\n';
out('api/invitation.js',read('publish-api.js').replace('/*APP*/',()=>logic));
out('package.json',JSON.stringify({name:'invitation-publisher',private:true,type:'module',dependencies:{'@vercel/blob':'^2.3.0'}}));
const config=JSON.parse(read('site/vercel.json'));config.rewrites=[
 {source:'/i/:id/g/:person',destination:'/api/invitation?id=:id&person=:person'},
 {source:'/i/:id',destination:'/api/invitation?id=:id'},
 {source:'/g/:person/:details',destination:'/api/invitation?id=base&person=:person&details=:details'},
 {source:'/g/:person',destination:'/api/invitation?id=base&person=:person'}
];
out('vercel.json',JSON.stringify(config));
for(const name of ['portrait.webp','art.webp'])fs.copyFileSync('site/'+name,'publisher/'+name);
out('index.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Wedding invitations</title><style>body{background:#fff7ed url(/art.webp) center/100% 100% no-repeat;color:#773c17;display:grid;place-items:center;margin:0;min-height:100svh;text-align:center;font:20px Georgia}main{width:65%;max-width:430px}@media(max-aspect-ratio:1/1){body{background-image:url(/portrait.webp)}}</style><main>✧<h1>Wedding invitations</h1><p>Open the full link from your invitation to see the wedding details.</p></main></html>');
console.log('Public files built');
