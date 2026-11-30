// JharYatra - frontend JavaScript (talks to the Express API using fetch)
let user = null;                                   // logged in user (null = guest)
const $ = id => document.getElementById(id);       // short name for getElementById

// Stops HTML from user text being run as code (security)
function safe(text) {
  return String(text == null ? '' : text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
// Small message at the top of the page
function toast(text) {
  $('toast').textContent = text; $('toast').style.display = 'block';
  setTimeout(() => $('toast').style.display = 'none', 2500);
}
// Sends a request to the server and returns the JSON answer
async function api(url, method = 'GET', body) {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
// Runs a function and shows the error message if something fails
const safely = fn => async (...args) => { try { await fn(...args); } catch (e) { toast(e.message); } };

// Image: tries the .jpg first, then the .svg placeholder
function pic(name, cls = '') {
  return `<img loading="lazy" class="${cls}" src="images/${safe(name)}.jpg" onerror="this.onerror=null;this.src='images/${safe(name)}.svg'" alt="${safe(name)}">`;
}

// ---------- Pages ----------
function showPage(page) {
  document.body.dataset.page = page;                // changes the navbar style
  ['explore', 'trips', 'admin'].forEach(p => $(p).classList.toggle('hide', p !== page));
  if (page === 'trips') loadTrips();
  if (page === 'admin') loadAdmin();
  scrollTo(0, 0);
}
function updateNav() {
  $('welcome').textContent = user ? 'Hello, ' + user.name : '';
  $('navLogin').classList.toggle('hide', !!user);
  $('navLogout').classList.toggle('hide', !user);
  $('navTrips').classList.toggle('hide', !user);
  $('navAdmin').classList.toggle('hide', !(user && user.role === 'admin'));
}
function openBox(html) { $('popup').innerHTML = '<button class="close" onclick="closeBox()">X</button>' + html; $('overlay').style.display = 'flex'; }
function closeBox() { $('overlay').style.display = 'none'; }

// ---------- Destinations ----------
let allPlaces = [], activeFilter = '';
const FILTERS = { Nature: ['Waterfall', 'Hill'], Religious: ['Heritage'], Adventure: ['Hill', 'Wildlife'], Culture: ['Culture'], Wildlife: ['Wildlife'] };
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// Is month number m (0 to 11) inside a range like "Jul - Nov"?
function inSeason(range, m) {
  const [start, end] = range.toLowerCase().split('-').map(s => MONTHS.indexOf(s.trim().slice(0, 3)));
  return start <= end ? (m >= start && m <= end) : (m >= start || m <= end);
}
function setFilter(name, button) {
  activeFilter = name;
  document.querySelectorAll('.chip-btn').forEach(b => b.classList.remove('on'));
  button.classList.add('on');
  showPlaces();
}
// HTML of one destination card
const card = d => `
  <div class="card reveal">
    <div class="thumb">${pic(d.image)}<span class="badge">${safe(d.category)}</span></div>
    <div class="info">
      <div class="top"><h3>${safe(d.name)}</h3><span class="rating">${d.count ? d.rating + ' / 5' : 'New'}</span></div>
      <p>${safe(d.description)}</p>
      <div class="facts">
        <span>Location<b>${safe(d.district)}</b></span><span>Best season<b>${safe(d.bestTime)}</b></span>
        <span>Entry fee<b>${safe(d.fee || 'Free')}</b></span><span>Duration<b>${safe(d.duration || 'Half day')}</b></span>
      </div>
      <div class="btns"><button class="light" onclick="openDestination('${d._id}')">View Details</button><button onclick="openDestination('${d._id}')">Book Trip</button></div>
    </div>
  </div>`;
// Search + filter + month, all done instantly in the browser
function showPlaces() {
  const q = $('search').value.toLowerCase(), month = $('month').value, allowed = FILTERS[activeFilter];
  const list = allPlaces.filter(d =>
    (!q || (d.name + ' ' + d.category + ' ' + d.district + ' ' + d.description).toLowerCase().includes(q)) &&
    (!allowed || allowed.includes(d.category)) &&
    (month === '' || inSeason(d.bestTime, Number(month))));
  $('grid').innerHTML = list.map(card).join('') || '<p>No destinations match. Try another word, month or filter.</p>';
  reveal();
}
const loadDestinations = safely(async () => {
  $('grid').innerHTML = '<div class="spinner"></div>';
  allPlaces = await api('/api/destinations');
  $('featured').innerHTML = allPlaces.slice().sort((a, b) => Number(b.rating) - Number(a.rating)).slice(0, 3).map(card).join('');
  animate($('sPlaces'), allPlaces.length);
  animate($('sReviews'), allPlaces.reduce((n, d) => n + d.count, 0));
  showPlaces();
});

// ---------- Experiences and gallery ----------
const EXPERIENCES = [['betla-national-park', 'Jeep Safari', 'Spot elephants and deer at Betla.', 'wildlife'], ['hundru-falls', 'Waterfall Trek', 'Walk to the big falls near Ranchi.', 'waterfall'],
  ['sohrai-khovar-art', 'Tribal Art Workshop', 'Learn Sohrai wall painting.', 'culture'], ['baidyanath-dham', 'Pilgrimage Trail', 'Visit the sacred temple at Deoghar.', 'temple']];
$('expGrid').innerHTML = EXPERIENCES.map(e => `<div class="card reveal"><div class="thumb">${pic(e[0])}</div><div class="info"><h3>${e[1]}</h3><p>${e[2]}</p>
  <div class="btns"><button onclick="searchFor('${e[3]}')">Find places</button></div></div></div>`).join('');
const GALLERY = [['hundru-falls', 'Waterfall'], ['dassam-falls', 'Waterfall'], ['netarhat', 'Forest and Hills'], ['betla-national-park', 'Wildlife'],
  ['baidyanath-dham', 'Temple'], ['parasnath-hill', 'Sacred Hill'], ['karma-festival', 'Festival'], ['sohrai-khovar-art', 'Local Art']];
$('galleryGrid').innerHTML = GALLERY.map(g => `<div class="g-item reveal" onclick="openLightbox('${g[0]}', '${g[1]}')">${pic(g[0])}<span>${g[1]}</span></div>`).join('');
function openLightbox(name, caption) { openBox(pic(name, 'banner big') + '<div class="body"><b>' + safe(caption) + '</b></div>'); }
function searchFor(word) { $('search').value = word; showPlaces(); go('places'); }

const openDestination = safely(async id => {
  const d = await api('/api/destinations/' + id);
  const today = new Date().toISOString().slice(0, 10);
  openBox(`${pic(d.image, 'banner')}
    <div class="body">
      <span class="tag">${safe(d.category)}</span>
      <h2>${safe(d.name)}</h2>
      <p class="meta">${safe(d.district)} | Best time: ${safe(d.bestTime)} | Rating: ${d.count ? d.rating + ' / 5 (' + d.count + ' reviews)' : 'No reviews yet'}</p>
      <p style="margin:12px 0;line-height:1.6">${safe(d.description)}</p>
      <b>Things to do</b><div>${d.activities.map(a => `<span class="chip">${safe(a)}</span>`).join('')}</div>
      <div class="eco"><b>Eco tip:</b> ${safe(d.ecoTip)}</div>

      <div class="box"><h3>Plan your trip</h3>
        <div class="two"><input type="date" id="tripDate" min="${today}"><input type="number" id="tripPeople" value="2" min="1" max="20"></div>
        <button onclick="bookTrip('${d._id}')">Book Trip</button></div>

      <h3>Reviews</h3>
      ${d.reviews.map(r => `<div class="review"><b>${safe(r.user)}</b> (${r.rating}/5)<br>${safe(r.comment)}</div>`).join('') || '<p class="meta">No reviews yet.</p>'}
      <div class="box">
        <select id="revRating"><option value="5">5 - Excellent</option><option value="4">4 - Good</option><option value="3">3 - Average</option><option value="2">2 - Poor</option><option value="1">1 - Bad</option></select>
        <input id="revText" placeholder="Write your review">
        <button onclick="addReview('${d._id}')">Submit Review</button>
      </div>
    </div>`);
});

const bookTrip = safely(async id => {
  if (!user) { closeBox(); return loginBox(); }
  const res = await api('/api/trips', 'POST', { destinationId: id, date: $('tripDate').value, people: $('tripPeople').value });
  toast(res.message); closeBox();
});
const addReview = safely(async id => {
  if (!user) { closeBox(); return loginBox(); }
  const res = await api('/api/destinations/' + id + '/reviews', 'POST', { rating: $('revRating').value, comment: $('revText').value });
  toast(res.message); openDestination(id); loadDestinations();
});

// ---------- Login / Register ----------
function loginBox() {
  openBox(`<div class="body"><h2>Login or Register</h2><div class="box">
    <input id="rName" placeholder="Name (for register only)"><input id="rEmail" placeholder="Email">
    <input id="rPass" type="password" placeholder="Password">
    <button onclick="authenticate('login')">Login</button> <button class="light" onclick="authenticate('register')">Register</button>
  </div></div>`);
}
const authenticate = safely(async type => {
  const res = await api('/api/auth/' + type, 'POST', { name: $('rName').value, email: $('rEmail').value, password: $('rPass').value });
  toast(res.message || 'Welcome ' + res.name);
  if (type === 'login') { user = res; updateNav(); closeBox(); }
});
const logout = safely(async () => { await api('/api/auth/logout', 'POST'); user = null; updateNav(); showPage('explore'); });

// ---------- My Trips ----------
const loadTrips = safely(async () => {
  const trips = await api('/api/trips');
  $('tripList').innerHTML = trips.map(t => `<div class="row">
      <span><b>${safe(t.destination)}</b><br><span class="meta">Date: ${safe(t.date)} | People: ${t.people} | ${safe(t.status)}</span></span>
      <button class="red" onclick="cancelTrip('${t._id}')">Cancel</button></div>`).join('') || 'You have no trips yet.';
});
const cancelTrip = safely(async id => { await api('/api/trips/' + id, 'DELETE'); loadTrips(); });

// ---------- Admin ----------
const loadAdmin = safely(async () => {
  const s = await api('/api/admin/stats'), list = await api('/api/destinations'), events = await api('/api/events');
  const cards = [['Total Users', s.users], ['Destinations', s.destinations], ['Bookings', s.trips], ['Reviews', list.reduce((n, d) => n + d.count, 0)], ['Events', events.length]];
  $('adminStats').innerHTML = cards.map((c, i) => `<div class="stat c${i}"><b>${c[1]}</b>${c[0]}</div>`).join('');
  $('chart1').innerHTML = bars(countBy(s.bookings, b => b.destination, () => 1));
  $('chart2').innerHTML = bars(countBy(s.bookings, b => b.date.slice(0, 7), b => b.people));
  $('bookings').innerHTML = s.bookings.map(b => `<div class="row"><span>${safe(b.destination)} - ${safe(b.userName)}</span><span class="meta">${safe(b.date)} | ${b.people} people</span></div>`).join('') || 'No bookings yet.';
  $('adminList').innerHTML = list.map(d => `<div class="row"><span>${safe(d.name)} <span class="meta">(${safe(d.category)})</span></span><button class="red" onclick="deleteDestination('${d._id}')">Delete</button></div>`).join('');
});
// Adds up values per key, e.g. bookings per destination
function countBy(list, keyFn, valueFn) {
  const out = {};
  list.forEach(x => { out[keyFn(x)] = (out[keyFn(x)] || 0) + valueFn(x); });
  return out;
}
// Draws simple horizontal bars (pure CSS, no chart library)
function bars(data) {
  const max = Math.max(1, ...Object.values(data));
  return Object.keys(data).map(k => `<div class="bar"><span>${safe(k)}</span><i style="width:${data[k] / max * 100}%"></i><b>${data[k]}</b></div>`).join('') || 'No data yet.';
}
const addDestination = safely(async () => {
  const res = await api('/api/destinations', 'POST', { name: $('aName').value, category: $('aCat').value, district: $('aDist').value,
    bestTime: $('aBest').value, image: $('aImg').value, activities: $('aAct').value, ecoTip: $('aEco').value, description: $('aDesc').value });
  toast(res.message); loadAdmin(); loadDestinations();
});
const deleteDestination = safely(async id => {
  if (confirm('Delete this destination?')) { await api('/api/destinations/' + id, 'DELETE'); loadAdmin(); loadDestinations(); }
});

// ---------- Chat ----------
function chatTab(n) {
  [1, 2].forEach(i => { $('panel' + i).classList.toggle('hide', i !== n); $('tab' + i).classList.toggle('on', i === n); });
}
const botMsg = text => `<div class="botrow"><span class="avatar sm">J</span><div class="m bot">${safe(text)}</div></div>`;
const ask = safely(async question => {
  const text = question || $('q1').value.trim();
  if (!text) return;
  $('q1').value = '';
  $('msgs1').innerHTML += `<div class="m me">${safe(text)}</div>`;
  $('msgs1').innerHTML += '<div class="botrow" id="typing"><span class="avatar sm">J</span><div class="m bot dots"><i></i><i></i><i></i></div></div>';   // typing animation
  $('msgs1').scrollTop = 99999;
  const res = await api('/api/chat', 'POST', { message: text });
  setTimeout(() => { $('typing').outerHTML = botMsg(res.reply); $('msgs1').scrollTop = 99999; }, 700);
});
function toggleChat() { $('chat').classList.toggle('hide'); }
const socket = io();                               // Socket.IO connection (community chat)
socket.on('chat', m => { $('msgs2').innerHTML += `<div class="m bot"><b>${safe(m.user)}:</b> ${safe(m.text)}</div>`; $('msgs2').scrollTop = 99999; });
function sendCommunity() {
  const text = $('q2').value.trim();
  if (!text) return;
  socket.emit('chat', { user: user ? user.name : 'Guest', text });
  $('q2').value = '';
}

// ---------- Start ----------
api('/api/events').then(list => {
  animate($('sEvents'), list.length);
  $('events').innerHTML = list.map(e => `<div class="event"><b>${safe(e.name)}</b><small>${safe(e.month)} | ${safe(e.place)}</small><p>${safe(e.info)}</p></div>`).join('');
});
api('/api/auth/me').then(res => { user = res; updateNav(); }).catch(() => {});
loadDestinations();

// ---------- Extra UI: navigation, animations, theme, forms ----------
function closeMenu() { $('navbox').classList.remove('open'); }
function go(id) { showPage('explore'); closeMenu(); setTimeout(() => $(id).scrollIntoView({ behavior: 'smooth' }), 60); }

// Fade-in when an element scrolls into view
const observer = new IntersectionObserver(items => items.forEach(i => { if (i.isIntersecting) { i.target.classList.add('show'); observer.unobserve(i.target); } }), { threshold: 0.1 });
function reveal() { document.querySelectorAll('.reveal:not(.show)').forEach(el => observer.observe(el)); }
// Number counting up
function animate(el, to) {
  let n = 0;
  const timer = setInterval(() => { n += Math.max(1, Math.ceil(to / 30)); if (n >= to) { n = to; clearInterval(timer); } el.textContent = n; }, 30);
}
// Dark mode (remembered in localStorage)
if (localStorage.getItem('theme') === 'dark') document.body.classList.add('dark');
function toggleTheme() { localStorage.setItem('theme', document.body.classList.toggle('dark') ? 'dark' : 'light'); }
// Navbar changes on scroll, back-to-top button
onscroll = () => {
  document.querySelector('nav').classList.toggle('solid', scrollY > 60);
  $('toTop').classList.toggle('show', scrollY > 500);
};
function sendContact() {
  if (!$('cName').value || !$('cEmail').value.includes('@') || !$('cMsg').value) return toast('Please fill name, valid email and message');
  toast('Thank you! Your message was sent.');
  ['cName', 'cEmail', 'cPhone', 'cMsg'].forEach(id => $(id).value = '');
}
function subscribe() {
  if (!$('nEmail').value.includes('@')) return toast('Enter a valid email');
  toast('Subscribed to the newsletter'); $('nEmail').value = '';
}
reveal();
