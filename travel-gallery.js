(() => {
  'use strict';
  const galleries = Array.from(document.querySelectorAll('[data-rotate-gallery]'));
  if (!galleries.length) return;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const states = galleries.map((element, index) => ({
    element, images: Array.from(element.querySelectorAll('.gallery-frame')),
    index, current: 0, visible: !('IntersectionObserver' in window),
    timer: 0, generation: 0, failed: new Set()
  })).filter(state => state.images.length > 1);
  const loads = new WeakMap();
  function prepare(image) {
    if (loads.has(image)) return loads.get(image);
    const promise = new Promise((resolve, reject) => {
      if (image.complete && image.naturalWidth) { resolve(); return; }
      if (image.complete && image.getAttribute('src') && !image.naturalWidth) { reject(); return; }
      image.addEventListener('load', resolve, {once: true});
      image.addEventListener('error', reject, {once: true});
      if (!image.getAttribute('src') && image.dataset.src) image.src = image.dataset.src;
    }).then(() => image.decode ? image.decode().catch(() => {}) : undefined);
    loads.set(image, promise);
    return promise;
  }
  function preload(state) {
    if (!state.visible || motion.matches || document.hidden) return;
    const next = (state.current + 1) % state.images.length;
    prepare(state.images[next]).catch(() => { state.failed.add(next); });
  }
  function show(state, index) {
    state.images.forEach((image, i) => {
      image.classList.toggle('is-active', i === index);
      if (i === index) image.removeAttribute('aria-hidden');
      else image.setAttribute('aria-hidden', 'true');
    });
    state.current = index;
  }
  function schedule(state) {
    clearTimeout(state.timer);
    if (state.visible && !motion.matches && !document.hidden && state.failed.size < state.images.length - 1)
      state.timer = setTimeout(() => advance(state), 6200 + (state.index % 5) * 650);
  }
  async function advance(state) {
    const run = ++state.generation;
    for (let n = 1; n < state.images.length; n++) {
      const next = (state.current + n) % state.images.length;
      if (state.failed.has(next)) continue;
      try {
        await prepare(state.images[next]);
        if (run !== state.generation || motion.matches || !state.visible || document.hidden) return;
        show(state, next);
        preload(state);
        schedule(state);
        return;
      } catch (_) { state.failed.add(next); }
    }
    schedule(state);
  }
  function refresh(state) {
    state.generation++;
    clearTimeout(state.timer);
    if (motion.matches) show(state, 0);
    else preload(state);
    schedule(state);
  }
  if ('IntersectionObserver' in window) {
    const byElement = new Map(states.map(state => [state.element, state]));
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const state = byElement.get(entry.target);
        if (!state || state.visible === entry.isIntersecting) return;
        state.visible = entry.isIntersecting;
        refresh(state);
      });
    }, {rootMargin: '100px 0px'});
    states.forEach(state => observer.observe(state.element));
  }
  const refreshAll = () => states.forEach(refresh);
  document.addEventListener('visibilitychange', refreshAll);
  motion.addEventListener('change', refreshAll);
  refreshAll();
})();
