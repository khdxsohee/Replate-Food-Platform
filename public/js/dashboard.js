const token = localStorage.getItem('token');
if (!token) location.replace('login.html');

let me = null;
let cache = [];

async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    localStorage.removeItem('token');
    location.replace('login.html');
    return {};
  }
  if (!res.ok) throw new Error(data.error || 'Request failed.');
  return data;
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function formatDateTime(v) {
  return new Date(v).toLocaleString('en-GB', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
  });
}

function toast(msg, type = 'ok') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast show ${type}`;
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 3000);
}

const CATEGORY_LABELS = {
  cooked: 'Cooked', packaged: 'Packaged', produce: 'Produce',
  bakery: 'Bakery', dairy: 'Dairy', other: 'Other'
};

function donationCard(d, actions = '') {
  const expired = new Date(d.expires_at) < new Date() && d.status === 'open';
  return `
  <article class="card listing">
    <div class="listing-head">
      <h3>${escapeHtml(d.title)}</h3>
      <span class="badge status-${d.status}">${d.status}</span>
    </div>
    <p class="listing-meta mono">
      ${CATEGORY_LABELS[d.category] || d.category} · ${d.quantity} ${escapeHtml(d.unit)}
      ${d.serves_approx ? ` · ~${d.serves_approx} meals` : ''}
    </p>
    ${d.description ? `<p class="listing-desc">${escapeHtml(d.description)}</p>` : ''}
    <p class="listing-meta">${escapeHtml(d.pickup_address)}, ${escapeHtml(d.city)}</p>
    <p class="listing-meta mono ${expired ? 'expired' : ''}">
      Pickup before ${formatDateTime(d.expires_at)}${expired ? ' · expired' : ''}
    </p>
    <p class="listing-meta">Listed by ${escapeHtml(d.donor_org || d.donor_name)}
      ${d.claimer_name ? ` · claimed by ${escapeHtml(d.claimer_org || d.claimer_name)}` : ''}</p>
    ${actions ? `<div class="listing-actions">${actions}</div>` : ''}
  </article>`;
}

async function load() {
  const { donations } = await api('/api/donations');
  cache = donations || [];
  render();
}

function render() {
  if (me.role === 'donor') renderDonor();
  if (me.role === 'ngo') renderNgo();
  if (me.role === 'admin') renderAdmin();
}

function renderDonor() {
  const el = document.getElementById('donor-listings');
  const mine = cache.filter(d => d.donor_id === me.id);
  el.innerHTML = mine.length
    ? mine.map(d => donationCard(d, d.status === 'open'
        ? `<button class="btn ghost small" data-action="cancel" data-id="${d.id}">Cancel listing</button>`
        : '')).join('')
    : '<p class="empty">No listings yet. Post your first surplus using the form.</p>';
}

function renderNgo() {
  const status = document.getElementById('ngo-status').value;
  const city = document.getElementById('ngo-city').value.trim().toLowerCase();
  const el = document.getElementById('ngo-listings');

  let list = status === 'open'
    ? cache.filter(d => d.status === 'open')
    : cache.filter(d => d.claimed_by === me.id && d.status === status);
  if (city) list = list.filter(d => d.city.toLowerCase().includes(city));

  el.innerHTML = list.length ? list.map(d => {
    let actions = '';
    if (d.status === 'open' && me.approved) {
      actions = `<button class="btn small" data-action="claim" data-id="${d.id}">Claim pickup</button>`;
    }
    if (d.status === 'claimed' && d.claimed_by === me.id) {
      actions = `<button class="btn small" data-action="complete" data-id="${d.id}">Mark delivered</button>`;
    }
    return donationCard(d, actions);
  }).join('') : '<p class="empty">Nothing here right now.</p>';
}

function renderAdmin() {
  document.getElementById('admin-listings').innerHTML = cache.length
    ? cache.map(d => donationCard(d)).join('')
    : '<p class="empty">No donations yet.</p>';
}

async function loadAdminExtras() {
  const [stats, users] = await Promise.all([
    api('/api/admin/stats'),
    api('/api/admin/users')
  ]);
  document.getElementById('admin-stats').innerHTML = `
    <div class="tile"><div class="value">${Math.round(stats.donations.food_rescued_kg)} kg</div><div class="label">Food rescued</div></div>
    <div class="tile"><div class="value">${stats.donations.completed}</div><div class="label">Completed pickups</div></div>
    <div class="tile"><div class="value">${stats.donations.open}</div><div class="label">Open listings</div></div>
    <div class="tile"><div class="value">${stats.users.donors}</div><div class="label">Donors</div></div>
    <div class="tile"><div class="value">${stats.users.ngos}</div><div class="label">NGO partners</div></div>`;

  document.getElementById('admin-users').innerHTML = users.users.map(u => `
    <tr>
      <td>${escapeHtml(u.name)}</td>
      <td>${escapeHtml(u.email)}</td>
      <td>${escapeHtml(u.org_name || '—')}</td>
      <td>${u.role === 'ngo' ? (u.approved ? 'Approved' : 'Pending') : u.role}</td>
      <td>${u.role === 'ngo' ? (u.approved
        ? `<button class="btn ghost small" data-user="${u.id}" data-approve="0">Revoke</button>`
        : `<button class="btn small" data-user="${u.id}" data-approve="1">Approve</button>`) : ''}</td>
    </tr>`).join('');
}

// Global action handler (claim / complete / cancel / approve)
document.body.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action], button[data-user]');
  if (!btn) return;
  btn.disabled = true;
  try {
    if (btn.dataset.action) {
      await api(`/api/donations/${btn.dataset.id}/${btn.dataset.action}`, { method: 'POST' });
      toast('Updated.');
      await load();
    } else {
      await api(`/api/admin/users/${btn.dataset.user}/approve`, {
        method: 'PUT',
        body: JSON.stringify({ approved: btn.dataset.approve === '1' })
      });
      toast('Updated.');
      await loadAdminExtras();
    }
  } catch (err) {
    toast(err.message, 'err');
    btn.disabled = false;
  }
});

document.getElementById('logout').addEventListener('click', () => {
  localStorage.removeItem('token');
  location.href = 'index.html';
});

['ngo-status', 'ngo-city'].forEach(id =>
  document.getElementById(id).addEventListener('input', renderNgo));

document.getElementById('donation-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target.elements;
  try {
    await api('/api/donations', {
      method: 'POST',
      body: JSON.stringify({
        title: f['title'].value.trim(),
        description: f['description'].value.trim(),
        category: f['category'].value,
        quantity: f['quantity'].value,
        unit: f['unit'].value,
        serves_approx: f['serves_approx'].value || null,
        pickup_address: f['pickup_address'].value.trim(),
        city: f['city'].value.trim(),
        contact_phone: f['contact_phone'].value.trim(),
        expires_at: f['expires_at'].value.replace('T', ' ')
      })
    });
    e.target.reset();
    toast('Donation listed.');
    await load();
  } catch (err) { toast(err.message, 'err'); }
});

const expInput = document.querySelector('input[name=expires_at]');
if (expInput) {
  expInput.min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString().slice(0, 16);
}

async function init() {
  try {
    const { user } = await api('/api/auth/me');
    me = user;
    document.getElementById('user-chip').textContent = `${user.name} · ${user.role}`;
    document.getElementById(`panel-${user.role}`).hidden = false;
    if (user.role === 'ngo' && !user.approved) {
      document.getElementById('notice').hidden = false;
    }
    await load();
    if (user.role === 'admin') await loadAdminExtras();
  } catch (err) { toast(err.message, 'err'); }
}

init();