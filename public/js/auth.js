async function post(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed.');
  return data;
}

function fail(msg) {
  const el = document.getElementById('form-error');
  el.textContent = msg;
  el.hidden = false;
}

const val = id => (document.getElementById(id) || {}).value || '';

const registerForm = document.getElementById('register-form');
if (registerForm) {
  const role = document.getElementById('role');
  const orgField = document.getElementById('org-field');
  const syncOrg = () => { orgField.hidden = role.value !== 'ngo'; };
  role.addEventListener('change', syncOrg);

  const preset = new URLSearchParams(location.search).get('role');
  if (preset === 'ngo' || preset === 'donor') role.value = preset;
  syncOrg();

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const data = await post('/api/auth/register', {
        name: val('name').trim(),
        email: val('email').trim(),
        password: val('password'),
        phone: val('phone').trim(),
        role: role.value,
        org_name: val('org_name').trim()
      });
      localStorage.setItem('token', data.token);
      location.href = 'dashboard.html';
    } catch (err) { fail(err.message); }
  });
}

const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const data = await post('/api/auth/login', {
        email: val('email').trim(),
        password: val('password')
      });
      localStorage.setItem('token', data.token);
      location.href = 'dashboard.html';
    } catch (err) { fail(err.message); }
  });
}