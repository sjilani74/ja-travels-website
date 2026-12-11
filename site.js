(() => {
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.nav');
  if (menu && nav) {
    menu.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', event => {
      if (event.target.closest('a')) {
        nav.classList.remove('open');
        menu.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        nav.classList.remove('open');
        menu.setAttribute('aria-expanded', 'false');
      }
    });
  }

  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
  const counters = document.querySelectorAll('[data-count]');
  const finishCount = el => { el.textContent = el.dataset.count; };
  const animateCount = el => {
    const target = Number(el.dataset.count);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { finishCount(el); return; }
    const start = performance.now();
    const duration = 1100;
    const tick = now => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(target * eased));
      if (progress < 1) requestAnimationFrame(tick); else finishCount(el);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { animateCount(entry.target); counterObserver.unobserve(entry.target); }
    }), { threshold: 0.5 });
    counters.forEach(el => counterObserver.observe(el));
  } else counters.forEach(animateCount);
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
    let activeService = 'flight';
    const config = {
      flight: { from: 'From', to: 'To', fromHint: 'e.g., Chicago (ORD)', toHint: 'e.g., Karachi (KHI)', dateFrom: 'Departure date', dateTo: 'Return date', people: 'Travellers', note: 'A travel consultant replies personally—usually by phone or WhatsApp.', showTo: true },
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
      document.querySelector('#quick-from-label').textContent = item.from;
      document.querySelector('#quick-to-label').textContent = item.to;
      from.placeholder = item.fromHint;
      to.placeholder = item.toHint;
      toWrap.hidden = !item.showTo;
      document.querySelector('#quick-date-from-label').textContent = item.dateFrom;
      document.querySelector('#quick-date-to-label').textContent = item.dateTo;
      document.querySelector('#quick-travellers-label').textContent = item.people;
      note.textContent = item.note;
      fields.classList.toggle('compact-layout', !item.showTo);
    }
    tabs.forEach(tab => tab.addEventListener('click', () => selectService(tab.dataset.quickService, tab.dataset.quickService !== activeService)));
    dateFrom.addEventListener('change', () => { dateTo.min = dateFrom.value || today; if (dateTo.value && dateFrom.value && dateTo.value < dateFrom.value) dateTo.value = dateFrom.value; });
    dateTo.addEventListener('change', () => { if (dateFrom.value && dateTo.value && dateTo.value < dateFrom.value) dateTo.value = dateFrom.value; });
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
    const status = form.querySelector('.form-status');
    const payload = Object.fromEntries(new FormData(form).entries());
    payload._subject = `New JA Travel Inc. inquiry — ${payload.service || 'Website'}`;
    payload._template = 'table';
    payload._replyto = payload.email || '';
    button.disabled = true;
    button.innerHTML = 'Sending…';
    status.textContent = '';
    try {
      const response = await fetch('https://formsubmit.co/ajax/contact@jatravelinc.com', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || String(result.success) === 'false') throw new Error('Unable to send');
      status.textContent = 'Thanks. Your inquiry has been sent, and our team will follow up.';
      form.reset();
      syncHotel();
    } catch (_) {
      status.textContent = 'The form could not send right now. Please email contact@jatravelinc.com or call one of our offices.';
    } finally {
      button.disabled = false;
      button.innerHTML = 'Send my inquiry <b>↗</b>';
    }
  });
})();
