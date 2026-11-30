import test from 'node:test';
import assert from 'node:assert/strict';
import {proposeRevision} from './editorial-engine.mjs';

const uuid='c8f11027-c3fa-49c5-93fc-a3622167251e';
const other='31b952cf-e3e8-4cd9-a072-64adc1052842';
const observedAt='2026-11-30T14:00:00Z';
const absent={status:'checked_absent',source:'NonStop API',sourcePath:'property.description',observedAt};
const facts=Object.entries({area:213,city:'São Paulo',neighborhood:'Brooklin',bedrooms:3,bathrooms:4,parking_spaces:0,
  features:['SACADA','PISCINA_PRESUMIDA']}).map(([field,value])=>({field,value,source:'NonStop',sourcePath:field,observedAt}));
const input={uuid,operation:'sale',facts,originalLookup:absent};
test('requires explicit source observations before generating',()=>{
 assert.equal(proposeRevision({...input,originalLookup:null}).status,'source_review_needed');
 assert.equal(proposeRevision({...input,originalLookup:{status:'checked_absent'}}).status,'source_review_needed');
});
test('preserves and hashes original rather than generating a replacement',()=>{
 const original=' Apartamento com vista informada no texto original. ';
 const r=proposeRevision({...input,originalLookup:{...absent,status:'found',text:original}});
 assert.equal(r.text,original.trim());assert.equal(r.kind,'original_recovery');assert.equal(r.originalHash.length,64);
 assert.equal(r.provenance.length,0);
});
test('requires verifiable distinct material; ignores unsupported features and zero values',()=>{
 const r=proposeRevision(input);
 assert.equal(r.status,'editorial_review_needed');
 assert.match(r.text,/213 m²/);assert.match(r.text,/sacada/);assert.doesNotMatch(r.text,/piscina|vaga|disponível|suíte/);
 assert.equal(proposeRevision({...input,facts:facts.slice(0,2)}).status,'insufficient_verified_facts');
});
test('links immutable revisions and flags normalized duplicates',()=>{
 const a=proposeRevision(input);
 assert.equal(proposeRevision({...input,previous:a}).status,'unchanged');
 assert.equal(proposeRevision({...input,priorTexts:[{uuid:other,text:a.text.toUpperCase()}]}).status,'duplicate_review_needed');
 const next=proposeRevision({...input,previous:a,facts:facts.map(item=>item.field==='area'?{...item,value:214}:item)});
 assert.equal(next.revision,2);assert.equal(next.previousHash,a.hash);assert.notEqual(next.hash,a.hash);
 assert.throws(()=>proposeRevision({...input,previous:{...a,uuid:other}}),/invalid_previous_revision/);
});
test('holds original containing supplier contact for review',()=>{
 assert.equal(proposeRevision({...input,originalLookup:{...absent,status:'found',text:'Fale com contato@exemplo.com'}}).status,'original_review_needed');
});

test('persists the complete revision chain and reruns without duplicating editions',async()=>{
 const {mkdtemp,readFile,rm}=await import('node:fs/promises');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const {runEditorialBatch}=await import('./editorial-journal.mjs');
 const dir=await mkdtemp(join(tmpdir(),'yincorp-editorial-'));
 const file=join(dir,'journal.jsonl');
 try {
  assert.equal((await runEditorialBatch([input],file))[0].revision,1);
  assert.equal((await runEditorialBatch([input],file))[0].status,'unchanged');
  const changed={...input,originalLookup:{...absent,status:'found',text:'Descrição original recuperada.'}};
  assert.equal((await runEditorialBatch([changed],file))[0].revision,2);
  const [first,second]=((await readFile(file,'utf8')).trim().split('\n')).map(JSON.parse);
  assert.equal(second.previousHash,first.hash);
  assert.equal(second.kind,'original_recovery');
 } finally { await rm(dir,{recursive:true,force:true}); }
});
