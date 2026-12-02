import { sb, state, esc, toast, isConfigured } from './supabase.js';

const A = 'super_admin', M = 'manager', C = 'cashier', I = 'inventory_officer', X = 'accountant';
const ROUTES = [
  { id: 'dashboard', label: 'Dashboard',  icon: 'speedometer2', roles: [A,M,C,I,X], load: () => import('../modules/dashboard.js') },
  { id: 'pos',       label: 'POS Terminal', icon: 'cart-check', roles: [A,M,C], stage: 3 },
  { id: 'products',  label: 'Products',   icon: 'tag',          roles: [A,M,I,X], stage: 4 },
  { id: 'inventory', label: 'Inventory',  icon: 'boxes',        roles: [A,M,I,X], stage: 4 },
  { id: 'receipts',  label: 'Receipts',   icon: 'receipt',      roles: [A,M,C,X], stage: 5 },
  { id: 'customers', label: 'Customers',  icon: 'people',       roles: [A,M,C,X], stage: 7 },
  { id: 'suppliers', label: 'Suppliers',  icon: 'truck',        roles: [A,M,I,X], stage: 7 },
  { id: 'expenses',  label: 'Expenses',   icon: 'wallet2',      roles: [A,M,X],   stage: 8 },
  { id: 'reports',   label: 'Reports',    icon: 'graph-up-arrow', roles: [A,M,I,X], stage: 8 },
  { id: 'roles',     label: 'Roles & Permissions', icon: 'lock', roles: [A], stage: 6 },
  { id: 'users',     label: 'Users',      icon: 'person-gear',  roles: [A],       stage: 6 },
  { id: 'audit',     label: 'Audit Logs', icon: 'shield-check', roles: [A,M],     stage: 6 },
  { id: 'settings',  label: 'Settings',   icon: 'gear',         roles: [A],       stage: 6 },
];
const $ = s => document.querySelector(s);
const allowed = () => ROUTES.filter(r => r.roles.includes(state.profile.role));

/* ---------- theme ---------- */
function setTheme(t) {
  document.documentElement.setAttribute('data-bs-theme', t);
  localStorage.setItem('hlb-theme', t);
  $('#theme-btn i').className = t === 'dark' ? 'bi bi-sun' : 'bi bi-moon-stars';
}
$('#theme-btn').onclick = () => {
  setTheme(document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'light' : 'dark');
  route(); // redraw charts with the right colours
};
setTheme(localStorage.getItem('hlb-theme') || 'light');

/* ---------- mobile sidebar ---------- */
const toggleSide = open => { $('#sidebar').classList.toggle('open', open); $('#backdrop').classList.toggle('show', open); };
$('#menu-btn').onclick = () => toggleSide(true);
$('#backdrop').onclick = () => toggleSide(false);

/* ---------- login ---------- */
const showLogin = msg => {
  $('#app-view').classList.add('d-none'); $('#login-view').classList.remove('d-none');
  const a = $('#login-alert'); a.textContent = msg || ''; a.classList.toggle('d-none', !msg);
};

$('#login-form').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  if (!form.checkValidity()) { form.classList.add('was-validated'); return; }
  if (!isConfigured()) return showLogin('Set your Supabase URL and key in js/core/config.js first.');
  const btn = $('#login-btn'); btn.disabled = true; btn.textContent = 'Signing in…';
  const raw = $('#email').value.trim().toLowerCase();
  const email = raw.includes('@') ? raw : raw + '@hlbplux.local'; // username 'admin' -> admin@hlbplux.local
  const { error } = await sb.auth.signInWithPassword({ email, password: $('#password').value });
  btn.disabled = false; btn.textContent = 'Sign In';
  if (error) { await sb.rpc('log_login', { p_email: email, p_success: false }); return showLogin('Invalid email or password.'); }
  await sb.rpc('log_login', { p_email: email, p_success: true });
  $('#password').value = ''; form.classList.remove('was-validated');
  await enterApp();
});

$('#logout-btn').onclick = async () => { await sb.auth.signOut(); state.profile = null; showLogin(); };

/* ---------- app entry ---------- */
async function enterApp() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return showLogin();
  const [{ data: p }, { data: s }] = await Promise.all([
    sb.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    sb.from('business_settings').select('*').eq('id', 1).maybeSingle(),
  ]);
  if (!p || !p.is_active) { await sb.auth.signOut(); return showLogin('This account is disabled. Contact your administrator.'); }
  state.profile = p; if (s) state.settings = s;

  $('#login-view').classList.add('d-none'); $('#app-view').classList.remove('d-none');
  $('#user-box').innerHTML = `<div class="fw-semibold text-white">${esc(p.full_name)}</div><div class="text-uppercase" style="font-size:.7rem;color:#8fa3bf">${esc(p.role.replace('_', ' '))}</div>`;
  $('#today').textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('#nav').innerHTML = allowed().map(r => `<a class="nav-link" href="#/${r.id}" data-id="${r.id}"><i class="bi bi-${r.icon}"></i>${esc(r.label)}</a>`).join('');
  if (!location.hash) location.hash = '#/dashboard';
  route();
}

/* ---------- router ---------- */
async function route() {
  if (!state.profile) return;
  const id = (location.hash.replace('#/', '') || 'dashboard');
  const r = allowed().find(x => x.id === id) || allowed()[0];
  document.querySelectorAll('#nav .nav-link').forEach(a => a.classList.toggle('active', a.dataset.id === r.id));
  $('#page-title').textContent = r.label; toggleSide(false);
  const view = $('#view');
  if (!r.load) {
    view.innerHTML = `<div class="card panel text-center p-5"><i class="bi bi-${r.icon} display-3 text-secondary"></i>
      <h4 class="mt-3">${esc(r.label)}</h4><p class="text-muted mb-0">This module is built in <b>Stage ${r.stage}</b>.</p></div>`;
    return;
  }
  try { view.innerHTML = '<div class="text-center p-5"><div class="spinner-border text-primary"></div></div>'; await (await r.load()).render(view); }
  catch (err) { console.error(err); view.innerHTML = ''; toast('Failed to load ' + r.label + ': ' + err.message); }
}
window.addEventListener('hashchange', route);

/* ---------- boot ---------- */
(async () => {
  if (!isConfigured()) return showLogin('Set your Supabase URL and key in js/core/config.js to begin.');
  const { data: { session } } = await sb.auth.getSession();
  session ? enterApp() : showLogin();
})();
