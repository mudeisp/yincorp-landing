/**
 * Shared HTML components for the Architecture Collection. Project data is
 * supplied by the caller so that the collection can be reused per project.
 */
const asset = '/portal-assets/architecture-collection';
export const collectionAssets =
  `<link rel="stylesheet" href="${asset}.css"><script type="module" src="${asset}.js"></script>`;

const filters = {
  all: 'Todas', architecture: 'Arquitetura', facade: 'Fachada',
  interiors: 'Interiores', leisure: 'Lazer', plans: 'Plantas',
  site: 'Implantação', details: 'Detalhes',
};

const escape = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

export function renderSpatialGallery({ id, photos, editionHref }) {
  const categories = new Set(photos.flatMap(photo => photo.categories.split(' ')));
  const buttons = Object.entries(filters).filter(([key]) => key === 'all' || categories.has(key))
    .map(([key, label]) => `<button type="button" data-ac-filter="${key}" aria-pressed="${key === 'all'}">${label}</button>`).join('');
  const slides = photos.map(({ url, label, width, height, categories: tags }, index) => `
    <li id="${escape(id)}-${index + 1}" data-ac-category="${escape(tags)}">
      <figure><a href="${escape(url)}"><img src="${escape(url)}" alt="${escape(label)}" width="${width}" height="${height}" loading="lazy" decoding="async"></a>
      <figcaption>${escape(label)} · Book original. Selecione a imagem para ampliar.</figcaption></figure>
    </li>`).join('');
  return `<section class="ac-gallery" data-ac-gallery aria-labelledby="${escape(id)}-title">
    <h2 id="${escape(id)}-title">Imagens do book</h2>
    <p><a href="${escape(editionHref)}">Leia a edição sobre arquitetura, plantas e áreas comuns ↗</a></p>
    <div class="ac-gallery-tools" hidden>${buttons}</div>
    <p role="status" aria-live="polite">${photos.length} imagens</p>
    <ul class="ac-gallery-track" tabindex="0" aria-labelledby="${escape(id)}-title">${slides}</ul>
    <dialog aria-label="Imagem ampliada">
      <form method="dialog"><button>Fechar</button></form>
      <figure><img alt=""><figcaption></figcaption></figure>
      <button type="button" data-ac-prev>Imagem anterior</button>
      <button type="button" data-ac-next>Próxima imagem</button>
    </dialog>
  </section>`;
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const percentage = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
const formatMoney = amount => currency.format(amount).replace(/\u00a0/g, ' ');

export function renderFinancialExperience({ residence, features, deposit, monthlyCount, monthlyAmount, handover, handoverLabel, total, perSquareMeter }) {
  const monthlyTotal = monthlyCount * monthlyAmount;
  if (deposit + monthlyTotal + handover !== total) throw new Error('O cronograma financeiro deve somar o total informado');
  const installments = [
    ['Ato', deposit, formatMoney(deposit)],
    [`${monthlyCount} mensais`, monthlyTotal, `${formatMoney(monthlyAmount)} cada`],
    [handoverLabel, handover, formatMoney(handover)],
  ];
  return `<section class="ac-payment" aria-labelledby="lux-payment-title">
    <p class="ac-kicker">Fluxo de pagamento demonstrativo</p>
    <h2 id="lux-payment-title">${escape(residence)}</h2><p>${escape(features)}</p>
    <p class="ac-payment-total">${formatMoney(total)}</p>
    <p>${formatMoney(perSquareMeter)}/m² · Valor informado</p>
    <div class="ac-timeline" aria-hidden="true"><i></i><i></i><i></i></div>
    <ol aria-label="Cronograma de pagamento">${installments.map(([label, amount, value]) =>
      `<li><span>${escape(label)}</span><strong>${value}</strong><small>${percentage.format(amount / total)} do total</small></li>`).join('')}</ol>
    <p>Condições e disponibilidade sujeitas à confirmação comercial.</p>
    <button type="button" data-contact="">Consultar com um especialista ↗</button>
  </section>`;
}
