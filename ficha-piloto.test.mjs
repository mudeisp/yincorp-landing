import test from 'node:test';
import assert from 'node:assert/strict';
import {fichaPilot,stockNumbers,stockDock,stockNote} from './.portal-shared/ficha-piloto.js';
const autoral='/sp/sao-paulo/empreendimento/autoral-moema-residencial--orulo-47533';
const arborea='/sp/sao-paulo/empreendimento/arborea-itaim--orulo-18922';
test('Autoral is the only public pilot; Arbórea stays in a preview environment',()=>{
 assert.equal(fichaPilot(autoral,'development',false,'production'),true);
 assert.equal(fichaPilot(arborea,'development',false,'production'),false);
 assert.equal(fichaPilot(arborea,'development',true,'production'),false);
 assert.equal(fichaPilot(arborea,'development',true,'preview'),true);
 assert.equal(fichaPilot(autoral,'unit',false,'production'),false);
 assert.equal(fichaPilot('/sp/sao-paulo/empreendimento/outra-ficha','development',false,'production'),false);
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
 assert.match(icon,/href="https:\/\/wa\.me\/5511992976368"/);
 assert.doesNotMatch(icon,/data-contact/);
 assert.match(icon,/rel="noopener noreferrer"/);
});
