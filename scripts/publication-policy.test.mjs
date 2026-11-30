import test from 'node:test';
import assert from 'node:assert/strict';
import {assess,draftEditorial,resolveRegisteredListing,routing} from './publication-policy.mjs';
const id='c8f11027-c3fa-49c5-93fc-a3622167251e';
const canonical='/sp/sao-paulo/imovel/apartamento-para-venda-em-brooklin-com-3-quartos-sendo-3-suites-213m--'+id;
const alias='/sp/sao-paulo/imovel/alias-verificado--'+id;
const record={id,active:true,state:'SP',city:'São Paulo',neighborhood:'Brooklin',provider_status:'SEM_OBSERVACOES',operation:'VENDA',title:'Apartamento no Brooklin',description:'',price:4131000,area:213,bedrooms:3,bathrooms:4,image_url:'https://example.com/photo.jpg'};
const identity={uuid:id,canonical,aliases:[alias]};
const decide=(data={})=>resolveRegisteredListing({route:canonical,record,identity,approval:{commercial:true,market:true,index:true},...data});
test('short description never blocks an approved canonical listing, but it does prevent index and sitemap',()=>{
 const r=decide();
 assert.equal(r.status,200);assert.equal(r.canonical,canonical);assert.equal(r.noindex,true);assert.equal(r.sitemap,false);
 assert.equal(assess(record).resolve,true);assert.equal(assess(record).catalog,false);
});
test('without commercial approval, the registered identity stays unpublished',()=>{
 assert.equal(decide({approval:{market:true}}).status,404);
 assert.equal(decide({record:{...record,active:false}}).status,404);
 assert.equal(decide({record:{...record,provider_status:'VENDIDO'}}).status,404);
 assert.equal(decide({record:{...record,id:'other'}}).status,404);
});
test('only verified aliases redirect; permanent withdrawal and provider failure are distinct',()=>{
 assert.equal(decide({route:alias,search:'?gclid=fixture&utm_medium=cpc'}).location,canonical+'?gclid=fixture&utm_medium=cpc');
 assert.equal(decide({route:'/otro'}).status,404);
 assert.equal(decide({identity:{...identity,withdrawn:true},record:null}).status,410);
 assert.equal(decide({sourceUnavailable:true}).status,503);
 assert.equal(routing({exists:false}).status,404);
});
test('index and sitemap require editorial quality and explicit approval',()=>{
 const rich={...record,description:'Informações do imóvel. '.repeat(15),media:['https://example.com/2.jpg','https://example.com/3.jpg']};
 const pass=decide({record:rich});assert.equal(pass.noindex,false);assert.equal(pass.sitemap,true);
 assert.equal(decide({record:rich,identity:{...identity,duplicate:true}}).sitemap,false);
 assert.equal(decide({record:rich,approval:{commercial:true,market:true,index:false}}).noindex,true);
});
test('editorial draft is deterministic, versioned and uses only sourced facts',()=>{
 const input={...record,description:'Diferencial não verificável',parking_spaces:0};
 const draft=draftEditorial(input);
 assert.deepEqual(draft,draftEditorial(input));
 assert.equal(draft.status,'draft');assert.equal(draft.provenance.area,213);
 assert.doesNotMatch(draft.text,/su[ií]te|vaga|Diferencial/);
 assert.notEqual(draftEditorial({...input,area:214}).sourceHash,draft.sourceHash);
 assert.equal(input.description,'Diferencial não verificável');
});
