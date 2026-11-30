import '/assets/js/whatsapp-contact.js';
import { submitInterest } from '/assets/js/portal-contact.js';

for (const image of document.querySelectorAll('img[data-resale-media]')) {
  const showFallback = () => {
    (image.closest('button') || image).hidden = true;
    image.closest('.resale-media-frame').querySelector('.resale-media-unavailable').hidden = false;
  };
  image.addEventListener('error', showFallback, { once: true });
  if (image.complete && image.naturalWidth === 0) showFallback();
}

const { resale, preview } = JSON.parse(document.getElementById('portal-data').textContent);
const dialog = document.getElementById('contact-dialog');
const whatsappPreview = document.getElementById('resale-whatsapp-preview');
whatsappPreview?.querySelector('.dialog-close').addEventListener('click', () => whatsappPreview.close());
whatsappPreview?.addEventListener('close', () => activator?.focus());
const form = document.getElementById('resale-lead');
const feedback = document.getElementById('contact-feedback');
const campaignNames = ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gad_source', 'gad_campaignid'];
const campaign = new URLSearchParams(location.search);
const currentAttribution = Object.fromEntries(campaignNames.filter(name => campaign.has(name)).map(name => [name, campaign.get(name)]));
const context = { property_id: resale.id, property_uuid: resale.db_id, portal: true };
const intent = { neighborhood: resale.neighborhood, inventory_source: resale.source };
const attribution = tracking => ({ ...tracking?.attribution(), ...currentAttribution });
const trackingReady = preview ? Promise.resolve(null) : import('/assets/js/portal-session.js').catch(() => null);
const app = document.querySelector('[data-resale-app]');
const appUrl = new URL(app.href);
for (const [name, value] of Object.entries(currentAttribution)) appUrl.searchParams.set(name, value);
app.href = appUrl.href;

let activator;
document.querySelectorAll('[data-resale-visit]').forEach(button => button.addEventListener('click', () => {
  activator = button;
  feedback.replaceChildren();
  dialog.showModal();
  void trackingReady.then(tracking => {
    void tracking?.adsTrack('specialist_cta_opened', { intent, property: context });
    void tracking?.track('property_interest', { ...context, ...attribution(tracking) });
  });
}));
dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => activator?.focus());

const openWhatsApp = button => {
  if (preview) {
    activator = button;
    whatsappPreview.showModal();
    return;
  }
  const track = (event, metadata) => trackingReady.then(tracking =>
    tracking?.track(event, { ...metadata, ...attribution(tracking) }, { keepalive: true }));
  const adsTrack = (event, data) => trackingReady.then(tracking =>
    tracking?.adsTrack(event, { ...data, metadata: { ...data.metadata, ...attribution(tracking) } }));
  // The shared contact component records the reference in both the message and its events.
  void globalThis.YntWhatsAppContact.open(resale, { track, adsTrack, intent, metadata: context,
    reference: `${resale.id} · ${crypto.randomUUID().split('-')[0].toUpperCase()}` });
};
document.querySelectorAll('[data-resale-whatsapp]').forEach(button =>
  button.addEventListener('click', () => openWhatsApp(button)));

form.addEventListener('submit', async event => {
  event.preventDefault();
  const name = form.elements.nome.value.trim();
  const phone = form.elements.telefone.value.replace(/\D/g, '');
  if (!name || phone.length < 10 || phone.length > 15) {
    feedback.textContent = 'Informe seu nome e um WhatsApp válido com DDD.';
    (name ? form.elements.telefone : form.elements.nome).focus();
    return;
  }
  if (preview) {
    feedback.textContent = 'Prévia: formulário validado. Nenhuma solicitação foi enviada.';
    return;
  }
  const button = form.querySelector('button[type=submit]');
  if (button.disabled) return;
  button.disabled = true;
  feedback.textContent = 'Registrando seu pedido…';
  try {
    const tracking = await trackingReady;
    if (!tracking) throw new Error('Não foi possível iniciar o atendimento. Tente novamente.');
    const id = tracking.leadId(resale.id);
    const result = await submitInterest({ nome: name, telefone: phone, email: form.elements.email.value.trim(),
      origem: 'ynteligencia', pagina: location.href, empreendimento: resale.name, property_id: resale.id,
      neighborhood: resale.neighborhood, property_value: resale.value,
      bedrooms: resale.bedrooms, inventory_source: resale.source, visitor_id: tracking.visitorId,
      session_id: tracking.sessionId, lead_event_id: id, ...attribution(tracking), touches: tracking.touches,
      mensagem: `Pedido de visita pelo portal Yincorp | ${resale.name} | Código ${resale.id}` });
    if (result.lead_id) window.gtag?.('event', 'conversion', { send_to: 'AW-18371236623/Icu-CMS18_ccEI-mi7hE', transaction_id: result.lead_id });
    void tracking.adsTrack('lead_created', { event_id: id, intent, property: context });
    void tracking.track('lead_created', { ...context, lead_event_id: id, success: true });
    window.gtag?.('event', 'generate_lead', { property_id: resale.id });
    feedback.textContent = 'Pedido registrado. A equipe da Yincorp vai retornar para combinar a visita.';
    form.reset();
  } catch (error) {
    feedback.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
