import {contactMessage,contactUrl} from '../portal-assets/ficha-contact-message.js';
const AUTORAL='/sp/sao-paulo/empreendimento/autoral-moema-residencial--orulo-47533';
const ARBOREA='/sp/sao-paulo/empreendimento/arborea-itaim--orulo-18922';
export const FICHA_ENXUTA_QA='/sp/sao-paulo/empreendimento/emiie-residencial--orulo-66293';
const nf=new Intl.NumberFormat('pt-BR');
export function fichaPilot(path,kind,preview,environment){
  return kind==='development'&&(path===AUTORAL||([ARBOREA,FICHA_ENXUTA_QA].includes(path)&&preview===true&&environment==='preview'));
}
export function stockNumbers(units){
  if(!Array.isArray(units)||!units.length)return null;
  let total=0,gardens=0;
  for(const unit of units){
    const raw=unit.stock;
    if(typeof raw!=='number'&&typeof raw!=='string'||String(raw).trim()==='')return null;
    const n=Number(raw);
    if(!Number.isSafeInteger(n)||n<0)return null;
    total+=n;
    if(/garden/i.test(unit.unitType||''))gardens+=n;
  }
  return Number.isSafeInteger(total)?{total,gardens,other:total-gardens}:null;
}
export function stockDock(units,name){
  const result=stockNumbers(units),count=result&&nf.format(result.total);
  const title=result?.total>0?'Estoque disponível':'Consultar estoque';
  return `<div class="yi-contact-dock" role="group" aria-label="Atendimento Yincorp"><a class="yi-stock-cta" href="#tipologias" data-yi-open-units${count!==null?` aria-label="${title}: ${count} unidades informadas no catálogo"`:''}><span>${title}</span>${count!==null?`<strong class="yi-stock-badge">${count}</strong>`:''}</a><button class="yi-table-cta" type="button" data-contact="" data-contact-intent="table">Receber tabela</button><a class="yi-whatsapp yi-whatsapp-icon" href="${contactUrl(contactMessage(name)).replaceAll('&','&amp;')}" target="_blank" rel="noopener noreferrer" aria-label="Abrir conversa no WhatsApp" title="Abrir conversa no WhatsApp"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 11.9a8.8 8.8 0 0 1-13 7.7L3.3 21l1.4-4.5a8.8 8.8 0 1 1 16.1-4.6Z"/><path d="M8.6 7.8c-.7.2-.9 1.1-.7 1.9.5 2.5 3 5 5.4 5.6.9.2 1.9 0 2.1-.8l.2-.8-2.3-1.1-.7 1c-1.5-.6-2.6-1.8-3.2-3.2l.9-.7-1-2.2Z"/></svg></a></div>`;
}
export function stockNote(units){
  const r=stockNumbers(units);
  const breakdown=r&&units.every(u=>/apartamento|garden/i.test(u.unitType||''))&&r.gardens?`: ${nf.format(r.other)} ${r.other===1?'apartamento':'apartamentos'} e ${nf.format(r.gardens)} ${r.gardens===1?'garden':'gardens'}`:'';
  return `<p class="yi-stock-note">${r?`<strong>${nf.format(r.total)} ${r.total===1?'unidade informada':'unidades informadas'} no catálogo${breakdown}.</strong> `:''}Disponibilidade e valores sujeitos à confirmação com a Yincorp.</p>`;
}

// Only decorate the exact two requested catalogue routes; the shared renderer and
// the existing contact form are intentionally left byte-for-byte intact.
export function refineFicha(body,path,environment){
  if(!fichaPilot(path,'development',environment==='preview',environment)||
     typeof body!=='string'||!body.startsWith('<!doctype html>')||
     !body.includes('id="portal-lead"')||body.includes('id="yi-layout-motor-anchor"'))return body;
  const details=/<details class="art-availability-details" id="tipologias">([\s\S]*?)<\/details>/.exec(body);
  if(!details)return body;
  const cards=[...details[1].matchAll(/<article class="typology[^"]*">([\s\S]*?)<\/article>/g)];
  const units=cards.map(([,card])=>{
    const m=/<small>Estoque informado:\s*(\d[\d.]*)<\/small>/.exec(card);
    const type=/<a\b[^>]*>\s*(Apartamento|Garden)\b/i.exec(card);
    return {stock:m?Number(m[1].replaceAll('.','')):null,unitType:type?.[1]||''};
  });
  const stock=stockNumbers(units),number=stock?nf.format(stock.total):null;
  const plants=body.includes('id="plantas"')&&/data-art-plan=/.test(body);
  const docs=body.includes('id="book-documentos"')&&body.includes('class="commercial-book"');
  const quick=`<section class="wrap yi-layout-quick" aria-label="Explore a ficha"><div><p class="art-kicker">DISPONIBILIDADE DO EMPREENDIMENTO</p>${number===null?'':`<p class="yi-preview-facts"><strong>${number} ${stock.total===1?'unidade informada':'unidades informadas'} no catálogo</strong></p>`}<p class="yi-preview-note">Confirme disponibilidade e valores.</p></div><nav aria-label="Atalhos da ficha">${plants?'<a class="button primary" href="#plantas">Ver plantas</a>':''}${docs?'<a class="editorial-link" href="#book-documentos">Book e tabela</a>':''}<a class="button secondary" href="#tipologias" data-yi-open-units>Ver valores</a><a class="editorial-link" href="#yincorp-intelligence">Comparar ↓</a><a class="editorial-link" href="#localizacao">${body.includes('data-map=')?'Mapa':'Localização'}</a><a class="editorial-link" href="#ficha-tecnica">Ficha técnica</a></nav></section>`;
  const dock=/<div class="mobile-contact"><div><small>[\s\S]*?<\/small><strong>[\s\S]*?<\/strong><\/div><button[^>]*data-contact="[^"]*"[^>]*>[\s\S]*?<\/button><\/div>/;
  if(!dock.test(body))return body;
  const config=/<script id="portal-data" type="application\/json">([\s\S]*?)<\/script>/.exec(body);
  let project;
  try{project=JSON.parse(config?.[1]||'{}').project;}catch{}
  let out=body.replace(details[0],details[0].replace('</summary>','</summary>'+stockNote(units)))
    .replace(dock,stockDock(units,project?.name))
    .replace(/(<section class="(?:art-cover[^"]*|hero yi-property-hero)"[^>]*>[\s\S]*?<\/section>)/,'$1'+quick)
    .replace(/<figcaption>\s*Imagem do empreendimento\s*<\/figcaption>/gi,'')
    .replace(/<figure class="art-photo art-street"[^>]*>[\s\S]*?<\/figure>/,'')
    .replace(/(<details class="art-specifications")>/,'$1 open>')
    .replace(/<button class="button primary" data-contact="">Consultar disponibilidade ↗<\/button>/,'<button class="button primary" type="button" data-contact="">Falar no WhatsApp ↗</button>');
  let photo;
  try{
    const url=new URL(project?.photos?.[0]);
    if(url.protocol==='https:'&&url.hostname==='static.orulo.com.br'&&/^\/images\/properties\/[a-z]+\/[a-z0-9_.-]+$/i.test(url.pathname))photo=url.origin+url.pathname;
  }catch{}
  if(photo)out=out.replace(/<figure class="art-cover-image art-cover-video"[^>]*>[\s\S]*?<\/figure>/,original=>{
    const yt=/youtube\.com\/embed\/([a-z0-9_-]{11})[?"]/i.exec(original);
    return `<figure class="art-cover-image"><img src="${photo}" alt="Perspectiva de divulgação do empreendimento" width="1600" height="1200" loading="eager" fetchpriority="high" decoding="async">${yt?`<a class="yi-preview-film" href="https://www.youtube.com/watch?v=${yt[1]}" target="_blank" rel="noopener noreferrer">▶ Filme do projeto</a>`:''}</figure>`;
  });
  const compass='<div id="yi-layout-motor-anchor"></div>';
  out=/<section class="art-amenities\b/.test(out)
    ?out.replace(/<section class="art-amenities\b/,compass+'<section class="art-amenities')
    :out.replace('<section class="art-availability wrap"',compass+'<section class="art-availability wrap"');
  out=out.replace(/<div class="map-placeholder art-map">[\s\S]*?data-map="https:\/\/www\.google\.com\/maps\?q=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)&amp;output=embed"[\s\S]*?<\/div>/,
    (_,lat,lng)=>`<div class="yi-map-open"><iframe title="Mapa de localização do empreendimento" src="https://www.google.com/maps?q=${lat},${lng}&amp;z=16&amp;output=embed" loading="lazy" width="680" height="360" referrerpolicy="no-referrer"></iframe><a href="https://www.google.com/maps/search/?api=1&amp;query=${lat},${lng}" target="_blank" rel="noopener noreferrer">Abrir no Google Maps ↗</a></div>`);
  return out.replace('src="/assets/js/portal.js"','src="/portal-assets/portal-ficha-piloto.js"').replace('</head>','<link rel="stylesheet" href="/portal-assets/ficha-piloto.css"><script type="module" src="/portal-assets/ficha-piloto.js?v=contato-ref1"></script></head>');
}
