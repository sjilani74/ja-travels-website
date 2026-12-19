(() => {
  'use strict';
  const hero = document.querySelector('[data-hero-slideshow]');
  if (!hero) return;
  const slides = Array.from(hero.querySelectorAll('.hero-slide'));
  if (slides.length < 2) return;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0, timer, visible = true, generation = 0;
  const failed = new Set();
  const loads = new Map();
  function prepare(index) {
    if (loads.has(index)) return loads.get(index);
    const image = slides[index];
    const promise = new Promise((resolve, reject) => {
      if (image.complete && image.naturalWidth) { resolve(); return; }
      if (image.complete && image.getAttribute('src') && !image.naturalWidth) { reject(); return; }
      image.addEventListener('load', resolve, {once: true});
      image.addEventListener('error', reject, {once: true});
      if (!image.getAttribute('src') && image.dataset.src) image.src = image.dataset.src;
    }).then(() => image.decode ? image.decode().catch(() => {}) : undefined);
    loads.set(index, promise);
    return promise;
  }
  function show(index) {
    slides.forEach((image, i) => {
      image.classList.toggle('is-active', i === index);
      if (i === index) image.removeAttribute('aria-hidden');
      else image.setAttribute('aria-hidden', 'true');
    });
    current = index;
  }
  function schedule() {
    clearTimeout(timer);
    if (!motion.matches && visible && !document.hidden && failed.size < slides.length - 1)
      timer = setTimeout(advance, 6500);
  }
  async function advance() {
    const run = ++generation;
    for (let n = 1; n < slides.length; n++) {
      const next = (current + n) % slides.length;
      if (failed.has(next)) continue;
      try {
        await prepare(next);
        if (run !== generation || motion.matches || !visible || document.hidden) return;
        show(next);
        prepare((next + 1) % slides.length).catch(() => {});
        schedule();
        return;
      } catch (_) { failed.add(next); }
    }
    schedule();
  }
  function refresh() {
    generation++;
    clearTimeout(timer);
    if (motion.matches) show(0);
    schedule();
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      refresh();
    }).observe(hero);
  }
  document.addEventListener('visibilitychange', refresh);
  motion.addEventListener('change', refresh);
  refresh();
})();
