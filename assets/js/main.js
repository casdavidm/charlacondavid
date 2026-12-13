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

// Bookings go to Netlify Forms first: same site, answers in about a second, and Netlify
// emails David. If that isn't available (form not registered yet, or the page is opened
// locally) they go to FormSubmit, which is slower (10–30 s) but also emails David.
const NETLIFY_FORM = 'booking';
const NETLIFY_TIMEOUT_MS = 10000;
const SEND_TIMEOUT_MS = 45000;
const SLOW_NOTICE_MS = 6000;

async function sendToNetlify(fields) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), NETLIFY_TIMEOUT_MS);
  try {
    const res = await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ 'form-name': NETLIFY_FORM, ...fields }).toString(),
      signal: ctrl.signal
    });
    if (!res.ok) throw new Error(`Netlify HTTP ${res.status}`);
  } finally {
    clearTimeout(timer);
  }
}

async function sendToFormSubmit(payload) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), SEND_TIMEOUT_MS);
  try {
    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(TUTOR_EMAIL)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    });
    // FormSubmit can answer 200 with { success: "false" } when it rejects a request
    const data = await res.json().catch(() => ({}));
    if (!res.ok || String(data.success) === 'false') throw new Error(data.message || `HTTP ${res.status}`);
  } finally {
    clearTimeout(timer);
  }
}

function showSendFailure(name, when, formatText) {
  const body = `Hi David,\n\nI'd like to book a free 15-minute intro call.\n\nName: ${name}\nWhen: ${when}\nFormat: ${formatText}\n`;
  const link = document.createElement('a');
  link.href = `mailto:${TUTOR_EMAIL}?subject=${encodeURIComponent('Intro call request: ' + name)}&body=${encodeURIComponent(body)}`;
  link.textContent = 'email David your request';
  errorBox.replaceChildren(
    'The booking service didn’t answer. Try again in a moment, or ',
    link,
    ' and he’ll confirm by email.'
  );
  errorBox.hidden = false;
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

  const when = slotText();
  const subject = `📅 ¡Nueva reserva de Intro Call! - ${name} (${fmtDay(state.date)}, ${state.time})`;
  const fields = {
    Estudiante: name,
    Email_Estudiante: email,
    Fecha_y_Hora: when,
    Modalidad: formatText,
    Barrio_Toronto: state.format === 'in-person' ? (neighborhood || 'Por acordar') : 'N/A (Virtual)',
    Nivel_Espanol: level,
    Paquete_de_Interes: pkg,
    Resultado_Mini_Juego: quiz.played ? `${quiz.score}/${QUIZ.length} (${quizLevel().es})` : 'No lo hizo',
    Mensaje: `El estudiante ${name} ha agendado una llamada introductoria gratuita de 15 minutos.`
  };

  setLoading(true);
  const slowTimer = setTimeout(() => {
    $('.submit-text', submitBtn).textContent = 'Still sending, this can take a few seconds…';
  }, SLOW_NOTICE_MS);
  try {
    try {
      await sendToNetlify({ subject, ...fields });
    } catch (netlifyErr) {
      console.info('Netlify Forms unavailable, using FormSubmit:', netlifyErr);
      await sendToFormSubmit({ _subject: subject, _template: 'table', _captcha: 'false', ...fields });
    }

    $('#modal-name').textContent = name;
    $('#modal-email').textContent = email;
    $('#modal-datetime').textContent = when;
    $('#modal-format').textContent = formatText;
    $('#success-modal').showModal();
    form.reset();
    setFormat('online');
  } catch (err) {
    console.warn('Booking request failed:', err);
    showSendFailure(name, when, formatText);
  } finally {
    clearTimeout(slowTimer);
    setLoading(false);
  }
});

/* ---------- Modal ---------- */
const modal = $('#success-modal');
$('#modal-close').addEventListener('click', () => modal.close());
modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });

/* ---------- Level check (mini game) ----------
   The first option of each question is the right one; options are shuffled on screen.
   Use ___ in a question to draw a blank. */
const QUIZ = [
  { tag: 'Basics', q: 'How do you say “I’m hungry”?',
    options: ['Tengo hambre', 'Estoy hambre', 'Soy hambre', 'Hago hambre'], optionsEs: true,
    tip: 'In Spanish you “have” hunger: tener hambre, tener sed, tener 30 años.' },
  { tag: 'Ser or estar', q: 'Hoy ___ muy cansado.', es: true,
    options: ['estoy', 'soy', 'tengo', 'hay'], optionsEs: true,
    tip: 'Estar is for how you are right now: estoy cansado, estoy feliz.' },
  { tag: 'Gender', q: '___ problema es fácil.', es: true,
    options: ['El', 'La', 'Los', 'Una'], optionsEs: true,
    tip: 'Problema ends in -a but it’s masculine, like el mapa, el idioma and el día.' },
  { tag: 'Past tense', q: 'Ayer ___ a la playa con mis amigos.', es: true,
    options: ['fui', 'iba', 'voy', 'iré'], optionsEs: true,
    tip: 'A one-time, finished event (ayer) takes the preterite: fui, comí, hablé.' },
  { tag: 'Past tense', q: 'Cuando era niño, ___ al fútbol todos los días.', es: true,
    options: ['jugaba', 'jugué', 'juego', 'jugaré'], optionsEs: true,
    tip: 'Habits in the past take the imperfect: jugaba, vivía, iba.' },
  { tag: 'Subjunctive', q: 'Espero que ___ un buen viaje.', es: true,
    options: ['tengas', 'tienes', 'tener', 'tendrás'], optionsEs: true,
    tip: 'A wish with “espero que” calls for the subjunctive: que tengas, que vengas, que estés bien.' },
  { tag: 'Real-life Spanish', q: 'A friend laughs: “¡Te estoy tomando el pelo!” What do they mean?',
    options: ['I’m pulling your leg', 'I’m cutting your hair', 'I’m taking your photo', 'I’m ignoring you'],
    tip: 'Tomar el pelo (literally “to take the hair”) means to tease someone.' },
  { tag: 'Advanced', q: 'Si ___ más tiempo, viajaría por Latinoamérica.', es: true,
    options: ['tuviera', 'tengo', 'tendría', 'tenga'], optionsEs: true,
    tip: 'Hypotheticals pair the imperfect subjunctive with the conditional: si tuviera…, viajaría…' }
];

const QUIZ_LEVELS = [
  { min: 0, es: 'Principiante', en: 'Beginner', select: 'Complete Beginner',
    msg: 'You’re at the fun part: everything you learn now, you’ll use right away. We’ll get you ordering coffee and making small talk fast.' },
  { min: 4, es: 'Intermedio', en: 'Intermediate', select: 'Intermediate',
    msg: 'You know more than you think. Time to stop translating in your head and start actually talking.' },
  { min: 7, es: 'Avanzado', en: 'Advanced', select: 'Advanced / Conversational',
    msg: '¡Qué nivel! Let’s polish the details: slang, natural rhythm and sounding like yourself in Spanish.' }
];

const RIGHT_WORDS = ['¡Eso es!', '¡Muy bien!', '¡Perfecto!', '¡Exacto!'];
const WRONG_WORDS = ['Casi…', '¡Ups!', 'No pasa nada.'];

const quiz = { i: 0, score: 0, results: [], played: false };
const pick = list => list[Math.floor(Math.random() * list.length)];
const shuffle = list => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const escapeHtml = str => str.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function quizScreen(name) {
  $$('#quiz .quiz-screen').forEach(el => { el.hidden = el.dataset.screen !== name; });
}

function renderSteps(container, current) {
  container.innerHTML = QUIZ.map((_, n) => {
    const r = quiz.results[n];
    const cls = r === true ? 'is-right' : r === false ? 'is-wrong' : n === current ? 'is-current' : '';
    return `<span class="${cls}"></span>`;
  }).join('');
}

function renderQuestion() {
  const item = QUIZ[quiz.i];
  $('#quiz-count').textContent = `Question ${quiz.i + 1} of ${QUIZ.length}`;
  $('#quiz-score').textContent = quiz.score;
  renderSteps($('#quiz-steps'), quiz.i);
  $('#quiz-tag').textContent = item.tag;

  const qEl = $('#quiz-q');
  qEl.innerHTML = escapeHtml(item.q).replace('___', '<span class="blank"><span class="sr-only">blank</span></span>');
  if (item.es) qEl.setAttribute('lang', 'es'); else qEl.removeAttribute('lang');

  const keys = ['A', 'B', 'C', 'D'];
  $('#quiz-options').innerHTML = shuffle(item.options.map((text, n) => ({ text, right: n === 0 })))
    .map((o, n) => `<button type="button" class="quiz-opt" data-right="${o.right}"${item.optionsEs ? ' lang="es"' : ''}>
        <span class="quiz-opt-key" aria-hidden="true">${keys[n]}</span><span>${escapeHtml(o.text)}</span>
      </button>`).join('');

  $('#quiz-verdict').textContent = '';
  $('#quiz-tip').textContent = '';
  $('#quiz-next').hidden = true;

  const body = $('#quiz-body');
  body.classList.remove('is-entering');
  void body.offsetWidth; // restart the slide-in
  body.classList.add('is-entering');
}

function answer(btn) {
  const right = btn.dataset.right === 'true';
  quiz.results[quiz.i] = right;
  $$('#quiz-options .quiz-opt').forEach(b => {
    b.disabled = true;
    if (b.dataset.right === 'true') b.classList.add('is-right');
    else if (b === btn) b.classList.add('is-wrong');
    else b.classList.add('is-dim');
  });

  if (right) {
    quiz.score++;
    const scoreEl = $('#quiz-score');
    scoreEl.textContent = quiz.score;
    scoreEl.classList.remove('is-bump');
    void scoreEl.offsetWidth;
    scoreEl.classList.add('is-bump');
  }
  renderSteps($('#quiz-steps'), -1);

  $('#quiz-verdict').textContent = pick(right ? RIGHT_WORDS : WRONG_WORDS);
  $('#quiz-tip').textContent = QUIZ[quiz.i].tip;
  const next = $('#quiz-next');
  next.textContent = quiz.i === QUIZ.length - 1 ? 'See my result →' : 'Next question →';
  next.hidden = false;
  next.focus({ preventScroll: true });
}

function quizLevel() {
  return [...QUIZ_LEVELS].reverse().find(l => quiz.score >= l.min);
}

function showResult() {
  const level = quizLevel();
  quiz.played = true;
  $('#quiz-final').textContent = quiz.score;
  $('#quiz-level').textContent = level.es;
  $('#quiz-level-en').textContent = `${level.en} level`;
  $('#quiz-msg').textContent = level.msg;
  renderSteps($('#quiz-steps-final'), -1);
  quizScreen('result');
  $('#quiz-level').focus({ preventScroll: true });
}

function startQuiz() {
  quiz.i = 0;
  quiz.score = 0;
  quiz.results = [];
  quizScreen('play');
  renderQuestion();
  $('#quiz-q').focus({ preventScroll: true });
}

$('#quiz-start').addEventListener('click', startQuiz);
$('#quiz-retry').addEventListener('click', startQuiz);
$('#quiz-options').addEventListener('click', e => {
  const btn = e.target.closest('.quiz-opt');
  if (btn && !btn.disabled) answer(btn);
});
$('#quiz-next').addEventListener('click', () => {
  if (quiz.i === QUIZ.length - 1) return showResult();
  quiz.i++;
  renderQuestion();
  $('#quiz-q').focus({ preventScroll: true });
});
// Booking from the result pre-selects the level in the form
$('#quiz-book').addEventListener('click', () => {
  $('#input-level').value = quizLevel().select;
});

/* ---------- Init ---------- */
$('#year').textContent = new Date().getFullYear();
renderCalendar();
setFormat('online');
