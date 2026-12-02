/* =========================================================
   Charla con David — interactions
   ========================================================= */

// Where booking requests are sent (via formsubmit.co)
const TUTOR_EMAIL = 'casdavid@gmail.com';

// How many upcoming days to offer in the calendar
const DAYS_AHEAD = 14;

// Weekdays: after 4 PM · Weekends: from 10 AM (Toronto time)
const SCHEDULE = {
  weekday: ['4:30 PM', '5:30 PM', '6:30 PM', '7:15 PM'],
  weekend: ['10:00 AM', '11:30 AM', '1:30 PM', '3:30 PM']
};

const state = {
  date: null,       // Date object
  time: null,       // '4:30 PM'
  format: 'online'  // 'online' | 'in-person'
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---------- Mobile menu ---------- */
const menuBtn = $('.menu-toggle');
const nav = $('#main-nav');

function setMenu(open) {
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  nav.classList.toggle('is-open', open);
}
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
$$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

/* ---------- Calendar ---------- */
const fmtDay = d => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const isWeekend = d => d.getDay() === 0 || d.getDay() === 6;

function upcomingDays() {
  const days = [];
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  for (let i = 1; i <= DAYS_AHEAD; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    days.push(d);
  }
  return days;
}

function renderCalendar() {
  const grid = $('#cal-grid');
  const days = upcomingDays();

  // Month label (handles ranges like "December 2026 – January 2027")
  const first = days[0], last = days[days.length - 1];
  const m = d => d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  $('#cal-month').textContent = m(first) === m(last) ? m(first) : `${m(first)} – ${m(last)}`;

  // Pad so the first day lands under the right weekday (Monday first)
  const offset = (first.getDay() + 6) % 7;
  const cells = [];
  for (let i = 0; i < offset; i++) cells.push('<span class="cal-day is-empty" aria-hidden="true"></span>');

  days.forEach((d, i) => {
    cells.push(
      `<button type="button" class="cal-day${isWeekend(d) ? ' is-weekend' : ''}" data-index="${i}"
        aria-pressed="false" aria-label="${d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}">${d.getDate()}</button>`
    );
  });
  grid.innerHTML = cells.join('');

  $$('.cal-day[data-index]', grid).forEach(btn => {
    btn.addEventListener('click', () => selectDate(days[+btn.dataset.index], btn));
  });

  // Default: first available day
  selectDate(days[0], $('.cal-day[data-index="0"]', grid));
}

function selectDate(date, btn) {
  state.date = date;
  $$('.cal-day[data-index]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
  renderSlots();
}

function renderSlots() {
  const weekend = isWeekend(state.date);
  const times = weekend ? SCHEDULE.weekend : SCHEDULE.weekday;
  $('#slot-label').textContent = `${fmtDay(state.date)}: ${weekend ? 'weekend times from 10 AM' : 'evening times after 4 PM'}`;

  const container = $('#slots');
  container.innerHTML = times
    .map((t, i) => `<button type="button" class="slot" data-time="${t}" aria-pressed="${i === 0}">${t}</button>`)
    .join('');
  state.time = times[0];

  $$('.slot', container).forEach(btn => {
    btn.addEventListener('click', () => {
      state.time = btn.dataset.time;
      $$('.slot', container).forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      updateSummary();
    });
  });
  updateSummary();
}

function slotText() {
  return `${fmtDay(state.date)} at ${state.time} (Toronto time)`;
}

function updateSummary() {
  $('#selection-summary').textContent = `15-minute call on ${slotText()}`;
}

/* ---------- Format (online / in person) ---------- */
function setFormat(format) {
  state.format = format;
  $$('[data-format-btn]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.formatBtn === format)));
  $('#neighborhood-field').hidden = format !== 'in-person';
}
$$('[data-format-btn]').forEach(b => b.addEventListener('click', () => setFormat(b.dataset.formatBtn)));

// "Choose in person / online" links in the Formats section
$$('[data-format]').forEach(a => a.addEventListener('click', () => setFormat(a.dataset.format)));

// Package buttons in the Pricing section pre-select the package
$$('[data-package]').forEach(a => a.addEventListener('click', () => {
  $('#input-package').value = a.dataset.package;
}));

/* ---------- Booking submit ---------- */
const form = $('#booking-form');
const submitBtn = $('#submit-btn');
const errorBox = $('#form-error');

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.hidden = !msg;
}

function setLoading(on) {
  submitBtn.disabled = on;
  submitBtn.classList.toggle('is-loading', on);
  $('.submit-text', submitBtn).textContent = on ? 'Sending your request…' : 'Request my intro call';
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  showError('');

  const nameEl = $('#input-name');
  const emailEl = $('#input-email');
  const name = nameEl.value.trim();
  const email = emailEl.value.trim();
  const level = $('#input-level').value;
  const pkg = $('#input-package').value;
  const neighborhood = $('#input-neighborhood').value.trim();

  nameEl.setAttribute('aria-invalid', String(!name));
  emailEl.setAttribute('aria-invalid', String(!emailEl.checkValidity() || !email));
  if (!name) { showError('Add your name so David knows who he’s meeting.'); nameEl.focus(); return; }
  if (!email || !emailEl.checkValidity()) { showError('Enter a valid email so David can send the invite.'); emailEl.focus(); return; }

  const formatText = state.format === 'in-person'
    ? `In person, Toronto (${neighborhood || 'downtown café, to be agreed'})`
    : 'Online 1-on-1 (Google Meet)';

  const payload = {
    _subject: `📅 ¡Nueva reserva de Intro Call! - ${name} (${fmtDay(state.date)}, ${state.time})`,
    _template: 'table',
    _captcha: 'false',
    Estudiante: name,
    Email_Estudiante: email,
    Fecha_y_Hora: slotText(),
    Modalidad: formatText,
    Barrio_Toronto: state.format === 'in-person' ? (neighborhood || 'Por acordar') : 'N/A (Virtual)',
    Nivel_Espanol: level,
    Paquete_de_Interes: pkg,
    Mensaje: `El estudiante ${name} ha agendado una llamada introductoria gratuita de 15 minutos.`
  };

  setLoading(true);
  try {
    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(TUTOR_EMAIL)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    $('#modal-name').textContent = name;
    $('#modal-email').textContent = email;
    $('#modal-datetime').textContent = slotText();
    $('#modal-format').textContent = formatText;
    $('#success-modal').showModal();
    form.reset();
    setFormat('online');
  } catch (err) {
    console.warn('Booking request failed:', err);
    showError('Your request didn’t go through. Check your connection and try again.');
  } finally {
    setLoading(false);
  }
});

/* ---------- Modal ---------- */
const modal = $('#success-modal');
$('#modal-close').addEventListener('click', () => modal.close());
modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });

/* ---------- Init ---------- */
$('#year').textContent = new Date().getFullYear();
renderCalendar();
setFormat('online');
