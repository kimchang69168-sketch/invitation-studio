const fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8');
const page=read('original/index.html');
const dict=JSON.parse(page.match(/<script id="content".*?>(.*)<\/script>/)[1]);
const css=read('original/style.css').replace(/\/(grace|serif|khmer|moul)\.woff2/g,(_,f)=>'data:font/woff2;base64,'+fs.readFileSync('original/'+f+'.woff2').toString('base64')).replaceAll('/portrait.webp','@@PORTRAIT@@').replaceAll('/art.webp','@@WIDE@@');
const sheetCSS=':root{--sheet-wide:url("@@WIDE@@");--sheet-tall:url("@@PORTRAIT@@")}\n'+css.replace(/url\(['"]?@@WIDE@@['"]?\)/g,'var(--sheet-wide)').replace(/url\(['"]?@@PORTRAIT@@['"]?\)/g,'var(--sheet-tall)');
const body=page.slice(page.indexOf('<div class="sheet">'),page.indexOf('<script id="content"'))
 .replace('<span>&amp;</span>','<span data-word="amp">&amp;</span>')
 .replace('<small class="khmer-only">កូនប្រុសនាម</small>','<small data-word="groomLabel"></small>')
 .replace('<small class="khmer-only">កូនស្រីនាម</small>','<small data-word="brideLabel"></small>')
 .replace('<span class="english-only">&amp;</span><small class="khmer-only">ជាគូនឹង</small>','<span data-word="join"></span>')
 .replace('<a href="#map">(Please see map)</a>','<a href="#map" data-word="mapNote"></a>')
 .replace('<div class="route"','<img id="mapPicture" alt="" hidden><div class="route"')
 .replace('<header>','<header>@@EDIT@@')
 .replace('<time class="date"','<div class="salute" hidden><span data-word="honor"></span><div class="guest-line"><b data-word="guest"></b></div></div><time class="date"')
 .replaceAll('2027-01-17T17:00:00+07:00','@@DATE@@')
 .replace('<p>ស្ថិតនៅ<span data-word="place"></span> <span data-word="town"></span> <span data-word="province"></span> (សូមពិនិត្យមើលប្លង់) សូមអរគុណ!</p>','<p data-word="details"></p>')
 .replace(' Sunday 17 January 2027 ',' <b data-word="eventDay"></b> ')
 .replace('5:00 PM</span>','<b data-word="time"></b></span>')
 .replace('At The Lymean Restaurant Serei Saophoan Municipality<br>Banteay MeanChey Province.','<span data-word="details"></span>')
 .replace('href="/wedding.ics"','href="@@CALENDAR@@"')
 .replace('https://maps.app.goo.gl/asYBy8kW9y6xLMqG8','@@MAP@@');
const logic=read("decorate.js")+"\n"+read("guest-page.js")+"\n"+read("fit-guest.js");
const template='<!DOCTYPE html><html lang="km"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="robots" content="noindex,nofollow,noarchive"><meta name="theme-color" content="#fff5dd"><meta name="referrer" content="no-referrer"><title>Wedding invitation</title><link rel="icon" href="data:image/svg+xml;base64,'+fs.readFileSync("original/ring.svg").toString("base64")+'"><style>\n'+css+'\n'+read('guest-site.css')+'\n'+read('theme.css')+'</style></head><body>'+body+'<script id="content" type="application/json">@@WORDS@@</script><script>'+logic+'</script></body></html>';
const safe=obj=>JSON.stringify(obj).replaceAll('<','\\u003c');
const standalone=template.replace(css,()=>sheetCSS).replace('</head>',()=>'<\u0021--'+['moul','grace','serif','khmer'].map(f=>read('original/license-'+f+'.txt').replaceAll('--','- -')).join('\n')+'--></head>');
module.exports='const siteWords='+safe(dict)+',webTemplate='+safe(standalone)+';';
