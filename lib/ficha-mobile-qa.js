import {FICHA_ENXUTA_QA} from '../.portal-shared/ficha-piloto.js';
const paths=Object.freeze({
  arborea:{name:'Arbórea Itaim',path:'/sp/sao-paulo/empreendimento/arborea-itaim--orulo-18922'},
  emiie:{name:'Emiie Residencial',path:FICHA_ENXUTA_QA},
});
const href=(name,width)=>`/api/portal?portalPath=/__qa/ficha-mobile&amp;ficha=${name}&amp;largura=${width}`;
export function serveFichaMobileQA(req,res,url,environment){
  if(environment!=='preview')return res.status(404).send('Not found');
  if(!['GET','HEAD'].includes(req.method))return res.status(405).send('Method not allowed');
  const value=url.searchParams.get('ficha');
  const name=value==='emiie'?'emiie':'arborea';
  const raw=url.searchParams.get('largura');
  const width=['320','390','430'].includes(raw)?Number(raw):390;
  const item=paths[name];
  const nav=Object.entries(paths).map(([k,v])=>`<a href="${href(k,width)}"${k===name?' aria-current="page"':''}>${v.name}</a>`).join('');
  const sizes=[320,390,430].map(w=>`<a href="${href(name,w)}"${w===width?' aria-current="page"':''} aria-label="Tela de ${w} pixels">${w}</a>`).join('');
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'unsafe-inline'; frame-src 'self'; frame-ancestors 'self'; form-action 'none'; base-uri 'none'");
  return res.status(200).send(req.method==='HEAD'?'':`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Teste mobile · ${item.name} · Yincorp</title><style>
 body{margin:0;color:#372d20;background:#e9e1d5;font:13px/1.4 system-ui,sans-serif}
 header{padding:8px 12px;border-bottom:1px solid #bbae99} header p{margin:0 0 4px;font-size:10px;letter-spacing:.1em;text-transform:uppercase} nav{display:flex;align-items:center;gap:4px 10px;flex-wrap:wrap} a{padding:6px 7px;color:inherit} a[aria-current=page]{background:#fff7e5;border-radius:4px;font-weight:700}
 main{display:flex;justify-content:center;padding:8px} iframe{display:block;border:1px solid #bbae99;border-radius:10px;width:min(${width}px,100%);height:calc(100dvh - 80px);background:#fbf5ea}
 </style><header><p>Yincorp · Teste mobile protegido</p><nav aria-label="Escolher ficha e tela">${nav}<span>·</span>${sizes}<a href="${item.path}">Abrir ficha ↗</a></nav></header><main><iframe title="Ficha em tela de ${width} pixels" src="${item.path}"></iframe></main></html>`);
}
