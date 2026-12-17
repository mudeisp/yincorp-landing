export const WHATSAPP_PHONE='5511992976368';
export function contactReference(random=globalThis.crypto){
  if(typeof random?.randomUUID==='function'){
    return random.randomUUID().replaceAll('-','').slice(0,12).toUpperCase();
  }
  return Array.from(random.getRandomValues(new Uint8Array(6)),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
}
export function contactMessage(name,{table=false,reference}={}){
  const development=String(name||'').replace(/\s+/g,' ').trim().replace(/\s+-\s+Residencial$/i,' Residencial');
  const opening=development?`Olá! Tenho interesse no ${development} que vi na Yincorp.`:'Olá! Vim pela Yincorp.';
  const ask=table?'Gostaria de receber a tabela de preços atualizada.':'Gostaria de mais informações.';
  return `${opening} ${ask}${/^[0-9A-F]{12}$/.test(reference||'')?`\nRef ${reference}`:''}`;
}
export function contactUrl(message){
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
}
