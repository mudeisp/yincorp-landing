import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {assess,clean,slug,positive,photos,digest,descriptionHasContact,draftEditorial} from './publication-policy.mjs';

const [snapshot, publicAudit, searchConsole, httpAudit, directory='.'] = process.argv.slice(2);
if(!snapshot||!publicAudit||!searchConsole||!httpAudit)throw Error('Uso: node auditar-inventario.mjs snapshot.json public-audit.json search-console.json http-status.json output');
const load=async path=>JSON.parse(await readFile(path,'utf8'));
const {sale,rent}=await load(snapshot);
const publicData=await load(publicAudit);
const history=await load(searchConsole);
const output=resolve(directory);
await mkdir(output,{recursive:true});
const live=new Set(publicData.inventory);
const lastUuid=value=>/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.exec(new URL(value,'https://www.yincorp.com.br').pathname)?.[0];
const gsc=new Map();
for(const item of history){
 const id=lastUuid(item.page);
 if(id)gsc.set(id,[...(gsc.get(id)||[]),item]);
}
const inventory=new Map([...sale,...rent].map(r=>[r.id,r]));
const currentMarket=r=>['SP','ES'].includes(r.state);
const legacyReasons = r => [
 [!currentMarket(r),'fora_sp_es'],[r.operation!=='VENDA','operacao_incompativel'],
 [!slug(r.city),'municipio_ausente'],[!slug(r.neighborhood),'bairro_ausente'],
 [!clean(r.title),'titulo_ausente'],[!positive(r.price),'preco_ausente'],[!positive(r.area),'metragem_ausente'],
 [!photos({...r,media:[]}).length,'capa_invalida_ou_ausente'],[clean(r.description).length<200,'descricao_curta'],
 [/indispon[ií]vel|vendid[oa]|alugad[oa]|reservad[oa]/i.test(clean(r.title)),'titulo_indisponivel'],[descriptionHasContact(r),'contato_no_texto'],
].filter(([blocked])=>blocked).map(([,reason])=>reason);
const counted=(items,key)=>{
 const counts={};
 for(const item of items)for(const value of [].concat(key(item)))counts[value]=(counts[value]||0)+1;
 return counts;
};
const historyPaths=new Map(publicData.inventory.map(path=>[lastUuid(path),path]));
const exactDesc=r=>clean(r.description)?digest(clean(r.description).toLowerCase()):'';
const saleActive=sale.filter(x=>x.active===true);
const rentActive=rent.filter(x=>x.active===true);
const duplicateText=counted([...saleActive,...rentActive].filter(exactDesc),exactDesc);
const beforeDuplicate=counted(saleActive.filter(r=>!legacyReasons(r).length),exactDesc);
const rentalRefs=new Set(rentActive.map(r=>r.external_id).filter(Boolean));
const saleRefs=new Set(saleActive.map(r=>r.external_id).filter(Boolean));
const result=[...saleActive.map(r=>[r,'sale']),...rentActive.map(r=>[r,'rent'])].map(([r,kind])=>{
 const existing=historyPaths.get(r.id);
 const legacy=kind==='sale'?legacyReasons(r):positive(r.rent_price)?[]:['preco_ausente'];
 if(kind==='sale'&&!legacy.length&&beforeDuplicate[exactDesc(r)]>1)legacy.push('descricao_duplicada');
 const historical=(gsc.get(r.id)||[]).map(x=>new URL(x.page).pathname);
 const assumedMarket=kind==='rent'||currentMarket(r);
 const decision=assess(r,{kind,duplicate:duplicateText[exactDesc(r)]>1,indexApproved:Boolean(existing),marketApproved:assumedMarket});
 const origin=r.provider || String(r.external_id||'').split(':')[0] || r.source || 'sem_origem';
 const cross=kind==='sale'?Boolean(r.external_id&&rentalRefs.has(r.external_id)):Boolean(r.external_id&&saleRefs.has(r.external_id));
 return {uuid:r.id,kind,origin,uf:r.state||'',municipio:r.city||'',estado_comercial:decision.commercial?'ativo_sem_bloqueio_registrado':'revisar',status_fornecedor:r.provider_status||'',
  preco:kind==='rent'?r.rent_price:r.price,metragem:r.area,quartos:r.bedrooms,banheiros:r.bathrooms,vagas:r.parking_spaces,caracteristicas:Array.isArray(r.features)?r.features.length:0,
  fotos_https:decision.imageCount,foto_qualidade:'inspecao_visual_pendente',descricao_chars:clean(r.description).length,descricao_duplicada:duplicateText[exactDesc(r)]>1,
  mesma_ref_duas_bases:cross,url_sitemap:existing||'',urls_gsc:historical.join(' | '),bloqueios_atuais:legacy.join(' | '),
  candidato_resolucao:decision.resolve,candidato_catalogo_sp_es:decision.catalog,candidato_qualidade:decision.quality,aprovacao_indexacao:decision.index,
  motivos_dry_run:decision.reasons.join(' | ')};
});
const split=kind=>result.filter(x=>x.kind===kind);
const summary=kind=>{
 const rows=split(kind),excluded=rows.filter(x=>!x.url_sitemap);
 return {active:rows.length,sitemap:rows.length-excluded.length,reasonsOverlap:counted(excluded,x=>x.bloqueios_atuais.split(' | ').filter(Boolean)),
  reasonsFirst:counted(excluded,x=>x.bloqueios_atuais.split(' | ')[0]||'sem_bloqueio_atual'),origins:counted(rows,x=>x.origin),byState:counted(rows,x=>x.uf||'sem_uf'),byCity:counted(rows,x=>x.uf+'/'+x.municipio),
  photoBands:counted(rows,x=>x.fotos_https===0?'zero':x.fotos_https<3?'1–2':'3+'),
  noPrice:rows.filter(x=>!positive(x.preco)).length,noArea:rows.filter(x=>!positive(x.metragem)).length,shortDescription:rows.filter(x=>x.descricao_chars<200).length,
  exactDuplicate:rows.filter(x=>x.descricao_duplicada).length,crossReferences:rows.filter(x=>x.mesma_ref_duas_bases).length,
  resolveCandidates:rows.filter(x=>x.candidato_resolucao).length,resolveOutsideSitemap:excluded.filter(x=>x.candidato_resolucao).length,
  catalogCandidates:rows.filter(x=>x.candidato_catalogo_sp_es).length,qualityCandidates:rows.filter(x=>x.candidato_qualidade).length,
  qualityOutsideSitemap:excluded.filter(x=>x.candidato_qualidade).length};
};
const currentByUrl=new Map((await load(httpAudit)).map(x=>[x.url,x.status]));
const historical=history.filter(r=>lastUuid(r.page)).map(r=>{
 const id=lastUuid(r.page),known=inventory.get(id);
 return {url:r.page,uuid:id,status:currentByUrl.get(r.page)||null,impressions:r.impressions,clicks:r.clicks,
   cadastro_publico_visivel:Boolean(known),candidato_resolucao:result.some(x=>x.uuid===id&&x.candidato_resolucao)};
});
const brooklin=inventory.get('c8f11027-c3fa-49c5-93fc-a3622167251e');
const csv=k=>'﻿'+[Object.keys(k[0]).join(';'),...k.map(row=>Object.values(row).map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';'))].join('\n')+'\n';
await writeFile(resolve(output,'inventario-classificado.csv'),csv(result));
await writeFile(resolve(output,'urls-historicas.csv'),csv(historical));
await writeFile(resolve(output,'resumo.json'),JSON.stringify({sales:summary('sale'),rentals:summary('rent'),historical:{urls:historical.length,broken:historical.filter(x=>x.status===404).length,candidates:historical.filter(x=>x.status===404&&x.candidato_resolucao).length},brooklin:result.find(x=>x.uuid===brooklin?.id)},null,2));
if(brooklin)await writeFile(resolve(output,'rascunho-brooklin.json'),JSON.stringify(draftEditorial(brooklin),null,2));
