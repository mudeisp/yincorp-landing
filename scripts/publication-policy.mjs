import {createHash} from 'node:crypto';

export const POLICY_VERSION = 'yincorp-publication-dry-run-v1';
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const restricted = /(?:https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?55\s*)?\(?\d{2}\)?[\s.-]*9?\d{4}[\s.-]*\d{4})/i;
const terminal = /\b(?:vendid[oa]|alugad[oa]|inativ[oa]|indisponivel|reservad[oa]|retirad[oa]|cancelad[oa])\b/;
export const clean = value => String(value ?? '').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
const plain = value => clean(value).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
export const slug = value => plain(value).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const positive = value => Number.isFinite(Number(value)) && Number(value)>0;
export const digest = value => createHash('sha256').update(value).digest('hex');
const validImage = entry => {
  try {
    const u = new URL(typeof entry === 'string' ? entry : entry?.url);
    return u.protocol === 'https:' && !u.username && !u.password ? u.href : '';
  } catch { return ''; }
};
export const photos = row => [...new Set([row.image_url,...(Array.isArray(row.media)?row.media:[])].map(validImage).filter(Boolean))];
export const observedDescription = row => clean(row.description);
export const descriptionHasContact = row => restricted.test(observedDescription(row));

export function assess(row,{kind='sale',duplicate=false,identityConflict=false,indexApproved=false,marketApproved=false}={}){
  const description = observedDescription(row);
  const state=clean(row.state);
  const identity = uuid.test(row.id || '');
  const location = /^[A-Z]{2}$/.test(state) && Boolean(slug(row.city));
  const unavailable = [row.provider_status,...(Array.isArray(row.modalities)?row.modalities:[])].some(value=>terminal.test(plain(value))) ||
    terminal.test(plain(row.title));
  const operationMatches=kind==='rent'?plain(row.operation || 'locacao')==='locacao':row.operation==='VENDA';
  const commercial = row.active===true && operationMatches && !unavailable;
  const resolve = identity && (kind==='rent'||location) && commercial && !identityConflict;
  const hasPrice=positive(kind==='rent'?row.rent_price:row.price),hasArea=positive(row.area);
  const hasHeadline=Boolean(clean(row.title))&&!restricted.test(clean(row.title));
  const imageCount=photos(row).length;
  const catalog = resolve && marketApproved && hasHeadline && imageCount>0;
  const quality = catalog && Boolean(slug(row.neighborhood)) && hasPrice && hasArea && imageCount>=3 &&
    description.length>=200 && !descriptionHasContact(row) && !duplicate;
  const index = quality && indexApproved;
  const reasons = [
    [!identity,'uuid_invalido'],[!location,'localizacao_incompleta'],[row.active!==true,'inativo'],
    [!operationMatches,'operacao_incompativel'],[unavailable,'indisponivel_no_cadastro'],
    [identityConflict,'conflito_identidade'],[!marketApproved,'praca_fora_do_lote'],
    [!hasHeadline,'titulo_ausente_ou_inadequado'],[!hasPrice,'preco_ausente'],[!hasArea,'metragem_ausente'],
    [imageCount===0,'sem_foto_https'],[imageCount<3,'menos_de_tres_fotos_https'],
    [!slug(row.neighborhood),'bairro_ausente'],[description.length<200,'descricao_curta'],
    [descriptionHasContact(row),'contato_no_texto'],[duplicate,'descricao_duplicada'],
    [!indexApproved,'indexacao_sem_aprovacao'],
  ].filter(([condition])=>condition).map(([,reason])=>reason);
  return {resolve,commercial,catalog,index,sitemap:index,quality,imageCount,reasons};
}

export function routing({exists=false,withdrawn=false,temporaryFailure=false,available=false,canonicalPath,requestedPath,verifiedAlias=false,index=false}={}){
  if(temporaryFailure)return {status:503};
  if(withdrawn)return {status:410};
  if(!exists || !available || !canonicalPath)return {status:404};
  if(requestedPath!==canonicalPath)return verifiedAlias?{status:301,location:canonicalPath}:{status:404};
  return {status:200,canonical:canonicalPath,noindex:!index};
}

export function draftEditorial(row,{kind='sale'}={}){
  const facts=[];
  const add=(field,label,format=String)=>{if(positive(row[field])) facts.push({field,value:Number(row[field]),text:format(Number(row[field]),label)});};
  add('area','m²',(value,label)=>`${value.toLocaleString('pt-BR')} ${label}`);
  add('bedrooms','dormitório',(value,label)=>`${value} ${label}${value===1?'':'s'}`);
  add('bathrooms','banheiro',(value,label)=>`${value} ${label}${value===1?'':'s'}`);
  add('parking_spaces','vaga',(value,label)=>`${value} ${label}${value===1?'':'s'}`);
  const priceField=kind==='rent'?'rent_price':'price';
  add(priceField,'',value=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(value));
  const source = Object.fromEntries(['city','state','neighborhood'].filter(key=>clean(row[key])&&!restricted.test(clean(row[key]))).map(key=>[key,clean(row[key])]));
  const detail = facts.filter(item=>item.field!==priceField);
  const price = facts.find(item=>item.field===priceField);
  const location=[source.neighborhood,[source.city,source.state].filter(Boolean).join('/')].filter(Boolean).join(', ');
  const text = [location ? `Imóvel em ${location}.` : '', detail.length ? `O cadastro informa ${detail.map(item=>item.text).join(', ')}.` : '',
    price ? `${kind==='rent'?'Aluguel mensal':'Preço de venda'} informado: ${price.text}.` : 'Valor não informado no cadastro.'].filter(Boolean).join(' ');
  const provenance={...source,...Object.fromEntries(facts.map(({field,value})=>[field,value]))};
  return {propertyId:row.id,kind,policy:POLICY_VERSION,status:'draft',text,provenance,sourceHash:digest(JSON.stringify(provenance))};
}

export function resolveRegisteredListing({route, search='', record, identity, kind='sale', approval, sourceUnavailable=false}){
  if(sourceUnavailable)return routing({temporaryFailure:true});
  if(!identity || !uuid.test(identity.uuid))return routing();
  const canonical=identity.canonical;
  const path=kind==='rent'?`/alugar/imovel/${identity.uuid}`:
    new RegExp(`^/[a-z]{2}/[a-z0-9-]+/imovel/[a-z0-9-]+--${identity.uuid}$`).test(canonical)?canonical:null;
  if(!path||canonical!==path)return routing();
  if(identity.withdrawn===true)return routing({withdrawn:true});
  if(!record || record.id!==identity.uuid)return routing();
  const decision=assess(record,{kind,duplicate:identity.duplicate===true,identityConflict:identity.conflict===true,
    marketApproved:approval?.market===true,indexApproved:approval?.index===true});
  const available=decision.resolve && approval?.commercial===true;
  const verifiedAlias=(identity.aliases||[]).includes(route);
  const response=routing({exists:true,available,canonicalPath:canonical,requestedPath:route,verifiedAlias,index:decision.index});
  if(response.location && typeof search==='string' && /^\?[^\r\n]*$/.test(search))response.location+=search;
  return {...response,
    catalog:available&&decision.catalog,sitemap:available&&decision.sitemap,decision};
}
