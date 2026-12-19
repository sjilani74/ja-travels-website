(() => {
  'use strict';
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const scriptURL = new URL(document.currentScript.src);
  const root = new URL('./', scriptURL);
  let installPrompt = null;
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;
  const buttons = () => [...document.querySelectorAll('[data-ja-install]')];
  function updateButtons() {
    buttons().forEach(button => { button.hidden = standalone(); });
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    updateButtons();
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    buttons().forEach(button => { button.hidden = true; });
  });

  function showInstallHelp() {
    let dialog = document.querySelector('#ja-install-help');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'ja-install-help';
      dialog.className = 'ja-install-dialog';
      dialog.setAttribute('aria-labelledby', 'ja-install-title');
      dialog.innerHTML = '<h2 id="ja-install-title">Install JA Travel</h2>' +
        '<p>Use your browser’s installation option when it is available.</p>' +
        '<ul><li><strong>iPhone or iPad</strong> — Open in Safari, tap Share, then Add to Home Screen.</li>' +
        '<li><strong>Android</strong> — Open in Chrome, tap the three-dot menu, then Install app or Add to Home screen.</li>' +
        '<li><strong>Windows or Mac</strong> — Open in Chrome or Edge and look for the install icon in the address bar or the browser menu.</li></ul>' +
        '<form method="dialog"><button class="ja-dialog-close" type="submit">Close</button></form>';
      document.body.appendChild(dialog);
      dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close();
      });
    }
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      window.alert('Use your browser menu to install the app or add it to your home screen.');
    }
  }

  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-ja-install]');
    if (!button) return;
    if (installPrompt) {
      const prompt = installPrompt;
      installPrompt = null;
      try {
        await prompt.prompt();
        await prompt.userChoice;
        return;
      } catch (_) { /* Offer browser-specific instructions below. */ }
    }
    showInstallHelp();
  });

  function updateConnection() {
    let notice = document.querySelector('#ja-offline-notice');
    if (!notice) {
      notice = document.createElement('div');
      notice.id = 'ja-offline-notice';
      notice.className = 'ja-offline-notice';
      notice.setAttribute('role', 'status');
      notice.textContent = 'You are offline. Online forms require internet.';
      document.body.prepend(notice);
    }
    notice.hidden = navigator.onLine;
  }

  function init() {
    updateButtons();
    updateConnection();
    window.addEventListener('online', updateConnection);
    window.addEventListener('offline', updateConnection);
    if (local) {
      const banner = document.createElement('div');
      banner.className = 'ja-preview-notice';
      banner.textContent = 'Local preview · Live chat and form sending are disabled.';
      const skip = document.querySelector('.skip');
      if (skip) skip.after(banner); else document.body.prepend(banner);
      document.addEventListener('submit', event => {
        if (!event.target.matches('#quote-form, #review-form')) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        const status = event.target.querySelector('.form-status') ||
          document.querySelector('#review-form-status');
        if (status) {
          status.setAttribute('role', 'status');
          status.textContent = 'Local preview only. Nothing was sent.';
        }
      }, true);
    }
    if ('serviceWorker' in navigator && window.isSecureContext) {
      navigator.serviceWorker.register(new URL('service-worker.js', root), { scope: root.pathname })
        .catch(error => console.warn('JA Travel offline support could not start.', error));
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
