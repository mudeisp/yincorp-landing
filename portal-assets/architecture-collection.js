const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const cover = document.querySelector('.ac-cover:not(.ac-cover--plan) .ac-cover-media');
const progress = document.querySelector('.ac-progress');
if (cover || progress) {
  let pending = false;
  const update = () => {
    pending = false;
    const range = document.documentElement.scrollHeight - innerHeight;
    progress?.style.setProperty('--ac-progress', Math.min(1, Math.max(0, range > 0 ? scrollY / range : 0)));
    if (!cover) return;
    if (reduced.matches || innerWidth < 800) {
      cover.style.removeProperty('--ac-pan');
      return;
    }
    const box = cover.getBoundingClientRect();
    const travel = Math.min(25, box.height * .026);
    const position = Math.min(1, Math.max(-1, (innerHeight / 2 - box.top - box.height / 2) / innerHeight));
    cover.style.setProperty('--ac-pan', position * travel + 'px');
  };
  const schedule = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(update);
  };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  reduced.addEventListener('change', schedule);
  schedule();
}

if ('IntersectionObserver' in window && !reduced.matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('ac-seen');
      observer.unobserve(entry.target);
    }
  }, { threshold: .22 });
  document.querySelectorAll('.ac-media').forEach(figure => observer.observe(figure));
}

for (const plan of document.querySelectorAll('[data-ac-plan]')) {
  const controls = plan.querySelector('.ac-plan-tools');
  const zoom = plan.querySelector('[data-ac-zoom]');
  const viewport = plan.querySelector('.ac-plan-scroll');
  zoom.addEventListener('click', () => {
    const expanded = zoom.getAttribute('aria-pressed') !== 'true';
    zoom.setAttribute('aria-pressed', expanded);
    zoom.textContent = expanded ? 'Reduzir planta' : 'Ampliar planta';
    viewport.dataset.zoom = String(expanded);
    if (!expanded) viewport.scrollTo(0, 0);
  });
  const selectors = [...plan.querySelectorAll('[data-ac-zone]')];
  for (const selector of selectors) {
    selector.addEventListener('click', () => {
      const panel = document.getElementById(selector.getAttribute('aria-controls'));
      const show = panel.hidden;
      for (const button of selectors) {
        const active = show && button === selector;
        button.setAttribute('aria-expanded', active);
        document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
      }
    });
  }
  controls.hidden = false;
}

for (const gallery of document.querySelectorAll('[data-ac-gallery]')) {
  const slides = [...gallery.querySelectorAll('[data-ac-category]')];
  const track = gallery.querySelector('.ac-gallery-track');
  const controls = gallery.querySelector('.ac-gallery-tools');
  const filters = [...controls.querySelectorAll('[data-ac-filter]')];
  const dialog = gallery.querySelector('dialog');
  const full = dialog?.querySelector('img');
  const caption = dialog?.querySelector('figcaption');
  const status = gallery.querySelector('[role=status]');
  let openIndex = 0;
  let opener;
  const visible = () => slides.filter(slide => !slide.hidden);
  function showSlide(index) {
    const active = visible();
    openIndex = (index + active.length) % active.length;
    const source = active[openIndex].querySelector('img');
    full.src = source.src;
    full.alt = source.alt;
    caption.textContent = active[openIndex].querySelector('figcaption').textContent;
  }
  filters.forEach(button => button.addEventListener('click', () => {
    filters.forEach(filter => filter.setAttribute('aria-pressed', filter === button));
    for (const slide of slides) slide.hidden = button.dataset.acFilter !== 'all' && !slide.dataset.acCategory.split(' ').includes(button.dataset.acFilter);
    track.scrollLeft = 0;
    status.textContent = visible().length + ' imagens';
  }));
  controls.hidden = false;
  if (typeof dialog?.showModal !== 'function') continue;
  for (const slide of slides) {
    const link = slide.querySelector('a');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      showSlide(visible().indexOf(slide));
      dialog.showModal();
    });
  }
  dialog.querySelector('[data-ac-prev]').addEventListener('click', () => showSlide(openIndex - 1));
  dialog.querySelector('[data-ac-next]').addEventListener('click', () => showSlide(openIndex + 1));
  dialog.addEventListener('keydown', event => {
    if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
    event.preventDefault();
    showSlide(openIndex + (event.key === 'ArrowRight' ? 1 : -1));
  });
  let gesture;
  dialog.addEventListener('touchstart', event => { gesture = event.touches[0].clientX; }, { passive: true });
  dialog.addEventListener('touchend', event => {
    const distance = event.changedTouches[0].clientX - gesture;
    if (Math.abs(distance) >= 50) showSlide(openIndex + (distance < 0 ? 1 : -1));
    gesture = undefined;
  }, { passive: true });
  dialog.addEventListener('close', () => opener?.focus());
}
