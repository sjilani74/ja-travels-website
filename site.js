// Submit inquiries and reviews to Web3Forms. Only confirm after API acceptance.
function prepareFormNavigation(form, status) {
  const button = form.querySelector('button[type="submit"]');
  const originalLabel = button.innerHTML;
  let submitting = false;
  const restore = () => {
    submitting = false;
    button.disabled = false;
    button.innerHTML = originalLabel;
    status.textContent = '';
    status.setAttribute('role', 'status');
  };
  window.addEventListener('pageshow', restore);
  // Without fetch, the browser submits the HTML form to Web3Forms normally.
  if (!window.fetch || !window.FormData) return;
  form.addEventListener('submit', async event => {
    if (event.defaultPrevented) return;
    event.preventDefault();
    if (submitting) return;
    submitting = true;
    const data = new FormData(form);
    button.disabled = true;
    button.textContent = 'Sending…';
    status.setAttribute('role', 'status');
    status.textContent = 'Sending your submission…';
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: data,
        signal: controller.signal
      });
      const result = await response.json();
      if (response.ok && result.success === true) {
        status.textContent = 'Submission received. Opening confirmation…';
        window.location.assign('thanks.html');
        return;
      }
      status.setAttribute('role', 'alert');
      status.textContent = 'The form service could not accept your submission. Please try again later or email contact@jatravelinc.com.';
    } catch (_) {
      status.setAttribute('role', 'alert');
      status.textContent = 'We could not confirm receipt. Please contact contact@jatravelinc.com before retrying to avoid a duplicate.';
    } finally {
      window.clearTimeout(timeout);
      if (!status.textContent.includes('Opening confirmation')) {
        submitting = false;
        button.disabled = false;
        button.innerHTML = originalLabel;
      }
    }
  });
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

  // Shared city suggestions for the homepage and inquiry form.
  // GeoNames supplements this offline list when the configured service is available.
  const placeCities = [
    ['Chicago','United States','ORD'], ['Chicago Midway','United States','MDW'],
    ['New York','United States','JFK'], ['Newark','United States','EWR'],
    ['Los Angeles','United States','LAX'], ['San Francisco','United States','SFO'],
    ['Dallas','United States','DFW'], ['Houston','United States','IAH'],
    ['Atlanta','United States','ATL'], ['Boston','United States','BOS'],
    ['Washington','United States','IAD'], ['Detroit','United States','DTW'],
    ['Minneapolis','United States','MSP'], ['Seattle','United States','SEA'],
    ['Miami','United States','MIA'], ['Toronto','Canada','YYZ'],
    ['Vancouver','Canada','YVR'], ['Montreal','Canada','YUL'],
    ['Karachi','Pakistan','KHI'], ['Lahore','Pakistan','LHE'],
    ['Islamabad','Pakistan','ISB'], ['Peshawar','Pakistan','PEW'],
    ['Quetta','Pakistan','UET'], ['Multan','Pakistan','MUX'],
    ['Sialkot','Pakistan','SKT'], ['Faisalabad','Pakistan','LYP'],
    ['Delhi','India','DEL'], ['Mumbai','India','BOM'],
    ['Bangalore','India','BLR'], ['Bengaluru','India','BLR'],
    ['Chennai','India','MAA'], ['Hyderabad','India','HYD'], ['Kolkata','India','CCU'],
    ['London','United Kingdom','LHR'], ['Manchester','United Kingdom','MAN'],
    ['Frankfurt','Germany','FRA'], ['Paris','France','CDG'],
    ['Madrid','Spain','MAD'], ['Zurich','Switzerland','ZRH'],
    ['Amsterdam','Netherlands','AMS'], ['Istanbul','Türkiye','IST'],
    ['Jeddah','Saudi Arabia','JED'], ['Madinah','Saudi Arabia','MED'],
    ['Makkah','Saudi Arabia',''], ['Riyadh','Saudi Arabia','RUH'],
    ['Dubai','United Arab Emirates','DXB'], ['Abu Dhabi','United Arab Emirates','AUH'],
    ['Doha','Qatar','DOH'], ['Muscat','Oman','MCT'], ['Dhaka','Bangladesh','DAC'],
    ['Kathmandu','Nepal','KTM'], ['Colombo','Sri Lanka','CMB'],
    ['Singapore','Singapore','SIN'], ['Kuala Lumpur','Malaysia','KUL'],
    ['Bangkok','Thailand','BKK'], ['Sydney','Australia','SYD'],
    ['Melbourne','Australia','MEL'], ['Tokyo','Japan','HND'], ['Cairo','Egypt','CAI']
  ];
  const placeKey = value => String(value || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function setupPlaceSearch(input, datalist, isOrigin, getService = () => 'flight') {
    if (!input || !datalist) return () => {};
    const label = input.closest('label');
    const initial = [...datalist.options].map(option => option.value).filter(Boolean);
    const mobile = window.matchMedia('(max-width: 700px), (pointer: coarse)').matches;
    const username = window.JA_TRAVEL_GEONAMES_USERNAME || '';
    let options = [], matches = [], activeIndex = -1, timer, controller, requestNumber = 0, list = null;
    if (mobile && label) {
      list = document.createElement('div');
      list.className = 'autocomplete-options';
      list.id = input.id ? `${input.id}-suggestions` : 'quote-origin-suggestions';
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
    const localPlaces = () => {
      const restricted = ['hotel', 'car'].includes(getService());
      const base = restricted ? [] : initial.map(value => ({value, search: placeKey(value)}));
      placeCities.forEach(([city, country, code]) => {
        if (restricted && country !== 'Pakistan') return;
        const value = isOrigin && !restricted && code ? `${city} (${code})` : `${city}, ${country}`;
        base.push({value, search: placeKey(`${city} ${country} ${code}`)});
      });
      return base;
    };
    const close = () => {
      if (!list) return;
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      activeIndex = -1;
    };
    const render = () => {
      if (!list) return;
      matches = options.slice(0, 8);
      list.replaceChildren();
      matches.forEach((value, index) => {
        const option = document.createElement('div');
        option.className = 'autocomplete-option';
        option.id = `${list.id}-option-${index}`;
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', 'false');
        option.textContent = value;
        option.addEventListener('pointerdown', event => event.preventDefault());
        option.addEventListener('click', () => {
          input.value = value;
          input.dispatchEvent(new Event('input', {bubbles:true}));
          input.dispatchEvent(new Event('change', {bubbles:true}));
          clearTimeout(timer);
          if (controller) controller.abort();
          requestNumber++;
          close();
        });
        list.appendChild(option);
      });
      list.hidden = matches.length === 0 || document.activeElement !== input;
      input.setAttribute('aria-expanded', String(!list.hidden));
      input.removeAttribute('aria-activedescendant');
      activeIndex = -1;
    };
    const update = (remote = []) => {
      const query = placeKey(input.value);
      const local = localPlaces().filter(place => !query || place.search.includes(query) || placeKey(place.value).includes(query));
      options = [...new Set([...local.map(place => place.value), ...remote])].slice(0, 100);
      datalist.replaceChildren(...options.map(value => {
        const option = document.createElement('option');
        option.value = value;
        return option;
      }));
      render();
    };
    const search = () => {
      clearTimeout(timer);
      if (controller) controller.abort();
      const current = ++requestNumber;
      const query = input.value.trim();
      const scope = getService();
      update();
      if (!username || query.length < 2 || query.includes(',')) return;
      timer = setTimeout(async () => {
        controller = new AbortController();
        const params = new URLSearchParams({
          name_startsWith: query, featureClass: 'P', cities: 'cities1000',
          maxRows: '8', orderby: 'population', lang: 'en', username
        });
        if (['hotel', 'car'].includes(scope)) params.set('country', 'PK');
        try {
          const response = await fetch(`https://secure.geonames.org/searchJSON?${params}`, {signal:controller.signal});
          if (!response.ok) return;
          const data = await response.json();
          if (current !== requestNumber || input.value.trim() !== query || getService() !== scope) return;
          const values = (data.geonames || []).map(place => {
            const city = String(place.name || place.toponymName || '').replace(/,/g, ' ').trim();
            const region = String(isOrigin && !['hotel','car'].includes(scope)
              ? (place.adminName1 || place.countryName || '') : (place.countryName || '')).replace(/,/g, ' ').trim();
            return city && region ? `${city}, ${region}` : '';
          }).filter(Boolean);
          update(values);
        } catch (_) { /* Local suggestions remain available. */ }
      }, 350);
    };
    input.addEventListener('input', search);
    input.addEventListener('focus', () => { update(); });
    input.addEventListener('keydown', event => {
      if (!list || list.hidden) return;
      if (event.key === 'Escape') { event.preventDefault(); close(); return; }
      if (event.key === 'Enter' && activeIndex >= 0) {
        event.preventDefault();
        input.value = matches[activeIndex];
        input.dispatchEvent(new Event('input', {bubbles:true}));
        input.dispatchEvent(new Event('change', {bubbles:true}));
        clearTimeout(timer);
        if (controller) controller.abort();
        requestNumber++;
        close();
        return;
      }
      if (!['ArrowDown','ArrowUp'].includes(event.key) || !matches.length) return;
      event.preventDefault();
      activeIndex = activeIndex < 0
        ? (event.key === 'ArrowDown' ? 0 : matches.length - 1)
        : (activeIndex + (event.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length;
      [...list.children].forEach((option, index) => {
        option.setAttribute('aria-selected', String(index === activeIndex));
        if (index === activeIndex) {
          input.setAttribute('aria-activedescendant', option.id);
          option.scrollIntoView({block:'nearest'});
        }
      });
    });
    if (list) input.addEventListener('blur', () => setTimeout(close, 120));
    update();
    return () => {
      clearTimeout(timer);
      if (controller) controller.abort();
      requestNumber++;
      update();
      close();
    };
  }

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
    let activeService = 'flight';
    const refreshFrom = setupPlaceSearch(from, document.querySelector('#quick-origin-options'), true, () => activeService);
    const refreshTo = setupPlaceSearch(to, document.querySelector('#quick-destination-options'), false, () => activeService);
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
      refreshFrom();
      refreshTo();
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
      to.removeAttribute('pattern');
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
    const destinationFormat = /^[^,\s][^,]*,\s*[^,\s][^,]*$/u;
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
  if (params.has('hotel_city') && hotelCity) {
    const city = params.get('hotel_city').split(',')[0].trim();
    const existing = [...hotelCity.options].find(option => option.value.toLowerCase() === city.toLowerCase());
    if (existing) hotelCity.value = existing.value;
    else if (placeCities.some(([name, country]) => country === 'Pakistan' && name.toLowerCase() === city.toLowerCase())) {
      const option = document.createElement('option');
      option.value = city;
      option.textContent = city;
      hotelCity.add(option);
      hotelCity.value = city;
    } else hotelCity.value = 'Other city in Pakistan';
    markPrefilled(hotelCity);
  }
  const refreshQuoteOrigin = setupPlaceSearch(departureInput, document.querySelector('#quote-origin-options'), true, () => service.value);
  const refreshQuoteDestination = setupPlaceSearch(destination, document.querySelector('#quote-destination-options'), false, () => service.value);
  service.addEventListener('change', () => { refreshQuoteOrigin(); refreshQuoteDestination(); });

  prepareFormNavigation(form, status);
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
  prepareFormNavigation(form, status);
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
