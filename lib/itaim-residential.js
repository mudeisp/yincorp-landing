const PATH='/sp/sao-paulo/itaim-bibi';
const PROJECT='/sp/sao-paulo/empreendimento/';
const CATALOG='<section id="empreendimentos" class="catalog-section wrap">';
const GROUPS=[
  {
    id:'compactos',title:'Compactos residenciais',
    compare:'Compare a planta, a separação entre quarto e sala e o espaço para trabalhar em casa.',
    entries:[
      ['Itá Studios Residenciais','ita-studios-residenciais--orulo-72361','A partir de 24,77 m²','Em construção'],
      ['Upper Itaim','upper-itaim--orulo-68814','39,16 a 40,03 m²','Pronto novo'],
      ['VN Millennium Faria Lima','vn-millennium-faria-lima--orulo-3650','Compactos a partir de 34,54 m²','Pronto novo']
    ]
  },
  {
    id:'prontos',title:'Prontos de alto padrão',
    compare:'Compare a distribuição da área social, as vagas e o trajeto real entre cada endereço e o Parque do Povo.',
    entries:[
      ['Oscar Itaim','oscar-itaim-residencial--orulo-18850','Configuração de 181 m²','Pronto novo'],
      ['Praça Lindenberg Clodomiro','praca-lindenberg-clodomiro--orulo-17933','Planta de referência de 191 m²','Pronto novo'],
      ['Baume Itaim','baume-itaim--orulo-55494','219,25 a 277,54 m²','Pronto novo']
    ]
  },
  {
    id:'em-projeto',title:'Em construção e breves lançamentos',
    compare:'Separe o que o projeto apresenta do que a comercialização confirma. Compare planta, previsão de entrega e condições por unidade.',
    entries:[
      ['Virtuo Itaim Residencial','virtuo-itaim-residencial','Referência residencial de 96 m²','Em construção'],
      ['Lurie Itaim','lurie-itaim','Referência de 226,1 m²','Disponibilidade não confirmada'],
      ['Lux 590 Itaim Bibi','lux-590-itaim-bibi','Planta de referência de 266 m²','Disponibilidade não confirmada']
    ]
  }
];
const STYLE=`
.itaim-residential{margin-block:clamp(1.75rem,5vw,4rem);scroll-margin-top:6rem}
.itaim-residential header p:not(.eyebrow),.itaim-residential .itaim-note{max-width:70ch}
.itaim-residential h2{font-size:clamp(1.9rem,4vw,3.2rem);margin:.45rem 0 .75rem}
.itaim-residential nav{display:flex;flex-wrap:wrap;gap:.45rem;margin-block:1.2rem}
.itaim-residential nav a{border:1px solid #c8b895;border-radius:100px;padding:.45rem .85rem;color:#463824;background:#fbf8f0;text-decoration:none}
.itaim-residential a:focus-visible{outline:2px solid #684d25;outline-offset:4px}
.itaim-residential .itaim-group{margin-block:1.4rem;padding:clamp(.85rem,2.2vw,1.65rem);background:#f8f5ed;color:#28221a;border:1px solid #ded3bc;border-radius:.9rem;scroll-margin-top:6rem}
.itaim-residential h3{margin:0 0 .45rem;font-size:clamp(1.25rem,2.5vw,1.7rem)}
.itaim-residential .itaim-group p{margin:.35rem 0 .85rem}
.itaim-residential ul{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.55rem;padding:0;margin:0;list-style:none}
.itaim-residential li{border:1px solid #e1d7c4;background:#fffdfa;border-radius:.55rem;padding:.75rem;min-width:0}
.itaim-residential li a{display:inline-block;color:#4f381b;font-weight:650;text-decoration:underline;text-underline-offset:.2em}
.itaim-residential li small{display:block;margin-top:.25rem;color:#54483a}
.itaim-residential .itaim-note{font-size:.88rem}
@media(max-width:660px){.itaim-residential ul{grid-template-columns:1fr}}
`;

function renderComparison(){
  return `<section id="comparar-residenciais-itaim" class="itaim-residential wrap" aria-labelledby="itaim-comparison-title">
    <header><p class="eyebrow">GUIA RESIDENCIAL · ITAIM BIBI</p>
    <h2 id="itaim-comparison-title">Compare apartamentos residenciais no Itaim Bibi</h2>
    <p>Escolha pelo espaço que você precisa e pelo estágio da obra, não só pelo nome do prédio. Veja nove projetos lado a lado e abra a ficha para conferir as plantas.</p></header>
    <nav aria-label="Grupos da comparação residencial">${GROUPS.map(({id,title})=>`<a href="#itaim-${id}">${title}</a>`).join('')}</nav>
    ${GROUPS.map(({id,title,compare,entries})=>`<section id="itaim-${id}" class="itaim-group" aria-labelledby="itaim-${id}-title">
      <h3 id="itaim-${id}-title">${title}</h3><p>${compare}</p>
      <ul>${entries.map(([name,slug,area,status])=>`<li><a href="${PROJECT}${slug}">${name}</a><small>${area} · ${status}</small></li>`).join('')}</ul>
    </section>`).join('')}
    <p class="itaim-note">Recorte editorial apenas de projetos residenciais. Metragens são referências das fichas, não uma lista de unidades à venda. Consulte o estágio, o preço e a disponibilidade da unidade antes de decidir.</p>
  </section>`;
}

export function enhanceItaimResidential(body,path,params=new URLSearchParams()){
  if(path!==PATH || typeof body!=='string' || !body.startsWith('<!doctype html>'))return body;
  if(body.includes('id="comparar-residenciais-itaim"') || !body.includes(CATALOG) || !body.includes('</head>'))return body;
  if((params.get('pagina') || '1')!=='1' || (params.get('ordem') || 'recentes')!=='recentes' ||
    ['q','preco','quartos','cidade','bairro'].some(key=>params.get(key)))return body;
  return body.replace('</head>',`<style>${STYLE}</style></head>`).replace(CATALOG,()=>renderComparison()+CATALOG);
}
