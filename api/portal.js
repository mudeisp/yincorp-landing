import {architectureRoot,architectureSitemap,serveArchitecture} from '../lib/architecture.mjs';
import {createLaunchHandler,rewriteLaunchLinks,launches,launchPath} from '../lib/sp-launches.js';
import {enrichCommercialPresentation} from '../lib/commercial-presentation.js';
import { LINDENBERG_PATH, renderLindenbergPreview } from '../lib/lindenberg-preview.js';
import {groupEligibleDevelopments,html as h} from '../.portal-shared/model.js';
import {NATIONAL_MARKETS} from '../.portal-shared/eligibility.js';
import { createPortalHandler } from '../.portal-shared/router.js';
import { readInventory } from '../.portal-shared/inventory.js';
import { publicConfig } from '../.portal-shared/public-config.js';
import {decorate,INVESTMENT_PATH,renderLaunchComparison} from '../lib/intelligence.js';
import {investmentPage} from '../lib/investment-page.js';
import {createSeoHandler,createResaleReader} from '../lib/seo-catalog.js';
import {withPrivacyFooter} from '../lib/privacy-footer.js';
import {linkNationalEntities} from '../lib/geo-national-entities.js';
import { publishedArticles, servePublishedEditorial } from '../lib/seo-content/published-snapshot.js';
import {enhanceItaimResidential} from '../lib/itaim-residential.js';

const MANDARIM_PATH='/sp/sao-paulo/empreendimento/mandarim-the-legend--orulo-46939';
function enrichMandarim(body){
  if(typeof body!=='string'||!body.startsWith('<!doctype html>')||!body.includes('</main>'))return body;
  const root='/mandarim-the-legend/';
  const figures=[
    ['fachada.webp','Perspectiva da fachada · book p. 7'],
    ['skydeck.webp','Skydeck · book p. 8'],
    ['piscina.webp','Piscina · book p. 14'],
    ['wellness.webp','Área wellness · book p. 17'],
    ['planta-114.webp','Planta ilustrativa · book p. 36'],
    ['planta-88.webp','Planta ilustrativa · book p. 38']
  ];
  const gallery=figures.map(([file,caption])=>'<figure style="margin:0"><a href="'+root+file+'" target="_blank" rel="noopener"><img src="'+root+file+'" alt="'+caption+'" loading="lazy" decoding="async" style="display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:12px"></a><figcaption style="font-size:.8rem;padding:.5rem 0;color:#555">'+caption+'</figcaption></figure>').join('');
  const section='<section id="mandarim-book" aria-labelledby="mandarim-book-title" style="max-width:1180px;margin:0 auto;padding:32px 20px 48px;color:#252525;font-family:inherit">'
    +'<p style="letter-spacing:.12em;text-transform:uppercase;font-size:.75rem">Apresentação comercial · Cyrela</p>'
    +'<h2 id="mandarim-book-title" style="font-size:clamp(1.8rem,4vw,3rem);line-height:1.15;margin:12px 0">Mandarim The Legend em detalhes</h2>'
    +'<p>Perspectivas, plantas e condições da tabela comercial histórica. Av. Morumbi, 7.395 · Brooklin · São Paulo.</p>'
    +'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:20px;margin:24px 0">'+gallery+'</div>'
    +'<section id="mandarim-finance" class="mf" aria-labelledby="mandarim-finance-title" style="margin:32px 0;padding:24px;background:#f6f4ed;border-radius:12px">'
    +'<h3 id="mandarim-finance-title" style="font-size:1.6rem;margin:0 0 12px">Tabela financeira por unidade</h3>'
    +'<p>Selecione andar e final para visualizar preço, entrada, parcelas e saldo da tabela de outubro de 2026.</p>'
    +'<label for="mandarim-unit" style="display:block;font-weight:600;margin:16px 0 6px">Unidade da tabela histórica</label>'
    +'<select id="mandarim-unit" style="display:block;width:100%;max-width:650px;padding:12px;border:1px solid #bbb;border-radius:6px;background:white"><option>Carregando tabela…</option></select>'
    +'<div id="mandarim-breakdown" aria-live="polite" style="overflow-x:auto;margin-top:18px">Carregando valores históricos…</div>'
    +'</section>'
    +'<p style="font-size:.9rem">As 30 combinações são registros documentais de outubro de 2026, não estoque disponível. Preços, parcelas e condições exigem confirmação. A entrega prevista na tabela era outubro de 2027; as plantas são ilustrativas e variam por unidade.</p>'
    +'</section>';
  // The existing Órulo listing stays on its canonical URL. Insert before its first
  // content section rather than after the listing, and do not replace its contact UI.
  const main=/<main\b[^>]*>/i.exec(body);
  if(!main)return body;
  const insertion=main.index+main[0].length;
  const script='<link rel="stylesheet" href="/mandarim-the-legend/finance-portal.css"><script type="module" src="/mandarim-the-legend/finance-portal.mjs"></script><link rel="stylesheet" href="/mandarim-the-legend/scroll-story.css"><script type="module" src="/mandarim-the-legend/scroll-story.mjs"></script>';
  return body.slice(0,insertion)+section+body.slice(insertion).replace('</body>',script+'</body>');
}

async function publicInventoryRequest(path,options={}) {
  const headers={apikey:publicConfig.key,'Content-Type':'application/json'};
  if(options.prefer)headers.Prefer=options.prefer;
  const response=await fetch(`${publicConfig.url}/rest/v1/${path}`,{
    method:options.method || 'GET',
    signal:options.signal,
    headers,
    body:options.body ? JSON.stringify(options.body) : undefined
  });
  const data=await response.json().catch(()=>null);
  const result={ok:response.ok,status:response.status,data};
  if(options.includeContentRange)result.contentRange=response.headers.get('content-range');
  return result;
}
const launchHandler=createLaunchHandler({request:publicInventoryRequest,renderComparison:project=>renderLaunchComparison(project,{read:opts=>readInventory(opts.state,{...opts,request:publicInventoryRequest,configured:()=>true,cacheable:true,nationalEligibility:true})})});
const handler=createPortalHandler({
  nationalEligibility:true,
  canonicalOrigin:'https://www.yincorp.com.br',
  inventory:(state,options={})=>readInventory(state,{request:publicInventoryRequest,configured:()=>true,cacheable:true,nationalEligibility:true,...options})
});
const seo=createSeoHandler({
  inventory:(state,options={})=>readInventory(state,{request:publicInventoryRequest,configured:()=>true,cacheable:true,nationalEligibility:true,...options}),
  resales:createResaleReader(publicInventoryRequest)
});
export default async function portal(req,res){
  const url=new URL(req.url||'/', 'https://www.yincorp.com.br');
  const path=String(req.query?.portalPath||url.searchParams.get('portalPath')||url.pathname);
  const architecturePreview=process.env.VERCEL_ENV!=='production'||req.headers?.host!=='www.yincorp.com.br';
  if(serveArchitecture(req,res,path,{preview:architecturePreview}))return;
  if(servePublishedEditorial(req,res,path,{preview:architecturePreview}))return;
  const privacySend=res.send.bind(res);res.send=body=>{
    // The /sp state landing page uses a fixed, verified Órulo hero; other
    // listings, search results, property pages and media are untouched.
    if(path==='/sp'&&res.statusCode===200&&typeof body==='string'&&body.startsWith('<!doctype html>')){
      const hero='<figure class="hero-photograph">';
      const start=body.indexOf(hero);
      const end=start<0?-1:body.indexOf('</figure>',start);
      if(end>start){
        const image='https://static.orulo.com.br/images/properties/large/xyg3f7pmhaewwcp8ycxqludbi68i.jpg';
        const link='/sp/sao-paulo/empreendimento/horacio-lafer-autoria--orulo-82914';
        const replacement=hero+'<a href="'+link+'" aria-label="Conhecer o Horácio Lafer Autoria no Itaim Bibi"><img src="'+image+'" alt="Horácio Lafer Autoria — empreendimento no Itaim Bibi, São Paulo" width="1600" height="1000" loading="eager" fetchpriority="high" decoding="async"></a><figcaption>Horácio Lafer Autoria · Itaim Bibi · <a href="'+link+'">Conhecer empreendimento ↗</a> · imagem do catálogo Órulo</figcaption></figure>';
        body=body.slice(0,start)+replacement+body.slice(end+'</figure>'.length);
      }
    }
    if(res.statusCode===200&&typeof body==='string'&&body.startsWith('<!doctype html>')&&NATIONAL_MARKETS.some(state=>path===`/${state.toLowerCase()}`)){
      body=body.replace('</main>',`<nav class="wrap" aria-label="Estados Yincorp">${NATIONAL_MARKETS.map(state=>`<a href="/${state.toLowerCase()}">${state}</a>`).join(' · ')}</nav></main>`);
    }
    if(res.statusCode===200&&typeof body==='string'){
      body=rewriteLaunchLinks(body);
      body=enhanceItaimResidential(body,path,url.searchParams);
      if(path==='/sitemap.xml'&&body.includes('</sitemapindex>')){
        body=body.replace('</sitemapindex>','<sitemap><loc>https://www.yincorp.com.br'+architectureSitemap+'</loc></sitemap></sitemapindex>');
      }
      if((path==='/sp'||path==='/sp/sao-paulo')&&body.startsWith('<!doctype html>')){
        body=body.replace('</main>','<nav class="wrap" aria-label="Guia de arquitetura"><a href="'+architectureRoot+'">Escritórios de arquitetura e seus projetos</a></nav></main>');
      }
      if(path==='/sitemap-portal.xml'){
        const extra=launches.filter(p=>!body.includes('https://www.yincorp.com.br'+launchPath(p)+'</loc>')).map(p=>'<url><loc>https://www.yincorp.com.br'+launchPath(p)+'</loc></url>').join('');
        body=body.replace('</urlset>',extra+'</urlset>');
      }
      if((path==='/sp'||path==='/sp/sao-paulo')&&body.startsWith('<!doctype html>'))body=body.replace('</main>','<nav class="wrap" aria-label="Empreendimentos selecionados em São Paulo"><h2>Projetos em São Paulo</h2>'+launches.map(p=>'<p><a href="'+launchPath(p)+'">'+h(p.name)+'</a></p>').join('')+'</nav></main>');
    }
    return privacySend(res.statusCode===200?withPrivacyFooter(body):body);
  };
  if(['GET','HEAD'].includes(req.method)&&/^\/(sp|es)(?:\/|$)/.test(path)){
    const state=path.split('/')[1].toUpperCase();
    const articles=publishedArticles(state),root=path===`/${state.toLowerCase()}`;
    const related=articles.filter(a=>a.internalPaths.includes(path)).slice(0,3);
    if(articles.length&&(root||related.length)){
      const baseSend=res.send.bind(res);res.send=body=>baseSend(res.statusCode===200&&typeof body==='string'?body.replace('</main>',`<nav class="wrap" aria-label="Guias da região">${root?`<a href="/${state.toLowerCase()}/conteudos">Conteúdos de ${state}</a>`:related.map(a=>`<a href="${h(a.path)}">${h(a.title)}</a>`).join(' · ')}</nav></main>`):body);
    }
  }
  if(['GET','HEAD'].includes(req.method)&&path==='/sitemap.xml'){
    const sitemapSend=res.send.bind(res);res.send=body=>sitemapSend(res.statusCode===200&&typeof body==='string'?body.replace('</sitemapindex>','<sitemap><loc>https://www.yincorp.com.br/sitemap-content-sp.xml</loc></sitemap><sitemap><loc>https://www.yincorp.com.br/sitemap-content-es.xml</loc></sitemap></sitemapindex>'):body);
  }
  if(await seo(req,res,path))return;
  const send=res.send.bind(res);
  res.send=body=>{
    const rendered=res.statusCode===200?(path===MANDARIM_PATH?enrichMandarim(linkNationalEntities(decorate(body,path),path)):path===LINDENBERG_PATH && process.env.VERCEL_ENV==='preview' ? renderLindenbergPreview(linkNationalEntities(decorate(body,path),path)) : enrichCommercialPresentation(linkNationalEntities(decorate(body,path),path),path)):body;
    // Structured commercial books share one experience across markets.
    const experienceRequested=[url.searchParams.get('yincorp_experience'),req.query?.yincorp_experience].includes('1');
    const isMarketRoute=NATIONAL_MARKETS.some(state=>path.startsWith(`/${state.toLowerCase()}/`));
    const enhanced=res.statusCode===200&&typeof rendered==='string'&&rendered.includes('</body>')&&
      (rendered.includes('class="commercial-book"')||(isMarketRoute&&/\/(?:empreendimento|imovel)\//.test(path))||(experienceRequested&&isMarketRoute))
      ?rendered.replace('</body>','<link rel="stylesheet" href="/portal-assets/global-experience.css"><script defer src="/portal-assets/global-experience.js"></script></body>')
      :rendered;
    // Brettas-only cinema pilot. Do not alter the Intelligence V2 module or its DOM.
    const pilotPath='/es/vitoria/empreendimento/brettas-boutique-residence--orulo-85087';
    const pilotHtml=path===pilotPath&&res.statusCode===200&&typeof enhanced==='string'
      ?enhanced.replace(/<body([^>]*)>/i,(tag,attrs)=>/class\s*=/.test(attrs)?tag.replace(/class=(["'])(.*?)\1/i,(_m,q,classes)=>'class='+q+classes+' yi-brettas-cinema-pilot'+q):'<body'+attrs+' class="yi-brettas-cinema-pilot">')
        .replace('</head>','<link rel="stylesheet" href="/portal-assets/brettas-cinema-pilot.css"></head>')
        .replace('</body>','<script defer src="/portal-assets/brettas-cinema-pilot.js"></script></body>')
      :enhanced;
    return send(pilotHtml);
  };
  if(await launchHandler(req,res,path))return;
  // Discovery links are HTML, not JS-only navigation. No commercial flow changes.
  if(['GET','HEAD'].includes(req.method)&&/^\/sp(?:\/[^/]+)?$/.test(path)){
    const baseSend=res.send.bind(res);res.send=body=>baseSend(res.statusCode===200&&typeof body==='string'?body.replace('</main>',`<nav class="wrap" aria-label="Catálogo de imóveis"><a href="/${path.split('/')[1]}/imoveis">Explorar imóveis à venda em ${path.split('/')[1].toUpperCase()}</a></nav></main>`):body);
  }
  if(path===INVESTMENT_PATH&&['GET','HEAD'].includes(req.method)){
    try{const rows=await readInventory('ES',{mode:'listing',request:publicInventoryRequest,configured:()=>true,cacheable:true,nationalEligibility:true});const html=investmentPage(groupEligibleDevelopments(rows).flatMap(g=>g.units),{preview:process.env.VERCEL_ENV==='preview'});res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control',process.env.VERCEL_ENV==='preview'?'no-store':'public, max-age=0, s-maxage=60, stale-while-revalidate=120');res.status(200);return req.method==='HEAD'?res.end():res.send(html)}catch{return handler(req,res)}
  }
  return handler(req,res);
}
