const neutralURL = 'https://www.yincorp.com.br/curadoria-santo-andre/metricas.html';
const safePage = {page_location:neutralURL,page_title:'Curadoria imobiliária | Yincorp',page_referrer:''};
const ga = 'G-2ZDJCLSSDN';
const ads = 'AW-18371236623';
window.dataLayer = [];
function gtag(){window.dataLayer.push(arguments);}
gtag('js',new Date());
gtag('config',ga,{...safePage,send_page_view:false,allow_google_signals:false});
gtag('config',ads,{...safePage,send_page_view:false,allow_ad_personalization_signals:false});

function loadScript(url) {
  const script = document.createElement('script');
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = url;
  document.head.append(script);
}

const pixel = window.fbq = function(){
  if (pixel.callMethod) pixel.callMethod.apply(pixel,arguments);
  else pixel.queue.push(arguments);
};
window._fbq = pixel;
pixel.push = pixel;
pixel.loaded = true;
pixel.version = '2.0';
pixel.queue = [];
pixel('set','autoConfig',false,'1847735489548242');
pixel('init','1847735489548242');

const allowedEvents = new Set(['page_view','ver_empreendimento','abrir_planta','abrir_galeria','consultar_unidade','usar_comparativo','clicar_whatsapp']);
addEventListener('message',({source,origin,data})=>{
  if(source!==parent || origin!=='https://www.yincorp.com.br' || !allowedEvents.has(data?.event)) return;
  const parameters = {};
  for (const key of ['empreendimento','galeria','unidade','selecionada','controle','quantidade']) {
    const value=data[key];
    if(typeof value === 'boolean' || typeof value === 'number' || (typeof value==='string' && /^[a-z0-9_]{1,20}$/i.test(value))) parameters[key]=value;
  }
  gtag('event',data.event,{...parameters,...safePage,send_to:ga});
  if(data.event==='page_view') pixel('track','PageView');
  else if(data.event==='clicar_whatsapp') pixel('trackCustom','clicar_whatsapp',parameters);
  else pixel('trackCustom',data.event,parameters);
});
loadScript('https://www.googletagmanager.com/gtag/js?id='+ga);
loadScript('https://connect.facebook.net/pt_BR/fbevents.js');
parent.postMessage({ready:'yincorp-curadoria'},'https://www.yincorp.com.br');
