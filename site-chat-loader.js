/* Keep the production chat integration off in the local preview. */
(() => {
  if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return;
  const script = document.createElement('script');
  script.src = 'https://go.one11ai.com/widget.js';
  script.dataset.key = 'ja-travels';
  script.dataset.label = '🤖 Chat with AI';
  script.async = true;
  document.head.appendChild(script);
})();
