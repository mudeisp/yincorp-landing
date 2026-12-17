import test from 'node:test';
import assert from 'node:assert/strict';
import {fichaPilot,stockNumbers,stockDock,stockNote} from './.portal-shared/ficha-piloto.js';
const autoral='/sp/sao-paulo/empreendimento/autoral-moema-residencial--orulo-47533';
const arborea='/sp/sao-paulo/empreendimento/arborea-itaim--orulo-18922';
test('the public pilot is limited to Autoral, Arbórea and Emiie residential listings',()=>{
 const emiie='/sp/sao-paulo/empreendimento/emiie-residencial--orulo-66293';
 for(const path of [autoral,arborea,emiie]){
  assert.equal(fichaPilot(path,'development'),true);
  assert.equal(fichaPilot(path,'unit'),false);
  assert.equal(fichaPilot(path+'/tipologia/fixture','development'),false);
 }
 assert.equal(fichaPilot('/sp/sao-paulo/empreendimento/emiie-studios--orulo-66331','development'),false);
 assert.equal(fichaPilot('/sp/sao-paulo/empreendimento/outra-ficha','development'),false);
});
test('stock sums positive quantities instead of configurations or total built',()=>{
 const units=[{stock:56,unitType:'Apartamento'},{stock:3,unitType:'Garden'},{stock:1,unitType:'Garden'},{stock:1,unitType:'Garden'}];
 assert.deepEqual(stockNumbers(units),{total:61,other:56,gardens:5});
 assert.match(stockDock(units),/61 unidades informadas/);
 assert.match(stockNote(units),/56 apartamentos e 5 gardens/);
 assert.match(stockDock(units),/data-contact=""/);
 assert.doesNotMatch(stockDock(units),/<form/);
 assert.equal(stockNumbers([{stock:null},{stock:12}]),null);
 assert.equal(stockNumbers([{stock:-1}]),null);
 assert.doesNotMatch(stockDock([{stock:null}]),/yi-stock-badge/);
 assert.match(stockDock([{stock:0}]),/Consultar estoque/);
});

test('table request and icon are separate controls and keep the existing contact handler',()=>{
 const dock=stockDock([{stock:61,unitType:'Apartamento'}]);
 assert.match(dock,/>Estoque disponível</);
 assert.match(dock,/<button class="yi-table-cta" type="button" data-contact="" data-contact-intent="table">Receber tabela<\/button>/);
 const icon=/<a class="yi-whatsapp yi-whatsapp-icon"[^>]+>/.exec(dock)?.[0];
 assert.ok(icon);
 assert.match(icon,/href="https:\/\/wa\.me\/5511992976368\?text=/);
 assert.doesNotMatch(icon,/data-contact/);
 assert.match(icon,/rel="noopener noreferrer"/);
});

test('direct WhatsApp uses the development and a 12-character reference', async()=>{
 const {contactMessage,contactUrl,contactReference}=await import('./portal-assets/ficha-contact-message.js');
 const ref=contactReference({randomUUID:()=> 'aabbccdd-eeff-4a11-8000-000000000000'});
 assert.equal(ref,'AABBCCDDEEFF');
 const text=contactMessage('Autoral Moema - Residencial',{reference:ref});
 assert.equal(text,'Olá! Tenho interesse no Autoral Moema Residencial que vi na Yincorp. Gostaria de mais informações.\nRef AABBCCDDEEFF');
 assert.equal(new URL(contactUrl(text)).searchParams.get('text'),text);
});
test('form sends the same reference and message to the existing lead API and the continuation',async()=>{
 const {createFichaLeadSubmit}=await import('./portal-assets/ficha-piloto-lead.js');
 const captured=[];let builds=0;
 const submit=createFichaLeadSubmit({getPurpose:()=> 'table',makeReference:()=>{builds++;return 'AABBCCDDEEFF';},save:async p=>{captured.push(p);return {supabase:true,success:true,lead_id:'fixture'};}});
 const input={empreendimento:'Autoral Moema - Residencial',property_id:'fixture-1',lead_event_id:'fixture-event',mensagem:'original'};
 const first=await submit(input);
 const second=await submit(input);
 assert.equal(builds,1);
 assert.equal(first.yincorpContact.href,second.yincorpContact.href);
 assert.equal(captured[0].lead_event_id,'fixture-event');
 assert.equal(captured[0].property_id,'fixture-1');
 assert.equal(captured[0].mensagem,new URL(first.yincorpContact.href).searchParams.get('text'));
 assert.equal(captured[0].lead_summary,captured[0].mensagem);
 assert.match(captured[0].mensagem,/tabela de preços atualizada\.\nRef AABBCCDDEEFF$/);
 assert.equal(input.mensagem,'original');
});
