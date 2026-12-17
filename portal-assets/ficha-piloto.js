// Reuse the original direct WhatsApp button in the public bar when available.
// In protected previews the original is deliberately disabled; use the form demo.
const pilotDock=document.querySelector('.yi-contact-dock');
if(pilotDock){
  let publicPage=false;
  try { publicPage=JSON.parse(document.querySelector('#portal-data')?.textContent||'{}').preview===false; } catch {}
  if(publicPage){
    const mountDirectIcon=()=>{
      const direct=document.getElementById('ynt-whatsapp-float');
      const fallback=pilotDock.querySelector('.yi-whatsapp-icon:not(#ynt-whatsapp-float)');
      if(!direct||direct.disabled||!fallback)return false;
      direct.classList.add('yi-whatsapp','yi-whatsapp-icon');
      fallback.replaceWith(direct);
      return true;
    };
    if(!mountDirectIcon()){
      const watch=new MutationObserver(()=>{if(mountDirectIcon())watch.disconnect();});
      watch.observe(document.body,{childList:true,subtree:true});
      window.addEventListener('load',()=>setTimeout(()=>watch.disconnect(),5000),{once:true});
    }
  }
}
// Keep the existing lead validation and persistence. Only personalize the
// selected CTA and the user-initiated WhatsApp continuation after a saved lead.
const tableDialog=document.getElementById('contact-dialog');
const tableHeading=document.getElementById('contact-title');
const tableFeedback=document.getElementById('contact-feedback');
if(tableDialog&&tableHeading&&tableFeedback){
  const originalHeading=tableHeading.textContent;
  const intro=tableDialog.querySelector('p:nth-of-type(2)');
  const originalIntro=intro?.textContent;
  let tableRequested=false;
  const alreadyPrepared=new WeakSet();
  document.addEventListener('click',event=>{
    const button=event.target instanceof Element?event.target.closest('[data-contact]'):null;
    if(!button)return;
    tableRequested=button.dataset.contactIntent==='table';
    tableHeading.textContent=tableRequested?'Receber tabela atualizada':originalHeading;
    if(intro)intro.textContent=tableRequested?'Escolha a configuração. Depois do cadastro, solicite a tabela vigente pelo WhatsApp.':originalIntro;
  },{capture:true});
  const observer=new MutationObserver(()=>{
    if(!tableRequested)return;
    const link=tableFeedback.querySelector('a[href]');
    if(!link||alreadyPrepared.has(link))return;
    const url=new URL(link.href);
    if(url.protocol!=='https:'||url.hostname!=='wa.me'||!url.searchParams.get('text'))return;
    alreadyPrepared.add(link);
    const prior=url.searchParams.get('text').trim();
    url.searchParams.set('text',prior+' Gostaria de receber a tabela de preços atualizada dessa configuração, por favor.');
    link.href=url.href;
    link.textContent='Pedir tabela no WhatsApp ↗';
  });
  observer.observe(tableFeedback,{childList:true,subtree:true});
}
// Preserve the portal contact handler. Only enhance the stock jump.
document.querySelectorAll('[data-yi-open-units]').forEach(control=>{
  control.addEventListener('click',()=>{
    const units=document.getElementById('tipologias');
    if(units)units.open=true;
  });
});
if(location.hash==='#tipologias'){
  const units=document.getElementById('tipologias');
  if(units)units.open=true;
}
(() => {
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;
  const running=new Set();
  const animate=(element,frames,opts)=>{
    const a=element.animate(frames,opts);
    running.add(a);
    a.finished.then(()=>running.delete(a),()=>running.delete(a));
  };
  const easing='cubic-bezier(.18,.75,.23,1)';
  const text=(el,delay=0)=>animate(el,[
    {opacity:0,transform:'translateY(20px)',clipPath:'inset(0 0 80% 0)'},
    {opacity:1,transform:'translateY(0)',clipPath:'inset(0 0 0 0)'}
  ],{duration:700,easing,delay,fill:'backwards'});
  const still=(el,cover=false)=>animate(el,[
    {opacity:.56,transform:'scale(1.052)',filter:'brightness(.87)'},
    {opacity:1,transform:'scale(1)',filter:'brightness(1)'}
  ],{duration:cover?1400:1050,easing,fill:'backwards'});
  const hero=document.querySelector('.art-cover,.yi-property-hero');
  [...(hero?.querySelectorAll('.art-kicker,.eyebrow,h1 span,h1 small,h1 em,.art-cover-credit')||[])].forEach((el,i)=>text(el,i*80));
  const heroImage=hero?.querySelector('.art-cover-image img,.hero-figure img');
  const opening=()=>{if(heroImage.naturalWidth&&!motion.matches)still(heroImage,true);};
  if(heroImage?.complete)opening();else heroImage?.addEventListener('load',opening,{once:true});
  const observer=new IntersectionObserver(entries=>{
    for(const {isIntersecting,target} of entries){
      if(!isIntersecting)continue;
      observer.unobserve(target);
      if(motion.matches)continue;
      if(target.tagName==='IMG'){
        if(target.complete&&target.naturalWidth)still(target);
        else target.addEventListener('load',()=>{if(!motion.matches)still(target);},{once:true});
      }else text(target);
    }
  },{threshold:.12});
  document.querySelectorAll('#arquitetura figure img,#arquitetura .art-image-thought,#arquitetura .art-kicker,#midia h2,#plantas h2,#diferenciais h2,#localizacao h2,#ficha-tecnica h2').forEach(el=>observer.observe(el));
  motion.addEventListener?.('change',()=>{if(motion.matches){observer.disconnect();running.forEach(a=>a.cancel());}});
})();
