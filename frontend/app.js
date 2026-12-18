const API_BASE = '/api';
let authMode = 'login';
let leadsCache = [];

function getToken() {
  return localStorage.getItem('leadgen_token');
}

function setToken(token) {
  localStorage.setItem('leadgen_token', token);
}

function logout() {
  localStorage.removeItem('leadgen_token');
  window.location.replace('login.html');
}

function initializeTheme() {
  const toggle = document.getElementById('themeToggle');
  if (!toggle) return;

  let theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  const updateToggle = () => {
    const targetTheme = theme === 'dark' ? 'light' : 'dark';
    const label = `Switch to ${targetTheme} mode`;
    toggle.setAttribute('aria-label', label);
    toggle.querySelector('.theme-label').textContent = label;
  };

  document.documentElement.dataset.theme = theme;
  updateToggle();
  toggle.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    updateToggle();
    try {
      localStorage.setItem('leadgen_theme', theme);
    } catch (err) {
      console.warn('Could not save theme preference:', err);
    }
  });
}

initializeTheme();

function switchAuthTab(mode) {
  authMode = mode;
  document.getElementById('tabLogin').classList.toggle('active', mode === 'login');
  document.getElementById('tabRegister').classList.toggle('active', mode === 'register');
  document.getElementById('tabLogin').setAttribute('aria-selected', String(mode === 'login'));
  document.getElementById('tabRegister').setAttribute('aria-selected', String(mode === 'register'));
  document.getElementById('nameGroup').classList.toggle('hidden', mode !== 'register');
  document.getElementById('nameInput').required = mode === 'register';
  document.getElementById('passwordInput').autocomplete = 'off';
  document.getElementById('authSubmitBtn').innerHTML = mode === 'login'
    ? 'Sign in <span aria-hidden="true">→</span>'
    : 'Create account <span aria-hidden="true">→</span>';
  document.getElementById('authMessage').textContent = '';
}

async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const contentType = res.headers.get('content-type') || '';
  let data = null;
  if (contentType.includes('application/json')) {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  } else {
    const message = await res.text().catch(() => '');
    data = message ? { message } : null;
  }

  if (!res.ok) {
    throw new Error(data?.message || `Request failed (HTTP ${res.status}).`);
  }
  if (!data) {
    throw new Error('The server returned an invalid response. Please try again.');
  }
  return data;
}

// Login page logic
const authForm = document.getElementById('authForm');
if (authForm) {
  const clearAuthFields = () => {
    document.getElementById('emailInput').value = '';
    document.getElementById('passwordInput').value = '';
  };

  [document.getElementById('emailInput'), document.getElementById('passwordInput')].forEach((field) => {
    field.addEventListener('focus', () => {
      field.value = '';
      field.removeAttribute('readonly');
    }, { once: true });
  });

  clearAuthFields();
  window.addEventListener('pageshow', clearAuthFields);

  if (getToken()) {
    window.location.href = 'index.html';
  }

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById('authMessage');
    msgEl.textContent = 'Authenticating...';

    const payload = {
      email: document.getElementById('emailInput').value.trim(),
      password: document.getElementById('passwordInput').value
    };
    if (authMode === 'register') {
      payload.name = document.getElementById('nameInput').value.trim();
    }

    try {
      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      setToken(data.token);
      window.location.href = 'index.html';
    } catch (err) {
      msgEl.textContent = err.message;
    }
  });
}

// Dashboard page logic
const discoveryForm = document.getElementById('discoveryForm');
if (discoveryForm) {
  if (!getToken()) {
    window.location.href = 'login.html';
  }

  (async function initDashboard() {
    try {
      const me = await apiRequest('/auth/me');
      document.getElementById('userBadge').textContent = `${me.user.name} (${me.user.email})`;
      await loadLeads();
    } catch {
      logout();
    }
  })();

  discoveryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const statusEl = document.getElementById('agentStatus');
    const btn = document.getElementById('runAgentBtn');
    btn.disabled = true;
    statusEl.textContent = 'Searching, inspecting websites, and scoring leads. This can take up to about 100 seconds.';

    const payload = {
      niche: document.getElementById('nicheInput').value.trim(),
      location: document.getElementById('locationInput').value.trim(),
      icp: document.getElementById('icpInput').value.trim(),
      offer: document.getElementById('offerInput').value.trim(),
      count: Number(document.getElementById('countSelect').value),
      saveToDb: document.getElementById('saveToDbCheck').checked
    };

    try {
      const data = await apiRequest('/discovery/run', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      if (payload.saveToDb) {
        await loadLeads();
      } else {
        leadsCache = data.leads || [];
        renderLeads();
      }
      statusEl.textContent = `Completed: ${data.count} leads processed.`;
    } catch (err) {
      const message = err instanceof TypeError
        ? 'Unable to reach the server. Check your connection and try again.'
        : err.message;
      statusEl.textContent = `Error: ${message}`;
    } finally {
      btn.disabled = false;
    }
  });
}

async function loadLeads() {
  const data = await apiRequest('/leads');
  leadsCache = data.leads || [];
  renderLeads();
}

function updateStats(list) {
  document.getElementById('statTotal').textContent = list.length;
  document.getElementById('statHighFit').textContent = list.filter((l) => Number(l.fit_score) >= 75).length;
  document.getElementById('statEmails').textContent = list.filter(
    (l) => l.contact_email && l.contact_email.includes('@')
  ).length;
}

function renderLeads() {
  const container = document.getElementById('leadsList');
  if (!container) return;

  const q = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
  const statusFilter = document.getElementById('statusFilter')?.value || 'all';

  const filtered = leadsCache.filter((lead) => {
    const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
    const matchesQuery =
      !q ||
      [lead.company_name, lead.niche, lead.location, lead.contact_email, lead.website]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    return matchesStatus && matchesQuery;
  });

  updateStats(leadsCache);

  if (!filtered.length) {
    container.innerHTML = '<p class="muted">No matching leads found.</p>';
    return;
  }

  container.innerHTML = filtered
    .map(
      (lead) => `
      <article class="lead-card">
        <div class="lead-top">
          <div>
            <h3>${escapeHtml(lead.company_name)}</h3>
            <div class="muted small">${escapeHtml(lead.website || '')} • ${escapeHtml(lead.contact_email || 'Not found')}</div>
          </div>
          <span class="score-pill">${Number(lead.fit_score || 0)}% Fit</span>
        </div>
        <p class="small" style="margin-top:0.6rem;">${escapeHtml(lead.reasoning || '')}</p>
        <div class="outreach-box">${escapeHtml(lead.outreach_email || '')}</div>
        <div class="card-footer">
          <label class="visually-hidden" for="lead-status-${lead.id}">Status for ${escapeHtml(lead.company_name)}</label>
          <select id="lead-status-${lead.id}" onchange="changeStatus(${lead.id}, this.value)">
            <option value="new" ${lead.status === 'new' ? 'selected' : ''}>New</option>
            <option value="contacted" ${lead.status === 'contacted' ? 'selected' : ''}>Contacted</option>
            <option value="qualified" ${lead.status === 'qualified' ? 'selected' : ''}>Qualified</option>
            <option value="archived" ${lead.status === 'archived' ? 'selected' : ''}>Archived</option>
          </select>
          <div class="actions">
            <button type="button" class="btn-secondary" onclick="copyText(${JSON.stringify(lead.outreach_email || '')})">Copy Email</button>
            ${lead.id ? `<button type="button" class="btn-ghost" onclick="removeLead(${lead.id})">Delete</button>` : ''}
          </div>
        </div>
      </article>`
    )
    .join('');
}

async function changeStatus(id, status) {
  if (!id) return;
  await apiRequest(`/leads/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  });
  await loadLeads();
}

async function removeLead(id) {
  await apiRequest(`/leads/${id}`, { method: 'DELETE' });
  await loadLeads();
}

function copyText(text) {
  navigator.clipboard.writeText(text);
}

async function exportCsv() {
  const token = getToken();
  const res = await fetch(`${API_BASE}/leads/export/csv`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'leads.csv';
  a.click();
  URL.revokeObjectURL(url);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
