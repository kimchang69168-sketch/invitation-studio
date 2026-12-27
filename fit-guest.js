;(function(){
 const line=document.querySelector('.guest-line'),name=line.querySelector('b'),label=document.querySelector('.salute span');
 function fit(){
  const width=line.clientWidth;
  if(!width)return;
  const size=Math.min(1,(width-6)/Math.max(1,name.offsetWidth));
  name.style.setProperty('--fit',String(Math.max(.001,size)));
  if(label.offsetWidth)label.style.setProperty('--fit',String(Math.min(1,(line.parentElement.clientWidth-24)/label.offsetWidth)))
 }
 if(window.ResizeObserver){
  const observer=new ResizeObserver(fit);
  [line,name,label].forEach(el=>observer.observe(el))
 }
 window.addEventListener('resize',fit);
 window.addEventListener('pageshow',fit);
 window.addEventListener('hashchange',fit);
 document.querySelectorAll('.languages button').forEach(el=>el.addEventListener('click',fit));
 if(document.fonts)document.fonts.ready.then(fit);
 fit()
})();
