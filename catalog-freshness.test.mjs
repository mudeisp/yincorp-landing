import assert from 'node:assert/strict';
import test from 'node:test';
import {catalogFreshness,renderCatalogFreshness,freshnessDetailLookup} from './lib/catalog-freshness.js';

const path='/sp/sao-paulo/empreendimento/arte-itaim--orulo-38588';
const now=new Date('2026-12-03T02:59:00Z'); // Dec 2 in São Paulo.
const unit=(value,price=1850000)=>({catalog_price_updated_at:value,price});
const badge=(date,at=now)=>renderCatalogFreshness({path,price:1850000,units:[unit(date)]},at);

test('relative text advances with the São Paulo calendar and carries an absolute date',()=>{
  assert.match(badge('29/11/2026 11:00:00'),/A partir de R\$\s1\.850\.000<\/strong> · <time datetime="2026-11-29"[^>]*>Atualizado há 3 dias/);
  assert.match(badge('02/12/2026 16:00:00'),/Atualizado hoje/);
  assert.match(badge('02/12/2026 16:00:00',new Date('2026-12-03T03:01:00Z')),/Atualizado ontem/);
  assert.match(badge('01/10/2026 09:54:36'),/<time datetime="2026-10-01"[^>]*>Atualizado em 01\/10\/2026/);
});

test('range follows live residential configurations, never invented marketing areas',()=>{
  const project={path,price:1850000,units:[
    {...unit('29/11/2026',1850000),area:48},
    {...unit('01/12/2026',2100000),area:93},
    {price:9999999,area:'invalid'}
  ]};
  assert.match(renderCatalogFreshness(project,now),/<span>48 a 93 m²<\/span> · <strong>A partir de R\$\s1\.850\.000<\/strong> · <time datetime="2026-11-29"/);
  assert.match(renderCatalogFreshness({...project,units:[{...unit('29/11/2026',1850000),area:24.77}]},now),/24,77 m²/);
  assert.doesNotMatch(renderCatalogFreshness({...project,units:[unit('29/11/2026')]},now),/m²/);
});

test('do not show future, malformed, absent or Supabase-only timestamps',()=>{
  for(const input of ['03/12/2026 01:00:00','31/11/2026 00:00:01','01/12/2026 45:20:00','<script>','',undefined])assert.doesNotMatch(badge(input),/<time|Atualizado/);
  assert.equal(renderCatalogFreshness({path,price:1850000,units:[unit('01/12/2026',2100000)]},now).includes('<time'),false);
  assert.equal(renderCatalogFreshness({path,price:0,units:[unit('01/12/2026')]},now),'');
  assert.equal(catalogFreshness([{updated_at:'2026-12-02T00:00:00Z'}],now),null);
  assert.equal(catalogFreshness([unit('01/11/2026'),unit('20/11/2026')],now).iso,'2026-11-20');
  assert.equal(renderCatalogFreshness({path:path.replace('arte-itaim--orulo-38588','other'),units:[unit('01/12/2026')]},now),'');
});

test('source projection is limited to an existing detail query and idempotent',()=>{
  const detail='properties?select=id,status%3Araw_data-%3Ebuilding-%3E%3Estatus&id=in.%281%29';
  const amended=freshnessDetailLookup(detail);
  assert.match(new URLSearchParams(amended.split('?')[1]).get('select'),/catalog_price_updated_at:raw_data->building->>last_updated_pricetable_at/);
  assert.equal(freshnessDetailLookup(amended),amended);
  for(const input of ['portal_development_index?select=*','properties?select=*','properties?select=id&id=in.%281%29']) assert.equal(freshnessDetailLookup(input),input);
});
