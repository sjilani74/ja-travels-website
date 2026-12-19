// FormSubmit acceptance is not proof that a message reached the inbox.
// Require a valid success response and retain entered data when delivery is uncertain.
async function submitToFormSubmit(payload) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const response = await fetch('https://formsubmit.co/ajax/contact@jatravelinc.com', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    const result = await response.json();
    const accepted = result && (result.success === true || result.success === 'true');
    if (!response.ok || !accepted || /activat|confirm(?:ation)? (?:your|the) (?:email|form)/i.test(String(result.message || ''))) {
      throw new Error('Submission was not confirmed');
    }
  } finally {
    clearTimeout(timeout);
  }
}

(() => {
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.nav');
  if (menu && nav) {
    menu.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', open ? 'Close main navigation' : 'Open main navigation');
    });
    nav.addEventListener('click', event => {
      if (event.target.closest('a')) {
        nav.classList.remove('open');
        menu.setAttribute('aria-expanded', 'false');
        menu.setAttribute('aria-label', 'Open main navigation');
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        menu.setAttribute('aria-expanded', 'false');
        menu.setAttribute('aria-label', 'Open main navigation');
        menu.focus();
      }
    });
  }

  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  const experienceCounter = document.querySelector('[data-counter="40"]');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (experienceCounter && !prefersReducedMotion.matches && 'IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      counterObserver.disconnect();
      const duration = 1400;
      const startedAt = performance.now();
      experienceCounter.textContent = '0';
      const step = now => {
        const progress = Math.min((now - startedAt) / duration, 1);
        const value = Math.floor(progress * 40);
        experienceCounter.textContent = progress === 1 ? '40+' : String(value);
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: 0.6 });
    counterObserver.observe(experienceCounter);
  }
  document.querySelectorAll('.airline-track').forEach(track => {
    const set = track.querySelector('.airline-set');
    if (!set) return;
    const copy = set.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    track.append(copy);
    track.querySelectorAll('.airline img').forEach(img => {
      const removeIfMissing = () => {
        if (img.complete && img.naturalWidth === 0) img.closest('.airline')?.remove();
      };
      img.addEventListener('error', removeIfMissing, { once: true });
      removeIfMissing();
    });
  });

  const quickForm = document.querySelector('#quick-form');
  if (quickForm) {
    const tabs = [...quickForm.parentElement.querySelectorAll('[data-quick-service]')];
    const fields = quickForm.querySelector('.quick-fields');
    const fromWrap = document.querySelector('#quick-from-wrap');
    const toWrap = document.querySelector('#quick-to-wrap');
    const from = document.querySelector('#quick-from');
    const to = document.querySelector('#quick-to');
    const dateFrom = document.querySelector('#quick-date-from');
    const dateTo = document.querySelector('#quick-date-to');
    const note = document.querySelector('#quick-note');
    const geoNamesUsername = window.JA_TRAVEL_GEONAMES_USERNAME || '';
    const useMobileAutocomplete = window.matchMedia('(max-width: 700px), (pointer: coarse)').matches;
    function setupPlaceSearch(input, datalist, isOrigin) {
      if (!input || !datalist) return;
      const label = input.closest('label');
      const fallbackOptions = [...datalist.options].map(option => option.value).filter(Boolean);
      let options = fallbackOptions;
      let matches = [];
      let activeIndex = -1;
      let timer;
      let requestController;
      let requestNumber = 0;
      let list = null;
      if (useMobileAutocomplete) {
        list = document.createElement('div');
        list.className = 'autocomplete-options';
        list.id = `${input.id}-suggestions`;
        list.setAttribute('role', 'listbox');
        list.hidden = true;
        label.classList.add('has-suggestions');
        input.removeAttribute('list');
        input.setAttribute('role', 'combobox');
        input.setAttribute('aria-autocomplete', 'list');
        input.setAttribute('aria-haspopup', 'listbox');
        input.setAttribute('aria-controls', list.id);
        input.setAttribute('aria-expanded', 'false');
        input.setAttribute('autocomplete', 'off');
        label.appendChild(list);
      }
      function close() {
        if (!list) return;
        list.hidden = true;
        input.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
        activeIndex = -1;
      }
      function setActive(index) {
        const items = [...list.querySelectorAll('[role="option"]')];
        if (!items.length) return;
        activeIndex = (index + items.length) % items.length;
        items.forEach((item, i) => {
          item.setAttribute('aria-selected', String(i === activeIndex));
          if (i === activeIndex) item.scrollIntoView({ block: 'nearest' });
        });
        input.setAttribute('aria-activedescendant', items[activeIndex].id);
      }
      function choose(value) {
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        close();
      }
      function render() {
        if (!list) return;
        const query = input.value.trim().toLocaleLowerCase();
        matches = options.filter(value => !query || value.toLocaleLowerCase().includes(query)).slice(0, 8);
        list.replaceChildren();
        matches.forEach((value, index) => {
          const option = document.createElement('div');
          option.className = 'autocomplete-option';
          option.id = `${list.id}-option-${index}`;
          option.setAttribute('role', 'option');
          option.setAttribute('aria-selected', 'false');
          option.textContent = value;
          option.addEventListener('pointerdown', event => event.preventDefault());
          option.addEventListener('click', () => choose(value));
          list.appendChild(option);
        });
        list.hidden = matches.length === 0;
        input.setAttribute('aria-expanded', String(matches.length > 0));
        input.removeAttribute('aria-activedescendant');
        activeIndex = -1;
      }
      function formatPlace(place) {
        const city = String(place.name || place.toponymName || '').replace(/,/g, ' ').trim();
        const qualifier = String(isOrigin ? (place.adminName1 || place.countryName || '') : (place.countryName || '')).replace(/,/g, ' ').trim();
        return city && qualifier ? `${city}, ${qualifier}` : '';
      }
      function updateOptions(values) {
        options = values.length ? [...new Set(values)] : fallbackOptions;
        datalist.replaceChildren(...options.map(value => {
          const option = document.createElement('option');
          option.value = value;
          return option;
        }));
        render();
      }
      function searchPlaces() {
        if (!geoNamesUsername) return;
        clearTimeout(timer);
        const query = input.value.trim();
        if (query.length < 2 || query.includes(',')) return;
        if (requestController) requestController.abort();
        const currentRequest = ++requestNumber;
        timer = setTimeout(async () => {
          requestController = new AbortController();
          const params = new URLSearchParams({
            name_startsWith: query,
            featureClass: 'P',
            cities: 'cities1000',
            maxRows: '8',
            orderby: 'population',
            lang: 'en',
            username: geoNamesUsername
          });
          if (isOrigin) params.set('country', 'US');
          try {
            const response = await fetch(`https://secure.geonames.org/searchJSON?${params}`, { signal: requestController.signal });
            if (!response.ok) throw new Error('Place search unavailable');
            const data = await response.json();
            if (currentRequest !== requestNumber) return;
            const locations = (data.geonames || []).map(formatPlace).filter(Boolean);
            updateOptions(locations);
          } catch (error) {
            if (error.name !== 'AbortError' && currentRequest === requestNumber) updateOptions(fallbackOptions);
          }
        }, 350);
      }
      input.addEventListener('input', () => { render(); searchPlaces(); });
      input.addEventListener('focus', render);
      input.addEventListener('keydown', event => {
        if (!list) return;
        if (event.key === 'ArrowDown' && !list.hidden) { event.preventDefault(); setActive(activeIndex + 1); }
        else if (event.key === 'ArrowUp' && !list.hidden) { event.preventDefault(); setActive(activeIndex < 0 ? matches.length - 1 : activeIndex - 1); }
        else if (event.key === 'Enter' && !list.hidden && activeIndex >= 0) { event.preventDefault(); choose(matches[activeIndex]); }
        else if (event.key === 'Escape' && !list.hidden) { event.preventDefault(); close(); }
      });
      if (list) input.addEventListener('blur', () => setTimeout(close, 120));
    }
    setupPlaceSearch(from, document.querySelector('#quick-origin-options'), true);
    setupPlaceSearch(to, document.querySelector('#quick-destination-options'), false);
    let activeService = 'flight';
    const config = {
      flight: { from: 'From', to: 'To', fromHint: 'e.g., Chicago (ORD)', toHint: 'e.g., Karachi, Pakistan', dateFrom: 'Departure date', dateTo: 'Return date', people: 'Travellers', note: 'A travel consultant replies personally—usually by phone or WhatsApp.', showTo: true },
      hotel: { from: 'Hotel city in Pakistan', to: 'To', fromHint: 'e.g., Karachi, Lahore, Islamabad', toHint: '', dateFrom: 'Check-in', dateTo: 'Check-out', people: 'Guests', note: 'Hotel inquiries are available for Pakistan only.', showTo: false },
      umrah: { from: 'Departing from', to: 'Destination', fromHint: 'e.g., Chicago (ORD)', toHint: 'e.g., Makkah and Madinah', dateFrom: 'Departure date', dateTo: 'Return date', people: 'Travellers', note: 'Share your preferred dates for an Umrah or Hajj travel inquiry.', showTo: true },
      car: { from: 'Pickup city in Pakistan', to: 'Route / destination', fromHint: 'e.g., Lahore', toHint: 'e.g., Islamabad', dateFrom: 'Travel date', dateTo: 'Return date', people: 'Passengers', note: 'Car rental with a driver is available in Pakistan only.', showTo: true }
    };
    function selectService(service, reset = false) {
      if (reset) {
        from.value = '';
        to.value = '';
        dateFrom.value = '';
        dateTo.value = '';
        dateTo.min = today;
      }
      activeService = service;
      const item = config[service];
      tabs.forEach(tab => {
        const selected = tab.dataset.quickService === service;
        tab.setAttribute('aria-pressed', String(selected));
      });
      document.querySelector('#quick-from-label').textContent = `${item.from} *`;
      document.querySelector('#quick-to-label').textContent = `${item.to}${service === 'flight' ? ' (city, country)' : ''} *`;
      from.placeholder = item.fromHint;
      to.placeholder = item.toHint;
      toWrap.hidden = !item.showTo;
      to.required = item.showTo;
      to.pattern = service === 'flight' ? "[A-Za-zÀ-ÖØ-öø-ÿ0-9][A-Za-zÀ-ÖØ-öø-ÿ0-9 .’'()&/-]*,\\s*[A-Za-zÀ-ÖØ-öø-ÿ0-9][A-Za-zÀ-ÖØ-öø-ÿ0-9 .’'()&/-]*" : '';
      to.title = service === 'flight' ? 'Enter a destination city and country, such as Karachi, Pakistan.' : '';
      validateDestination();
      document.querySelector('#quick-date-from-label').textContent = `${item.dateFrom} *`;
      document.querySelector('#quick-date-to-label').textContent = `${item.dateTo} *`;
      document.querySelector('#quick-travellers-label').textContent = `${item.people} *`;
      note.textContent = item.note;
      fields.classList.toggle('compact-layout', !item.showTo);
    }
    tabs.forEach(tab => tab.addEventListener('click', () => selectService(tab.dataset.quickService, tab.dataset.quickService !== activeService)));
    dateFrom.addEventListener('change', () => { dateTo.min = dateFrom.value || today; if (dateTo.value && dateFrom.value && dateTo.value < dateFrom.value) dateTo.value = dateFrom.value; });
    dateTo.addEventListener('change', () => { if (dateFrom.value && dateTo.value && dateTo.value < dateFrom.value) dateTo.value = dateFrom.value; });
    const destinationFormat = /^[A-Za-zÀ-ÖØ-öø-ÿ0-9][A-Za-zÀ-ÖØ-öø-ÿ0-9 .’'()&/-]*,\s*[A-Za-zÀ-ÖØ-öø-ÿ0-9][A-Za-zÀ-ÖØ-öø-ÿ0-9 .’'()&/-]*$/;
    function validateDestination() {
      if (activeService === 'flight' && to.value.trim() && !destinationFormat.test(to.value.trim())) {
        to.setCustomValidity('Enter the destination as City, Country, for example Karachi, Pakistan.');
      } else {
        to.setCustomValidity('');
      }
    }
    to.addEventListener('input', validateDestination);
    to.addEventListener('change', validateDestination);
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    dateFrom.min = today;
    dateTo.min = today;
    quickForm.addEventListener('submit', event => {
      event.preventDefault();
      const params = new URLSearchParams({ service: activeService, travelers: document.querySelector('#quick-travellers').value });
      const start = from.value.trim();
      const end = to.value.trim();
      if (activeService === 'hotel') { if (start) { params.set('destination', start); params.set('hotel_city', start); } }
      else { if (start) params.set('departure', start); if (end) params.set('destination', end); }
      if (dateFrom.value) params.set('date', dateFrom.value);
      if (dateTo.value) params.set('return_date', dateTo.value);
      window.location.href = `quote.html?${params.toString()}`;
    });
    selectService('flight');
  }

  const form = document.querySelector('#quote-form');
  if (!form) return;
  const status = form.querySelector('.form-status');
  form.addEventListener('invalid', event => {
    event.target.setAttribute('aria-invalid', 'true');
    status.setAttribute('role', 'alert');
    const label = event.target.labels?.[0]?.innerText?.trim() || event.target.name || 'required field';
    status.textContent = `Please complete or correct the highlighted field: ${label}`;
  }, true);
  form.addEventListener('input', event => {
    if (event.target.matches('input, select, textarea') && event.target.checkValidity()) {
      event.target.removeAttribute('aria-invalid');
      status.textContent = '';
      status.setAttribute('role', 'status');
    }
  });
  form.addEventListener('change', event => {
    if (event.target.matches('input, select, textarea') && event.target.checkValidity()) {
      event.target.removeAttribute('aria-invalid');
      status.textContent = '';
      status.setAttribute('role', 'status');
    }
  });
  const service = document.querySelector('#service-type');
  const hotelWrap = document.querySelector('#hotel-city-wrap');
  const hotelCity = document.querySelector('#hotel-city');
  const destination = document.querySelector('#destination');
  const params = new URLSearchParams(location.search);
  const requestedService = params.get('service');
  if (requestedService && service.querySelector(`option[value="${CSS.escape(requestedService)}"]`)) service.value = requestedService;
  const dateInput = form.elements.namedItem('date');
  const returnDateInput = form.elements.namedItem('return_date');
  const departureInput = form.elements.namedItem('departure');
  const travelersInput = form.elements.namedItem('travelers');
  const markPrefilled = input => { if (input) input.classList.add('prefilled-value'); };
  if (params.has('destination') && destination) { destination.value = params.get('destination'); markPrefilled(destination); }
  if (params.has('departure') && departureInput) { departureInput.value = params.get('departure'); markPrefilled(departureInput); }
  if (params.has('date') && dateInput) { dateInput.value = params.get('date'); markPrefilled(dateInput); }
  if (params.has('return_date') && returnDateInput) { returnDateInput.value = params.get('return_date'); markPrefilled(returnDateInput); }
  if (params.has('travelers') && travelersInput) { travelersInput.value = params.get('travelers'); markPrefilled(travelersInput); }
  if (requestedService) { markPrefilled(service); }
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  if (dateInput) dateInput.min = today;
  if (returnDateInput) {
    returnDateInput.min = dateInput && dateInput.value ? dateInput.value : today;
    dateInput?.addEventListener('change', () => { returnDateInput.min = dateInput.value || today; if (returnDateInput.value && returnDateInput.value < returnDateInput.min) returnDateInput.value = returnDateInput.min; });
  }
  const syncDateLabels = () => {
    const hotel = service.value === 'hotel';
    document.querySelector('#quote-date-label').textContent = hotel ? 'Check-in date' : 'Departure date';
    document.querySelector('#quote-return-date-label').textContent = hotel ? 'Check-out date' : 'Return date';
  };
  syncDateLabels();
  const syncHotel = () => {
    const hotel = service.value === 'hotel';
    hotelWrap.hidden = !hotel;
    hotelCity.required = hotel;
  };
  service.addEventListener('change', () => { syncHotel(); syncDateLabels(); });
  syncHotel();
  if (params.has('hotel_city') && hotelCity) { hotelCity.value = params.get('hotel_city'); if (!hotelCity.value) hotelCity.value = 'Other city in Pakistan'; markPrefilled(hotelCity); }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const payload = Object.fromEntries(new FormData(form).entries());
    payload._subject = `New JA Travel Inc. inquiry — ${payload.service || 'Website'}`;
    payload._template = 'table';
    payload._replyto = payload.email || '';
    button.disabled = true;
    button.innerHTML = 'Sending…';
    status.setAttribute('role', 'status');
    status.textContent = '';
    try {
      await submitToFormSubmit(payload);
      status.setAttribute('role', 'status');
      status.textContent = 'Thanks. Your inquiry was submitted, and our team will follow up.';
      status.focus();
      form.reset();
      syncHotel();
    } catch (_) {
      status.setAttribute('role', 'alert');
      status.textContent = 'We could not confirm your inquiry was sent. Please email contact@jatravelinc.com or call us before retrying to avoid a duplicate.';
      status.focus();
    } finally {
      button.disabled = false;
      button.innerHTML = 'Send my inquiry <b>↗</b>';
    }
  });
})();

(() => {
  const form = document.querySelector('#review-form');
  if (!form) return;
  const status = document.querySelector('#review-form-status');
  form.addEventListener('invalid', event => {
    event.target.setAttribute('aria-invalid', 'true');
    status.setAttribute('role', 'alert');
    status.textContent = 'Please complete the required review fields.';
  }, true);
  form.addEventListener('input', event => {
    if (event.target.checkValidity()) event.target.removeAttribute('aria-invalid');
  });
  form.addEventListener('change', event => {
    if (event.target.checkValidity()) event.target.removeAttribute('aria-invalid');
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const payload = Object.fromEntries(new FormData(form).entries());
    payload.publish_permission = form.elements.publish_permission.checked
      ? 'Permission granted for possible publication; display name is included only if provided.'
      : 'Private feedback only — no publication permission.';
    payload._subject = 'New JA Travel Inc. website review';
    payload._template = 'table';
    button.disabled = true;
    button.innerHTML = 'Sending…';
    status.setAttribute('role', 'status');
    status.textContent = '';
    try {
      await submitToFormSubmit(payload);
      status.textContent = 'Thank you. Your review was submitted. It will not appear on the website automatically.';
      status.focus();
      form.reset();
    } catch (_) {
      status.setAttribute('role', 'alert');
      status.textContent = 'We could not confirm your review was sent. Please email contact@jatravelinc.com before retrying to avoid a duplicate.';
      status.focus();
    } finally {
      button.disabled = false;
      button.innerHTML = 'Send my review <b aria-hidden="true">↗</b>';
    }
  });
})();

/* Branded image launcher for the One11AI chat widget. */
(() => {
  if (document.querySelector('.one11-chat-launcher')) return;
  const launcher = document.createElement('button');
  launcher.className = 'one11-chat-launcher';
  launcher.type = 'button';
  launcher.setAttribute('aria-label', 'Open One11AI chat assistant');
  launcher.title = 'Chat with One11AI';
  launcher.hidden = true;
  const image = document.createElement('img');
  image.src = 'assets/one11ai-chat-robot.png';
  image.alt = '';
  image.width = 90;
  image.height = 90;
  launcher.append(image);
  document.body.append(launcher);

  let chatButton = null;
  let expandedObserver = null;
  function findLauncher(root = document) {
    const direct = root.querySelector?.('button[aria-controls="one11-chat-panel"]');
    if (direct) return direct;
    for (const node of root.querySelectorAll?.('*') || []) {
      if (node.shadowRoot) {
        const found = findLauncher(node.shadowRoot);
        if (found) return found;
      }
    }
    return null;
  }
  function syncLauncher() {
    const found = findLauncher();
    if (!found) return;
    if (chatButton !== found) {
      if (expandedObserver) expandedObserver.disconnect();
      chatButton = found;
      expandedObserver = new MutationObserver(() => {
        launcher.hidden = chatButton.getAttribute('aria-expanded') === 'true';
      });
      expandedObserver.observe(chatButton, { attributes: true, attributeFilter: ['aria-expanded'] });
    }
    chatButton.style.setProperty('display', 'none', 'important');
    launcher.hidden = chatButton.getAttribute('aria-expanded') === 'true';
  }
  launcher.addEventListener('click', () => {
    syncLauncher();
    chatButton?.click();
  });
  new MutationObserver(syncLauncher).observe(document.documentElement, { childList: true, subtree: true });
  syncLauncher();
  const widgetPoll = setInterval(() => {
    syncLauncher();
    if (chatButton) clearInterval(widgetPoll);
  }, 500);
  setTimeout(() => clearInterval(widgetPoll), 15000);
})();
