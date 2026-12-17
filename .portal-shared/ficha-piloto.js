const AUTORAL='/sp/sao-paulo/empreendimento/autoral-moema-residencial--orulo-47533';
const ARBOREA='/sp/sao-paulo/empreendimento/arborea-itaim--orulo-18922';
const nf=new Intl.NumberFormat('pt-BR');
export function fichaPilot(path,kind,preview,environment){
  return kind==='development'&&(path===AUTORAL||(path===ARBOREA&&preview===true&&environment==='preview'));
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
export function stockDock(units){
  const result=stockNumbers(units),count=result&&nf.format(result.total);
  const title=result?.total>0?'Estoque disponível':'Consultar estoque';
  return `<div class="yi-contact-dock" role="group" aria-label="Atendimento Yincorp"><a class="yi-stock-cta" href="#tipologias" data-yi-open-units${count!==null?` aria-label="${title}: ${count} unidades informadas no catálogo"`:''}><span>${title}</span>${count!==null?`<strong class="yi-stock-badge">${count}</strong>`:''}</a><button class="yi-whatsapp" type="button" data-contact=""><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 11.9a8.8 8.8 0 0 1-13 7.7L3.3 21l1.4-4.5a8.8 8.8 0 1 1 16.1-4.6Z"/><path d="M8.6 7.8c-.7.2-.9 1.1-.7 1.9.5 2.5 3 5 5.4 5.6.9.2 1.9 0 2.1-.8l.2-.8-2.3-1.1-.7 1c-1.5-.6-2.6-1.8-3.2-3.2l.9-.7-1-2.2Z"/></svg><span>Falar no WhatsApp</span></button></div>`;
}
export function stockNote(units){
  const r=stockNumbers(units);
  const breakdown=r&&units.every(u=>/apartamento|garden/i.test(u.unitType||''))&&r.gardens?`: ${nf.format(r.other)} ${r.other===1?'apartamento':'apartamentos'} e ${nf.format(r.gardens)} ${r.gardens===1?'garden':'gardens'}`:'';
  return `<p class="yi-stock-note">${r?`<strong>${nf.format(r.total)} ${r.total===1?'unidade informada':'unidades informadas'} no catálogo${breakdown}.</strong> `:''}Disponibilidade e valores sujeitos à confirmação com a Yincorp.</p>`;
}
