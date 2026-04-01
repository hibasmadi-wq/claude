/* =============================================
   AI Academy — Calendar Page JavaScript
   ============================================= */

let currentYear = new Date().getFullYear();
let currentMonth = new Date().getMonth(); // 0-indexed
let allSessions = [];
let allCourses = [];

const MONTHS = ['January','February','March','April','May','June',
                 'July','August','September','October','November','December'];

const fmt = (price, currency = 'usd') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() }).format(price);

// ---- Load data ----
async function init() {
  try {
    const [sessRes, courseRes] = await Promise.all([
      fetch('/api/courses/calendar/sessions'),
      fetch('/api/courses')
    ]);
    allSessions = await sessRes.json();
    allCourses = await courseRes.json();

    renderLegend();
    renderCalendar();
    renderSessionsList();
  } catch (err) {
    console.error('Failed to load calendar data:', err);
    document.getElementById('sessionsList').innerHTML =
      '<p style="color:#dc2626;font-size:14px;">Failed to load sessions. Please refresh.</p>';
  }
}

// ---- Legend ----
function renderLegend() {
  const el = document.getElementById('calendarLegend');
  if (!el) return;
  el.innerHTML = allCourses.map(c => `
    <div class="legend-item">
      <div class="legend-dot" style="background:${c.color};"></div>
      <span>${c.title.split(' ').slice(0, 2).join(' ')}</span>
    </div>
  `).join('');
}

// ---- Calendar Grid ----
function renderCalendar() {
  const title = document.getElementById('calMonthTitle');
  title.textContent = `${MONTHS[currentMonth]} ${currentYear}`;

  const grid = document.getElementById('calGrid');

  // Keep only the day headers
  while (grid.children.length > 7) grid.removeChild(grid.lastChild);

  const firstDay = new Date(currentYear, currentMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysInPrev = new Date(currentYear, currentMonth, 0).getDate();

  const today = new Date(); today.setHours(0,0,0,0);

  // Sessions lookup: "YYYY-MM-DD" -> array of sessions
  const sessionMap = {};
  allSessions.forEach(s => {
    if (!sessionMap[s.date]) sessionMap[s.date] = [];
    sessionMap[s.date].push(s);
  });

  // Leading days from prev month
  for (let i = 0; i < firstDay; i++) {
    const day = daysInPrev - firstDay + i + 1;
    grid.appendChild(createDayCell(day, true, null, null));
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const dayDate = new Date(currentYear, currentMonth, d);
    const isToday = dayDate.getTime() === today.getTime();
    const sessions = sessionMap[dateStr] || [];
    grid.appendChild(createDayCell(d, false, isToday, sessions, dateStr));
  }

  // Trailing days
  const total = firstDay + daysInMonth;
  const trailing = total % 7 === 0 ? 0 : 7 - (total % 7);
  for (let d = 1; d <= trailing; d++) {
    grid.appendChild(createDayCell(d, true, null, null));
  }
}

function createDayCell(dayNum, isOtherMonth, isToday, sessions, dateStr) {
  const cell = document.createElement('div');
  cell.className = 'cal-day' +
    (isOtherMonth ? ' other-month' : '') +
    (isToday ? ' today' : '');

  cell.innerHTML = `<span class="cal-day-num">${dayNum}</span>`;

  if (sessions && sessions.length) {
    sessions.forEach(s => {
      const ev = document.createElement('div');
      ev.className = 'cal-event';
      ev.style.background = s.color;
      ev.title = s.title;
      ev.textContent = s.title.split(' ').slice(0, 2).join(' ');
      ev.addEventListener('click', () => openEnrollModal(s));
      cell.appendChild(ev);
    });
  }

  return cell;
}

// ---- Nav ----
document.getElementById('prevMonth')?.addEventListener('click', () => {
  currentMonth--;
  if (currentMonth < 0) { currentMonth = 11; currentYear--; }
  renderCalendar();
});

document.getElementById('nextMonth')?.addEventListener('click', () => {
  currentMonth++;
  if (currentMonth > 11) { currentMonth = 0; currentYear++; }
  renderCalendar();
});

// ---- Sessions sidebar list ----
function renderSessionsList() {
  const el = document.getElementById('sessionsList');
  if (!el) return;

  const today = new Date(); today.setHours(0,0,0,0);
  const upcoming = allSessions
    .filter(s => new Date(s.date) >= today)
    .slice(0, 20);

  if (!upcoming.length) {
    el.innerHTML = '<p style="color:var(--text-muted);font-size:14px;">No upcoming sessions.</p>';
    return;
  }

  el.innerHTML = upcoming.map(s => {
    const d = new Date(s.date);
    return `
      <div class="session-list-item" onclick="openEnrollModal(${JSON.stringify(s).replace(/"/g, '&quot;')})">
        <div class="session-list-date" style="background:${s.color};">
          <span class="sday">${d.getDate()}</span>
          <span class="smon">${d.toLocaleString('en-US',{month:'short'})}</span>
        </div>
        <div class="session-list-info">
          <h4>${s.title}</h4>
          <p>${s.level} · ${s.duration} · ${fmt(s.price)}</p>
        </div>
      </div>
    `;
  }).join('');
}

// ---- Enroll Modal ----
function openEnrollModal(session) {
  const overlay = document.getElementById('enrollModal');
  const content = document.getElementById('enrollModalContent');

  const d = new Date(session.date);
  const dateLabel = d.toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

  content.innerHTML = `
    <button onclick="closeEnrollModal()" style="position:absolute;top:16px;right:16px;background:var(--bg-alt);border:none;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:18px;color:var(--text-muted);display:flex;align-items:center;justify-content:center;">×</button>
    <div style="position:relative;">
      <h2>${session.title}</h2>
      <p class="enroll-date">📅 ${dateLabel}</p>
      <div style="display:flex;gap:12px;margin-bottom:24px;flex-wrap:wrap;">
        <span style="background:var(--bg-alt);padding:4px 12px;border-radius:100px;font-size:13px;font-weight:600;">${session.level}</span>
        <span style="background:var(--bg-alt);padding:4px 12px;border-radius:100px;font-size:13px;font-weight:600;">${session.duration}</span>
        <span style="background:var(--primary-light);color:var(--primary-dark);padding:4px 12px;border-radius:100px;font-size:13px;font-weight:700;">${fmt(session.price)}</span>
      </div>
      <form class="enroll-form" id="enrollForm">
        <input type="text" id="enrollName" placeholder="Full Name" required autocomplete="name">
        <input type="email" id="enrollEmail" placeholder="Email Address" required autocomplete="email">
        <button type="submit" class="btn btn-primary btn-full btn-lg" id="enrollBtn">
          Enroll — ${fmt(session.price)} →
        </button>
        <button type="button" class="enroll-cancel" onclick="closeEnrollModal()">Cancel</button>
      </form>
      <div id="enrollError" style="display:none;color:#dc2626;font-size:14px;margin-top:8px;padding:12px;background:#fef2f2;border-radius:8px;"></div>
      <p style="font-size:12px;color:var(--text-muted);text-align:center;margin-top:12px;">🔒 Secure payment via Stripe · 30-day guarantee</p>
    </div>
  `;

  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';

  document.getElementById('enrollForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = document.getElementById('enrollName').value.trim();
    const email = document.getElementById('enrollEmail').value.trim();
    const btn = document.getElementById('enrollBtn');
    const errEl = document.getElementById('enrollError');

    if (!name || !email) return;

    btn.textContent = 'Redirecting to Stripe…';
    btn.disabled = true;
    errEl.style.display = 'none';

    try {
      const res = await fetch('/api/payments/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId: session.courseId,
          courseName: session.title,
          price: session.price,
          currency: 'usd',
          studentName: name,
          studentEmail: email,
          courseDate: session.date
        })
      });

      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || 'Checkout failed');
      window.location.href = data.url;
    } catch (err) {
      errEl.textContent = err.message || 'Something went wrong. Please try again.';
      errEl.style.display = 'block';
      btn.textContent = `Enroll — ${fmt(session.price)} →`;
      btn.disabled = false;
    }
  });
}

function closeEnrollModal() {
  document.getElementById('enrollModal')?.classList.remove('open');
  document.body.style.overflow = '';
}

document.getElementById('enrollModal')?.addEventListener('click', e => {
  if (e.target === e.currentTarget) closeEnrollModal();
});

// ---- Init ----
init();
