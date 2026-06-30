/* ═══════════════════════════════════════
   NORTHIN.COM — Frontend JS (API-connected)
   ═══════════════════════════════════════ */
'use strict';

// ── CONFIG ──
const API = '/api';

// ── AUTH STATE ──
let authToken = localStorage.getItem('nth_token') || null;
let authUser  = JSON.parse(localStorage.getItem('nth_user') || 'null');

// ── SELECTED ROOM ──
let selRoom = null;

// ══════════════════════════════
// UTILS
// ══════════════════════════════
async function api(method, path, body, auth = true) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && authToken) headers['Authorization'] = 'Bearer ' + authToken;
  const res = await fetch(API + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

let _notifTimer;
function notify(msg, type = '', ms = 4000) {
  const el = document.getElementById('notif');
  if (!el) return;
  el.textContent = msg;
  el.className = `notif show ${type}`;
  clearTimeout(_notifTimer);
  _notifTimer = setTimeout(() => el.classList.remove('show'), ms);
}

function setText(id, v) { const e = document.getElementById(id); if (e) e.textContent = v; }
function setVal(id, v)  { const e = document.getElementById(id); if (e) e.value = v; }
function getVal(id)     { return document.getElementById(id)?.value?.trim() || ''; }
function show(id)       { const e = document.getElementById(id); if (e) e.style.display = 'block'; }
function hide(id)       { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
function calcNights(ci, co) { return Math.max(1, Math.round((new Date(co) - new Date(ci)) / 86400000)); }

// ══════════════════════════════
// PAGE LOADER
// ══════════════════════════════
window.addEventListener('load', () => {
  setTimeout(() => document.getElementById('loader')?.classList.add('out'), 1400);
});

// ══════════════════════════════
// NAV / SCROLL / BACK TO TOP
// ══════════════════════════════
window.addEventListener('scroll', () => {
  const y = window.scrollY || document.documentElement.scrollTop;
  document.querySelector('nav')?.classList.toggle('scrolled', y > 60);

  // Back to top — works with both class and inline style
  const btt = document.getElementById('bttBtn') || document.querySelector('.btt');
  if (btt) {
    if (y > 300) {
      btt.style.display = 'flex';
      btt.classList.add('on');
    } else {
      btt.style.display = 'none';
      btt.classList.remove('on');
    }
  }
}, { passive: true });

function toggleMenu() { document.getElementById('mobMenu')?.classList.toggle('open'); }
function closeMenu()  { document.getElementById('mobMenu')?.classList.remove('open'); }

function scrollTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ══════════════════════════════
// UPDATE NAV USER
// ══════════════════════════════
function updateNav() {
  const wrap = document.getElementById('navUserWrap');
  if (!wrap) return;
  if (authUser) {
    wrap.innerHTML = `
      <div style="position:relative">
        <button class="nav-cta" onclick="toggleUserMenu()" style="font-family:'DM Sans',sans-serif">
          ${authUser.firstName} ${authUser.lastName.charAt(0)}.
        </button>
        <div id="uMenu" style="display:none;position:absolute;top:calc(100% + .5rem);right:0;
          background:white;border:1px solid var(--border);min-width:180px;
          box-shadow:var(--shadow);border-radius:2px;z-index:200">
          <div onclick="openMyBookings()" style="padding:.7rem 1.2rem;font-size:.8rem;cursor:pointer;border-bottom:1px solid var(--border);transition:background .15s" onmouseover="this.style.background='var(--warm)'" onmouseout="this.style.background=''">📋 My Bookings</div>
          <div onclick="openProfile()" style="padding:.7rem 1.2rem;font-size:.8rem;cursor:pointer;border-bottom:1px solid var(--border);transition:background .15s" onmouseover="this.style.background='var(--warm)'" onmouseout="this.style.background=''">👤 Profile</div>
          <div onclick="logout()" style="padding:.7rem 1.2rem;font-size:.8rem;cursor:pointer;color:var(--red);transition:background .15s" onmouseover="this.style.background='var(--warm)'" onmouseout="this.style.background=''">Sign Out</div>
        </div>
      </div>`;
  } else {
    wrap.innerHTML = `<button class="nav-cta" onclick="openModal('auth')" style="font-family:'DM Sans',sans-serif">Sign In</button>`;
  }
}

function toggleUserMenu() {
  const m = document.getElementById('uMenu');
  if (m) m.style.display = m.style.display === 'none' ? 'block' : 'none';
}

document.addEventListener('click', e => {
  if (!e.target.closest('#navUserWrap')) {
    const m = document.getElementById('uMenu');
    if (m) m.style.display = 'none';
  }
});

// ══════════════════════════════
// MODALS
// ══════════════════════════════
function openModal(id)  { document.getElementById(id + 'Modal')?.classList.add('on'); }
function closeModal(id) {
  document.getElementById(id + 'Modal')?.classList.remove('on');
  if (id === 'booking') resetBooking();
}

document.addEventListener('click', e => {
  if (e.target.classList.contains('overlay')) {
    ['auth','booking','profile'].forEach(id => closeModal(id));
  }
});

// ══════════════════════════════
// AUTH
// ══════════════════════════════
function switchTab(t) {
  const isL = t === 'login';
  document.getElementById('loginF').style.display  = isL ? 'block' : 'none';
  document.getElementById('signupF').style.display = isL ? 'none'  : 'block';
  document.getElementById('tabL').classList.toggle('on',  isL);
  document.getElementById('tabS').classList.toggle('on', !isL);
  document.getElementById('authTitle').textContent = isL ? 'Welcome Back' : 'Create Account';
  document.getElementById('authSub').textContent   = isL ? 'Sign in to manage your bookings' : 'Join Northin for exclusive benefits';
}

async function doLogin() {
  const email = getVal('lEmail'), pass = getVal('lPass');
  if (!email || !pass) { notify('Please fill in all fields.', 'bad'); return; }
  const btn = document.getElementById('loginBtn');
  btn.disabled = true; btn.textContent = 'Signing in…';
  try {
    const data = await api('POST', '/auth/login', { email, password: pass }, false);
    authToken = data.token;
    authUser  = data.user;
    localStorage.setItem('nth_token', authToken);
    localStorage.setItem('nth_user', JSON.stringify(authUser));
    closeModal('auth');
    updateNav();
    notify(`Welcome back, ${authUser.firstName}!`, 'ok');
  } catch (err) {
    notify(err.message, 'bad');
  } finally {
    btn.disabled = false; btn.textContent = 'Sign In to Northin';
  }
}

async function doRegister() {
  const firstName = getVal('sFirst'), lastName = getVal('sLast');
  const email = getVal('sEmail'), phone = getVal('sPhone'), pass = getVal('sPass');
  if (!firstName || !lastName || !email || !pass) { notify('Please fill in all required fields.', 'bad'); return; }
  if (pass.length < 8) { notify('Password must be at least 8 characters.', 'bad'); return; }
  const btn = document.getElementById('signupBtn');
  btn.disabled = true; btn.textContent = 'Creating account…';
  try {
    const data = await api('POST', '/auth/register', { firstName, lastName, email, phone, password: pass }, false);
    authToken = data.token;
    authUser  = data.user;
    localStorage.setItem('nth_token', authToken);
    localStorage.setItem('nth_user', JSON.stringify(authUser));
    closeModal('auth');
    updateNav();
    notify(`Welcome to Northin, ${authUser.firstName}!`, 'ok');
  } catch (err) {
    notify(err.message, 'bad');
  } finally {
    btn.disabled = false; btn.textContent = 'Create My Account';
  }
}

function logout() {
  authToken = null; authUser = null;
  localStorage.removeItem('nth_token');
  localStorage.removeItem('nth_user');
  updateNav();
  notify('You have been signed out.');
  document.getElementById('bookingsSec')?.remove();
}

// ══════════════════════════════
// SEARCH
// ══════════════════════════════
(function initDates() {
  const ci = document.getElementById('checkin'), co = document.getElementById('checkout');
  if (!ci || !co) return;
  const today = new Date(), tom = new Date(today);
  tom.setDate(today.getDate() + 1);
  const fmt = d => d.toISOString().split('T')[0];
  ci.value = fmt(today); co.value = fmt(tom); ci.min = fmt(today); co.min = fmt(tom);
  ci.addEventListener('change', () => {
    const n = new Date(ci.value); n.setDate(n.getDate() + 1);
    co.min = n.toISOString().split('T')[0];
    if (co.value <= ci.value) co.value = n.toISOString().split('T')[0];
  });
})();

function doSearch() {
  const dest = getVal('dest'), ci = getVal('checkin'), co = getVal('checkout');
  if (!dest) { notify('Please select a destination.', 'bad'); return; }
  document.getElementById('rooms')?.scrollIntoView({ behavior: 'smooth' });
  notify(`Showing available rooms · ${dest.split('—')[0].trim()}`, 'ok');
}

// ══════════════════════════════
// BOOKING FLOW
// ══════════════════════════════
function bookRoom(roomId, roomName, price, details) {
  if (!authUser) {
    notify('Please sign in to book a room.', 'bad');
    openModal('auth'); return;
  }
  selRoom = { id: roomId, name: roomName, price, details };

  const ci = getVal('checkin') || document.getElementById('checkin')?.value;
  const co = getVal('checkout') || document.getElementById('checkout')?.value;
  const nights = (ci && co) ? calcNights(ci, co) : 1;
  const total  = price * nights;

  setText('bsRoom',    roomName);
  setText('bsCI',      ci || 'Not set');
  setText('bsCO',      co || 'Not set');
  setText('bsNights',  `${nights} night${nights > 1 ? 's' : ''}`);
  setText('bsTotal',   `₹${total.toLocaleString('en-IN')}`);
  setText('payAmt',    `₹${total.toLocaleString('en-IN')}`);
  setText('bRoomLabel', details);

  setVal('gFirst', authUser.firstName);
  setVal('gLast',  authUser.lastName);
  setVal('gEmail', authUser.email);

  resetBooking();
  openModal('booking');
}

function stepTo(n) {
  [1,2,3].forEach(i => document.getElementById('bStep'+i).style.display = i===n?'block':'none');
  [1,2,3].forEach(i => {
    const d = document.querySelector(`.step-dot[data-s="${i}"]`);
    if (!d) return;
    d.classList.toggle('done', i < n);
    d.classList.toggle('active', i === n);
  });
}

function gotoPayment() {
  if (!getVal('gFirst') || !getVal('gLast') || !getVal('gEmail')) {
    notify('Please fill in guest details.', 'bad'); return;
  }
  stepTo(2);
}

function backToGuest() { stepTo(1); }

async function confirmPayment() {
  const method = document.querySelector('.pm.on')?.dataset.m || 'card';

  // Validate by method
  if (method === 'card') {
    const cardNum  = getVal('cardNum');
    const cardName = getVal('cardName');
    const expiry   = getVal('cardExp');
    const cvv      = getVal('cardCvv');
    if (!cardNum || cardNum.replace(/\s/g,'').length < 16) { notify('Enter a valid 16-digit card number.', 'bad'); return; }
    if (!cardName)   { notify('Enter the name on card.', 'bad'); return; }
    if (!expiry)     { notify('Enter the expiry date.', 'bad'); return; }
    if (cvv.length < 3) { notify('Enter a valid CVV.', 'bad'); return; }
  }

  if (method === 'upi') {
    const upiId = getVal('upiId');
    if (!upiId || !upiId.includes('@')) { notify('Enter a valid UPI ID (e.g. name@okaxis)', 'bad'); return; }
  }

  if (method === 'netbanking') {
    const bank = getVal('nbBank');
    if (!bank) { notify('Please select your bank.', 'bad'); return; }
  }

  const btn = document.getElementById('payBtn');
  btn.disabled = true;
  btn.textContent = '⏳ Processing payment…';

  // Simulate gateway delay
  await new Promise(r => setTimeout(r, 1500));

  try {
    const ci = document.getElementById('checkin')?.value;
    const co = document.getElementById('checkout')?.value;

    const paymentPayload = { method };
    if (method === 'card') {
      paymentPayload.cardNumber = getVal('cardNum');
      paymentPayload.cardName   = getVal('cardName');
      paymentPayload.expiry     = getVal('cardExp');
      paymentPayload.cvv        = getVal('cardCvv');
    } else if (method === 'upi') {
      paymentPayload.upiId      = getVal('upiId');
      paymentPayload.cardNumber = '0000000000000000'; // dummy for backend
      paymentPayload.cardName   = authUser?.firstName || 'Guest';
      paymentPayload.expiry     = '01/99';
      paymentPayload.cvv        = '000';
    } else {
      paymentPayload.bank       = getVal('nbBank');
      paymentPayload.cardNumber = '0000000000000000';
      paymentPayload.cardName   = authUser?.firstName || 'Guest';
      paymentPayload.expiry     = '01/99';
      paymentPayload.cvv        = '000';
    }

    const data = await api('POST', '/bookings', {
      roomId:          selRoom.id,
      checkin:         ci,
      checkout:        co,
      guests:          parseInt(getVal('guests')) || 1,
      specialRequests: getVal('gReq'),
      payment:         paymentPayload,
    });

    setText('confirmRef', data.ref);
    setText('confirmTxn', data.payment.transactionId);
    stepTo(3);
    notify('Booking confirmed! 🎉', 'ok');
  } catch (err) {
    notify(err.message, 'bad');
  } finally {
    btn.disabled = false;
    btn.textContent = method === 'upi' ? '📱 Pay via UPI' :
                      method === 'netbanking' ? '🏦 Pay via Net Banking' :
                      '🔒 Confirm & Pay in ₹ INR';
  }
}

// ── PAYMENT METHOD SWITCHING ──
function selectPay(el) {
  document.querySelectorAll('.pm').forEach(p => p.classList.remove('on'));
  el.classList.add('on');
  const method = el.dataset.m;

  // Show/hide correct form
  const cardForm = document.getElementById('payFormCard');
  const upiForm  = document.getElementById('payFormUpi');
  const netForm  = document.getElementById('payFormNet');
  if (cardForm) cardForm.style.display = method === 'card'       ? 'block' : 'none';
  if (upiForm)  upiForm.style.display  = method === 'upi'        ? 'block' : 'none';
  if (netForm)  netForm.style.display  = method === 'netbanking' ? 'block' : 'none';

  // Update button label
  const btn = document.getElementById('payBtn');
  if (!btn) return;
  if (method === 'card')       btn.textContent = '🔒 Confirm & Pay in ₹ INR';
  if (method === 'upi')        btn.textContent = '📱 Pay via UPI';
  if (method === 'netbanking') btn.textContent = '🏦 Pay via Net Banking';
}

function selectUpiApp(el, app) {
  document.querySelectorAll('.upi-app').forEach(a => a.classList.remove('on'));
  el.classList.add('on');
  const hints = { gpay:'yourname@okaxis', phonepe:'yourname@ybl', paytm:'9876543210@paytm', bhim:'yourname@upi' };
  const inp = document.getElementById('upiId');
  if (inp) inp.placeholder = hints[app] || 'yourname@bank';
}

function selectBank(el, bank) {
  document.querySelectorAll('.nb-bank').forEach(b => b.classList.remove('on'));
  el.classList.add('on');
  const sel = document.getElementById('nbBank');
  if (sel) sel.value = bank;
}

function resetBooking() {
  stepTo(1);
  // Reset payment forms to card default
  const cardForm = document.getElementById('payFormCard');
  const upiForm  = document.getElementById('payFormUpi');
  const netForm  = document.getElementById('payFormNet');
  if (cardForm) cardForm.style.display = 'block';
  if (upiForm)  upiForm.style.display  = 'none';
  if (netForm)  netForm.style.display  = 'none';
  document.querySelectorAll('.pm').forEach((p,i) => p.classList.toggle('on', i===0));
  const btn = document.getElementById('payBtn');
  if (btn) btn.textContent = '🔒 Confirm & Pay in ₹ INR';
}

function formatCard(el) {
  let v = el.value.replace(/\D/g,'').substring(0,16);
  el.value = v.replace(/(.{4})/g,'$1 ').trim();
}

function formatExp(el) {
  let v = el.value.replace(/\D/g,'').substring(0,4);
  if (v.length >= 3) v = v.substring(0,2) + ' / ' + v.substring(2);
  el.value = v;
}

// ══════════════════════════════
// MY BOOKINGS
// ══════════════════════════════
async function openMyBookings() {
  document.getElementById('uMenu').style.display = 'none';
  if (!authUser) { openModal('auth'); return; }

  let sec = document.getElementById('bookingsSec');
  if (!sec) {
    sec = document.createElement('section');
    sec.id = 'bookingsSec';
    document.querySelector('footer')?.insertAdjacentElement('beforebegin', sec);
  }

  sec.innerHTML = `<div class="mybookings"><span class="sec-eye">My Account</span><h2 class="sec-title" style="margin-bottom:2rem">My <em>Bookings</em></h2><div style="text-align:center;color:var(--muted);padding:2rem">Loading…</div></div>`;
  sec.scrollIntoView({ behavior: 'smooth' });

  try {
    const bookings = await api('GET', '/bookings/my');
    const div = sec.querySelector('.mybookings');

    if (!bookings.length) {
      div.innerHTML = `<span class="sec-eye">My Account</span><h2 class="sec-title" style="margin-bottom:2rem">My <em>Bookings</em></h2>
        <p style="color:var(--muted);text-align:center;padding:3rem">No bookings yet. <a href="#rooms" style="color:var(--gold)">Explore rooms →</a></p>`;
      return;
    }

    let html = `<span class="sec-eye">My Account</span><h2 class="sec-title" style="margin-bottom:2rem">My <em>Bookings</em></h2>`;
    bookings.forEach(b => {
      const p = b.paymentDetails;
      let payStr = '';
      if (p) {
        if (p.method === 'card')       payStr = `💳 Card ending **** ${p.cardLast4 || '????'}`;
        else if (p.method === 'upi')   payStr = `📱 UPI · ${p.upiId || '—'}`;
        else                           payStr = `🏦 Net Banking · ${p.bank?.toUpperCase() || '—'}`;
      }
      html += `
        <div class="bitem">
          <div style="flex:1">
            <div class="biref">${b.ref}</div>
            <div class="bidet"><strong>${b.roomName}</strong></div>
            <div class="bidet">${b.checkin} → ${b.checkout} · ${b.nights} night${b.nights>1?'s':''}</div>
            <div class="bidet" style="color:var(--gold);margin-top:.3rem;font-weight:500">₹${b.totalAmount?.toLocaleString('en-IN')}</div>
            ${payStr ? `<div class="bidet" style="margin-top:.4rem;font-size:.78rem;color:var(--muted)">${payStr}</div>` : ''}
            ${p?.transactionId ? `<div class="bidet" style="font-size:.72rem;color:var(--muted);font-family:monospace">TxnID: ${p.transactionId}</div>` : ''}
            <div class="biactions">
              ${b.status !== 'cancelled' ? `<button class="btn-cancel" onclick="cancelBooking('${b._id}')">Cancel Booking</button>` : ''}
            </div>
          </div>
          <span class="bistatus ${b.status}">${b.status==='confirmed'?'✓ Confirmed':b.status==='completed'?'✓ Completed':'✗ Cancelled'}</span>
        </div>`;
    });
    div.innerHTML = html;
  } catch (err) {
    notify(err.message, 'bad');
  }
}

async function cancelBooking(id) {
  if (!confirm('Cancel this booking? This cannot be undone.')) return;
  try {
    await api('DELETE', '/bookings/' + id);
    notify('Booking cancelled.', 'ok');
    openMyBookings();
  } catch (err) {
    notify(err.message, 'bad');
  }
}

// ══════════════════════════════
// PROFILE MODAL
// ══════════════════════════════
function openProfile() {
  document.getElementById('uMenu').style.display = 'none';
  if (!authUser) return;
  setVal('pFirst', authUser.firstName);
  setVal('pLast',  authUser.lastName);
  setVal('pEmail', authUser.email);
  setVal('pPhone', authUser.phone || '');
  openModal('profile');
}

async function saveProfile() {
  const btn = document.getElementById('profileBtn');
  btn.disabled = true; btn.textContent = 'Saving…';
  try {
    await api('PUT', '/auth/profile', {
      firstName: getVal('pFirst'),
      lastName:  getVal('pLast'),
      phone:     getVal('pPhone'),
    });
    authUser.firstName = getVal('pFirst');
    authUser.lastName  = getVal('pLast');
    authUser.phone     = getVal('pPhone');
    localStorage.setItem('nth_user', JSON.stringify(authUser));
    closeModal('profile');
    updateNav();
    notify('Profile updated!', 'ok');
  } catch (err) {
    notify(err.message, 'bad');
  } finally {
    btn.disabled = false; btn.textContent = 'Save Changes';
  }
}

async function changePassword() {
  const cur = getVal('pCurPass'), nw = getVal('pNewPass');
  if (!cur || !nw) { notify('Fill in both password fields.', 'bad'); return; }
  try {
    await api('PUT', '/auth/change-password', { currentPassword: cur, newPassword: nw });
    setVal('pCurPass',''); setVal('pNewPass','');
    notify('Password changed!', 'ok');
  } catch (err) {
    notify(err.message, 'bad');
  }
}

// ══════════════════════════════
// WISHLIST (localStorage)
// ══════════════════════════════
function toggleWish(btn, name) {
  let w = JSON.parse(localStorage.getItem('nth_wish') || '[]');
  const i = w.indexOf(name);
  if (i === -1) { w.push(name); btn.textContent = '❤️'; notify(`${name} wishlisted`, 'ok'); }
  else { w.splice(i,1); btn.textContent = '🤍'; notify(`${name} removed from wishlist`); }
  localStorage.setItem('nth_wish', JSON.stringify(w));
}

// ══════════════════════════════
// NEWSLETTER + CONTACT
// ══════════════════════════════
function doNewsletter() {
  const v = getVal('nlEmail');
  if (!v || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { notify('Enter a valid email address.', 'bad'); return; }
  notify('Subscribed! Welcome to Northin.', 'ok');
  setVal('nlEmail','');
}

function doContact() {
  const name    = getVal('cName');
  const email   = getVal('cEmail');
  const subject = getVal('cSubject');
  const msg     = getVal('cMsg');
  if (!name || !email || !msg) { notify('Please fill in all fields.', 'bad'); return; }

  // Open mail client addressed to admin with user's message
  const mailSubject = encodeURIComponent(subject || `Contact from ${name} — Northin Hotels`);
  const mailBody    = encodeURIComponent(
    `Name: ${name}\nEmail: ${email}\nSubject: ${subject || 'General Enquiry'}\n\nMessage:\n${msg}`
  );
  window.location.href = `mailto:concierge@northin.com?subject=${mailSubject}&body=${mailBody}`;

  notify('Opening your email app…', 'ok');
  setVal('cName', ''); setVal('cEmail', ''); setVal('cSubject', ''); setVal('cMsg', '');
}

// ══════════════════════════════
// SCROLL ANIMATIONS
// ══════════════════════════════
(function() {
  const obs = new IntersectionObserver(entries =>
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('vis'); }),
    { threshold: 0.1 }
  );
  document.querySelectorAll('.fiu').forEach(el => obs.observe(el));
})();

// ══════════════════════════════
// INIT
// ══════════════════════════════
updateNav();

// ══════════════════════════════
// SLIDESHOW
// ══════════════════════════════
(function initSlideshow() {
  let idx = 0;
  const DURATION = 5000; // 5s per slide
  const slides = document.querySelectorAll('.slide');
  const dots   = document.querySelectorAll('.sdot');
  const bar    = document.getElementById('slideProgress');
  let timer, barTimer;

  if (!slides.length) return;

  function goTo(n) {
    slides[idx].classList.remove('active');
    dots[idx]?.classList.remove('active');
    idx = (n + slides.length) % slides.length;
    slides[idx].classList.add('active');
    dots[idx]?.classList.add('active');
    resetBar();
  }

  function resetBar() {
    if (!bar) return;
    bar.style.transition = 'none';
    bar.style.width = '0%';
    // Force reflow
    bar.offsetWidth;
    bar.style.transition = `width ${DURATION}ms linear`;
    bar.style.width = '100%';
  }

  function next() { goTo(idx + 1); }

  function startAuto() {
    clearInterval(timer);
    timer = setInterval(next, DURATION);
    resetBar();
  }

  // Expose to global
  window.slideMove = function(dir) { clearInterval(timer); goTo(idx + dir); startAuto(); };
  window.slideTo   = function(n)   { clearInterval(timer); goTo(n); startAuto(); };

  // Pause on hover
  const hero = document.querySelector('.hero');
  if (hero) {
    hero.addEventListener('mouseenter', () => { clearInterval(timer); if(bar){bar.style.transition='none';} });
    hero.addEventListener('mouseleave', startAuto);
  }

  // Touch swipe
  let touchX = 0;
  document.querySelector('.slides-wrap')?.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, {passive:true});
  document.querySelector('.slides-wrap')?.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) { clearInterval(timer); goTo(idx + (dx < 0 ? 1 : -1)); startAuto(); }
  }, {passive:true});

  startAuto();
})();
