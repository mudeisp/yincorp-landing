// Derive a route-specific client from the verified portal source. Other routes
// keep the exact original client and the same lead endpoint.
export function makeFichaPilotClient(source){
  const oldImport="import { submitInterest } from './portal-contact.js';";
  const finish='feedback.append(link);button.hidden=true;';
  for(const marker of [oldImport,finish]){
    if(source.split(marker).length!==2)throw new Error('Pinned portal client changed; review the contact adapter.');
  }
  return source
    .replace(oldImport,"import { submitInterest } from './ficha-piloto-lead.js';")
    .replace(finish,`if(savedLead.yincorpContact){
      link.href=savedLead.yincorpContact.href;
      if(savedLead.yincorpContact.table)link.textContent='Pedir tabela no WhatsApp ↗';
    }
    ${finish}`);
}
