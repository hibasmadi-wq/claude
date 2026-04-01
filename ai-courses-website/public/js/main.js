/* =============================================
   AI Academy — Main JavaScript
   ============================================= */

// ---- Config ----
const STRIPE_PK = document.currentScript?.dataset?.stripe ||
  (window.__STRIPE_PK__ || 'pk_test_placeholder');

// ---- Navbar scroll effect ----
window.addEventListener('scroll', () => {
  document.getElementById('navbar')?.classList.toggle('scrolled', window.scrollY > 10);
});

// ---- Hamburger menu ----
document.getElementById('hamburger')?.addEventListener('click', () => {
  document.getElementById('mobileMenu')?.classList.toggle('open');
});
document.getElementById('mobileMenu')?.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => document.getElementById('mobileMenu')?.classList.remove('open'));
});

// ---- Utility ----
const fmt = (price, currency = 'usd') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() }).format(price);

const fmtDate = dateStr =>
  new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const courseEmoji = {
  'ai-fundamentals': '🤖',
  'prompt-engineering': '✨',
  'ml-engineering': '⚙️',
  'ai-for-business': '📊'
};

const instructorColors = {
  'Dr. Sarah Chen': '#6366f1',
  'Marcus Rodriguez': '#8b5cf6',
  'Priya Patel': '#ec4899',
  'James Whitfield': '#f59e0b'
};

function initials(name) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

// ---- Fetch courses and render ----
let allCourses = [];

async function loadCourses() {
  try {
    const res = await fetch('/api/courses');
    allCourses = await res.json();
    renderCourses(allCourses);
    renderInstructors(allCourses);
    renderUpcomingSessions(allCourses);
  } catch (err) {
    console.error('Failed to load courses:', err);
    document.getElementById('coursesGrid').innerHTML =
      '<p style="color:#dc2626;grid-column:1/-1;text-align:center;">Failed to load courses. Please refresh the page.</p>';
  }
}

function renderCourses(courses) {
  const grid = document.getElementById('coursesGrid');
  if (!grid) return;

  if (!courses.length) {
    grid.innerHTML = '<p style="color:var(--text-muted);grid-column:1/-1;text-align:center;">No courses found.</p>';
    return;
  }

  grid.innerHTML = courses.map(c => `
    <article class="course-card" data-id="${c.id}" onclick="openCourseModal('${c.id}')">
      <div class="course-card-top" style="background:linear-gradient(135deg,${c.color}22,${c.color}44);">
        <span class="course-emoji">${courseEmoji[c.id] || '🎓'}</span>
        ${c.badge ? `<span class="course-badge">${c.badge}</span>` : ''}
      </div>
      <div class="course-card-body">
        <div class="course-meta">
          <span class="course-level">${c.level}</span>
          <span class="course-duration">${c.duration}</span>
        </div>
        <h3 class="course-title">${c.title}</h3>
        <p class="course-subtitle">${c.subtitle}</p>
        <div class="course-stats">
          <span class="course-stat"><strong>${c.rating}★</strong> (${c.reviews})</span>
          <span class="course-stat"><strong>${c.enrolled.toLocaleString()}</strong> enrolled</span>
        </div>
        <div class="course-footer">
          <div class="course-price">${fmt(c.price)} <span>/ once</span></div>
          <button class="btn btn-primary" onclick="event.stopPropagation();openCourseModal('${c.id}')">
            Enroll
          </button>
        </div>
      </div>
    </article>
  `).join('');
}

function renderInstructors(courses) {
  const grid = document.getElementById('instructorsGrid');
  if (!grid) return;

  const seen = new Set();
  const instructors = [];
  courses.forEach(c => {
    if (!seen.has(c.instructor.name)) {
      seen.add(c.instructor.name);
      instructors.push({ ...c.instructor, course: c.title, color: c.color });
    }
  });

  grid.innerHTML = instructors.map(i => `
    <div class="instructor-card">
      <div class="instructor-avatar" style="background:${i.color};">${initials(i.name)}</div>
      <h3 class="instructor-name">${i.name}</h3>
      <p class="instructor-title">${i.title}</p>
      <p class="instructor-bio">${i.bio}</p>
    </div>
  `).join('');
}

function renderUpcomingSessions(courses) {
  const container = document.getElementById('upcomingSessions');
  if (!container) return;

  const today = new Date(); today.setHours(0,0,0,0);
  const sessions = [];

  courses.forEach(c => {
    c.nextDates.forEach(date => {
      if (new Date(date) >= today) {
        sessions.push({ ...c, date });
      }
    });
  });

  sessions.sort((a, b) => new Date(a.date) - new Date(b.date));
  const upcoming = sessions.slice(0, 8);

  if (!upcoming.length) {
    container.innerHTML = '<p style="color:var(--text-muted)">No upcoming sessions.</p>';
    return;
  }

  container.innerHTML = upcoming.map(s => {
    const d = new Date(s.date);
    return `
      <div class="session-card">
        <div class="session-date-box" style="background:${s.color};">
          <div class="day">${d.getDate()}</div>
          <div class="month">${d.toLocaleString('en-US', { month: 'short' })}</div>
        </div>
        <div class="session-info">
          <h4>${s.title}</h4>
          <p>${s.level} · ${s.duration} · ${fmt(s.price)}</p>
          <button class="btn btn-outline" onclick="openCourseModal('${s.id}', '${s.date}')">
            Secure My Spot
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// ---- Filter pills ----
document.getElementById('filterPills')?.addEventListener('click', e => {
  const pill = e.target.closest('.pill');
  if (!pill) return;
  document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
  pill.classList.add('active');
  const filter = pill.dataset.filter;
  renderCourses(filter === 'all' ? allCourses : allCourses.filter(c => c.category === filter));
});

// ---- Course Modal ----
let selectedDate = null;

async function openCourseModal(courseId, preselectedDate = null) {
  selectedDate = preselectedDate || null;
  const overlay = document.getElementById('courseModal');
  const content = document.getElementById('modalContent');

  const course = allCourses.find(c => c.id === courseId);
  if (!course) return;

  content.innerHTML = `
    <div class="modal-close"><button onclick="closeCourseModal()" aria-label="Close">×</button></div>
    <div class="modal-hero" style="background:linear-gradient(135deg,${course.color}22,${course.color}44);">
      ${courseEmoji[course.id] || '🎓'}
    </div>
    <div class="modal-body">
      <h2>${course.title}</h2>
      <p class="modal-sub">${course.subtitle}</p>
      <p>${course.description}</p>

      <div class="modal-features">
        ${course.features.map(f => `<div class="modal-feature">${f}</div>`).join('')}
      </div>

      <div class="modal-curriculum">
        <h3>Curriculum</h3>
        ${course.curriculum.map(item => `
          <div class="curriculum-item">
            <span class="curriculum-week">Week ${item.week}</span>
            <span class="curriculum-topic">${item.topic}</span>
          </div>
        `).join('')}
      </div>

      <div class="modal-dates">
        <h3>Choose a Start Date</h3>
        <div class="dates-grid" id="datesGrid">
          <button class="date-pill ${!preselectedDate ? 'selected' : ''}" data-date="" onclick="selectDate(this, '')">
            Self-paced
          </button>
          ${course.nextDates.map(date => `
            <button class="date-pill ${preselectedDate === date ? 'selected' : ''}" data-date="${date}" onclick="selectDate(this, '${date}')">
              ${fmtDate(date)}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="modal-enroll">
        <div class="modal-price">${fmt(course.price)}</div>
        <button class="btn btn-primary btn-lg" onclick="startCheckout('${course.id}')">
          Enroll Now — ${fmt(course.price)}
        </button>
      </div>
      <p style="font-size:12px;color:var(--text-muted);margin-top:12px;text-align:center;">
        🔒 Secure payment via Stripe · 30-day money-back guarantee
      </p>
    </div>
  `;

  if (preselectedDate) selectedDate = preselectedDate;
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCourseModal() {
  document.getElementById('courseModal')?.classList.remove('open');
  document.body.style.overflow = '';
}

function selectDate(el, date) {
  document.querySelectorAll('#datesGrid .date-pill').forEach(p => p.classList.remove('selected'));
  el.classList.add('selected');
  selectedDate = date || null;
}

document.getElementById('courseModal')?.addEventListener('click', e => {
  if (e.target === e.currentTarget) closeCourseModal();
});

// ---- Checkout Flow ----
async function startCheckout(courseId) {
  const course = allCourses.find(c => c.id === courseId);
  if (!course) return;

  // Show name/email form before redirecting to Stripe
  const content = document.getElementById('modalContent');
  content.innerHTML = `
    <div class="modal-close"><button onclick="closeCourseModal()" aria-label="Close">×</button></div>
    <div class="modal-body" style="padding-top:24px;">
      <h2>Almost there! 🎉</h2>
      <p class="modal-sub">${course.title} — ${selectedDate ? fmtDate(selectedDate) : 'Self-paced'}</p>
      <p style="margin-bottom:24px;">Enter your details to proceed to secure checkout.</p>
      <form id="checkoutForm" class="enroll-form">
        <input type="text" id="studentName" placeholder="Full Name" required autocomplete="name">
        <input type="email" id="studentEmail" placeholder="Email Address" required autocomplete="email">
        <button type="submit" class="btn btn-primary btn-full btn-lg" id="checkoutBtn">
          Continue to Payment →
        </button>
        <button type="button" class="enroll-cancel" onclick="openCourseModal('${courseId}', '${selectedDate || ''}')">
          ← Back to course
        </button>
      </form>
      <div id="checkoutError" style="display:none;color:#dc2626;font-size:14px;margin-top:8px;padding:12px;background:#fef2f2;border-radius:8px;"></div>
    </div>
  `;

  document.getElementById('checkoutForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = document.getElementById('studentName').value.trim();
    const email = document.getElementById('studentEmail').value.trim();
    const btn = document.getElementById('checkoutBtn');
    const errEl = document.getElementById('checkoutError');

    if (!name || !email) return;

    btn.textContent = 'Redirecting to Stripe…';
    btn.disabled = true;
    errEl.style.display = 'none';

    try {
      const res = await fetch('/api/payments/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId: course.id,
          courseName: course.title,
          price: course.price,
          currency: course.currency,
          studentName: name,
          studentEmail: email,
          courseDate: selectedDate || null
        })
      });

      const data = await res.json();

      if (!res.ok || data.error) throw new Error(data.error || 'Checkout failed');

      // Redirect to Stripe Checkout
      window.location.href = data.url;
    } catch (err) {
      errEl.textContent = err.message || 'Something went wrong. Please try again.';
      errEl.style.display = 'block';
      btn.textContent = 'Continue to Payment →';
      btn.disabled = false;
    }
  });
}

// ---- Contact Form ----
document.getElementById('contactForm')?.addEventListener('submit', async e => {
  e.preventDefault();
  const btn = document.getElementById('contactSubmit');
  const result = document.getElementById('contactResult');
  const form = e.target;

  btn.textContent = 'Sending…';
  btn.disabled = true;
  result.className = 'form-result';
  result.style.display = 'none';

  try {
    const res = await fetch('/api/email/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.name.value,
        email: form.email.value,
        message: form.message.value
      })
    });
    const data = await res.json();

    if (!res.ok || data.error) throw new Error(data.error || 'Failed to send');

    result.textContent = '✓ Message sent! We\'ll reply within a few hours.';
    result.className = 'form-result success';
    form.reset();
  } catch (err) {
    result.textContent = '✗ ' + (err.message || 'Failed to send. Please email us directly.');
    result.className = 'form-result error';
  } finally {
    btn.textContent = 'Send Message';
    btn.disabled = false;
  }
});

// ---- Intersection Observer — animate cards on scroll ----
const observer = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.style.opacity = '1';
      e.target.style.transform = 'translateY(0)';
    }
  });
}, { threshold: 0.1 });

function observeCards() {
  document.querySelectorAll('.course-card, .instructor-card, .testimonial-card, .session-card').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    observer.observe(el);
  });
}

// ---- Init ----
loadCourses().then(observeCards);
