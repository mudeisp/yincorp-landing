const units = [
  {id:'U1704',area:54.36,price:418500,original:465000},
  {id:'U1703',area:54.36,price:441000,original:490000},
  {id:'U1701',area:57.78,price:472500,original:525000},
  {id:'32D',area:48.18,price:377000},
  {id:'22D',area:51,price:383000},
  {id:'25D',area:51.66,price:385000},
  {id:'193B',area:59.04,price:459000},
  {id:'194A',area:59.04,price:459000},
  {id:'134B',area:59.04,price:513000}
];
const money = new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
const meters = new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const selected = new Set();
const dialog = document.querySelector('#viewer');
let currentGroup;
let currentIndex;
let opener;

function track(event, detail = {}) {
  document.dispatchEvent(new CustomEvent('yincorp:curadoria', {detail:{event,...detail}}));
}

function project(unit) {
  return unit.original ? 'maluhia' : 'follow';
}

function card(unit, showProject = false) {
  const mal = Boolean(unit.original);
  const flexible = !mal && unit.area === 59.04;
  const chosen = selected.has(unit.id);
  const specs = mal ? '2 dormitórios · 1 suíte · 1 vaga · 17º andar'
    : flexible ? '2 ou 3 dormitórios · 1 suíte · vagas e andar a confirmar'
    : '2 dormitórios · vagas e andar a confirmar';
  return `<article class="card"><p class="eyebrow">${showProject ? (mal ? 'Maluhia · ' : 'Follow · ') : ''}${meters.format(unit.area)} m²</p>
    <h3>Unidade ${unit.id}</h3>
    ${mal ? `<del>${money.format(unit.original)}</del>` : ''}
    <strong class="price">${money.format(unit.price)}</strong>
    ${mal ? `<span class="saving">Economia de ${money.format(unit.original-unit.price)}</span>` : ''}
    <ul><li>${specs}</li><li>${money.format(unit.price/unit.area)} / m²</li></ul>
    <button type="button" data-unit="${unit.id}" aria-pressed="${chosen}">${chosen ? 'Selecionada' : 'Selecionar unidade'}</button></article>`;
}

function renderComparison() {
  const sort = document.querySelector('#sort').value;
  const filter = document.querySelector('#filter').value;
  const order = {price:(a,b)=>a.price-b.price,area:(a,b)=>b.area-a.area,sqm:(a,b)=>a.price/a.area-b.price/b.area};
  const visible = units.filter(unit => filter === 'all' || (filter === '2' ? unit.area !== 59.04 : unit.area === 59.04));
  document.querySelector('#compare-cards').innerHTML = visible.sort(order[sort]).map(unit=>card(unit,true)).join('');
}

function updateSelection() {
  document.querySelectorAll('[data-unit]').forEach(button=>{
    const chosen = selected.has(button.dataset.unit);
    button.setAttribute('aria-pressed',chosen);
    button.textContent = chosen ? 'Selecionada' : 'Selecionar unidade';
  });
  const names=units.filter(unit=>selected.has(unit.id)).map(unit=>`${project(unit)==='maluhia'?'Maluhia':'Follow'} ${unit.id}`);
  document.querySelector('#count').textContent = names.length ? `(${names.length})` : '';
  document.querySelector('#selection').textContent = names.length ? names.join(' · ') : 'Nenhuma unidade selecionada.';
  const message = names.length
    ? `Olá! Quero saber mais ou agendar uma visita para estas unidades em Santo André: ${names.join(', ')}.`
    : 'Olá! Quero conhecer a seleção de empreendimentos em Santo André e consultar uma visita.';
  document.querySelector('#contact').href = `https://wa.me/?text=${encodeURIComponent(message)}`;
}

function showImage(index) {
  const entries = galleries[currentGroup];
  currentIndex = (index+entries.length)%entries.length;
  const [file,caption,kind] = entries[currentIndex];
  const img = document.querySelector('#full');
  img.src = `/curadoria-santo-andre/media/${file}.webp`;
  img.alt = caption;
  document.querySelector('#caption').textContent = `${caption} · ${kind}`;
  document.querySelector('#viewer-count').textContent = `${currentIndex+1} / ${entries.length}`;
  document.querySelector('#prev').disabled = entries.length === 1;
  document.querySelector('#next').disabled = entries.length === 1;
}

document.querySelector('#mal-cards').innerHTML = units.filter(unit=>unit.original).map(unit=>card(unit)).join('');
document.querySelector('#follow-cards').innerHTML = units.filter(unit=>!unit.original).map(unit=>card(unit)).join('');
renderComparison();
updateSelection();
document.querySelectorAll('[data-strip]').forEach(strip=>{
  const group = strip.dataset.strip;
  strip.innerHTML = galleries[group].map(([file,caption,kind],index)=>`<button class="tile" type="button" data-gallery="${group}" data-index="${index}"><img src="/curadoria-santo-andre/media/${file}-thumb.webp" alt="" loading="lazy" decoding="async" width="640" height="413"><span><b>${caption}</b>${kind}</span></button>`).join('');
});
document.addEventListener('click',event=>{
  const photo = event.target.closest('[data-gallery]');
  const unit = event.target.closest('[data-unit]');
  if (photo) {
    opener = photo;
    currentGroup = photo.dataset.gallery;
    showImage(Number(photo.dataset.index));
    dialog.showModal();
    document.querySelector('#close').focus();
    track(currentGroup === 'plantas' ? 'abrir_planta' : 'abrir_galeria',{galeria:currentGroup});
  }
  if (unit) {
    const id = unit.dataset.unit;
    const wasSelected = selected.delete(id);
    if (!wasSelected) selected.add(id);
    updateSelection();
    track('consultar_unidade',{unidade:id,selecionada:!wasSelected});
  }
});
document.querySelector('#close').onclick = ()=>dialog.close();
document.querySelector('#prev').onclick = ()=>showImage(currentIndex-1);
document.querySelector('#next').onclick = ()=>showImage(currentIndex+1);
dialog.addEventListener('close',()=>opener?.focus());
dialog.addEventListener('click',event=>{if(event.target===dialog) dialog.close();});
dialog.addEventListener('keydown',event=>{
  if(event.key==='ArrowLeft') showImage(currentIndex-1);
  if(event.key==='ArrowRight') showImage(currentIndex+1);
});
let touch;
const stage = dialog.querySelector('.viewer-stage');
stage.addEventListener('touchstart',event=>{
  touch = event.touches.length === 1 ? [event.touches[0].clientX,event.touches[0].clientY] : undefined;
},{passive:true});
stage.addEventListener('touchmove',event=>{if(event.touches.length>1) touch=undefined;},{passive:true});
stage.addEventListener('touchcancel',()=>{touch=undefined;},{passive:true});
stage.addEventListener('touchend',event=>{
  if(!touch) return;
  const dx=event.changedTouches[0].clientX-touch[0];
  const dy=event.changedTouches[0].clientY-touch[1];
  if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.4) showImage(currentIndex+(dx<0?1:-1));
  touch=undefined;
},{passive:true});
['sort','filter'].forEach(id=>document.querySelector('#'+id).addEventListener('change',()=>{
  renderComparison();
  track('usar_comparativo',{controle:id});
}));
document.querySelector('#contact').addEventListener('click',()=>track('clicar_whatsapp',{quantidade:selected.size}));
const projects = new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(entry.isIntersecting) {
    track('ver_empreendimento',{empreendimento:entry.target.dataset.project});
    projects.unobserve(entry.target);
  }
}),{threshold:.25});
document.querySelectorAll('[data-project]').forEach(section=>projects.observe(section));

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const covers = [...document.querySelectorAll('.cover,.feature')];
  let frame;
  function movePhotos() {
    frame = undefined;
    covers.forEach(cover=>{
      const bounds=cover.getBoundingClientRect();
      if(bounds.bottom<0 || bounds.top>innerHeight) return;
      const offset=Math.max(-14,Math.min(14,(innerHeight/2-bounds.top-bounds.height/2)*.035));
      cover.querySelector('img').style.transform=`translateY(${offset}px) scale(1.05)`;
    });
  }
  addEventListener('scroll',()=>{if(frame===undefined) frame=requestAnimationFrame(movePhotos);},{passive:true});
  movePhotos();
}

if (location.origin === 'https://www.yincorp.com.br' && location.pathname === '/pietro.castellani') {
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.title = 'Medição de interações';
  frame.setAttribute('sandbox','allow-scripts');
  frame.referrerPolicy = 'no-referrer';
  const pending = [{event:'page_view'}];
  let ready = false;
  function send(detail) {
    frame.contentWindow.postMessage(detail,'*');
  }
  document.addEventListener('yincorp:curadoria',event=>{
    if (ready) send(event.detail);
    else pending.push(event.detail);
  });
  addEventListener('message',event=>{
    if(event.source!==frame.contentWindow || event.origin!=='null' || event.data?.ready!=='yincorp-curadoria') return;
    ready = true;
    pending.splice(0).forEach(send);
  });
  frame.src = '/curadoria-santo-andre/metricas.html';
  document.body.append(frame);
}
