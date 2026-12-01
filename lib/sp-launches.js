import {readFileSync} from 'node:fs';
import {normalizeUnit,projectDetails} from '../.portal-shared/details.js';
import {range,imageUrl,slug,positive} from '../.portal-shared/model.js';
import {renderDevelopment} from '../.portal-shared/render.js';
export const launches=JSON.parse(readFileSync(new URL('./sp-launches.json',import.meta.url)));
const launchRoot=p=>`/${(p.state||'SP').toLowerCase()}/${slug(p.city||'São Paulo')}/empreendimento/`;
export const launchPath=p=>launchRoot(p)+p.slug;
export function launchForPath(path){
 return launches.find(p=>{
  const root=launchRoot(p);
  if(!path.startsWith(root))return false;
  const tail=path.slice(root.length).replace(/\/$/,'');
  return tail===p.slug || new RegExp(`--orulo-${p.id}(?:/tipologia/[0-9a-f-]+)?$`).test(tail);
 })||null;
}
export function rewriteLaunchLinks(body){
 if(typeof body!=='string')return body;
 return body.replace(/https:\/\/www\.yincorp\.com\.br\/[a-z]{2}\/[a-z0-9-]+\/empreendimento\/[a-z0-9-]+--orulo-(\d+)(?:\/tipologia\/[0-9a-f-]+)?|\/[a-z]{2}\/[a-z0-9-]+\/empreendimento\/[a-z0-9-]+--orulo-(\d+)(?:\/tipologia\/[0-9a-f-]+)?/g,(url,a,b)=>{
 const p=launchForPath(a?url.slice('https://www.yincorp.com.br'.length):url);return p?(a?'https://www.yincorp.com.br':'')+launchPath(p):url;
 });
}
export function launchProject(p,rows){
 const inputs=rows.filter(r=>r.source==='novos'&&r.state===(p.state||'SP')&&slug(r.city)===slug(p.city||'São Paulo')&&String(r.building_id||r.external_id?.split(':')[1])===p.id&&(positive(r.area)==null||Number(r.area)>=(p.minArea??(p.state||p.city?0:70))));
 if(!inputs.length)return null;
 const units=[...new Map(inputs.map(r=>[r.id,normalizeUnit({...r,area:p.id==='85410'&&Number(r.area)===260?266:r.area,price:r.active&&Number(r.price)>=1?Number(r.price):null,original_price:null,discount_price:null,typology_stock:null})])).values()];
 const first=units[0],photos=[...new Set(units.flatMap(u=>[u.image_url,...[u.images,u.building_images].flatMap(a=>Array.isArray(a)?a.map(i=>typeof i==='string'?i:i?.url||i?.image_url):[])]).map(imageUrl).filter(Boolean))];
 const prices=units.filter(u=>u.active===true).map(u=>u.price).filter(n=>Number(n)>=1);
 const details=projectDetails(units);details.stock=null;
 const description=p.id==='85410'
  ? 'O Lux 590 Itaim Bibi, da Lux Incorporadora, fica na Rua Jesuíno Arruda, 590, em São Paulo. O projeto reúne apartamentos e cobertura duplex com áreas privativas de 266 a 545 m². A entrega informada no catálogo é novembro de 2029.'
  : String(first.description||'');
 return {token:`orulo-${p.id}`,path:launchPath(p),name:p.name,city:first.city,state:first.state,neighborhood:first.neighborhood||'',developer:String(first.developer||''),status:String(first.status||''),description,units,photos,price:prices.length?Math.min(...prices):null,area:range(units.map(u=>u.area),' m²'),bedrooms:range(units.map(u=>u.bedrooms)),parking:range(units.map(u=>u.parking_spaces)),suites:range(units.map(u=>u.suites)),details,updatedAt:units.map(u=>u.updated_at).filter(Boolean).sort().at(-1),eligibility:'EDITORIAL_LAUNCH'};
}
const luxBookImages = [
 ["9ac610387e","Fachada diurna",1650,928,false],
 ["4e1549ad1a","Fachada noturna",1650,928,false],
 ["9b1df9c77f","Living do apartamento tipo",1650,928,false],
 ["516be13234","Lobby",1650,928,false],
 ["388f012f25","Piscina com raia",1650,718,false],
 ["b63306c37d","Piscina da cobertura",1650,928,false],
 ["b77b912f6b","Planta do 3º pavimento · 266 m²",1056,1800,true],
 ["1408695c07","Planta tipo par · 268 m²",1190,1800,true],
 ["072523c8c5","Planta tipo ímpar · 294 m²",1136,1800,true],
 ["99c9c79aa6","Planta do duplex · 14º pavimento",1140,1800,true],
];

function renderLuxBookAndPayment(){
 const slides=luxBookImages.map(([image,label,width,height,isPlan],index)=>`<li id="lux-book-${index+1}"><figure><img src="/denise-curadoria/media/lux-${image}.webp" width="${width}" height="${height}"${isPlan?' class="lux-book-plan"':''} loading="lazy" decoding="async" alt="${label}"><figcaption>${label}${isPlan?` · <a href="/denise-curadoria/media/lux-${image}.webp" target="_blank" rel="noopener">Ampliar planta</a>`:''}</figcaption></figure></li>`).join('');
 const links=luxBookImages.map(([,label],index)=>`<a href="#lux-book-${index+1}">${label}</a>`).join('');
 return `<style>
 .lux-book-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:1rem;list-style:none;margin:0;padding:0}
 .lux-book-track li{flex:0 0 100%;min-width:0;scroll-snap-align:start;scroll-margin-block-start:6rem}
 .lux-book-track figure{margin:0}
 .lux-book-track img{display:block;width:100%;height:auto}
 .lux-book-track img.lux-book-plan{max-height:72vh;object-fit:contain}
 .lux-book-track figcaption{padding:.5rem 0}
 .lux-book-nav{display:flex;flex-wrap:wrap;gap:.4rem 1rem;margin-block:1rem}
 .lux-book-nav a{padding:.4rem 0;text-decoration:underline}
 .lux-payment dl{max-width:36rem;margin-block:1rem}
 .lux-payment dl div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.25rem 1rem;padding:.75rem 0;border-bottom:1px solid currentColor}
 .lux-payment dd{margin:0;font-variant-numeric:tabular-nums}
 </style>
 <section class="wrap" aria-labelledby="lux-book-title">
  <h2 id="lux-book-title">Imagens do book</h2>
  <p><a href="/lux-590-itaim/">Leia a edição do Lux 590 sobre arquitetura, plantas e áreas comuns ↗</a></p>
  <nav class="lux-book-nav" aria-label="Escolher imagem do Lux 590">${links}</nav>
  <ul class="lux-book-track" tabindex="0" aria-labelledby="lux-book-title">${slides}</ul>
 </section>
 <section class="wrap lux-payment" aria-labelledby="lux-payment-title">
  <p class="eyebrow">Fluxo de pagamento de referência</p>
  <h2 id="lux-payment-title">Apartamento 31</h2>
  <p>3º andar · 266 m² · 3 vagas soltas</p>
  <dl>
   <div><dt>Ato</dt><dd>R$ 1.808.800,00</dd></div>
   <div><dt>36 parcelas mensais</dt><dd>R$ 75.365,00 cada</dd></div>
   <div><dt>Chaves · novembro de 2029</dt><dd>R$ 4.522.060,00</dd></div>
   <div><dt><strong>Total</strong></dt><dd><strong>R$ 9.044.000,00</strong></dd></div>
  </dl>
  <p>R$ 34 mil/m² no fluxo de referência. Consulte as condições vigentes e a disponibilidade da unidade.</p>
 </section>`;
}

export function renderLaunch(project,{preview=false,comparison=''}={}){
 const base='https://www.yincorp.com.br';
 let body=renderDevelopment({project,route:{kind:'development',state:project.state,city:slug(project.city),token:project.token},canonical:base+project.path,origin:base,preview});
 const inactive=project.units.filter(u=>u.active!==true).length;
 const banner='<aside class="wrap launch-notice" role="note" style="padding:24px 20px;border-block:1px solid #b49a67"><p class="eyebrow">Breve lançamento</p></aside>';
 body=body.replace(/(<main\b[^>]*>)/,`$1${banner}`);
 if(inactive)body=body.replace('Consulte unidades e disponibilidade.','Configurações de referência. Disponibilidade comercial não confirmada.');
 // These projects have no separately published unit pages. Keep all configurations
 // consolidated here, including old unit routes, with one canonical document.
 body=body.replace(new RegExp(project.path+'/tipologia/[0-9a-f-]+','g'),project.path+'#tipologias');
 if(project.token==='orulo-85410')body=body.replace('</main>',()=>renderLuxBookAndPayment()+'</main>');
 return comparison?body.replace('</main>',()=>comparison+'</main>'):body;
}
export function createLaunchHandler({request,renderComparison}){
 return async(req,res,path)=>{
 const p=launchForPath(path);if(!p)return false;
 if(!['GET','HEAD'].includes(req.method)){res.setHeader('Allow','GET, HEAD');res.status(405).end();return true;}
 const preview=process.env.VERCEL_ENV==='preview';
 try{
 const project=await readLaunchProject(p,request);
 if(!project){res.setHeader('X-Robots-Tag','noindex, follow');res.status(404).end();return true;}
 const canonical=launchPath(p);
 if(path!==canonical){
 const url=new URL(req.url,'https://www.yincorp.com.br');for(const key of ['portalPath','uf','rest'])url.searchParams.delete(key);
 res.setHeader('Location',canonical+(url.searchParams.size?'?'+url.searchParams:''));res.status(301).end();return true;
 }
 res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Robots-Tag',preview?'noindex, follow':'index, follow');res.setHeader('Cache-Control',preview?'no-store':'public, max-age=0, s-maxage=60, stale-while-revalidate=120');
 res.status(200);if(req.method==='HEAD')res.end();else {
  const comparison=renderComparison?await renderComparison(project).catch(error=>{console.error('LAUNCH_COMPARISON_ERROR',error.message);return ''; }):'';
  res.send(renderLaunch(project,{preview,comparison}));
 }return true;
 }catch(error){console.error('LAUNCH_CATALOG_ERROR',error.message);res.setHeader('X-Robots-Tag','noindex, follow');res.setHeader('Retry-After','60');res.status(503).end();return true;}
 };
}

export async function readLaunchProject(p,request){
 const params=new URLSearchParams({select:'*',external_id:`like.orulo:${p.id}:*`,order:'area.asc',limit:'100'});
 const response=await request((p.inventoryView||'portal_sp_launches')+'?'+params,{signal:AbortSignal.timeout(20000)});
 if(!response.ok||!Array.isArray(response.data))throw Error('launch_inventory_unavailable');
 return launchProject(p,response.data);
}
