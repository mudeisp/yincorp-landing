import { html as h, money, positive } from '../.portal-shared/model.js';

export const resaleAssets = '<link rel="stylesheet" href="/assets/css/property-story.css"><link rel="stylesheet" href="/portal-assets/resale-detail.css"><script type="module" src="/assets/js/property-story.js"></script><script type="module" src="/portal-assets/resale-detail.js"></script>';

export const RESALE_DETAIL_SELECT = 'media:raw_data->images,plans:raw_data->floor_plans,features:raw_data->features,modalities:raw_data->available_for,suites:raw_data->suites,rent:raw_data->values->rent,rental:raw_data->values->rental,long_stay:raw_data->values->longStay';

const mediaUrls = entries => [...new Set((Array.isArray(entries) ? entries : []).map(entry => {
  try {
    const url = new URL(typeof entry === 'string' ? entry : entry?.url);
    return url.protocol === 'https:' && !url.username && !url.password && url.hostname === 'images.usenonstop.com.br'
      && /\.(?:jpe?g|png|webp|avif)$/i.test(url.pathname) ? url.href : '';
  } catch { return ''; }
}).filter(Boolean))];

export function resaleDetail(row, detail = {}) {
  const photos = [...new Set([row.image_url, ...mediaUrls(detail.media)])];
  const plans = mediaUrls(detail.plans);
  const rent = positive(detail.long_stay) || positive(detail.rent) || positive(detail.rental);
  const rentalListed = Boolean(rent) || /(?:e|para) loca[cç][aã]o/i.test(row.title) || Array.isArray(detail.modalities) && detail.modalities.some(
    value => /^(?:loca[cç][aã]o|aluguel|rent|rental)$/i.test(String(value).trim())
  );
  const attributes = [['Área', row.area != null ? `${row.area} m²` : null], ['Dormitórios', row.bedrooms],
    ['Suítes', positive(detail.suites)], ['Banheiros', row.bathrooms], ['Vagas', row.parking_spaces]]
    .filter(([, value]) => value != null);
  const features = [...new Set((Array.isArray(detail.features) ? detail.features : [])
    .filter(value => typeof value === 'string' && /^[\p{L}\p{M}\d _()/–-]{2,80}$/u.test(value.trim()) && /\p{L}/u.test(value))
    .map(value => {
      const label = value.trim();
      const known = { AGUA_QUENTE: 'Água quente', AREA_SERVICO: 'Área de serviço', BANHEIRO_SERVICO: 'Banheiro de serviço', GAS_ENCANADO: 'Gás encanado', LOCACAO_NAO_ACEITA_PET: 'Não aceita pets na locação' };
      return known[label] || (label.includes('_') ? label[0] + label.slice(1).toLowerCase().replaceAll('_', ' ') : label);
    }))];
  return { photos, plans, rent, rentalListed, attributes, features };
}

const price = value => positive(value) ? money(value) : 'Sob consulta';

export function renderResaleBody(row, detail, regionLinks, related, preview) {
  const { photos, plans, rent, rentalListed, attributes, features } = resaleDetail(row, detail);
  const reference = row.external_id || row.id;
  const location = `${row.neighborhood}, ${row.city}, ${row.state}`;
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
  const section = (id, heading, body) => `<section id="${id}" class="wrap resale-section"><h2>${heading}</h2>${body}</section>`;
  const image = (url, label, cover = false) => `<div class="resale-media-frame"><button type="button" class="resale-photo" data-art-image="${h(url)}" data-art-caption="${h(label)}" aria-label="Ampliar ${h(label.toLowerCase())}"><img data-resale-media src="${h(url)}" alt="${h(label)}" decoding="async" ${cover ? 'fetchpriority="high"' : 'loading="lazy"'}><span>Ampliar</span></button><p class="resale-media-unavailable" hidden>Imagem temporariamente indisponível</p></div>`;
  const ctas = `<div class="resale-actions"><button class="button primary" type="button" data-resale-visit>Agendar visita</button><button class="button secondary" type="button" data-resale-whatsapp>WhatsApp</button></div>`;
  const kind = /^(apartamento|casa|cobertura|studio|terreno|sobrado|sala|loft|galpão|loja|kitnet)\b/i.exec(row.title)?.[0];
  const headline = kind ? `${kind} de ${row.area} m² em ${row.neighborhood}` : row.title;
  return `<article class="resale-story">
      <section class="hero yi-property-hero resale-hero" aria-labelledby="resale-heading">
        <div class="hero-copy"><p class="eyebrow">${h(row.neighborhood)} · ${h(row.city)}/${h(row.state)}</p><h1 id="resale-heading">${h(headline)}</h1></div>
        <figure class="hero-figure">${image(photos[0], `Foto do imóvel em ${row.neighborhood}`, true)}</figure>
        <div class="resale-commercial">
          <dl class="resale-facts">${attributes.map(([label, value]) => `<div><dt>${label}</dt><dd>${h(value)}</dd></div>`).join('')}</dl>
          <dl class="resale-prices"><div><dt>Venda</dt><dd>${h(price(row.price))}</dd></div>${rentalListed ? `<div><dt>Locação</dt><dd>${h(price(rent))}${rent ? ' / mês' : ''}</dd></div>` : ''}</dl>
          <p class="resale-note">Preços e disponibilidade sujeitos à confirmação.</p>${ctas}
        </div>
      </section>
      ${photos.length > 1 ? section('fotos', 'Fotos do imóvel', `<div class="resale-media">${photos.slice(1).map((url, index) => image(url, `Foto ${index + 2} do imóvel`)).join('')}</div>`) : ''}
      ${section('sobre', 'Sobre este imóvel', `<p>${h(row.description)}</p>`)}
      ${features.length ? section('diferenciais', 'Diferenciais', `<ul class="resale-features">${features.map(feature => `<li>${h(feature)}</li>`).join('')}</ul>`) : ''}
      ${plans.length ? section('plantas', 'Plantas do imóvel', `<div class="resale-media resale-plans">${plans.map((url, index) => image(url, `Planta ${index + 1} do imóvel`)).join('')}</div>`) : ''}
      ${section('localizacao', 'Localização', `<div class="map-placeholder art-map"><span>${h(row.neighborhood)}</span><p>${h(row.city)}/${h(row.state)}</p><a class="editorial-link" href="${h(maps)}" target="_blank" rel="noopener noreferrer">Ver bairro no Google Maps ↗</a></div>`)}
      ${section('contato', 'Conheça este imóvel', `<p>Solicite uma visita ou fale com a Yincorp pelo WhatsApp.</p>${ctas}<p class="resale-note">Referência Yincorp: ${h(reference)}</p><a data-resale-app href="https://app.yincorp.com.br/?modo=explorar">Abrir aplicação Yincorp ↗</a>`)}
      ${regionLinks ? `<nav class="wrap resale-region" aria-label="Imóveis na região">${regionLinks}</nav>` : ''}
      ${related ? section('relacionados', 'Outros imóveis neste bairro', related) : ''}
    </article>
    <dialog id="art-image-dialog" aria-labelledby="art-image-caption"><div class="gallery-toolbar"><h2 id="art-image-caption">Foto do imóvel</h2><button type="button" data-art-close aria-label="Fechar imagem">×</button></div><img id="art-image-full" alt="" width="1600" height="1200"></dialog>
    <dialog id="contact-dialog" aria-labelledby="contact-title"><button class="dialog-close" type="button" aria-label="Fechar formulário">×</button><p class="eyebrow">Atendimento Yincorp</p><h2 id="contact-title">Agendar visita</h2><p>${h(row.title)}</p><form id="resale-lead"><label>Seu nome<input name="nome" autocomplete="name" required maxlength="120"></label><label>Seu WhatsApp<input name="telefone" autocomplete="tel" type="tel" inputmode="tel" required maxlength="22"></label><label>E-mail <span>(opcional)</span><input name="email" autocomplete="email" type="email" maxlength="200"></label><p class="form-note">A Yincorp usará seus dados para retornar sobre o pedido de visita.</p><button class="button primary" type="submit">Solicitar visita</button><p id="contact-feedback" role="status" aria-live="polite"></p></form></dialog>
    ${preview ? `<dialog id="resale-whatsapp-preview" aria-labelledby="resale-whatsapp-title"><button class="dialog-close" type="button" aria-label="Fechar prévia do WhatsApp">×</button><h2 id="resale-whatsapp-title">WhatsApp</h2><p>Nenhuma conversa será aberta nesta prévia.</p><p>Referência do imóvel: ${h(reference)}</p></dialog>` : ''}
    <noscript><p class="wrap">O formulário requer JavaScript. Você também pode continuar na aplicação Yincorp.</p></noscript>`;
}
