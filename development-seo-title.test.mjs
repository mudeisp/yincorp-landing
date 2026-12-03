import test from 'node:test';
import assert from 'node:assert/strict';
import {renderDevelopment} from './.portal-shared/render.js';

const origin='https://www.yincorp.com.br';
function render({state='SP',city='São Paulo',name='Projeto Exemplo',token='orulo-72361',area='24,77 a 53,98 m²',price=805242.98,preview=false,unit}={}) {
  const path=`/${state.toLowerCase()}/cidade/empreendimento/projeto--${token}`;
  const url=origin+path+(unit ? `/tipologia/${unit.id}` : '');
  const project={state,city,name,path,token,area,price,description:'',neighborhood:'Centro',bedrooms:'Sob consulta',parking:'Sob consulta',suites:'Sob consulta',details:{amenities:[],unitAmenities:[],plans:[]},units:[],photos:[]};
  const body=renderDevelopment({project,route:{kind:unit?'unit':'development'},unit,canonical:url,origin,preview});
  return {body,title:body.match(/<title>(.*?)<\/title>/)[1],url};
}
test('SEO title uses exact listed price and range; H1 and canonical stay put',()=>{
  const {body,title,url}=render();
  assert.equal(title,'Projeto Exemplo | 24,77 a 53,98 m² | A partir de R$ 805.242,98 | Consulte hoje');
  assert.equal(body.match(/<h1\b[^>]*>(.*?)<\/h1>/s)[1].replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim(),'Projeto Exemplo');
  assert.ok(body.includes(`rel="canonical" href="${url}"`));
  assert.match(body,/property="og:title" content="Projeto Exemplo em São Paulo \| Yincorp"/);
});
test('other states use the same template and missing data is handled independently',()=>{
  assert.equal(render({state:'ES',city:'Vitória',price:null}).title,'Projeto Exemplo | 24,77 a 53,98 m² | Consulte o valor | Consulte hoje');
  assert.equal(render({state:'PR',city:'Curitiba',area:'Sob consulta',price:600000}).title,'Projeto Exemplo | A partir de R$ 600.000 | Consulte hoje');
  const {title,body}=render({state:'PE',city:'Recife',area:null,price:0,preview:true});
  assert.equal(title,'Projeto Exemplo | Consulte o valor | Consulte hoje');
  assert.match(body,/name="robots" content="noindex,follow"/);
});
test('Arte Itaim and unit-detail titles stay unchanged',()=>{
  assert.equal(render({token:'orulo-38588',name:'Arte Itaim'}).title,'Arte Itaim em São Paulo | Yincorp');
  assert.equal(render({unit:{id:'42',area:50,price:600000}}).title,'Projeto Exemplo — 50 m² em São Paulo | Yincorp');
});
test('project names are escaped in the served title',()=>{
  assert.match(render({name:'A & B <3'}).title,/^A &amp; B &lt;3 \|/);
});
