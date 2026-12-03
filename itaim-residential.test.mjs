import test from 'node:test';
import assert from 'node:assert/strict';
import {enhanceItaimResidential} from './lib/itaim-residential.js';

const route='/sp/sao-paulo/itaim-bibi';
const canonical='<link rel="canonical" href="https://www.yincorp.com.br'+route+'">';
const catalog='<section id="empreendimentos" class="catalog-section wrap"><p>Catálogo existente</p></section>';
const input='<!doctype html><html><head>'+canonical+'<meta name="robots" content="index,follow"></head><body><main>'+catalog+'</main></body></html>';

test('primeira página: três grupos antes dos resultados, com nove links canônicos e apenas residenciais',()=>{
  const output=enhanceItaimResidential(input,route,new URLSearchParams('utm_source=teste'));
  assert.match(output,/Compactos residenciais/);
  assert.match(output,/Prontos de alto padrão/);
  assert.match(output,/Em construção e breves lançamentos/);
  const links=[...output.matchAll(/href="(\/sp\/sao-paulo\/empreendimento\/[^"]+)"/g)].map(match=>match[1]);
  assert.equal(links.length,9);
  assert.equal(new Set(links).size,9);
  assert.ok(links.includes('/sp/sao-paulo/empreendimento/oscar-itaim-residencial--orulo-18850'));
  assert.doesNotMatch(output,/\bNR\b|não residencial|R\$/);
  assert.match(output,/266 m²/);
  assert.equal((output.match(/Disponibilidade não confirmada/g)||[]).length,2);
  assert.ok(output.indexOf('id="comparar-residenciais-itaim"')<output.indexOf(catalog));
  assert.ok(output.includes(canonical));
  assert.ok(output.includes('<meta name="robots" content="index,follow">'));
  assert.equal(enhanceItaimResidential(output,route),output);
});

test('outras rotas, filtros, paginação e respostas não HTML ficam intactos',()=>{
  for(const candidate of ['/sp','/sp/sao-paulo','/sp/sao-paulo/moema','/sitemap.xml']){
    assert.equal(enhanceItaimResidential(input,candidate),input);
  }
  for(const query of ['pagina=2','ordem=preco-asc','q=Oscar','preco=1000000','quartos=2','bairro=moema','cidade=sao-paulo']){
    assert.equal(enhanceItaimResidential(input,route,new URLSearchParams(query)),input);
  }
  for(const body of [null,'{}','<!doctype html><html><head></head><main></main></html>']){
    assert.equal(enhanceItaimResidential(body,route),body);
  }
});
