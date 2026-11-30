const services = [
  { id: 'classic', name: 'Corte clásico', detail: '35 min · Lavado incluido', price: 12000, icon: '✂' },
  { id: 'cut-beard', name: 'Corte + barba', detail: '55 min · El combo completo', price: 18500, icon: '✳' },
  { id: 'beard', name: 'Arreglo de barba', detail: '25 min · Perfilado y toalla', price: 9000, icon: '⌁' },
  { id: 'child', name: 'Corte de niño', detail: '30 min · Hasta 12 años', price: 10000, icon: '◌' },
];

const barbers = [
  { id: 'nico', name: 'Nico Ríos', role: 'Cortes clásicos', initials: 'NR' },
  { id: 'tomi', name: 'Tomi Sosa', role: 'Fade & diseño', initials: 'TS' },
  { id: 'fran', name: 'Fran Costa', role: 'Barba y navaja', initials: 'FC' },
];

const timeOptions = [];
for (let minutes = 9 * 60 + 30; minutes <= 19 * 60; minutes += 30) {
  timeOptions.push(`${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`);
}

const storageKey = 'barber-ex-demo-bookings-v1';
const state = {
  serviceId: services[0].id,
  barberId: barbers[0].id,
  date: null,
  time: null,
};

const el = (id) => document.getElementById(id);
const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));
const money = (amount) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(amount);
const today = new Date();
today.setHours(0, 0, 0, 0);
const toISODate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const getLocalBookings = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(stored) ? stored.filter((item) => item && typeof item === 'object') : [];
  } catch {
    return [];
  }
};
const selectedService = () => services.find((service) => service.id === state.serviceId);
const selectedBarber = () => barbers.find((barber) => barber.id === state.barberId);

function getOpenDates() {
  const dates = [];
  const cursor = new Date(today);
  while (dates.length < 7) {
    if (cursor.getDay() !== 0) dates.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

function renderServices() {
  el('serviceGrid').innerHTML = services.map((service) => `
    <button class="service-option ${service.id === state.serviceId ? 'selected' : ''}" type="button" data-service="${service.id}" aria-pressed="${service.id === state.serviceId}">
      <span class="service-icon" aria-hidden="true">${service.icon}</span>
      <span class="service-copy"><strong>${service.name}</strong><small>${service.detail}</small></span>
      <span class="service-price">${money(service.price)}</span>
      <span class="selected-tick" aria-hidden="true">✓</span>
    </button>`).join('');
}

function renderBarbers() {
  el('barberList').innerHTML = barbers.map((barber) => `
    <button class="barber-option ${barber.id === state.barberId ? 'selected' : ''}" type="button" data-barber="${barber.id}" aria-pressed="${barber.id === state.barberId}">
      <span class="barber-avatar" aria-hidden="true">${barber.initials}</span>
      <span class="barber-copy"><strong>${barber.name}</strong><small>${barber.role}</small></span>
    </button>`).join('');
}

function formatDate(dateString, options = { weekday: 'long', day: 'numeric', month: 'long' }) {
  if (!dateString) return '';
  const date = new Date(`${dateString}T12:00:00`);
  return new Intl.DateTimeFormat('es-AR', options).format(date);
}

function isBooked(time) {
  return getLocalBookings().some((booking) => booking.date === state.date && booking.time === time && booking.barberId === state.barberId);
}

function renderDates() {
  const dates = getOpenDates();
  if (!state.date || !dates.some((date) => toISODate(date) === state.date)) state.date = toISODate(dates[0]);
  const first = dates[0];
  el('monthDisplay').textContent = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(first);
  el('dateStrip').innerHTML = dates.map((date) => {
    const iso = toISODate(date);
    const disabled = iso === toISODate(today) && new Date().getHours() >= 19;
    return `<button class="date-option ${iso === state.date ? 'selected' : ''}" type="button" data-date="${iso}" aria-pressed="${iso === state.date}" ${disabled ? 'disabled' : ''}>
      <span class="date-weekday">${new Intl.DateTimeFormat('es-AR', { weekday: 'short' }).format(date).replace('.', '')}</span>
      <span class="date-number">${date.getDate()}</span>
    </button>`;
  }).join('');
  el('slotsDayLabel').textContent = formatDate(state.date);
}

function renderTimes() {
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
  const sameDay = state.date === toISODate(today);
  let availableCount = 0;
  el('timeGrid').innerHTML = timeOptions.map((time) => {
    const [hour, minute] = time.split(':').map(Number);
    const tooSoon = sameDay && hour * 60 + minute <= nowMinutes;
    const booked = isBooked(time);
    const disabled = tooSoon || booked;
    if (!disabled) availableCount += 1;
    return `<button class="time-option ${time === state.time ? 'selected' : ''}" type="button" data-time="${time}" aria-pressed="${time === state.time}" ${disabled ? 'disabled' : ''}>${time}</button>`;
  }).join('');
  el('slotsEmpty').hidden = availableCount > 0;
}

function renderSummary() {
  const service = selectedService();
  const barber = selectedBarber();
  el('summaryService').textContent = service?.name || 'Elegí un servicio';
  el('summaryBarber').textContent = barber?.name || 'A elección';
  el('summaryDate').textContent = state.date ? formatDate(state.date) : 'Elegí un día';
  el('summaryTime').textContent = state.time || 'Elegí un horario';
  el('summaryPrice').textContent = service ? money(service.price) : '$ —';
}

function render() {
  renderServices();
  renderBarbers();
  renderDates();
  renderTimes();
  renderSummary();
}

function showToast(message) {
  const toast = el('toast');
  toast.textContent = message;
  toast.classList.add('show');
  window.setTimeout(() => toast.classList.remove('show'), 2600);
}

function showDialog(content) {
  el('dialogContent').innerHTML = content;
  el('modalBackdrop').hidden = false;
  el('closeDialog').focus();
}

function closeDialog() {
  el('modalBackdrop').hidden = true;
}

function confirmBooking() {
  const name = el('customerName').value.trim();
  const phone = el('customerPhone').value.trim();
  const digits = phone.replace(/\D/g, '');
  let error = '';
  if (!state.serviceId) error = 'Elegí un servicio para continuar.';
  else if (!state.barberId) error = 'Elegí quién querés que te atienda.';
  else if (!state.date || !state.time) error = 'Elegí una fecha y un horario disponibles.';
  else if (name.length < 2) error = 'Escribí tu nombre para reservar.';
  else if (digits.length < 8) error = 'Revisá el número de WhatsApp.';
  else if (isBooked(state.time)) error = 'Ese horario se acaba de ocupar. Elegí otro.';

  el('formError').textContent = error;
  el('formError').hidden = !error;
  if (error) return;

  const service = selectedService();
  const barber = selectedBarber();
  const booking = {
    id: `RT-${Date.now().toString(36).toUpperCase()}`,
    name,
    phone,
    serviceId: service.id,
    serviceName: service.name,
    barberId: barber.id,
    barberName: barber.name,
    date: state.date,
    time: state.time,
    price: service.price,
    createdAt: new Date().toISOString(),
  };

  const bookings = getLocalBookings();
  bookings.push(booking);
  try {
    localStorage.setItem(storageKey, JSON.stringify(bookings));
  } catch {
    el('formError').textContent = 'El navegador no pudo guardar el turno. Revisá el espacio disponible.';
    el('formError').hidden = false;
    return;
  }

  showDialog(`
    <div class="success-icon" aria-hidden="true">✓</div>
    <span class="dialog-kicker">RESERVA GUARDADA</span>
    <h2 id="dialogTitle">¡Ya tenés tu lugar, ${escapeHTML(name.split(' ')[0])}!</h2>
    <p class="dialog-copy">Tu turno quedó registrado en esta demo. Presentá el código al llegar.</p>
    <div class="booking-ticket">
      <div><span>Código</span><strong>${escapeHTML(booking.id)}</strong></div>
      <div><span>Servicio</span><strong>${escapeHTML(service.name)}</strong></div>
      <div><span>Barbero</span><strong>${escapeHTML(barber.name)}</strong></div>
      <div><span>Fecha y hora</span><strong>${escapeHTML(formatDate(booking.date))} · ${escapeHTML(booking.time)}</strong></div>
      <div><span>Total en el local</span><strong>${money(booking.price)}</strong></div>
    </div>
    <div class="dialog-actions"><button type="button" data-dialog-close>Listo</button><button type="button" class="dark-action" data-dialog-bookings>Ver mis turnos</button></div>`);
  state.time = null;
  render();
}

function showBookings() {
  const bookings = getLocalBookings().sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  const list = bookings.length ? bookings.map((booking) => `
    <article class="booking-list-item">
      <strong>${escapeHTML(booking.serviceName)} · ${money(Number(booking.price) || 0)}</strong>
      <span>${escapeHTML(formatDate(booking.date))} · ${escapeHTML(booking.time)} con ${escapeHTML(booking.barberName)}</span>
      <span>Código: ${escapeHTML(booking.id)}</span>
    </article>`).join('') : '<div class="empty-bookings">Todavía no tenés turnos guardados en este navegador.</div>';
  showDialog(`<span class="dialog-kicker">BARBER EX</span><h2 id="dialogTitle">Mis turnos</h2><p class="dialog-copy">Tus reservas guardadas en este dispositivo.</p><div class="booking-list">${list}</div><div class="dialog-actions"><button type="button" class="dark-action" data-dialog-close>Cerrar</button></div>`);
}

el('serviceGrid').addEventListener('click', (event) => {
  const button = event.target.closest('[data-service]');
  if (!button) return;
  state.serviceId = button.dataset.service;
  render();
});
el('barberList').addEventListener('click', (event) => {
  const button = event.target.closest('[data-barber]');
  if (!button) return;
  state.barberId = button.dataset.barber;
  state.time = null;
  render();
});
el('dateStrip').addEventListener('click', (event) => {
  const button = event.target.closest('[data-date]');
  if (!button || button.disabled) return;
  state.date = button.dataset.date;
  state.time = null;
  render();
});
el('timeGrid').addEventListener('click', (event) => {
  const button = event.target.closest('[data-time]');
  if (!button || button.disabled) return;
  state.time = button.dataset.time;
  el('formError').hidden = true;
  render();
});
el('confirmBooking').addEventListener('click', confirmBooking);
el('openBookings').addEventListener('click', showBookings);
el('closeDialog').addEventListener('click', closeDialog);
el('modalBackdrop').addEventListener('click', (event) => {
  if (event.target === el('modalBackdrop') || event.target.closest('[data-dialog-close]')) closeDialog();
  if (event.target.closest('[data-dialog-bookings]')) showBookings();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !el('modalBackdrop').hidden) closeDialog();
});

render();
