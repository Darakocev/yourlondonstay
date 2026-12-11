// ================= Data layer: Netlify API (/api/admin/*), or sample data when opened without the site =================
let DEMO = false;
const tok = { get: () => { try { return sessionStorage.getItem('yls_admin') || ''; } catch { return ''; } }, set: v => { try { v ? sessionStorage.setItem('yls_admin', v) : sessionStorage.removeItem('yls_admin'); } catch {} } };
const api = async (path, opt = {}) => {
  if (DEMO) return Demo.handle(path, opt);
  const r = await fetch('/api/admin' + path, { method: opt.method || 'GET', cache: 'no-store',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok.get() }, body: opt.body ? JSON.stringify(opt.body) : undefined });
  if (r.status === 401 && path !== '/login') { tok.set(''); showLogin(); throw new Error('Session expired — please sign in again'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Request failed');
  return j;
};

const Demo = (() => {
  const iso = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const people = ['Emma Clarke', 'Luca Bianchi', 'Sofia Petrova', 'James Miller', 'Ana Stojanovska', 'Hannah Weber', 'Pierre Laurent'];
  const reqs = ['Early check-in around 11:00 if possible', '', 'Travelling with a baby — is a cot available?', '', 'Late arrival ~23:30', 'Celebrating our anniversary', ''];
  const bookings = people.map((n, i) => ({ id: 'cs_test_demo' + i, reference: 'YLS-' + (481000 + i * 7), at: iso(-20 + i * 2), guest_name: n, guest_email: n.toLowerCase().replace(' ', '.') + '@example.com',
    guest_phone: '+44 7700 900' + (100 + i), check_in: iso(-6 + i * 5), check_out: iso(-3 + i * 5), nights: '3', guests: String(1 + i % 4), amount_paid: '£' + (375 + i * 40) + '.00',
    discount_code: i === 3 ? 'STAY5-A1B2C3' : '', special_request: reqs[i], payment_status: 'paid', status: i === 6 ? 'cancelled' : i % 3 ? 'confirmed' : 'pending', confirmation_sent: i % 3 ? 1 : 0, request_handled: i % 2 }));
  const P = { weekday: 125, weekend: 152, min_stay: 1, overrides: { [iso(24)]: { p: 190, m: 3, b: 0 }, [iso(25)]: { p: 190, m: 3, b: 0 }, [iso(12)]: { p: 0, m: 1, b: 1 } }, blocked: [], lastDate: iso(365), guestExtra: { 3: 38, 4: 53 } };
  const geo = [['United Kingdom', 'London'], ['United States', 'New York'], ['Germany', 'Berlin'], ['North Macedonia', 'Skopje'], ['France', 'Paris'], ['Italy', 'Milan']];
  const steps = ['Opened /', 'Viewed section (s: apartment)', 'Viewed section (s: gallery)', 'Browsed calendar', 'Picked check-in (d: 2026-12-20)', 'Got a price (n: 3, total: 431)', 'Clicked WhatsApp'];
  const visitors = geo.map(([country, city], i) => { const last = Date.now() - (i < 3 ? i * 70e3 : i * 3 * 3600e3);
    const events = steps.slice(0, 3 + i % 4).map((label, k, a) => ({ t: new Date(last - (a.length - k) * 60e3).toISOString(), label }));
    return { sid: 'demo' + i, country, city, device: i % 3 ? 'desktop' : 'mobile', source: ['google', 'instagram', 'direct', 'airbnb'][i % 4], first: events[0].t, last: new Date(last).toISOString(), events: events.length, current: events[events.length - 1].label, _ev: events }; });
  const reviews = [
    { id: 'r/1796900000000-a1b2c3d4', status: 'pending', name: 'Hannah', stay: iso(-10).slice(0, 7), ref: 'YLS-481035', email: 'hannah.weber@example.com', rating: 4, text: 'Lovely, quiet flat with everything we needed. The shower is small, but the bed was very comfortable.', at: new Date(Date.now() - 864e5).toISOString() },
    { id: 'r/1796800000000-e5f6a7b8', status: 'approved', name: 'Luca', stay: iso(-40).slice(0, 7), ref: 'YLS-481007', email: 'luca.bianchi@example.com', rating: 5, text: 'Great host and a spotless apartment. Easy self check-in after a late flight.', reply: 'Thank you, Luca!', at: new Date(Date.now() - 30 * 864e5).toISOString() },
  ];
  return { async handle(path, opt) {
    await new Promise(r => setTimeout(r, 100)); const m = opt.method || 'GET';
    if (path === '/login') { if (opt.body.username === 'Admin' && opt.body.password === 'demo') return { token: 'demo', user: 'Admin' }; throw new Error('Preview mode: use Admin / demo'); }
    if (path === '/bookings' && m === 'GET') return bookings;
    if (path === '/bookings') { const b = bookings.find(x => x.id === opt.body.id); Object.assign(b, opt.body); return b; }
    if (path === '/prices' && m === 'GET') return P;
    if (path === '/prices') { const b = opt.body; ['weekday', 'weekend', 'min_stay'].forEach(k => { if (b[k]) P[k] = +b[k]; });
      (b.dates || []).forEach(d => b.reset ? delete P.overrides[d] : P.overrides[d] = { p: +b.price || 0, m: +b.min_stay || 1, b: b.blocked ? 1 : 0 }); return { ok: true }; }
    if (path === '/live') return { live: visitors.filter(v => Date.now() - Date.parse(v.last) < 5 * 60e3), onlineAll: 4, recent: visitors, today: 37, week: 214,
      countries: [['United Kingdom', 14], ['United States', 6], ['Germany', 4], ['North Macedonia', 3]], sources: [['google', 12], ['instagram', 9], ['direct', 7], ['airbnb', 3]],
      reminders: [{ code: 'STAY5-9F2E1A', email: 'olivia@example.com', created_at: new Date(Date.now() - 2 * 3600e3).toISOString(), expires_at: new Date(Date.now() + 22 * 3600e3).toISOString(), used_at: null }] };
    if (path.startsWith('/visitor')) { const v = visitors.find(x => x.sid === path.split('=')[1]); return { visitor: v, lead: null, events: v._ev }; }
    if (path === '/reviews' && m === 'GET') return reviews;
    if (path === '/reviews') { const r = reviews.find(x => x.id === opt.body.id); Object.assign(r, opt.body); return r; }
    if (path.startsWith('/reviews?id=')) { const id = decodeURIComponent(path.split('=')[1]); reviews.splice(reviews.findIndex(x => x.id === id), 1); return { ok: true }; }
    return {};
  } };
})();

// ================= Helpers =================
const $ = s => document.querySelector(s), view = $('#view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtD = d => { const t = Date.parse(d); return Number.isFinite(t) ? new Date(t).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'; };
const fmtT = d => new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const ago = d => { const s = (Date.now() - Date.parse(d)) / 1e3; return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 864e2 ? Math.round(s / 3600) + ' h ago' : Math.round(s / 864e2) + ' d ago'; };
const money = s => parseFloat(String(s || '').replace(/[^0-9.]/g, '')) || 0;
const gbp = n => '£' + Number(n || 0).toLocaleString('en-GB', { maximumFractionDigits: 0 });
const nightsOf = b => +b.nights || Math.round((Date.parse(b.check_out) - Date.parse(b.check_in)) / 864e5) || 0;
const toast = t => { const e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.append(e); setTimeout(() => e.remove(), 2400); };
const todayISO = () => new Date().toISOString().slice(0, 10);
const needsWork = b => b.status !== 'cancelled' && (!b.confirmation_sent || (b.special_request && !b.request_handled));
let timer = null;

// ================= Auth =================
function showLogin() { clearInterval(timer); $('#app').classList.add('hidden'); $('#login').classList.remove('hidden'); }
function showApp() { $('#login').classList.add('hidden'); $('#app').classList.remove('hidden'); route(); }
$('#loginForm').onsubmit = async e => {
  e.preventDefault(); $('#loginErr').textContent = '';
  try { const r = await api('/login', { method: 'POST', body: { username: $('#u').value.trim(), password: $('#p').value } }); tok.set(r.token); $('#p').value = ''; showApp(); }
  catch (err) { $('#loginErr').textContent = err.message; }
};
$('#logout').onclick = () => { tok.set(''); showLogin(); };

// ================= Router =================
window.onhashchange = () => { if (tok.get()) route(); };
function route() {
  clearInterval(timer);
  const v = (location.hash || '#dashboard').slice(1);
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('active', a.dataset.v === v));
  ({ dashboard: Dashboard, bookings: Bookings, prices: Prices, analytics: Analytics, reviews: Reviews }[v] || Dashboard)().catch(e => { view.innerHTML = `<div class="card">${esc(e.message)}</div>`; });
}

// ================= Dashboard =================
async function Dashboard() {
  view.innerHTML = '<div class="sub">Loading…</div>';
  const [bk, an, rv] = await Promise.all([api('/bookings'), api('/live'), api('/reviews').catch(() => [])]);
  const pendingReviews = (rv || []).filter(r => r.status === 'pending').length;
  const today = todayISO(), m = today.slice(0, 7);
  const active = bk.filter(b => b.status !== 'cancelled');
  const upcoming = active.filter(b => b.check_in >= today).sort((a, b) => a.check_in.localeCompare(b.check_in));
  const revenue = active.filter(b => String(b.check_in).startsWith(m)).reduce((s, b) => s + money(b.amount_paid), 0);
  const todo = bk.filter(needsWork);
  view.innerHTML = `
  <div class="top"><div><h1>Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, Darko</h1><div class="sub">43 Lampeter Square · Hammersmith W6</div></div></div>
  <div class="grid k4">
    <div class="card kpi"><div class="l"><span class="live-dot"></span>Live on site</div><div class="v">${an.onlineAll ?? an.live.length}</div><div class="d">last 5 minutes</div></div>
    <div class="card kpi"><div class="l">Visits (7 days)</div><div class="v">${an.week}</div><div class="d">${an.today} in last 24h</div></div>
    <div class="card kpi"><div class="l">Bookings this month</div><div class="v">${gbp(revenue)}</div><div class="d">direct, by check-in</div></div>
    <div class="card kpi"><div class="l">Needs attention</div><div class="v" style="color:${todo.length ? 'var(--warn)' : 'var(--ok)'}">${todo.length}</div><div class="d">confirmations / requests</div></div>
  </div>
  <div class="grid k2" style="margin-top:16px">
    <div class="card"><h3>Upcoming arrivals</h3><div class="tbl"><table><tr><th>Guest</th><th>Check-in</th><th>Nights</th><th>Paid</th><th>Status</th></tr>
      ${upcoming.slice(0, 6).map(b => `<tr><td>${esc(b.guest_name)}</td><td>${fmtD(b.check_in)}</td><td>${nightsOf(b)}</td><td>${esc(b.amount_paid)}</td><td><span class="pill ${esc(b.status)}">${esc(b.status)}</span></td></tr>`).join('') || '<tr><td colspan=5 class=sub>No upcoming bookings</td></tr>'}
    </table></div></div>
    <div class="card"><h3>To do</h3>${pendingReviews ? `<div class="row"><span>${pendingReviews} guest review${pendingReviews > 1 ? 's' : ''} waiting</span><a class="chip" href="#reviews">Check &amp; publish</a></div>` : ''}${todo.slice(0, 6).map(b => `<div class="row"><span>${esc(b.guest_name)}</span><span class="chip">${!b.confirmation_sent ? 'Send confirmation' : 'Special request'}</span></div>`).join('') || (pendingReviews ? '' : '<p class=sub>All done ✓</p>')}
      <p><a href="#bookings">Open Bookings →</a></p></div>
  </div>`;
}

// ================= Bookings =================
async function Bookings() {
  const all = await api('/bookings');
  view.innerHTML = `<div class="top"><div><h1>Bookings</h1><div class="sub">Direct bookings paid on yourlondonstay.com (Stripe)</div></div></div>
  <div class="filters"><input id="q" placeholder="Search guest, email, ref…" style="min-width:240px" aria-label="Search">
    <select id="fs" aria-label="Status"><option value="">All statuses</option><option>pending</option><option>confirmed</option><option>cancelled</option></select>
    <select id="ft" aria-label="Dates"><option value="">All dates</option><option value="up">Upcoming</option><option value="past">Past</option></select>
    <select id="fa" aria-label="Attention"><option value="">All</option><option value="todo">Needs attention</option></select></div>
  <div class="card tbl"><table><thead><tr><th>Ref</th><th>Guest</th><th>Check-in</th><th>Check-out</th><th>Guests</th><th>Paid</th><th>Status</th><th>Confirmation email</th><th>Special request</th></tr></thead><tbody id="tb"></tbody></table></div>`;
  const draw = () => {
    const q = $('#q').value.toLowerCase(), s = $('#fs').value, t = $('#ft').value, a = $('#fa').value, today = todayISO();
    const rows = all.filter(b => (!q || [b.reference, b.guest_name, b.guest_email].join(' ').toLowerCase().includes(q)) && (!s || b.status === s)
      && (!t || (t === 'up' ? b.check_in >= today : b.check_out < today)) && (!a || needsWork(b))).sort((x, y) => String(x.check_in).localeCompare(String(y.check_in)));
    $('#tb').innerHTML = rows.map(b => `<tr>
      <td><b>${esc(b.reference)}</b><br><small class="sub">${fmtD(b.at)}</small>${b.stripe_link ? `<br><a href="${esc(b.stripe_link)}" target="_blank" rel="noopener"><small>Stripe ↗</small></a>` : ''}</td>
      <td>${esc(b.guest_name)}<br><small class="sub">${esc(b.guest_email)}<br>${esc(b.guest_phone)}</small></td>
      <td>${fmtD(b.check_in)}</td><td>${fmtD(b.check_out)}<br><small class="sub">${nightsOf(b)} nights</small></td><td>${esc(b.guests)}</td>
      <td>${esc(b.amount_paid)}${b.discount_code ? `<br><span class="chip">${esc(b.discount_code)}</span>` : ''}<br><small class="sub">${esc(b.payment_status || '')}</small></td>
      <td><select data-id="${esc(b.id)}" aria-label="Status">${['pending', 'confirmed', 'cancelled'].map(o => `<option ${o === b.status ? 'selected' : ''}>${o}</option>`).join('')}</select></td>
      <td><button class="tog ${b.confirmation_sent ? 'on' : ''}" data-id="${esc(b.id)}" data-k="confirmation_sent">${b.confirmation_sent ? '✓ Sent' : '○ Not sent'}</button></td>
      <td>${b.special_request ? `<div class="req-text">${esc(b.special_request)}</div><button class="tog ${b.request_handled ? 'on' : 'req'}" style="margin-top:6px" data-id="${esc(b.id)}" data-k="request_handled">${b.request_handled ? '✓ Handled' : '! Open'}</button>` : '<span class="sub">None</span>'}</td>
    </tr>`).join('') || '<tr><td colspan=9 class=sub>No bookings yet</td></tr>';
  };
  ['#q', '#fs', '#ft', '#fa'].forEach(s => $(s).oninput = draw); draw();
  $('#tb').onclick = async e => { const b = e.target.closest('button[data-k]'); if (!b) return;
    const row = all.find(x => x.id === b.dataset.id), k = b.dataset.k, val = row[k] ? 0 : 1;
    await api('/bookings', { method: 'PATCH', body: { id: row.id, [k]: val } }); row[k] = val; draw(); toast('Saved'); };
  $('#tb').onchange = async e => { const s = e.target; if (s.tagName !== 'SELECT') return; const row = all.find(x => x.id === s.dataset.id);
    await api('/bookings', { method: 'PATCH', body: { id: row.id, status: s.value } }); row.status = s.value; toast('Status updated'); };
}

// ================= Prices (/api/prices — same rates used by the website calendar, card and crypto checkout) =================
const DEMO_RATES = { weekday: [125, 125, 125, 125, 125, 152, 152], guestExtra: { 3: 38, 4: 53 }, days: {} };
const pricesApi = async (method, body) => {
  if (DEMO) { if (body) Object.assign(DEMO_RATES, body); return structuredClone(DEMO_RATES); }
  const r = await fetch('/api/prices', { method, cache: 'no-store', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok.get() }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 401) { tok.set(''); showLogin(); throw new Error('Session expired — please sign in again'); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Could not save'); return j;
};
let calMonth = new Date(); calMonth.setDate(1);
async function Prices() {
  const R = await pricesApi('GET'); R.days = R.days || {};
  const bk = await api('/bookings').catch(() => []);
  const sel = new Set(); let dirty = false, dragging = false;
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const booked = new Set(); bk.filter(b => b.status !== 'cancelled').forEach(b => { for (let d = new Date(b.check_in + 'T12:00'); iso(d) < b.check_out; d.setDate(d.getDate() + 1)) booked.add(iso(d)); });
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  view.innerHTML = `<div class="top"><div><h1>Prices</h1><div class="sub">Nightly rate for 1–2 guests · used by the website calendar, card and crypto checkout</div></div>
    <div style="display:flex;gap:10px;align-items:center"><span class="sub" id="pst">All changes saved</span><button class="btn" id="psave" disabled>Save changes</button></div></div>
  <div class="grid k2">
    <div class="card"><div class="cal-head"><button class="btn ghost sm" id="pm" aria-label="Previous month">‹</button><h3 id="mt"></h3><button class="btn ghost sm" id="nm" aria-label="Next month">›</button></div>
      <div class="cal" id="cal"></div>
      <div class="legend"><span><i style="background:#fbf3e4;border-color:var(--gold)"></i>Custom price</span><span><i style="background:var(--linen-2)"></i>Closed</span><span><i style="background:var(--brand);border-radius:50%"></i>Booked</span><span>Click or drag to select nights</span></div></div>
    <div>
      <div class="card"><h3>Selected nights</h3><p class="sub" id="selInfo">No nights selected</p>
        <div class="form-row"><label for="ep">Price per night (£), empty = default</label><input type="number" id="ep" min="1" max="5000"></div>
        <div class="form-row"><label for="em">Minimum stay from these check-in dates (nights)</label><input type="number" id="em" min="1" max="365" placeholder="1"></div>
        <div class="form-row"><label><input type="checkbox" id="eb"> Closed (not bookable)</label></div>
        <div class="form-row"><label for="pct">Or change selected by %</label><div style="display:flex;gap:6px"><input type="number" id="pct" placeholder="+10 or -15" style="flex:1"><button class="btn ghost" id="pctBtn">Apply %</button></div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="apply">Apply</button><button class="btn ghost" id="reset">Reset to default</button><button class="btn ghost" id="clr">Clear selection</button></div></div>
      <div class="card" style="margin-top:16px"><h3>Default price by day of week (£)</h3>
        <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin:10px 0">${[1, 2, 3, 4, 5, 6, 0].map(i => `<label style="font-size:12px;text-align:center">${DOW[i]}<input type="number" data-w="${i}" value="${R.weekday[i]}" style="width:100%;padding:7px 4px;text-align:center"></label>`).join('')}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div class="form-row"><label for="g3">3rd guest +£/night</label><input type="number" id="g3" value="${R.guestExtra?.[3] ?? 0}"></div>
        <div class="form-row"><label for="g4">4th guest +£/night</label><input type="number" id="g4" value="${R.guestExtra?.[4] ?? 0}"></div></div></div>
    </div></div>`;
  const today = iso(new Date());
  const setDirty = v => { dirty = v; $('#psave').disabled = !v; $('#pst').textContent = v ? 'Unsaved changes' : 'All changes saved'; $('#pst').style.color = v ? 'var(--warn)' : ''; };
  const cell = (d, dt) => { const o = R.days[d] || {}; return { price: o.p ?? R.weekday[dt.getDay()], custom: o.p != null || o.minStay || o.closed, closed: !!o.closed, m: o.minStay || 1 }; };
  const draw = () => {
    $('#mt').textContent = calMonth.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    const first = (calMonth.getDay() + 6) % 7, days = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 0).getDate();
    let h = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="dow">${d}</div>`).join('') + '<div class="day empty"></div>'.repeat(first);
    for (let i = 1; i <= days; i++) { const dt = new Date(calMonth.getFullYear(), calMonth.getMonth(), i, 12), d = iso(dt), c = cell(d, dt);
      h += `<div class="day ${d < today ? 'past' : ''} ${c.custom ? 'ovr' : ''} ${c.closed ? 'blk' : ''} ${sel.has(d) ? 'sel' : ''} ${booked.has(d) ? 'booked' : ''}" data-d="${d}">
        <div class="n">${i}</div><div class="p">${c.closed ? '—' : '£' + c.price}</div><div class="m">${c.closed ? 'closed' : c.m > 1 ? 'min ' + c.m : ''}</div></div>`; }
    $('#cal').innerHTML = h;
    const sd = [...sel].sort(); $('#selInfo').textContent = sel.size ? `${sel.size} night(s): ${fmtD(sd[0])} → ${fmtD(sd[sd.length - 1])}` : 'No nights selected';
  };
  const cal = $('#cal');
  cal.onpointerdown = e => { const d = e.target.closest('.day[data-d]'); if (!d) return; dragging = true; sel.has(d.dataset.d) ? sel.delete(d.dataset.d) : sel.add(d.dataset.d); draw(); };
  cal.onpointerover = e => { if (!dragging) return; const d = e.target.closest('.day[data-d]'); if (d && !sel.has(d.dataset.d)) { sel.add(d.dataset.d); draw(); } };
  document.onpointerup = () => dragging = false;
  $('#pm').onclick = () => { calMonth.setMonth(calMonth.getMonth() - 1); draw(); }; $('#nm').onclick = () => { calMonth.setMonth(calMonth.getMonth() + 1); draw(); };
  $('#clr').onclick = () => { sel.clear(); draw(); };
  const need = () => { if (!sel.size) { toast('Select nights first'); return false; } return true; };
  $('#apply').onclick = () => { if (!need()) return; const p = +$('#ep').value, m = +$('#em').value, c = $('#eb').checked;
    sel.forEach(d => { const o = {}; if (p > 0) o.p = Math.round(p); if (m > 1) o.minStay = Math.round(m); if (c) o.closed = true; Object.keys(o).length ? R.days[d] = o : delete R.days[d]; });
    sel.clear(); draw(); setDirty(true); };
  $('#pctBtn').onclick = () => { if (!need()) return; const k = 1 + (+$('#pct').value || 0) / 100;
    sel.forEach(d => { const dt = new Date(d + 'T12:00'), o = R.days[d] || {}; o.p = Math.max(1, Math.round((o.p ?? R.weekday[dt.getDay()]) * k)); R.days[d] = o; });
    sel.clear(); draw(); setDirty(true); };
  $('#reset').onclick = () => { if (!need()) return; sel.forEach(d => delete R.days[d]); sel.clear(); draw(); setDirty(true); };
  view.querySelectorAll('input[data-w]').forEach(i => i.oninput = () => { R.weekday[+i.dataset.w] = +i.value || R.weekday[+i.dataset.w]; draw(); setDirty(true); });
  ['#g3', '#g4'].forEach(id => $(id).oninput = () => { R.guestExtra = { 3: +$('#g3').value || 0, 4: +$('#g4').value || 0 }; setDirty(true); });
  $('#psave').onclick = async () => { $('#psave').disabled = true; try { await pricesApi('PUT', R); setDirty(false); toast('Prices saved — live on the website'); } catch (e) { toast(e.message); $('#psave').disabled = false; } };
  window.onbeforeunload = () => dirty ? true : undefined;
  draw();
}

// ================= Reviews =================
async function Reviews() {
  const list = await api('/reviews');
  const stars = n => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);
  const pill = st => st === 'approved' ? 'confirmed' : st === 'rejected' ? 'cancelled' : 'pending';
  const card = r => `<div class="card" style="margin-top:12px">
    <div class="row"><span><b>${esc(r.name)}</b> · stayed ${esc(r.stay)} · <span aria-label="${Number(r.rating)} out of 5">${stars(Number(r.rating) || 0)}</span></span><span class="pill ${pill(r.status)}">${esc(r.status)}</span></div>
    <p style="white-space:pre-wrap;margin:10px 0">${esc(r.text)}</p>
    <p class="sub">Booking ref <b>${esc(r.ref)}</b> · ${esc(r.email)} (never published) · sent ${fmtT(r.at)}</p>
    <label class="sub" for="rp-${esc(r.id)}">Public reply from Darko (optional)</label>
    <textarea id="rp-${esc(r.id)}" data-reply="${esc(r.id)}" rows="2" style="width:100%;margin-top:4px">${esc(r.reply || '')}</textarea>
    <div class="filters" style="margin-top:8px">
      ${r.status !== 'approved' ? `<button class="btn sm" data-act="approved" data-id="${esc(r.id)}">Approve &amp; publish</button>` : ''}
      ${r.status !== 'rejected' ? `<button class="btn ghost sm" data-act="rejected" data-id="${esc(r.id)}">${r.status === 'approved' ? 'Unpublish' : 'Reject'}</button>` : ''}
      <button class="btn ghost sm" data-act="save" data-id="${esc(r.id)}">Save reply</button>
      <button class="btn ghost sm" data-act="delete" data-id="${esc(r.id)}">Delete</button>
    </div></div>`;
  view.innerHTML = `<div class="top"><div><h1>Reviews</h1><div class="sub">Reviews sent from the website. Check the booking reference against your bookings (or Airbnb), then publish.</div></div></div>
    <div class="card"><p class="info"><b>UK law (DMCC Act 2024):</b> publish every genuine review, positive or negative. Reject only reviews that are fake, abusive or discriminatory, contain personal data or are not about a stay. Never pay or give discounts for reviews, and never edit a guest's words. Guests can ask you to remove their review at any time (Delete).</p></div>
    ${list.map(card).join('') || '<div class="card" style="margin-top:12px"><p class="sub">No reviews yet.</p></div>'}`;
  view.querySelectorAll('button[data-act]').forEach(b => b.onclick = async () => {
    const id = b.dataset.id, act = b.dataset.act;
    try {
      if (act === 'delete') { if (!confirm('Delete this review permanently?')) return; await api('/reviews?id=' + encodeURIComponent(id), { method: 'DELETE' }); }
      else {
        const reply = view.querySelector(`textarea[data-reply="${CSS.escape(id)}"]`).value;
        await api('/reviews', { method: 'PATCH', body: act === 'save' ? { id, reply } : { id, status: act, reply } });
      }
      toast(act === 'approved' ? 'Published on the website' : act === 'delete' ? 'Deleted' : 'Saved'); await Reviews();
    } catch (e) { toast(e.message); }
  });
}

// ================= Analytics =================
async function Analytics() {
  const bars = list => { const mx = Math.max(1, ...list.map(x => x[1])); return list.map(([k, n]) => `<div class="row"><span>${esc(k)}</span><b>${n}</b></div><div class="bar"><b style="width:${n / mx * 100}%"></b></div>`).join('') || '<p class=sub>No data yet</p>'; };
  const visRow = v => `<tr><td>${esc(v.city || '—')}, ${esc(v.country || 'Unknown')}<br><small class="sub">${esc(v.device || '')}</small></td>
    <td><span class="chip">${esc(v.current || '')}</span></td><td>${v.events}</td><td>${esc(v.source || 'direct')}</td><td>${ago(v.last)}</td>
    <td><button class="btn sm" data-v="${esc(v.sid)}">Details</button></td></tr>`;
  const load = async () => {
    const a = await api('/live');
    view.innerHTML = `<div class="top"><div><h1>Analytics</h1><div class="sub">Live visitors on yourlondonstay.com · refreshes every 15 s · <a href="/admin/stats.html">full monitoring report</a></div></div></div>
    <div class="grid k4"><div class="card kpi"><div class="l"><span class="live-dot"></span>Online now</div><div class="v">${a.onlineAll ?? a.live.length}</div></div>
      <div class="card kpi"><div class="l">Visits 24h</div><div class="v">${a.today}</div></div><div class="card kpi"><div class="l">Visits 7 days</div><div class="v">${a.week}</div></div>
      <div class="card kpi"><div class="l">5% emails sent</div><div class="v">${a.reminders.length}</div><div class="d">${a.reminders.filter(r => r.used_at).length} used</div></div></div>
    <p class="info" style="margin-top:16px">Everyone is counted. Individual visits are listed only for visitors who chose <b>Accept all</b> or switched on <b>Visit details</b> in Privacy settings (UK PECR). Statistics are never linked to names, emails or bookings.</p>
    <div class="card" style="margin-top:16px"><h3><span class="live-dot"></span>On the site right now</h3><div class="tbl"><table><tr><th>Location</th><th>Doing now</th><th>Actions</th><th>Source</th><th>Last active</th><th></th></tr>
      ${a.live.map(visRow).join('') || '<tr><td colspan=6 class=sub>Nobody online at the moment</td></tr>'}</table></div></div>
    <div class="grid k2" style="margin-top:16px">
      <div class="card"><h3>Recent visits (24h)</h3><div class="tbl"><table><tr><th>Location</th><th>Last action</th><th>Actions</th><th>Source</th><th>Last active</th><th></th></tr>${a.recent.slice(0, 20).map(visRow).join('') || '<tr><td colspan=6 class=sub>No visits yet</td></tr>'}</table></div></div>
      <div><div class="card"><h3>Countries (24h)</h3>${bars(a.countries)}</div><div class="card" style="margin-top:16px"><h3>Sources (24h)</h3>${bars(a.sources)}</div></div>
    </div>
    <div class="card" style="margin-top:16px"><h3>Automatic 5% reminder</h3>
      <p class="info">3 days after a visitor sends an enquiry <b>and ticks “email me a 5% code”</b>, if they have not booked, they get a personal code (5%, valid 24 hours, one use). Checked every hour. Visitors without an email or consent never get an email.</p>
      <div class="tbl"><table><tr><th>Code</th><th>Email</th><th>Sent</th><th>Expires</th><th>Status</th></tr>
      ${a.reminders.map(r => `<tr><td><b>${esc(r.code)}</b></td><td>${esc(r.email)}</td><td>${fmtT(r.created_at)}</td><td>${fmtT(r.expires_at)}</td><td>${r.used_at ? '<span class="pill confirmed">Used</span>' : Date.parse(r.expires_at) < Date.now() ? '<span class="pill cancelled">Expired</span>' : '<span class="pill pending">Active</span>'}</td></tr>`).join('') || '<tr><td colspan=5 class=sub>None yet</td></tr>'}</table></div></div>`;
    view.querySelectorAll('button[data-v]').forEach(b => b.onclick = () => openVisitor(b.dataset.v));
  };
  await load(); timer = setInterval(() => { if (!$('#drawer').classList.contains('open') && location.hash === '#analytics') load().catch(() => {}); }, 15000);
}
async function openVisitor(sid) {
  const { visitor: v, events } = await api('/visitor?sid=' + encodeURIComponent(sid));
  $('#drawer').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><h2>Visitor journey</h2><button class="btn ghost sm" id="cx">Close</button></div>
    <p class="sub">${esc(v.city || '—')}, ${esc(v.country || 'Unknown')} · ${esc(v.device || '')} · ${v.first ? 'arrived ' + fmtT(v.first) : ''}</p>
    <p><b>Came from:</b> ${esc(v.source || 'direct')}</p>
    <p class="sub">Statistics are never linked to names, emails or bookings (Privacy Notice), and visitors who turn statistics off are not counted.</p>
    <h3 style="margin:18px 0 12px">What they opened and did (${events.length})</h3>
    <div class="tl">${events.map(e => `<div><b>${esc(e.label)}</b><br><small>${fmtT(e.t)}</small></div>`).join('') || '<p class=sub>No events</p>'}</div>`;
  $('#drawer').classList.add('open'); $('#shade').classList.remove('hidden');
  $('#cx').onclick = $('#shade').onclick = () => { $('#drawer').classList.remove('open'); $('#shade').classList.add('hidden'); };
}

// ================= Boot =================
(async () => {
  try { const r = await fetch('/api/prices', { cache: 'no-store' }); if (!(r.headers.get('content-type') || '').includes('json')) throw 0; }
  catch { DEMO = true; $('#demoNote').classList.remove('hidden'); }
  tok.get() ? showApp() : showLogin();
})();
