const PILOT_PATHS=new Set([
  '/sp/sao-paulo/empreendimento/arte-itaim--orulo-38588',
  '/sp/sao-paulo/empreendimento/ita-studios-residenciais--orulo-72361'
]);
const TIMEZONE='America/Sao_Paulo';
const DAY=86_400_000;
const SOURCE_FIELD='catalog_price_updated_at:raw_data->building->>last_updated_pricetable_at';
const brCalendar=new Intl.DateTimeFormat('en-CA',{timeZone:TIMEZONE,year:'numeric',month:'2-digit',day:'2-digit'});

export const catalogFreshnessPilotPath=path=>PILOT_PATHS.has(path);

// Add the source field to the existing detail lookup, not a new request.
// Listing, comparison, and sitemap queries keep their existing projections.
export function freshnessDetailLookup(path) {
  const sep=path.indexOf('?');
  if(sep<0 || path.slice(0,sep)!=='properties')return path;
  const params=new URLSearchParams(path.slice(sep+1));
  const fields=params.get('select')?.split(',') || [];
  if(!params.get('id')?.startsWith('in.(') || !fields.includes('status:raw_data->building->>status') || fields.includes(SOURCE_FIELD))return path;
  params.set('select',[...fields,SOURCE_FIELD].join(','));
  return `properties?${params}`;
}

function parseSourceDate(value) {
  if(typeof value!=='string')return null;
  const m=/^(\d{2})\/(\d{2})\/(\d{4})(?: (?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d)?$/.exec(value.trim());
  if(!m)return null;
  const [,day,month,year]=m;
  if(Number(year)<2000)return null;
  const ms=Date.UTC(Number(year),Number(month)-1,Number(day));
  const iso=`${year}-${month}-${day}`;
  return new Date(ms).toISOString().slice(0,10)===iso?{ms,iso,display:`${day}/${month}/${year}`}:null;
}

export function catalogFreshness(units=[],now=new Date()) {
  const d=Object.fromEntries(brCalendar.formatToParts(now).map(p=>[p.type,p.value]));
  const today=Date.UTC(Number(d.year),Number(d.month)-1,Number(d.day));
  let latest=null;
  for(const unit of units){
    const value=parseSourceDate(unit.catalog_price_updated_at);
    if(value && value.ms<=today && (!latest || value.ms>latest.ms))latest=value;
  }
  if(!latest)return null;
  return {...latest,days:(today-latest.ms)/DAY};
}

const formatPrice=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',minimumFractionDigits:0,maximumFractionDigits:2});
const formatArea=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2});
function referenceArea(units){
  const areas=units.map(unit=>Number(unit.area)).filter(area=>Number.isFinite(area)&&area>0);
  if(!areas.length)return '';
  const low=Math.min(...areas),high=Math.max(...areas);
  return `<span>${formatArea.format(low)}${low===high?'':` a ${formatArea.format(high)}`} m²</span> · `;
}


export function renderCatalogFreshness(project,now=new Date()) {
  const price=Number(project.price);
  if(!catalogFreshnessPilotPath(project.path) || !Number.isFinite(price) || price<=0)return '';
  const units=project.units || [];
  const matchingUnits=units.filter(unit=>Math.round(Number(unit.price)*100)===Math.round(price*100));
  const value=catalogFreshness(matchingUnits,now);
  let update='';
  if(value){
    const {days,iso,display}=value;
    const label=days===0?'Atualizado hoje':days===1?'Atualizado ontem':days<=30?`Atualizado há ${days} dias`:`Atualizado em ${display}`;
    update=` · <time datetime="${iso}" title="Data da tabela de preços Órulo: ${display}">${label}</time>`;
  }
  return `<p class="property-catalog-date" style="font:inherit;font-size:.95rem;line-height:1.4;margin:.55rem 0">${referenceArea(units)}<strong>A partir de ${formatPrice.format(price)}</strong>${update}</p>`;
}
