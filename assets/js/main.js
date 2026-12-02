/* =========================================================
   Charla con David — interactions
   ========================================================= */

// Where booking requests are sent (via formsubmit.co)
const TUTOR_EMAIL = 'casdavid@gmail.com';

// How many months ahead people can book (0 = only the current month)
const MONTHS_AHEAD = 2;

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

// First bookable day is tomorrow
function firstBookableDay() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 1);
  return d;
}

const firstMonth = (() => { const d = firstBookableDay(); return new Date(d.getFullYear(), d.getMonth(), 1); })();
let viewMonth = new Date(firstMonth);

function monthOffset(d) {
  return (d.getFullYear() - firstMonth.getFullYear()) * 12 + d.getMonth() - firstMonth.getMonth();
}

function renderCalendar() {
  const grid = $('#cal-grid');
  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const minDay = firstBookableDay();

  $('#cal-month').textContent = viewMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  $('#cal-prev').disabled = monthOffset(viewMonth) <= 0;
  $('#cal-next').disabled = monthOffset(viewMonth) >= MONTHS_AHEAD;

  // Pad so the 1st lands under the right weekday (Monday first)
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const cells = [];
  for (let i = 0; i < offset; i++) cells.push('<span class="cal-day is-empty" aria-hidden="true"></span>');

  const days = [];
  for (let n = 1; n <= daysInMonth; n++) {
    const d = new Date(year, month, n);
    const past = d < minDay;
    days.push(d);
    const label = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) + (past ? ', not available' : '');
    cells.push(
      `<button type="button" class="cal-day${isWeekend(d) ? ' is-weekend' : ''}" data-index="${n - 1}"
        aria-pressed="false"${past ? ' disabled' : ''} aria-label="${label}">${n}</button>`
    );
  }
  grid.innerHTML = cells.join('');

  $$('.cal-day[data-index]:not([disabled])', grid).forEach(btn => {
    btn.addEventListener('click', () => selectDate(days[+btn.dataset.index], btn));
  });

  // Keep the chosen day if it's in this month, otherwise pick the first open day
  const keep = state.date && state.date.getMonth() === month &&
    state.date.getFullYear() === year && state.date >= minDay;
  const target = keep ? state.date : days.find(d => d >= minDay);
  selectDate(target, $(`.cal-day[data-index="${target.getDate() - 1}"]`, grid));
}

function changeMonth(step) {
  viewMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + step, 1);
  renderCalendar();
}
$('#cal-prev').addEventListener('click', () => changeMonth(-1));
$('#cal-next').addEventListener('click', () => changeMonth(1));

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
