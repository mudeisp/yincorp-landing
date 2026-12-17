(()=>{'use strict';
const context=document.querySelector('#portal-data');let ctx;try{ctx=JSON.parse(context?.textContent||'{}')}catch{return}
if(!['development','unit','rental_property','investment-story'].includes(ctx.kind))return;
const pilot=document.querySelector('#yi-layout-motor-anchor');const anchor=pilot||document.querySelector('#investment-motor-anchor,#essencia,.rental-essence,.property-keyfacts,.property-facts');const initial=document.querySelector('#yincorp-intelligence.ynti-launch');
if(!anchor&&!initial)return;
const root=initial||document.createElement('section');root.id='yincorp-intelligence';if(!initial)root.className='ynti';root.setAttribute('aria-label','Outras possibilidades para sua escolha');
if(!initial)root.innerHTML='<div class="ynti-head"><div><small>✳ YINCORP INTELLIGENCE</small><h2>Enquanto você conhece este imóvel…</h2><p>Conectamos alternativas para ampliar sua perspectiva.</p></div><span class="ynti-live">Preparando sua análise</span></div><div class="ynti-content" hidden></div>';
if(!initial)anchor.after(root);const content=root.querySelector('.ynti-content'),live=root.querySelector('.ynti-live');
const num=(v,d=0)=>v==null?'A confirmar':Number(v).toLocaleString('pt-BR',{maximumFractionDigits:d});const cash=v=>v==null?'A confirmar':'R$ '+num(v);
const text=(tag,value,cls)=>{const e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e};
const markets=new Set((document.currentScript?.dataset.markets||'').split(','));
const safePath=p=>{const sale=typeof p==='string'&&/^\/([a-z]{2})\/[a-z0-9-]+\/empreendimento\/[a-z0-9-]+(?:\/tipologia\/[a-f0-9-]{36})?$/.exec(p);return p==='/es/vitoria/investimento-airbnb'||Boolean(sale&&markets.has(sale[1]))||typeof p==='string'&&/^\/alugar\/imovel\/[a-f0-9-]{36}$/.test(p)};
const path=location.pathname;let payload=null,started=false,paused=false,step=0,elapsed=0,last=0,priority='geral';const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),25000);
const loading=initial?Promise.resolve().then(()=>{payload=JSON.parse(initial.querySelector('#ynti-launch-data').textContent)}):fetch('/api/intelligence?'+new URLSearchParams({path}),{signal:controller.signal,credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('unavailable');return r.json()}).then(data=>{if(!data.base||!Array.isArray(data.items))throw Error('invalid');payload=pilot?{...data,items:data.items.filter(i=>i.usage==='residential'&&i.neighborhood===data.base.neighborhood)}:data;return data}).finally(()=>clearTimeout(timeout));loading.catch(()=>{if(!started)root.hidden=true});
const investment=ctx.kind==='investment-story';if(investment){root.querySelector('h2').textContent='Uma seleção. Diferentes caminhos para investigar.';root.querySelector('.ynti-head p').textContent='Capital, área e prazo se conectam automaticamente; sem formulário ou simulador.';}
let back;try{back=JSON.parse(sessionStorage.getItem('ynt-intelligence-return')||'null')}catch{}
if(back&&back.to===path&&safePath(back.from)&&Date.now()-back.at<1800000){const nav=text('nav','', 'ynti-return');nav.setAttribute('aria-label','Sua comparação');nav.append(text('span','Você veio de '+String(back.name||'outro imóvel').slice(0,100)));const a=text('a','Voltar à comparação ↗');a.href=back.from+'#yincorp-intelligence';nav.append(a);const first=document.querySelector('main');first?.prepend(nav)}
function link(item,label,remember=true){const a=text('a',label,'ynti-link');a.href=safePath(item.path)?item.path:'#';if(remember)a.addEventListener('click',()=>{try{sessionStorage.setItem('ynt-intelligence-return',JSON.stringify({from:path,to:item.path,name:payload.base.name,at:Date.now()}))}catch{}});return a}
function sameArea(a,b){return a.city===b.city&&a.neighborhood===b.neighborhood}
function explain(item){const base=payload.base,rent=payload.kind==='rent';const diff=item.price-base.price;let why=investment?'Configuração compacta em Vitória. A seleção reúne faixas de preço e bairros diferentes.':sameArea(item,base)?'Mesmo bairro e faixa de valor.':'Mesmo município e faixa de valor; outro bairro.';
let gain='Aluguel '+(diff<=0?cash(-diff)+' menor':cash(diff)+' maior')+' que o imóvel aberto.';
if(!rent)gain='Preço '+(diff<=0?cash(-diff)+' menor':cash(diff)+' maior')+' que a configuração de referência.';
if(base.area&&item.area)gain+=' '+num(Math.abs(item.area-base.area),2)+' m² '+(item.area>=base.area?'a mais.':'a menos.');
let trade=rent?'Compare trajeto, garantias e estado atual do imóvel.':'Compare planta, tipologia, estágio e prazo contratual.';
if(rent&&base.subtotal!==null&&item.subtotal!==null){const d=item.subtotal-base.subtotal;trade='Aluguel + condomínio: '+cash(item.subtotal)+'/mês, '+cash(Math.abs(d))+(d<=0?' abaixo':' acima')+' do imóvel aberto. Sem IPTU e demais encargos.'}
if(item.bedrooms!==null&&base.bedrooms!==null&&item.bedrooms<base.bedrooms)trade+=' Oferece menos dormitórios.';
if(investment)trade+=' Autorização para locação curta e custos de operação não verificados.';return {why,gain,trade}}
function conclusion(){const base=payload.base,list=payload.items;if(!list.length)return 'Não encontramos alternativas compatíveis neste recorte. Você pode continuar pelas configurações e pelo atendimento deste imóvel.';
let pool=investment?[base,...list]:list.slice();if(priority==='prazo')pool.sort((a,b)=>{const ready=p=>/pronto|entregue|conclu/i.test(p.status)?0:1;const date=p=>p.delivery?Date.parse(p.delivery.split('/').reverse().join('-')):Infinity;return ready(a)-ready(b)||date(a)-date(b)||a.price-b.price});if(priority==='espaco')pool.sort((a,b)=>(b.area??-1)-(a.area??-1));if(priority==='quartos')pool.sort((a,b)=>(b.bedrooms??-1)-(a.bedrooms??-1));if(priority==='custo')pool=pool.filter(i=>payload.kind!=='rent'||i.subtotal!==null).sort((a,b)=>(payload.kind==='rent'?a.subtotal:a.price)-(payload.kind==='rent'?b.subtotal:b.price));
const item=pool[0];if(!item)return 'Há encargos não informados. Confirme condomínio e periodicidade do IPTU para comparar o custo mensal.';
if(investment&&priority==='geral'){const capital=[base,...list].slice().sort((a,b)=>a.price-b.price)[0];const area=[base,...list].slice().filter(p=>p.area).sort((a,b)=>b.area-a.area)[0];return capital.name+' tem o menor capital de compra neste recorte: '+cash(capital.price)+'. '+(area?area.name+' oferece a maior área de referência: '+num(area.area,2)+' m². ':'')+'São critérios diferentes, não um ranking de retorno. Confirme prazo, regras de uso e custos antes de definir a operação.';}if(investment&&priority==='custo')return item.name+' exige o menor capital de compra neste recorte: '+cash(item.price)+', na configuração '+(item.reference||item.type)+' de '+num(item.area,2)+' m². Esse valor não inclui mobília, implantação, impostos e custos de operação; menor preço não comprova maior retorno.';if(investment&&priority==='espaco')return item.name+' oferece a maior área da seleção: '+num(item.area,2)+' m², por '+cash(item.price)+'. Compare distribuição da planta, vagas e prazo. Área maior, sozinha, não comprova diária ou receita maiores.';if(investment&&priority==='prazo')return item.name+': '+(item.delivery?'entrega informada '+item.delivery:item.status||'prazo a confirmar')+'. O prazo é apenas um dado do catálogo; não comprova disponibilidade para receber hóspedes. Compare contrato, documentação e implantação.';const e=explain(item);return 'Vale conhecer '+item.name+'. '+e.gain+' '+e.trade;}
let tbody,insight,cards,progress,controls;
function build(){const rent=payload.kind==='rent';content.hidden=false;root.classList.add('ynti-active');
progress=document.createElement('div');progress.className='ynti-progress';progress.innerHTML='<i></i>';content.append(progress);
const wrap=document.createElement('div');wrap.className='ynti-table';const table=document.createElement('table');const thead=document.createElement('thead'),tr=document.createElement('tr');(rent?['Imóvel','Aluguel','Condomínio','Subtotal*','Área']:['Configuração','Preço','Área','Quartos','Entrega / estágio']).forEach(s=>tr.append(text('th',s)));thead.append(tr);tbody=document.createElement('tbody');table.append(thead,tbody);wrap.append(table);content.append(wrap);
content.append(text('p',rent?'*Aluguel + condomínio. IPTU sem periodicidade confirmada fica separado; subtotal não inclui consumos e outros encargos.':'Preços e áreas pertencem à configuração indicada; a seleção não representa todas as unidades do empreendimento.','ynti-note'));
const options=document.createElement('div');options.className='ynti-priorities';options.append(text('span','Seu olhar:'));[['geral','Visão geral'],['custo',rent?'Menor subtotal':investment?'Menor capital':'Menor preço'],['espaco','Mais espaço'],[investment?'prazo':'quartos',investment?'Prazo informado':'Mais quartos']].forEach(([key,label])=>{const b=text('button',label);b.type='button';b.setAttribute('aria-pressed',key===priority);b.onclick=()=>{priority=key;options.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',el===b));if(step>=4)updateInsight()};options.append(b)});content.append(options);
insight=text('p','Estamos conectando as diferenças que importam.','ynti-insight');insight.setAttribute('aria-live','polite');content.append(insight);cards=document.createElement('div');cards.className='ynti-cards';content.append(cards);
const details=document.createElement('details');details.className='ynti-method';details.append(text('summary','Como esta comparação foi construída'));details.append(text('p',payload.criteria+' Comparação por dados do inventário, sem projeção de retorno. Valores e disponibilidade sujeitos a confirmação.'));details.append(text('p','Consulta: '+new Date(payload.checkedAt).toLocaleString('pt-BR')+'. Fluxo de compra, garantias e custos ausentes não foram estimados.'));content.append(details);
controls=document.createElement('div');controls.className='ynti-controls';const pause=text('button','Pausar movimento');pause.type='button';pause.onclick=()=>{paused=!paused;pause.textContent=paused?'Retomar movimento':'Pausar movimento';root.querySelectorAll('*').forEach(e=>e.getAnimations().forEach(a=>paused?a.pause():a.play()))};const replay=text('button','↻ Rever construção');replay.type='button';replay.onclick=()=>{const done=step===5;step=0;elapsed=0;tbody.replaceChildren();cards.replaceChildren();insight.textContent='Estamos conectando as diferenças que importam.';render();if(done){last=0;requestAnimationFrame(tick)}};controls.append(pause,replay);content.append(controls);render()}
function updateInsight(){insight.textContent=conclusion();if(!reduced)insight.animate([{opacity:.2,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:650});}
function render(){const rent=payload.kind==='rent',all=[payload.base,...payload.items],count=Math.min(all.length,step+1);for(let i=tbody.children.length;i<count;i++){const item=all[i],tr=document.createElement('tr');if(i===0)tr.className='ynti-current';const first=document.createElement('td');first.append(text('strong',item.name),text('small',(rent?item.neighborhood:(item.type+(item.reference?' · ref. '+item.reference:'')))||'Referência do catálogo'));tr.append(first);for(let k=0;k<4;k++)tr.append(text('td','—'));tbody.append(tr);if(!reduced)tr.animate([{opacity:0,transform:'translateX(25px)'},{opacity:1,transform:'none'}],{duration:800});}
  [...tbody.children].forEach((row,i)=>{const item=all[i];const cells=[cash(item.price),...(rent?[cash(item.condo),cash(item.subtotal),num(item.area,2)+' m²']:[num(item.area,2)+' m²',num(item.bedrooms),/pronto|entregue|conclu/i.test(item.status)?item.status:item.delivery||item.status||'A confirmar'])];cells.forEach((v,k)=>{const td=row.children[k+1];const ready=k===0||step>=3;if(ready&&td.textContent!==v){td.textContent=v;td.className='ynti-reveal';}})});
progress.firstChild.style.width=Math.min(100,(step+1)/6*100)+'%';live.textContent=['Conhecendo este imóvel','Encontrando alternativas','Conectando possibilidades','Cruzando os dados','Explicando as diferenças','Sua análise está pronta'][step];if(step>=4){updateInsight();if(!cards.children.length)payload.items.forEach(item=>{const e=explain(item),card=document.createElement('article');card.append(text('h3',item.name),text('p',e.why,'ynti-why'),text('p',e.gain),text('p',e.trade));if(rent)card.append(text('small','IPTU informado: '+cash(item.tax)+' · periodicidade a confirmar'));card.append(link(item,'Conhecer este imóvel ↗'));cards.append(card);if(!reduced)card.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:700,delay:cards.children.length*150,fill:'both'});});}}

function buildGallery(){
  const {base,items,kind}=payload;
  const rent=kind==='rent';
  const money=value=>value==null?'A confirmar':cash(value)+(rent?' / mês':'');
  const area=value=>value==null?'A confirmar':num(value,2)+' m²';
  const perMeter=item=>item.price>0&&item.area>0?money(item.price/item.area):'A confirmar';
  const ready=item=>/pronto|entregue|conclu/i.test(item.status||'');
  function deliveryOrder(item){
    if(ready(item))return 0;
    const date=/^(?:(\d{1,2})\/)?(\d{1,2})\/(\d{4})$/.exec(item.delivery||'');
    if(date)return Number(date[3])*10000+Number(date[2])*100+Number(date[1]||1);
    const iso=/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(item.delivery||'');
    return iso?Number(iso[1])*10000+Number(iso[2]||12)*100+Number(iso[3]||1):Infinity;
  }
  const cost=item=>rent?item.subtotal:item.price;
  const difference=(a,b,format)=>{
    if(a==null||b==null)return '';
    const delta=Math.round((a-b)*100)/100;
    return delta===0?'Mesmo valor':format(Math.abs(delta))+(delta>0?' a mais':' a menos');
  };
  const priceDelta=item=>difference(cost(item),cost(base),money);
  const areaDelta=item=>difference(item.area,base.area,area);
  const timing=item=>[item.status,item.delivery].filter(Boolean).join(' · ')||'A confirmar';
  const priorities=[
    ['geral','Ver o equilíbrio geral'],
    ['custo',rent?'Reduzir o custo mensal':'Gastar menos'],
    ['espaco','Ter mais espaço'],
    [rent?'quartos':'prazo',rent?'Ter mais quartos':'Mudar mais cedo'],
  ];

  content.hidden=false;
  root.classList.add('ynti-premium','ynti-guided','ynti-active');
  root.setAttribute('aria-label','Comparação de imóveis');
  live.hidden=true;
  if(kind!=='launch')root.querySelector('h2').textContent='Como '+base.name+' se compara a outros imóveis da região?';
  if(kind!=='launch')root.querySelector('.ynti-head p').textContent='Usamos o imóvel que você abriu como referência. Veja o que muda em '+(rent?'custo mensal, espaço e localização':'preço, espaço e entrega')+' para decidir quais vale a pena visitar.';

  if(kind==='launch')content.replaceChildren();
  if(!items.length){
    content.append(text('p',conclusion(),'ynti-insight'));
    return;
  }

  const filters=text('div','','ynti-priorities');
  filters.setAttribute('role','group');
  filters.setAttribute('aria-label','O que pesa mais na sua escolha?');
  const gallery=text('ul','','ynti-gallery');
  const position=text('p','','ynti-gallery-nav');
  if(kind==='launch'){
    gallery.tabIndex=0;
    gallery.setAttribute('aria-label','Alternativas na região');
    gallery.addEventListener('scroll',updatePosition,{passive:true});
  }
  function updatePosition(){
    const width=gallery.firstElementChild?.getBoundingClientRect().width||1;
    const step=width+(parseFloat(getComputedStyle(gallery).columnGap)||0);
    position.textContent=Math.min(items.length,1+Math.round(gallery.scrollLeft/step))+' / '+items.length;
  }
  const overview=text('div','','ynti-overview');
  const galleryHeading=text('h3','Compare com outra opção','ynti-gallery-heading');
  const comparison=text('div','','ynti-comparison');
  comparison.id='ynti-comparison';
  const announcement=text('p','','ynti-guided-announcement');
  announcement.setAttribute('role','status');
  const method=text('details','','ynti-method');
  method.append(text('summary','Como selecionamos estas alternativas?'),text('p',payload.criteria));
  const caption=rent?'Custo mensal comparável = aluguel + condomínio. IPTU e outros encargos ficam fora desse cálculo.':'Preço, área e R$/m² se referem à configuração indicada de cada empreendimento.';
  content.append(text('h3','O que pesa mais na sua escolha?','ynti-question'),filters,overview,galleryHeading,gallery,comparison,announcement,
    text('p',caption+' Valores e disponibilidade sujeitos a confirmação.','ynti-note'),method);

  if(kind==='launch')gallery.after(position);

  function orderedItems(){
    const order={
      custo:(a,b)=>(cost(a)??Infinity)-(cost(b)??Infinity),
      espaco:(a,b)=>(b.area??-1)-(a.area??-1),
      quartos:(a,b)=>(b.bedrooms??-1)-(a.bedrooms??-1),
      prazo:(a,b)=>deliveryOrder(a)-deliveryOrder(b),
    }[priority];
    return (order?items.slice().sort(order):items).slice(0,6);
  }
  function highlight(item){
    if(priority==='prazo')return timing(item);
    if(priority==='espaco')return areaDelta(item)||'Área a confirmar';
    if(priority==='quartos')return difference(item.bedrooms,base.bedrooms,value=>num(value)+' quarto(s)')||'Quartos a confirmar';
    return priceDelta(item)||areaDelta(item)||'Custo a confirmar';
  }
  function renderComparison(item){
    const rows=[
      ['Configuração',value=>[value.type,value.reference].filter(Boolean).join(' · ')||'A confirmar'],
      [rent?'Aluguel':'Preço da configuração',value=>money(value.price)],
      ...(rent?[['Condomínio',value=>money(value.condo)],['Aluguel + condomínio',value=>money(value.subtotal)],['IPTU informado',value=>cash(value.tax)]]:[]),
      ['Área privativa',value=>area(value.area)],
      [rent?'Aluguel por m² / mês':'Preço por m²',perMeter],
      ['Quartos',value=>num(value.bedrooms)],
      ['Vagas',value=>num(value.parking)],
      ['Bairro',value=>value.neighborhood||'A confirmar'],
      ...(rent?[]:[['Estágio da obra',value=>value.status||'A confirmar'],['Entrega informada',value=>value.delivery||'A confirmar']]),
    ];
    const context=sameArea(item,base)&&base.neighborhood?'Os dois ficam em '+base.neighborhood+'.':'Veja os bairros na comparação abaixo.';
    const opening={
      geral:context,
      custo:cost(item)==null||cost(base)==null?'Confirme os valores para comparar o custo.':'Se o orçamento pesa mais, compare também o que muda no espaço.',
      espaco:'Se o espaço é prioridade, veja a metragem e como ela se distribui entre quartos.',
      quartos:'Veja a diferença de quartos junto com a metragem e o custo mensal.',
      prazo:'Se você quer mudar mais cedo, compare o estágio e a entrega informada de cada empreendimento.',
    }[priority];
    const advantage=!rent&&base.price!=null&&base.area!=null&&item.price>base.price&&item.area<base.area
      ? ' Em preço e área, '+base.name+' leva vantagem nesta comparação.'
      : !rent&&base.price!=null&&base.area!=null&&item.price<base.price&&item.area>base.area
        ? ' Em preço e área, '+item.name+' leva vantagem nesta comparação.'
        : '';
    const timingLine=priority==='prazo'?base.name+' — '+timing(base)+'. '+item.name+' — '+timing(item)+'. ':'';
    const table=text('table','','ynti-guided-table');
    const header=text('tr','');
    for(const label of ['Critério',base.name,item.name]){
      const th=text('th',label);
      th.scope='col';
      header.append(th);
    }
    const thead=text('thead','');
    thead.append(header);
    const body=text('tbody','');
    for(const [label,format] of rows){
      const row=text('tr','');
      const th=text('th',label);
      th.scope='row';
      row.append(th,text('td',format(base)),text('td',format(item)));
      body.append(row);
    }
    table.append(thead,body);
    const heading=text('h3',base.name+' × '+item.name);
    const metrics=text('div','','ynti-overview-metrics');
    const priceMetric=[rent?'Aluguel + condomínio':'Preço da configuração',priceDelta(item)];
    const areaMetric=['Área privativa',areaDelta(item)?.replace('Mesmo valor','Mesma metragem')];
    const timeMetric=['Entrega da alternativa',timing(item)];
    const metricsToShow=priority==='prazo'?[timeMetric,priceMetric]:[priceMetric,areaMetric];
    for(const [label,value] of metricsToShow){
      const tile=text('div','','ynti-overview-metric');
      tile.append(text('span',label),text('strong',value||'A confirmar'));
      metrics.append(tile);
    }
    overview.replaceChildren(heading,metrics,text('p',opening+' '+timingLine+advantage,'ynti-overview-note'));
    table.append(text('caption','Comparação em detalhe'));
    comparison.replaceChildren(table);
    const actions=text('div','','ynti-comparison-actions');
    for(const property of [base,item]){
      if(safePath(property.path))actions.append(link(property,(rent?'Ver imóvel: ':'Ver configuração: ')+property.name+' ↗',property!==base));
    }
    if(actions.children.length)comparison.append(actions);
    announcement.textContent='Comparação atualizada: '+base.name+' e '+item.name+'.';
  }

  function renderOptions(){
    const options=orderedItems();
    const buttons=[];
    gallery.replaceChildren(...options.map((item,index)=>{
      const cell=text('li','','ynti-gallery-item');
      const button=text('button','','ynti-option');
      button.type='button';
      button.setAttribute('aria-controls',comparison.id);
      button.setAttribute('aria-pressed',String(index===0));
      buttons.push(button);
      const media=text('span','','ynti-photo');
      const fallback=text('span','Fachada / imagem não disponível','ynti-photo-fallback');media.append(fallback);
      try{
        const url=new URL(item.image);
        if(url.protocol==='https:'&&!url.username&&!url.password){
          const image=document.createElement('img');
          image.alt='Imagem de divulgação do empreendimento '+item.name;
          image.loading='lazy';
          image.decoding='async';
          image.addEventListener('error',()=>image.remove(),{once:true});image.addEventListener('load',()=>{fallback.hidden=true},{once:true});
          image.src=url.href;
          media.append(image);
        }
      }catch{}
      const label=text('span','','ynti-option-label');
      label.append(text('small',[item.neighborhood,item.city].filter(Boolean).join(' · '),'ynti-option-location'),text('strong',item.name),text('span',money(item.price),'ynti-option-price'),text('span',[area(item.area),item.bedrooms==null?'':num(item.bedrooms)+' dorm.'].filter(Boolean).join(' · '),'ynti-option-specs'),text('span',highlight(item),'ynti-option-difference'),text('span','✓ Em comparação','ynti-option-current'));
      if(kind==='launch'){
        if(item.parking!=null)label.append(text('span',num(item.parking)+' vaga(s)','ynti-option-specs'));
        if(item.status)label.append(text('span',item.status,'ynti-option-specs'));
      }
      button.append(media,label);
      button.onclick=()=>{
        for(const option of buttons)option.setAttribute('aria-pressed',String(option===button));
        renderComparison(item);
      };
      cell.append(button);
      const projectPath = item.path?.split('/tipologia/')[0];
      if (safePath(projectPath)) {
        const visit = link({...item, path:projectPath}, 'Visite esse site');
        visit.classList.add('ynti-visit-project');
        visit.setAttribute('aria-label', 'Visite esse site ' + item.name);
        cell.classList.add('ynti-gallery-item--visit');
        cell.append(visit);
      }
      return cell;
    }));
    if(kind==='launch')updatePosition();
    renderComparison(options[0]);
  }

  for(const [key,label] of priorities){
    const button=text('button',label);
    button.type='button';
    button.setAttribute('aria-pressed',String(key===priority));
    button.onclick=()=>{
      priority=key;
      for(const option of filters.children)option.setAttribute('aria-pressed',String(option===button));
      renderOptions();
    };
    filters.append(button);
  }
  renderOptions();
}

async function start(){if(started)return;started=true;live.textContent='Conectando outras possibilidades…';try{await loading;if(investment){build();requestAnimationFrame(tick)}else buildGallery()}catch{live.textContent='Você pode continuar conhecendo este imóvel';content.hidden=false;content.append(text('p','A comparação está temporariamente indisponível. Explore as configurações e consulte o atendimento.','ynti-note'))}}
function tick(now){if(last&&!paused&&!document.hidden&&step<5){elapsed+=Math.min(100,now-last);if(elapsed>(step===4?4500:1800)){elapsed=0;step++;render()}}last=now;if(step<5)requestAnimationFrame(tick)}
const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){start();observer.disconnect()}},{threshold:.15});observer.observe(root);window.addEventListener('scroll',()=>{if(!started&&root.getBoundingClientRect().top<innerHeight*.85){start();observer.disconnect()}},{passive:true});if(pilot||initial||location.hash==='#yincorp-intelligence')start();
})();



