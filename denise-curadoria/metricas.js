const measurement = 'G-2ZDJCLSSDN';
const ads = 'AW-18371236623';
const pixel = '1847735489548242';
const neutral = 'https://www.yincorp.com.br/curadoria-itaim';
const events = new Set(['curadoria_view', 'curadoria_projeto', 'curadoria_galeria', 'curadoria_planta', 'curadoria_profundidade', 'curadoria_tempo']);
const projects = new Set(['lux', 'quaddra', 'renato', 'lurie']);
const allowedOrigins = new Set(['https://www.yincorp.com.br', 'https://yincorp.com.br']);

window.dataLayer = [];
function gtag() { window.dataLayer.push(arguments); }
gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
gtag('set', { page_location: neutral, page_referrer: '', page_title: 'Curadoria Itaim', allow_google_signals: false, allow_ad_personalization_signals: false });
gtag('js', new Date());
gtag('config', measurement, { send_page_view: false });
gtag('config', ads, { send_page_view: false });

function loadTag(url) {
  const script = document.createElement('script');
  script.async = true;
  script.referrerPolicy = 'no-referrer';
  script.src = url;
  document.head.append(script);
}
function fbq() {
  if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
  else fbq.queue.push(arguments);
}
fbq.queue = [];
fbq.push = fbq;
fbq.loaded = true;
fbq.version = '2.0';
window.fbq = window._fbq = fbq;
fbq('set', 'autoConfig', false, pixel);
fbq('init', pixel);

window.addEventListener('message', message => {
  if (message.source !== parent || !allowedOrigins.has(message.origin)) return;
  const { event, project, value } = message.data ?? {};
  if (!events.has(event)) return;
  const data = { page_location: neutral, page_referrer: '', page_title: 'Curadoria Itaim' };
  if (projects.has(project)) data.project_id = project;
  if (Number.isInteger(value) && value > 0 && value < 86400) data.value = value;
  gtag('event', event, { ...data, send_to: measurement });
  if (event === 'curadoria_view') {
    gtag('event', 'page_view', { ...data, send_to: measurement });
    fbq('track', 'PageView');
  } else {
    const parameters = {};
    if (data.project_id) parameters.project_id = data.project_id;
    if (data.value) parameters.value = data.value;
    fbq('trackCustom', event, parameters);
  }
});
loadTag('https://www.googletagmanager.com/gtag/js?id=' + measurement);
loadTag('https://connect.facebook.net/en_US/fbevents.js');
parent.postMessage('curadoria-ready', '*');
