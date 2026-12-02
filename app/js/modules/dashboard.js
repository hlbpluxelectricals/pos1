import { sb, state, esc, money, ymd } from '../core/supabase.js';

let chart;
const card = (label, value, icon, color) => `<div class="col-6 col-xl-3"><div class="card stat h-100" style="--c:${color}"><div class="card-body d-flex justify-content-between align-items-center">
  <div><div class="label">${label}</div><div class="value">${value}</div></div><i class="bi bi-${icon} ico"></i></div></div></div>`;

export async function render(el) {
  const role = state.profile.role;
  const finance = ['super_admin', 'manager', 'accountant'].includes(role);
  const stockView = ['super_admin', 'manager', 'accountant', 'inventory_officer'].includes(role);

  const now = new Date();
  const day0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const month0 = new Date(now.getFullYear(), now.getMonth(), 1);
  const wk0 = new Date(day0); wk0.setDate(wk0.getDate() - 6);
  const from = new Date(Math.min(month0, wk0));

  const [sales, exp, prods, recent] = await Promise.all([
    sb.from('sales').select('created_at,total,tax_total,cost_total').eq('status', 'completed').gte('created_at', from.toISOString()).limit(10000),
    finance ? sb.from('expenses').select('amount').gte('expense_date', ymd(month0)).limit(10000) : { data: [] },
    stockView ? sb.from('products').select('name,sku,stock_qty,cost_price,reorder_level,track_stock').eq('is_active', true).limit(10000) : { data: [] },
    sb.from('sales').select('receipt_no,total,status,created_at').order('created_at', { ascending: false }).limit(8),
  ]);
  const err = sales.error || recent.error;
  if (err) throw err;

  const S = sales.data;
  const inMonth = S.filter(s => new Date(s.created_at) >= month0);
  const today = S.filter(s => new Date(s.created_at) >= day0);
  const sum = (a, f) => a.reduce((t, x) => t + Number(f(x)), 0);

  const monthRev = sum(inMonth, s => s.total);
  const gross = sum(inMonth, s => Number(s.total) - Number(s.tax_total) - Number(s.cost_total));
  const expenses = sum(exp.data || [], e => e.amount);
  const tracked = (prods.data || []).filter(p => p.track_stock);
  const valuation = sum(tracked, p => Number(p.stock_qty) * Number(p.cost_price));
  const low = tracked.filter(p => Number(p.stock_qty) <= Number(p.reorder_level)).sort((a, b) => a.stock_qty - b.stock_qty);

  let cards = card('Today\'s Sales', money(sum(today, s => s.total)), 'cash-coin', '#0095FF')
            + card('Monthly Revenue', money(monthRev), 'calendar-check', '#FF7A00')
            + card('Transactions (Month)', inMonth.length.toLocaleString(), 'receipt', '#198754');
  if (finance) cards += card('Gross Profit', money(gross), 'graph-up-arrow', '#6f42c1')
                      + card('Expenses (Month)', money(expenses), 'wallet2', '#CC0000')
                      + card('Net Profit', money(gross - expenses), 'piggy-bank', gross - expenses >= 0 ? '#198754' : '#CC0000');
  if (stockView) cards += card('Inventory Value', money(valuation), 'boxes', '#0dcaf0')
                        + card('Low-Stock Items', low.length, 'exclamation-triangle', low.length ? '#CC0000' : '#198754');

  el.innerHTML = `<div class="row g-3 mb-3">${cards}</div>
  <div class="row g-3">
    <div class="col-lg-8"><div class="card panel h-100"><div class="card-body"><h6 class="fw-bold">Sales – Last 7 Days</h6><div style="height:290px"><canvas id="c7"></canvas></div></div></div></div>
    <div class="col-lg-4"><div class="card panel h-100"><div class="card-body"><h6 class="fw-bold">Low-Stock Alerts</h6>${lowList(low, stockView)}</div></div></div>
    <div class="col-12"><div class="card panel"><div class="card-body"><h6 class="fw-bold">Recent Transactions</h6>${recentTable(recent.data)}</div></div></div>
  </div>`;

  // chart
  const labels = [], data = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(wk0); d.setDate(wk0.getDate() + i); labels.push(d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }));
    data.push(sum(S.filter(s => ymd(new Date(s.created_at)) === ymd(d)), s => s.total));
  }
  const dark = document.documentElement.getAttribute('data-bs-theme') === 'dark';
  const txt = dark ? '#adb5bd' : '#495057';
  chart?.destroy();
  chart = new Chart(el.querySelector('#c7'), {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Sales', data, backgroundColor: '#FF7A00', borderRadius: 6 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
      scales: { x: { ticks: { color: txt }, grid: { display: false } }, y: { beginAtZero: true, ticks: { color: txt }, grid: { color: dark ? '#343a40' : '#e9ecef' } } } },
  });
}

function lowList(low, allowed) {
  if (!allowed) return '<p class="text-muted small mb-0">Stock alerts are visible to inventory and management roles.</p>';
  if (!low.length) return '<p class="text-success mb-0"><i class="bi bi-check-circle"></i> All stock levels are healthy.</p>';
  return `<div class="table-responsive"><table class="table table-sm align-middle mb-0"><tbody>${low.slice(0, 30).map(p =>
    `<tr><td>${esc(p.name)}<div class="small text-muted">${esc(p.sku)}</div></td><td class="text-end"><span class="badge text-bg-${Number(p.stock_qty) <= 0 ? 'danger' : 'warning'}">${Number(p.stock_qty)} left</span></td></tr>`).join('')}</tbody></table></div>`;
}

function recentTable(rows) {
  if (!rows.length) return '<p class="text-muted mb-0">No transactions yet. Sales will appear here once the POS (Stage 3) is in use.</p>';
  return `<div class="table-responsive"><table class="table table-hover align-middle mb-0"><thead><tr><th>Receipt</th><th>Date</th><th>Status</th><th class="text-end">Total</th></tr></thead><tbody>${rows.map(r =>
    `<tr><td class="fw-semibold">${esc(r.receipt_no)}</td><td>${new Date(r.created_at).toLocaleString('en-GB')}</td>
     <td><span class="badge text-bg-${r.status === 'completed' ? 'success' : 'secondary'}">${esc(r.status)}</span></td><td class="text-end">${money(r.total)}</td></tr>`).join('')}</tbody></table></div>`;
}
