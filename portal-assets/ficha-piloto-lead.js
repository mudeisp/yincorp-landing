import {submitInterest as saveContact} from './portal-contact.js';
import {contactMessage,contactReference,contactUrl} from './ficha-contact-message.js';

const attempts=new Map();
export function createFichaLeadSubmit({
  save=saveContact,
  getPurpose=()=>globalThis.document?.getElementById('portal-lead')?.dataset.contactPurpose,
  makeReference=contactReference,
  refs=new Map()
}={}){
  return async function submitInterest(payload){
    const table=getPurpose()==='table';
    const key=payload.lead_event_id?`${payload.lead_event_id}:${table?'table':'info'}`:null;
    let reference=key&&refs.get(key);
    if(!reference){
      reference=makeReference();
      if(key){
        refs.set(key,reference);
        if(refs.size>64)refs.delete(refs.keys().next().value);
      }
    }
    const text=contactMessage(payload.empreendimento,{table,reference});
    // Preserve existing attribution, selection and event ID; only the message is formatted.
    // The active app's Ynteligencia email template reads lead_summary, not mensagem.
    const summary=payload.lead_summary?`${text} | ${payload.lead_summary}`:text;
    const result=await save({...payload,mensagem:text,lead_summary:summary});
    return {...result,yincorpContact:{href:contactUrl(text),table,reference}};
  };
}
export const submitInterest=createFichaLeadSubmit({refs:attempts});
