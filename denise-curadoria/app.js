const dialog = document.querySelector('#gallery');
const title = document.querySelector('#gallery-title');
const filters = document.querySelector('#filters');
const thumbs = document.querySelector('#thumbs');
const stage = document.querySelector('#stage');
const image = document.querySelector('#gallery-image');
const caption = document.querySelector('#caption');
const zoom = document.querySelector('#zoom');
const categories = ['Todas', 'Arquitetura', 'Interiores', 'Lazer', 'Paisagismo', 'Plantas'];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const base = '/denise-curadoria/';
const frame = document.createElement('iframe');
frame.hidden = true;
frame.title = 'Medição da curadoria';
frame.sandbox = 'allow-scripts';
frame.referrerPolicy = 'no-referrer';
frame.src = '/curadoria-itaim/metricas';

const pending = [];
let analyticsReady = false;
function report(event, project, value) {
  const message = { event, project, value };
  if (analyticsReady) frame.contentWindow.postMessage(message, '*');
  else if (pending.length < 50) pending.push(message);
}
window.addEventListener('message', event => {
  if (event.source !== frame.contentWindow || event.origin !== 'null' || event.data !== 'curadoria-ready') return;
  analyticsReady = true;
  pending.splice(0).forEach(message => frame.contentWindow.postMessage(message, '*'));
});
document.body.append(frame);
report('curadoria_view');

let activeTime = performance.now();
let visibleTotal = 0;
let lastMilestone = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    activeTime = performance.now();
  } else {
    visibleTotal += performance.now() - activeTime;
    const seconds = Math.round(visibleTotal / 1000);
    if (seconds > lastMilestone) {
      report('curadoria_tempo', undefined, seconds - lastMilestone);
      lastMilestone = seconds;
    }
  }
});

const viewed = new Set();
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const node = entry.target;
    observer.unobserve(node);
    if (node.hasAttribute('data-reveal') && !reducedMotion.matches) node.classList.add('reveal');
    if (node.dataset.project && !viewed.has(node.dataset.project)) {
      viewed.add(node.dataset.project);
      report('curadoria_projeto', node.dataset.project);
    }
  }
}, { threshold: 0.15 });
document.querySelectorAll('[data-reveal], [data-project]').forEach(node => observer.observe(node));

const depths = new Set();
let scrollFrame;
window.addEventListener('scroll', () => {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = undefined;
    const scrollable = document.documentElement.scrollHeight - innerHeight;
    if (scrollable <= 0) return;
    const depth = 100 * scrollY / scrollable;
    for (const mark of [25, 50, 75, 95]) {
      if (depth < mark || depths.has(mark)) continue;
      depths.add(mark);
      report('curadoria_profundidade', undefined, mark);
    }
  });
}, { passive: true });

let catalog;
let all = [];
let shown = [];
let project;
let index = 0;
let active = 'Todas';
let opener;
let swipeStart;
let opening = false;

function source(item) {
  return base + 'media/' + item.file + '.webp';
}
function resetZoom() {
  stage.classList.remove('zoom');
  stage.scrollTo(0, 0);
  zoom.textContent = 'Ampliar';
  zoom.setAttribute('aria-pressed', 'false');
}
function show(position) {
  index = (position + shown.length) % shown.length;
  const item = shown[index];
  resetZoom();
  image.src = source(item);
  image.alt = item.label;
  caption.textContent = (index + 1) + ' / ' + shown.length + ' · ' + item.label;
  Array.from(thumbs.children).forEach((button, i) => {
    button.setAttribute('aria-current', String(i === index));
  });
  const thumb = thumbs.children[index];
  if (thumb) {
    const box = thumb.getBoundingClientRect();
    const strip = thumbs.getBoundingClientRect();
    if (box.left < strip.left || box.right > strip.right) {
      thumbs.scrollLeft += box.left - strip.left - (strip.width - box.width) / 2;
    }
  }
  if (item.cat === 'Plantas') report('curadoria_planta', project);
}
function filter(category) {
  active = category;
  shown = category === 'Todas' ? all : all.filter(item => item.cat === category);
  filters.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.textContent === active)));
  const options = shown.map((item, position) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', 'Abrir ' + item.label);
    const tile = all.indexOf(item);
    const thumb = document.createElement('span');
    thumb.className = 'thumbnail';
    thumb.setAttribute('aria-hidden', 'true');
    thumb.style.backgroundImage = 'url(' + base + 'media/' + project + '-miniaturas.webp)';
    thumb.style.backgroundPosition = (-70 * (tile % 8)) + 'px ' + (-46 * Math.floor(tile / 8)) + 'px';
    button.append(thumb);
    button.addEventListener('click', () => show(position));
    return button;
  });
  thumbs.replaceChildren(...options);
  thumbs.scrollLeft = 0;
  show(0);
}
async function open(button) {
  if (opening || dialog.open) return;
  opening = true;
  const oldLabel = button.textContent;
  try {
    catalog ??= await fetch(base + 'gallery.json').then(response => {
      if (!response.ok) throw new Error('Galeria indisponível');
      return response.json();
    });
    opener = button;
    project = button.dataset.open;
    all = catalog[project];
    title.textContent = document.querySelector('#' + project + '-title').textContent;
    filters.replaceChildren(...categories.filter(category => category === 'Todas' || all.some(item => item.cat === category)).map(category => {
      const option = document.createElement('button');
      option.className = 'filter';
      option.type = 'button';
      option.textContent = category;
      option.addEventListener('click', () => filter(category));
      return option;
    }));
    dialog.showModal();
    filter(button.dataset.filter || 'Todas');
    report('curadoria_galeria', project);
  } catch {
    button.textContent = 'Tente abrir a galeria novamente';
    setTimeout(() => { button.textContent = oldLabel; }, 2200);
  } finally {
    opening = false;
  }
}
document.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => open(button)));
document.querySelector('#close-gallery').addEventListener('click', () => dialog.close());
document.querySelector('#previous').addEventListener('click', () => show(index - 1));
document.querySelector('#next').addEventListener('click', () => show(index + 1));
dialog.addEventListener('close', () => {
  image.removeAttribute('src');
  thumbs.replaceChildren();
  opener?.focus({ preventScroll: true });
});
dialog.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || stage.classList.contains('zoom')) return;
  event.preventDefault();
  show(index + (event.key === 'ArrowLeft' ? -1 : 1));
});
zoom.addEventListener('click', () => {
  if (stage.classList.contains('zoom')) {
    resetZoom();
  } else {
    stage.classList.add('zoom');
    zoom.textContent = 'Reduzir';
    zoom.setAttribute('aria-pressed', 'true');
    stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
  }
});
stage.addEventListener('touchstart', event => {
  const touch = event.changedTouches[0];
  swipeStart = { x: touch.clientX, y: touch.clientY };
}, { passive: true });
stage.addEventListener('touchend', event => {
  if (!swipeStart || stage.classList.contains('zoom')) return;
  const touch = event.changedTouches[0];
  const deltaX = touch.clientX - swipeStart.x;
  const deltaY = touch.clientY - swipeStart.y;
  swipeStart = undefined;
  if (Math.abs(deltaX) > 55 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) show(index + (deltaX > 0 ? -1 : 1));
}, { passive: true });
