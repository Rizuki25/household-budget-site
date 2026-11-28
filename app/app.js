// Porchlight Household Budget — Router, views, forms, and interactive controllers.

import {
  INCOME_CATEGORIES,
  buildTransactionsCsv,
  formatDateShort,
  formatMonthLabel,
  formatUSD,
  getAllCategories,
  getAllExpenseCategories,
  getAvailableMonths,
  getBudgetRows,
  getCategoryColor,
  getMonthTransactions,
  getMonthlySummary,
  getSixMonthSeries,
  loadState,
  resetState,
  saveState,
  uid,
} from './store.js';

const ROUTES = ['dashboard', 'transactions', 'budgets', 'bills', 'goals', 'reports'];

let state = loadState();
let chartsModulePromise = null;

function loadChartsModule() {
  if (!chartsModulePromise) {
    chartsModulePromise = import('./charts.js');
  }
  return chartsModulePromise;
}

// Ephemeral view filter state
const txFilters = {
  search: '',
  category: 'all',
  type: 'all',
  dateFrom: '',
  dateTo: '',
};

let billFilter = 'all';

const mainEl = document.getElementById('app-main');
const modalBackdrop = document.getElementById('modal-backdrop');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const toastRegion = document.getElementById('toast-region');

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getRoute() {
  const raw = (location.hash || '#/dashboard').replace(/^#\/?/, '').split('?')[0].trim().toLowerCase();
  return ROUTES.includes(raw) ? raw : 'dashboard';
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  toastRegion.appendChild(toast);
  window.setTimeout(() => {
    toast.remove();
  }, 2600);
}

function openModal(title, html, onMount) {
  modalTitle.textContent = title;
  modalBody.innerHTML = html;
  modalBackdrop.hidden = false;
  if (typeof onMount === 'function') onMount(modalBody);
  const firstInput = modalBody.querySelector('input, select, button');
  if (firstInput) firstInput.focus();
}

function closeModal() {
  modalBackdrop.hidden = true;
  modalBody.innerHTML = '';
}

function persistAndRender(message) {
  saveState(state);
  syncChrome();
  renderRoute();
  if (message) showToast(message);
}

function syncChrome() {
  const route = getRoute();
  document.querySelectorAll('[data-route]').forEach((link) => {
    const active = link.getAttribute('data-route') === route;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  // Update month selectors
  const months = getAvailableMonths(state);
  const optionsHtml = months
    .map(
      (m) =>
        `<option value="${esc(m)}"${m === state.selectedMonth ? ' selected' : ''}>${esc(formatMonthLabel(m))}</option>`
    )
    .join('');

  const sidebarSelect = document.getElementById('month-select-sidebar');
  const mobileSelect = document.getElementById('month-select-mobile');
  if (sidebarSelect) sidebarSelect.innerHTML = optionsHtml;
  if (mobileSelect) {
    mobileSelect.innerHTML = months
      .map(
        (m) =>
          `<option value="${esc(m)}"${m === state.selectedMonth ? ' selected' : ''}>${esc(formatMonthLabel(m, 'compact'))}</option>`
      )
      .join('');
  }

  // Update navigation badges
  const unpaidCount = state.bills.filter((b) => !b.paid).length;
  const billsBadge = document.getElementById('nav-badge-bills');
  if (billsBadge) {
    billsBadge.textContent = String(unpaidCount);
    billsBadge.hidden = unpaidCount === 0;
  }

  const overCount = getBudgetRows(state).filter((b) => b.status === 'over').length;
  const budgetsBadge = document.getElementById('nav-badge-budgets');
  if (budgetsBadge) {
    budgetsBadge.textContent = String(overCount);
    budgetsBadge.hidden = overCount === 0;
  }
}

// ============================================================================
// Dashboard View
// ============================================================================

function renderDashboard() {
  const summary = getMonthlySummary(state);
  const budgets = getBudgetRows(state);
  const totalBudget = budgets.reduce((acc, b) => acc + b.limit, 0);
  const budgetPct = totalBudget > 0 ? Math.round((summary.spending / totalBudget) * 1000) / 10 : 0;
  const recentTxs = getMonthTransactions(state).slice(0, 6);
  const unpaidBills = state.bills
    .filter((b) => !b.paid)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const unpaidTotal = unpaidBills.reduce((acc, b) => acc + Number(b.amount), 0);
  const monthLabel = formatMonthLabel(state.selectedMonth);

  const incomeLines = getMonthTransactions(state)
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + Number(t.amount);
      return acc;
    }, {});
  const incomeBreakdownText = Object.entries(incomeLines)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k} ${formatUSD(v)}`)
    .join(' · ') || 'No income recorded';

  const savingsRateText = `${summary.savingsRate.toFixed(1)}%`;
  const savingsStatus =
    summary.savingsRate >= 20
      ? 'Above 20% target'
      : summary.savingsRate > 0
      ? 'Positive savings'
      : 'Deficit this month';

  mainEl.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Household Dashboard</h1>
        <p class="page-subtitle">${esc(monthLabel)} · ${esc(state.householdName)}</p>
      </div>
      <div class="header-actions">
        <a href="#/reports" class="btn btn-secondary">View Reports</a>
        <button type="button" class="btn btn-primary" data-action="open-add-tx">+ Add Transaction</button>
      </div>
    </div>

    <section class="kpi-grid" aria-label="Monthly Financial Summary">
      <article class="kpi-card kpi-income">
        <div class="kpi-label">Total Income</div>
        <div class="kpi-value positive">${esc(formatUSD(summary.income))}</div>
        <div class="kpi-meta">${esc(incomeBreakdownText)}</div>
      </article>

      <article class="kpi-card kpi-spending">
        <div class="kpi-label">Total Spending</div>
        <div class="kpi-value">${esc(formatUSD(summary.spending))}</div>
        <div class="kpi-meta">${esc(budgetPct)}% of ${esc(formatUSD(totalBudget))} monthly budget</div>
      </article>

      <article class="kpi-card kpi-balance">
        <div class="kpi-label">Monthly Balance</div>
        <div class="kpi-value ${summary.balance >= 0 ? 'positive' : 'negative'}">${esc(formatUSD(summary.balance, { showPlus: true }))}</div>
        <div class="kpi-meta">${summary.balance >= 0 ? 'Net surplus available to save' : 'Spending exceeds income'}</div>
      </article>

      <article class="kpi-card kpi-rate">
        <div class="kpi-label">Savings Rate</div>
        <div class="kpi-value">${esc(savingsRateText)}</div>
        <div class="kpi-meta">${esc(savingsStatus)}</div>
      </article>
    </section>

    <div class="dashboard-grid">
      <div class="stack">
        <section class="card">
          <div class="card-header">
            <h2 class="card-title">Monthly Budgets by Category</h2>
            <a href="#/budgets" class="card-link">Manage Budgets &rarr;</a>
          </div>
          <div class="budget-list">
            ${budgets
              .map((b) => {
                const barWidth = Math.min(100, Math.round(b.pct));
                const statusClass = b.status === 'over' ? 'status-over' : b.status === 'warn' ? 'status-warn' : '';
                const rightLabel =
                  b.remaining < 0
                    ? `<span style="color:var(--accent-danger);font-weight:600">${esc(formatUSD(Math.abs(b.remaining)))} over</span>`
                    : `<span class="cell-secondary">${esc(formatUSD(b.remaining))} left</span>`;
                return `
                  <div class="budget-mini-row">
                    <div class="budget-mini-top">
                      <span class="cat-label">
                        <span class="cat-dot" style="background:${esc(b.color)}"></span>
                        ${esc(b.category)}
                      </span>
                      <span class="num">
                        <strong>${esc(formatUSD(b.spent))}</strong>
                        <span class="cell-secondary">/ ${esc(formatUSD(b.limit))}</span>
                        &nbsp;·&nbsp;${rightLabel}
                      </span>
                    </div>
                    <div class="progress-track" role="progressbar" aria-valuenow="${Math.round(b.pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(b.category)} budget usage">
                      <div class="progress-fill ${statusClass}" style="width:${barWidth}%"></div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>

        <section class="card">
          <div class="card-header">
            <h2 class="card-title">Recent Transactions</h2>
            <a href="#/transactions" class="card-link">All Transactions &rarr;</a>
          </div>
          ${
            recentTxs.length === 0
              ? `<div class="empty-state"><p>No transactions recorded for ${esc(monthLabel)}.</p><button type="button" class="btn btn-primary btn-sm" data-action="open-add-tx">Add First Transaction</button></div>`
              : `
                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Description</th>
                        <th>Category</th>
                        <th class="col-amount">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${recentTxs
                        .map(
                          (tx) => `
                            <tr>
                              <td class="num col-date">${esc(formatDateShort(tx.date))}</td>
                              <td>
                                <div class="cell-primary">${esc(tx.description)}</div>
                                <div class="cell-secondary">${esc(tx.account || 'Checking')}</div>
                              </td>
                              <td>
                                <span class="pill pill-neutral">
                                  <span class="cat-dot" style="background:${esc(getCategoryColor(tx.category))}"></span>
                                  ${esc(tx.category)}
                                </span>
                              </td>
                              <td class="col-amount ${tx.type === 'income' ? 'amt-income' : 'amt-expense'}">
                                ${tx.type === 'income' ? '+' : '-'}${esc(formatUSD(tx.amount))}
                              </td>
                            </tr>
                          `
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>
              `
          }
        </section>
      </div>

      <div class="stack">
        <section class="card">
          <div class="card-header">
            <h2 class="card-title">Upcoming Unpaid Bills (${unpaidBills.length})</h2>
            <a href="#/bills" class="card-link">All Bills &rarr;</a>
          </div>
          ${
            unpaidBills.length === 0
              ? `<div class="empty-state"><p>All household bills are paid for now.</p></div>`
              : `
                <div class="compact-list">
                  ${unpaidBills
                    .slice(0, 4)
                    .map(
                      (bill) => `
                        <div class="compact-item">
                          <div class="compact-item-info">
                            <div class="cell-primary">${esc(bill.name)}</div>
                            <div class="cell-secondary">Due ${esc(formatDateShort(bill.dueDate))} · ${esc(bill.category)}</div>
                          </div>
                          <div class="compact-item-right">
                            <strong class="num">${esc(formatUSD(bill.amount))}</strong>
                            <button type="button" class="btn btn-soft btn-xs" data-action="toggle-bill" data-id="${esc(bill.id)}">Mark Paid</button>
                          </div>
                        </div>
                      `
                    )
                    .join('')}
                </div>
                <p class="page-subtitle" style="margin-top:12px;">
                  Total remaining unpaid: <strong class="num">${esc(formatUSD(unpaidTotal))}</strong>
                </p>
              `
          }
        </section>

        <section class="card">
          <div class="card-header">
            <h2 class="card-title">Savings Goals</h2>
            <a href="#/goals" class="card-link">Manage Goals &rarr;</a>
          </div>
          <div class="budget-list">
            ${state.goals
              .map((g) => {
                const pct = g.target > 0 ? Math.min(100, (g.saved / g.target) * 100) : 0;
                return `
                  <div class="budget-mini-row">
                    <div class="budget-mini-top">
                      <span class="cell-primary">${esc(g.name)}</span>
                      <span class="num">
                        <strong>${esc(formatUSD(g.saved))}</strong>
                        <span class="cell-secondary">/ ${esc(formatUSD(g.target))} (${pct.toFixed(0)}%)</span>
                      </span>
                    </div>
                    <div class="progress-track">
                      <div class="progress-fill" style="width:${pct.toFixed(1)}%"></div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>
      </div>
    </div>
  `;
}

// ============================================================================
// Transactions View
// ============================================================================

function getFilteredTransactions() {
  const q = txFilters.search.trim().toLowerCase();
  return getMonthTransactions(state)
    .filter((tx) => {
      if (txFilters.category !== 'all' && tx.category !== txFilters.category) return false;
      if (txFilters.type !== 'all' && tx.type !== txFilters.type) return false;
      if (txFilters.dateFrom && tx.date < txFilters.dateFrom) return false;
      if (txFilters.dateTo && tx.date > txFilters.dateTo) return false;
      if (q) {
        const hay = `${tx.description} ${tx.category} ${tx.account || ''} ${tx.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
}

function renderTransactionsResults() {
  const container = document.getElementById('tx-results');
  const clearBtn = document.querySelector('[data-action="clear-tx-filters"]');
  if (!container) return;

  const monthLabel = formatMonthLabel(state.selectedMonth);
  const rows = getFilteredTransactions();
  let sumIncome = 0;
  let sumExpense = 0;
  for (const r of rows) {
    if (r.type === 'income') sumIncome += Number(r.amount);
    else sumExpense += Number(r.amount);
  }
  const net = sumIncome - sumExpense;
  const hasFilters =
    txFilters.search ||
    txFilters.category !== 'all' ||
    txFilters.type !== 'all' ||
    txFilters.dateFrom ||
    txFilters.dateTo;

  if (clearBtn) clearBtn.disabled = !hasFilters;

  container.innerHTML = `
    <div class="summary-strip">
      <span>Showing <strong>${rows.length}</strong> ${rows.length === 1 ? 'transaction' : 'transactions'} in ${esc(monthLabel)}</span>
      <div class="summary-metrics num">
        <span>Income: <strong class="amt-income">${esc(formatUSD(sumIncome))}</strong></span>
        <span>Spending: <strong>${esc(formatUSD(sumExpense))}</strong></span>
        <span>Net: <strong class="${net >= 0 ? 'amt-income' : ''}">${esc(formatUSD(net, { showPlus: true }))}</strong></span>
      </div>
    </div>

    ${
      rows.length === 0
        ? `<div class="empty-state"><p>No transactions match your current filters.</p><button type="button" class="btn btn-secondary btn-sm" data-action="clear-tx-filters">Reset Filters</button></div>`
        : `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th class="hide-mobile">Account</th>
                  <th class="col-amount">Amount</th>
                  <th class="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${rows
                  .map(
                    (tx) => `
                      <tr>
                        <td class="num col-date">${esc(tx.date)}</td>
                        <td>
                          <div class="cell-primary">${esc(tx.description)}</div>
                        </td>
                        <td>
                          <span class="pill pill-neutral">
                            <span class="cat-dot" style="background:${esc(getCategoryColor(tx.category))}"></span>
                            ${esc(tx.category)}
                          </span>
                        </td>
                        <td class="hide-mobile cell-secondary">${esc(tx.account || 'Checking')}</td>
                        <td class="col-amount ${tx.type === 'income' ? 'amt-income' : 'amt-expense'}">
                          ${tx.type === 'income' ? '+' : '-'}${esc(formatUSD(tx.amount))}
                        </td>
                        <td class="col-actions">
                          <button type="button" class="btn btn-ghost btn-xs" data-action="edit-tx" data-id="${esc(tx.id)}">Edit</button>
                          <button type="button" class="btn btn-danger-ghost btn-xs" data-action="delete-tx" data-id="${esc(tx.id)}">Delete</button>
                        </td>
                      </tr>
                    `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `
    }
  `;
}

function renderTransactions() {
  const categories = getAllCategories(state);
  const monthLabel = formatMonthLabel(state.selectedMonth);

  mainEl.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Transactions</h1>
        <p class="page-subtitle">${esc(monthLabel)} · Search, filter, add, edit, and manage household income and spending entries.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-secondary" data-action="export-csv">Export CSV</button>
        <button type="button" class="btn btn-primary" data-action="open-add-tx">+ Add Transaction</button>
      </div>
    </div>

    <section class="card">
      <div class="filter-bar">
        <div class="filter-field">
          <label for="tx-search">Search</label>
          <input id="tx-search" class="input" type="search" placeholder="Search merchant or note..." value="${esc(txFilters.search)}" />
        </div>

        <div class="filter-field">
          <label for="tx-category">Category</label>
          <select id="tx-category" class="select-input">
            <option value="all"${txFilters.category === 'all' ? ' selected' : ''}>All Categories</option>
            ${categories
              .map(
                (c) => `<option value="${esc(c)}"${txFilters.category === c ? ' selected' : ''}>${esc(c)}</option>`
              )
              .join('')}
          </select>
        </div>

        <div class="filter-field">
          <label for="tx-type">Type</label>
          <select id="tx-type" class="select-input">
            <option value="all"${txFilters.type === 'all' ? ' selected' : ''}>All Types</option>
            <option value="income"${txFilters.type === 'income' ? ' selected' : ''}>Income</option>
            <option value="expense"${txFilters.type === 'expense' ? ' selected' : ''}>Spending</option>
          </select>
        </div>

        <div class="filter-field">
          <label for="tx-date-from">From Date</label>
          <input id="tx-date-from" class="input" type="date" value="${esc(txFilters.dateFrom)}" />
        </div>

        <div class="filter-field">
          <label for="tx-date-to">To Date</label>
          <input id="tx-date-to" class="input" type="date" value="${esc(txFilters.dateTo)}" />
        </div>

        <button type="button" class="btn btn-ghost" data-action="clear-tx-filters">Clear</button>
      </div>

      <div id="tx-results"></div>
    </section>
  `;

  renderTransactionsResults();

  document.getElementById('tx-search')?.addEventListener('input', (e) => {
    txFilters.search = e.target.value;
    renderTransactionsResults();
  });
  document.getElementById('tx-category')?.addEventListener('change', (e) => {
    txFilters.category = e.target.value;
    renderTransactionsResults();
  });
  document.getElementById('tx-type')?.addEventListener('change', (e) => {
    txFilters.type = e.target.value;
    renderTransactionsResults();
  });
  document.getElementById('tx-date-from')?.addEventListener('change', (e) => {
    txFilters.dateFrom = e.target.value;
    renderTransactionsResults();
  });
  document.getElementById('tx-date-to')?.addEventListener('change', (e) => {
    txFilters.dateTo = e.target.value;
    renderTransactionsResults();
  });
}

// ============================================================================
// Budgets View
// ============================================================================

function renderBudgets() {
  const rows = getBudgetRows(state);
  const totalLimit = rows.reduce((acc, r) => acc + r.limit, 0);
  const totalSpent = rows.reduce((acc, r) => acc + r.spent, 0);
  const totalRemaining = totalLimit - totalSpent;
  const totalPct = totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0;
  const overRows = rows.filter((r) => r.status === 'over');
  const monthLabel = formatMonthLabel(state.selectedMonth);

  mainEl.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Monthly Budgets</h1>
        <p class="page-subtitle">Track spending limits by category for ${esc(monthLabel)}.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-primary" data-action="open-add-budget">+ Add Budget Category</button>
      </div>
    </div>

    ${
      overRows.length > 0
        ? `
          <div class="alert-banner" role="status">
            <span>
              <strong>Budget Alert:</strong>
              ${overRows
                .map((r) => `${esc(r.category)} is ${esc(formatUSD(Math.abs(r.remaining)))} over its ${esc(formatUSD(r.limit))} limit`)
                .join(' · ')}
            </span>
          </div>
        `
        : ''
    }

    <section class="card" style="margin-bottom:16px;">
      <div class="budget-numbers" style="margin-bottom:8px;">
        <div>
          <div class="kpi-label">Total Monthly Spending vs. Limit</div>
          <div class="budget-spent num" style="margin-top:4px;">
            ${esc(formatUSD(totalSpent))}
            <span class="budget-limit-text">of ${esc(formatUSD(totalLimit))} budgeted (${totalPct.toFixed(1)}%)</span>
          </div>
        </div>
        <div class="num" style="font-weight:700;color:${totalRemaining >= 0 ? 'var(--accent-primary)' : 'var(--accent-danger)'}">
          ${totalRemaining >= 0 ? `${esc(formatUSD(totalRemaining))} remaining` : `${esc(formatUSD(Math.abs(totalRemaining)))} over`}
        </div>
      </div>
      <div class="progress-track progress-track-lg">
        <div class="progress-fill ${totalPct > 100 ? 'status-over' : totalPct >= 90 ? 'status-warn' : ''}" style="width:${Math.min(100, totalPct).toFixed(1)}%"></div>
      </div>
    </section>

    <section class="budget-cards-grid" aria-label="Category Budgets">
      ${rows
        .map((r) => {
          const pillClass = r.status === 'over' ? 'pill-over' : r.status === 'warn' ? 'pill-warn' : 'pill-ok';
          const pillText = r.status === 'over' ? 'Over Budget' : r.status === 'warn' ? 'Near Limit' : 'On Track';
          const fillClass = r.status === 'over' ? 'status-over' : r.status === 'warn' ? 'status-warn' : '';
          return `
            <article class="card budget-card">
              <div class="budget-card-top">
                <span class="cat-label">
                  <span class="cat-dot" style="background:${esc(r.color)}"></span>
                  ${esc(r.category)}
                </span>
                <span class="pill ${pillClass}">${pillText}</span>
              </div>

              <div class="budget-numbers num">
                <div>
                  <span class="budget-spent">${esc(formatUSD(r.spent))}</span>
                  <span class="budget-limit-text">spent of ${esc(formatUSD(r.limit))}</span>
                </div>
                <strong>${r.pct.toFixed(0)}%</strong>
              </div>

              <div class="progress-track progress-track-lg" role="progressbar" aria-valuenow="${Math.round(r.pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(r.category)} progress">
                <div class="progress-fill ${fillClass}" style="width:${Math.min(100, r.pct).toFixed(1)}%"></div>
              </div>

              <div class="budget-card-footer">
                <span class="num" style="font-weight:600;color:${r.remaining < 0 ? 'var(--accent-danger)' : 'var(--text-secondary)'}">
                  ${r.remaining < 0 ? `${esc(formatUSD(Math.abs(r.remaining)))} over limit` : `${esc(formatUSD(r.remaining))} remaining`}
                </span>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn btn-ghost btn-xs" data-action="filter-by-cat" data-category="${esc(r.category)}">Transactions</button>
                  <button type="button" class="btn btn-secondary btn-xs" data-action="edit-budget" data-category="${esc(r.category)}" data-limit="${esc(r.limit)}">Edit Limit</button>
                </div>
              </div>
            </article>
          `;
        })
        .join('')}
    </section>
  `;
}

// ============================================================================
// Bills View
// ============================================================================

function renderBills() {
  const totalBills = state.bills.reduce((acc, b) => acc + Number(b.amount), 0);
  const paidBills = state.bills.filter((b) => b.paid);
  const unpaidBills = state.bills.filter((b) => !b.paid);
  const paidTotal = paidBills.reduce((acc, b) => acc + Number(b.amount), 0);
  const unpaidTotal = unpaidBills.reduce((acc, b) => acc + Number(b.amount), 0);

  const visible = state.bills
    .filter((b) => (billFilter === 'paid' ? b.paid : billFilter === 'unpaid' ? !b.paid : true))
    .sort((a, b) => Number(a.paid) - Number(b.paid) || a.dueDate.localeCompare(b.dueDate));

  mainEl.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Recurring Bills</h1>
        <p class="page-subtitle">Stay ahead of rent, utilities, and subscriptions with due dates and payment status.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-primary" data-action="open-add-bill">+ Add Bill</button>
      </div>
    </div>

    <section class="kpi-grid kpi-grid-3">
      <article class="kpi-card kpi-balance">
        <div class="kpi-label">Total Scheduled Bills</div>
        <div class="kpi-value">${esc(formatUSD(totalBills))}</div>
        <div class="kpi-meta">${state.bills.length} recurring household bills</div>
      </article>
      <article class="kpi-card kpi-income">
        <div class="kpi-label">Paid</div>
        <div class="kpi-value positive">${esc(formatUSD(paidTotal))}</div>
        <div class="kpi-meta">${paidBills.length} bills settled</div>
      </article>
      <article class="kpi-card kpi-spending">
        <div class="kpi-label">Unpaid Due</div>
        <div class="kpi-value">${esc(formatUSD(unpaidTotal))}</div>
        <div class="kpi-meta">${unpaidBills.length} bills awaiting payment</div>
      </article>
    </section>

    <section class="card">
      <div class="segment-tabs" role="tablist" aria-label="Filter bills by status">
        <button type="button" class="segment-tab ${billFilter === 'all' ? 'active' : ''}" data-action="set-bill-filter" data-filter="all">All (${state.bills.length})</button>
        <button type="button" class="segment-tab ${billFilter === 'unpaid' ? 'active' : ''}" data-action="set-bill-filter" data-filter="unpaid">Unpaid (${unpaidBills.length})</button>
        <button type="button" class="segment-tab ${billFilter === 'paid' ? 'active' : ''}" data-action="set-bill-filter" data-filter="paid">Paid (${paidBills.length})</button>
      </div>

      ${
        visible.length === 0
          ? `<div class="empty-state"><p>No bills in this view.</p></div>`
          : `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Bill</th>
                    <th>Due Date</th>
                    <th class="hide-mobile">Category</th>
                    <th>Status</th>
                    <th class="col-amount">Amount</th>
                    <th class="col-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${visible
                    .map(
                      (bill) => `
                        <tr>
                          <td>
                            <div class="cell-primary">${esc(bill.name)}</div>
                            <div class="cell-secondary">${esc(bill.frequency || 'Monthly')}${bill.autopay ? ' · Auto-pay' : ' · Manual'}</div>
                          </td>
                          <td class="num" style="white-space:nowrap">${esc(formatDateShort(bill.dueDate))}</td>
                          <td class="hide-mobile">
                            <span class="pill pill-neutral">
                              <span class="cat-dot" style="background:${esc(getCategoryColor(bill.category))}"></span>
                              ${esc(bill.category)}
                            </span>
                          </td>
                          <td>
                            <span class="pill ${bill.paid ? 'pill-ok' : 'pill-warn'}">${bill.paid ? 'Paid' : 'Unpaid'}</span>
                          </td>
                          <td class="col-amount">${esc(formatUSD(bill.amount))}</td>
                          <td class="col-actions">
                            <button type="button" class="btn ${bill.paid ? 'btn-ghost' : 'btn-soft'} btn-xs" data-action="toggle-bill" data-id="${esc(bill.id)}">
                              ${bill.paid ? 'Mark Unpaid' : 'Mark Paid'}
                            </button>
                            <button type="button" class="btn btn-ghost btn-xs" data-action="edit-bill" data-id="${esc(bill.id)}">Edit</button>
                            <button type="button" class="btn btn-danger-ghost btn-xs" data-action="delete-bill" data-id="${esc(bill.id)}">Delete</button>
                          </td>
                        </tr>
                      `
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          `
      }
    </section>
  `;
}

// ============================================================================
// Savings Goals View
// ============================================================================

function renderGoals() {
  const totalSaved = state.goals.reduce((acc, g) => acc + Number(g.saved), 0);
  const totalTarget = state.goals.reduce((acc, g) => acc + Number(g.target), 0);
  const overallPct = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;
  const monthlyCommit = state.goals.reduce((acc, g) => acc + Number(g.monthlyPlan || 0), 0);

  mainEl.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Savings Goals</h1>
        <p class="page-subtitle">Build your household emergency reserve and milestone funds with steady contributions.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-primary" data-action="open-add-goal">+ New Savings Goal</button>
      </div>
    </div>

    <section class="kpi-grid kpi-grid-3">
      <article class="kpi-card kpi-income">
        <div class="kpi-label">Total Saved</div>
        <div class="kpi-value positive">${esc(formatUSD(totalSaved))}</div>
        <div class="kpi-meta">${overallPct.toFixed(1)}% of ${esc(formatUSD(totalTarget))} combined target</div>
      </article>
      <article class="kpi-card kpi-balance">
        <div class="kpi-label">Remaining to Targets</div>
        <div class="kpi-value">${esc(formatUSD(Math.max(0, totalTarget - totalSaved)))}</div>
        <div class="kpi-meta">Across ${state.goals.length} active household goals</div>
      </article>
      <article class="kpi-card kpi-rate">
        <div class="kpi-label">Monthly Plan</div>
        <div class="kpi-value">${esc(formatUSD(monthlyCommit))}/mo</div>
        <div class="kpi-meta">Planned recurring transfers</div>
      </article>
    </section>

    <section class="goals-grid" aria-label="Savings Goals List">
      ${state.goals
        .map((g) => {
          const pct = g.target > 0 ? Math.min(100, (g.saved / g.target) * 100) : 0;
          const remaining = Math.max(0, g.target - g.saved);
          const monthsLeft =
            remaining === 0
              ? 'Goal funded'
              : g.monthlyPlan > 0
              ? `~${Math.ceil(remaining / g.monthlyPlan)} mo at ${formatUSD(g.monthlyPlan)}/mo`
              : `${formatUSD(remaining)} to go`;
          return `
            <article class="card goal-card">
              <div class="goal-card-top">
                <div>
                  <h2 class="card-title">${esc(g.name)}</h2>
                  <p class="page-subtitle">${esc(g.note || 'Household savings milestone')}</p>
                </div>
                <span class="pill ${pct >= 100 ? 'pill-ok' : 'pill-neutral'} num">${pct.toFixed(1)}%</span>
              </div>

              <div class="budget-numbers num">
                <div>
                  <span class="budget-spent">${esc(formatUSD(g.saved))}</span>
                  <span class="budget-limit-text">saved of ${esc(formatUSD(g.target))}</span>
                </div>
                <span class="cell-secondary">${g.targetDate ? `Target ${esc(g.targetDate)}` : ''}</span>
              </div>

              <div class="progress-track progress-track-lg" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(g.name)} savings progress">
                <div class="progress-fill" style="width:${pct.toFixed(1)}%"></div>
              </div>

              <div class="cell-secondary num">${esc(monthsLeft)} · Remaining: <strong>${esc(formatUSD(remaining))}</strong></div>

              <div class="goal-actions">
                <button type="button" class="btn btn-primary btn-xs" data-action="quick-contribute" data-id="${esc(g.id)}" data-amount="100">+ $100</button>
                <button type="button" class="btn btn-soft btn-xs" data-action="open-contribute" data-id="${esc(g.id)}">Add Funds</button>
                <button type="button" class="btn btn-ghost btn-xs" data-action="edit-goal" data-id="${esc(g.id)}">Edit</button>
                <button type="button" class="btn btn-danger-ghost btn-xs" data-action="delete-goal" data-id="${esc(g.id)}">Delete</button>
              </div>
            </article>
          `;
        })
        .join('')}
    </section>
  `;
}

// ============================================================================
// Reports View (dynamically loads charts.js)
// ============================================================================

async function renderReports() {
  const summary = getMonthlySummary(state);
  const series = getSixMonthSeries(state);
  const monthLabel = formatMonthLabel(state.selectedMonth);

  const { renderMonthlyBarChart, renderCategoryDonutChart } = await loadChartsModule();

  // Bail if user navigated away while charts loaded
  if (getRoute() !== 'reports') return;

  const sortedCategories = Object.entries(summary.spendingByCategory)
    .filter(([, amt]) => amt > 0)
    .sort((a, b) => b[1] - a[1]);

  const avgIncome = series.reduce((acc, m) => acc + m.income, 0) / Math.max(series.length, 1);
  const avgSpending = series.reduce((acc, m) => acc + m.spending, 0) / Math.max(series.length, 1);
  const avgRate = avgIncome > 0 ? ((avgIncome - avgSpending) / avgIncome) * 100 : 0;

  mainEl.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Financial Reports</h1>
        <p class="page-subtitle">6-month cashflow history and ${esc(monthLabel)} spending breakdown.</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-secondary" data-action="export-csv">Export CSV</button>
        <button type="button" class="btn btn-secondary" data-action="export-json">Backup JSON</button>
      </div>
    </div>

    <section class="reports-charts-grid">
      <article class="card">
        <div class="card-header">
          <h2 class="card-title">Monthly Income vs. Spending</h2>
          <div class="chart-legend">
            <span class="legend-item"><span class="legend-swatch" style="background:#1B6B53"></span>Income</span>
            <span class="legend-item"><span class="legend-swatch" style="background:#C86D2D"></span>Spending</span>
          </div>
        </div>
        ${renderMonthlyBarChart(series)}
      </article>

      <article class="card">
        <div class="card-header">
          <h2 class="card-title">Category Breakdown (${esc(formatMonthLabel(state.selectedMonth, 'compact'))})</h2>
        </div>
        <div class="donut-layout">
          ${renderCategoryDonutChart(summary.spendingByCategory, summary.spending)}
          <div class="donut-legend-list">
            ${sortedCategories
              .map(([cat, amt]) => {
                const pct = summary.spending > 0 ? (amt / summary.spending) * 100 : 0;
                return `
                  <div class="donut-legend-row">
                    <span class="cat-label">
                      <span class="cat-dot" style="background:${esc(getCategoryColor(cat))}"></span>
                      ${esc(cat)}
                    </span>
                    <span class="donut-legend-meta num">
                      <strong>${esc(formatUSD(amt))}</strong>
                      <span class="cell-secondary">${pct.toFixed(1)}%</span>
                    </span>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </article>
    </section>

    <section class="card">
      <div class="card-header">
        <h2 class="card-title">6-Month Cashflow Summary</h2>
        <span class="cell-secondary num">6-mo avg savings rate: <strong>${avgRate.toFixed(1)}%</strong></span>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Month</th>
              <th class="col-amount">Income</th>
              <th class="col-amount">Spending</th>
              <th class="col-amount">Net Balance</th>
              <th class="col-amount">Savings Rate</th>
            </tr>
          </thead>
          <tbody>
            ${series
              .slice()
              .reverse()
              .map(
                (m) => `
                  <tr>
                    <td class="cell-primary">${esc(formatMonthLabel(m.month))}</td>
                    <td class="col-amount amt-income">${esc(formatUSD(m.income))}</td>
                    <td class="col-amount">${esc(formatUSD(m.spending))}</td>
                    <td class="col-amount ${m.balance >= 0 ? 'amt-income' : ''}">${esc(formatUSD(m.balance, { showPlus: true }))}</td>
                    <td class="col-amount">${m.savingsRate.toFixed(1)}%</td>
                  </tr>
                `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

// ============================================================================
// Modal Forms (Transactions, Budgets, Bills, Goals)
// ============================================================================

function openTransactionModal(existingId = null) {
  const tx = existingId ? state.transactions.find((t) => t.id === existingId) : null;
  const isEdit = Boolean(tx);
  const initialType = tx ? tx.type : 'expense';
  const defaultDate = tx ? tx.date : `${state.selectedMonth}-25`;

  const renderCategoryOptions = (type, selected) => {
    const list =
      type === 'income'
        ? INCOME_CATEGORIES.map((c) => c.id)
        : getAllExpenseCategories(state);
    if (selected && !list.includes(selected)) list.push(selected);
    return list
      .map((c) => `<option value="${esc(c)}"${c === selected ? ' selected' : ''}>${esc(c)}</option>`)
      .join('');
  };

  openModal(
    isEdit ? 'Edit Transaction' : 'Add Transaction',
    `
      <form class="form-grid" id="tx-form">
        <div class="form-row-2">
          <div class="form-field">
            <label for="f-tx-type">Type</label>
            <select id="f-tx-type" class="select-input" name="type">
              <option value="expense"${initialType === 'expense' ? ' selected' : ''}>Spending</option>
              <option value="income"${initialType === 'income' ? ' selected' : ''}>Income</option>
            </select>
          </div>
          <div class="form-field">
            <label for="f-tx-amount">Amount (USD)</label>
            <input id="f-tx-amount" class="input" name="amount" type="number" step="0.01" min="0.01" required value="${tx ? esc(tx.amount) : ''}" placeholder="0.00" />
          </div>
        </div>

        <div class="form-row-2">
          <div class="form-field">
            <label for="f-tx-category">Category</label>
            <select id="f-tx-category" class="select-input" name="category">
              ${renderCategoryOptions(initialType, tx ? tx.category : initialType === 'income' ? 'Salary' : 'Groceries')}
            </select>
          </div>
          <div class="form-field">
            <label for="f-tx-date">Date</label>
            <input id="f-tx-date" class="input" name="date" type="date" required value="${esc(defaultDate)}" />
          </div>
        </div>

        <div class="form-field">
          <label for="f-tx-desc">Description</label>
          <input id="f-tx-desc" class="input" name="description" type="text" required maxlength="100" value="${tx ? esc(tx.description) : ''}" placeholder="e.g., Fresh Market weekly groceries" />
        </div>

        <div class="form-field">
          <label for="f-tx-account">Account</label>
          <select id="f-tx-account" class="select-input" name="account">
            ${['Checking', 'Debit Card', 'Credit Card', 'Savings', 'Cash']
              .map(
                (acc) =>
                  `<option value="${acc}"${(tx?.account || 'Checking') === acc ? ' selected' : ''}>${acc}</option>`
              )
              .join('')}
          </select>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
          <button type="submit" class="btn btn-primary">${isEdit ? 'Save Changes' : 'Add Transaction'}</button>
        </div>
      </form>
    `,
    (root) => {
      const typeSelect = root.querySelector('#f-tx-type');
      const catSelect = root.querySelector('#f-tx-category');
      typeSelect.addEventListener('change', () => {
        catSelect.innerHTML = renderCategoryOptions(typeSelect.value, null);
      });

      root.querySelector('#tx-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const amount = Math.round(Number(fd.get('amount')) * 100) / 100;
        const description = String(fd.get('description') || '').trim();
        const date = String(fd.get('date') || '').trim();
        const type = fd.get('type') === 'income' ? 'income' : 'expense';
        const category = String(fd.get('category') || 'Groceries').trim();
        const account = String(fd.get('account') || 'Checking').trim();

        if (!description || !date || !(amount > 0)) return;

        if (isEdit) {
          tx.type = type;
          tx.amount = amount;
          tx.category = category;
          tx.date = date;
          tx.description = description;
          tx.account = account;
        } else {
          state.transactions.unshift({
            id: uid('tx'),
            date,
            type,
            category,
            description,
            account,
            amount,
          });
        }

        closeModal();
        persistAndRender(isEdit ? 'Transaction updated.' : 'Transaction added.');
      });
    }
  );
}

function openBudgetModal(category = null, currentLimit = '') {
  const isEdit = Boolean(category);
  openModal(
    isEdit ? `Edit ${category} Budget` : 'Add Budget Category',
    `
      <form class="form-grid" id="budget-form">
        <div class="form-field">
          <label for="f-bg-cat">Category Name</label>
          <input id="f-bg-cat" class="input" name="category" type="text" required maxlength="40"
            value="${esc(category || '')}" ${isEdit ? 'readonly' : ''} placeholder="e.g., Childcare, Pets, Home Maintenance" />
        </div>
        <div class="form-field">
          <label for="f-bg-limit">Monthly Limit (USD)</label>
          <input id="f-bg-limit" class="input" name="limit" type="number" step="1" min="1" required
            value="${esc(currentLimit)}" placeholder="250" />
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
          <button type="submit" class="btn btn-primary">${isEdit ? 'Save Limit' : 'Add Category'}</button>
        </div>
      </form>
    `,
    (root) => {
      root.querySelector('#budget-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const catName = String(fd.get('category') || '').trim();
        const limit = Math.round(Number(fd.get('limit')) * 100) / 100;
        if (!catName || !(limit > 0)) return;

        const existing = state.budgets.find((b) => b.category.toLowerCase() === catName.toLowerCase());
        if (existing) {
          existing.limit = limit;
        } else {
          state.budgets.push({ id: uid('bg'), category: catName, limit });
        }

        closeModal();
        persistAndRender(`${catName} monthly limit set to ${formatUSD(limit)}.`);
      });
    }
  );
}

function openBillModal(existingId = null) {
  const bill = existingId ? state.bills.find((b) => b.id === existingId) : null;
  const isEdit = Boolean(bill);
  const categories = getAllExpenseCategories(state);

  openModal(
    isEdit ? 'Edit Recurring Bill' : 'Add Recurring Bill',
    `
      <form class="form-grid" id="bill-form">
        <div class="form-field">
          <label for="f-bill-name">Bill Name</label>
          <input id="f-bill-name" class="input" name="name" type="text" required maxlength="80" value="${bill ? esc(bill.name) : ''}" placeholder="e.g., City Water & Sewer" />
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label for="f-bill-amount">Amount (USD)</label>
            <input id="f-bill-amount" class="input" name="amount" type="number" step="0.01" min="0.01" required value="${bill ? esc(bill.amount) : ''}" placeholder="65.00" />
          </div>
          <div class="form-field">
            <label for="f-bill-due">Due Date</label>
            <input id="f-bill-due" class="input" name="dueDate" type="date" required value="${bill ? esc(bill.dueDate) : `${state.selectedMonth}-28`}" />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label for="f-bill-cat">Category</label>
            <select id="f-bill-cat" class="select-input" name="category">
              ${categories
                .map((c) => `<option value="${esc(c)}"${(bill?.category || 'Utilities') === c ? ' selected' : ''}>${esc(c)}</option>`)
                .join('')}
            </select>
          </div>
          <div class="form-field">
            <label for="f-bill-freq">Frequency</label>
            <select id="f-bill-freq" class="select-input" name="frequency">
              ${['Monthly', 'Quarterly', 'Annual']
                .map((f) => `<option value="${f}"${(bill?.frequency || 'Monthly') === f ? ' selected' : ''}>${f}</option>`)
                .join('')}
            </select>
          </div>
        </div>
        <div style="display:flex;gap:18px;flex-wrap:wrap;">
          <label class="checkbox-field">
            <input type="checkbox" name="paid" ${bill?.paid ? 'checked' : ''} />
            Paid
          </label>
          <label class="checkbox-field">
            <input type="checkbox" name="autopay" ${bill?.autopay ? 'checked' : ''} />
            Auto-pay enabled
          </label>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
          <button type="submit" class="btn btn-primary">${isEdit ? 'Save Bill' : 'Add Bill'}</button>
        </div>
      </form>
    `,
    (root) => {
      root.querySelector('#bill-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const name = String(fd.get('name') || '').trim();
        const amount = Math.round(Number(fd.get('amount')) * 100) / 100;
        const dueDate = String(fd.get('dueDate') || '').trim();
        const category = String(fd.get('category') || 'Utilities').trim();
        const frequency = String(fd.get('frequency') || 'Monthly');
        const paid = fd.get('paid') === 'on';
        const autopay = fd.get('autopay') === 'on';
        if (!name || !dueDate || !(amount > 0)) return;

        if (isEdit) {
          Object.assign(bill, { name, amount, dueDate, category, frequency, paid, autopay });
        } else {
          state.bills.push({ id: uid('bill'), name, amount, dueDate, category, frequency, paid, autopay });
        }
        closeModal();
        persistAndRender(isEdit ? 'Bill updated.' : 'Recurring bill added.');
      });
    }
  );
}

function openGoalModal(existingId = null) {
  const goal = existingId ? state.goals.find((g) => g.id === existingId) : null;
  const isEdit = Boolean(goal);

  openModal(
    isEdit ? 'Edit Savings Goal' : 'New Savings Goal',
    `
      <form class="form-grid" id="goal-form">
        <div class="form-field">
          <label for="f-goal-name">Goal Name</label>
          <input id="f-goal-name" class="input" name="name" type="text" required maxlength="70" value="${goal ? esc(goal.name) : ''}" placeholder="e.g., Family Emergency Fund" />
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label for="f-goal-target">Target Amount (USD)</label>
            <input id="f-goal-target" class="input" name="target" type="number" step="1" min="1" required value="${goal ? esc(goal.target) : ''}" placeholder="5000" />
          </div>
          <div class="form-field">
            <label for="f-goal-saved">Saved So Far (USD)</label>
            <input id="f-goal-saved" class="input" name="saved" type="number" step="1" min="0" required value="${goal ? esc(goal.saved) : '0'}" placeholder="0" />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label for="f-goal-monthly">Monthly Contribution (USD)</label>
            <input id="f-goal-monthly" class="input" name="monthlyPlan" type="number" step="1" min="0" value="${goal ? esc(goal.monthlyPlan) : '200'}" />
          </div>
          <div class="form-field">
            <label for="f-goal-date">Target Date</label>
            <input id="f-goal-date" class="input" name="targetDate" type="date" value="${goal ? esc(goal.targetDate || '') : '2027-06-30'}" />
          </div>
        </div>
        <div class="form-field">
          <label for="f-goal-note">Note</label>
          <input id="f-goal-note" class="input" name="note" type="text" maxlength="100" value="${goal ? esc(goal.note || '') : ''}" placeholder="Optional purpose or account note" />
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
          <button type="submit" class="btn btn-primary">${isEdit ? 'Save Goal' : 'Create Goal'}</button>
        </div>
      </form>
    `,
    (root) => {
      root.querySelector('#goal-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const name = String(fd.get('name') || '').trim();
        const target = Math.round(Number(fd.get('target')) * 100) / 100;
        const saved = Math.max(0, Math.round(Number(fd.get('saved')) * 100) / 100);
        const monthlyPlan = Math.max(0, Math.round(Number(fd.get('monthlyPlan')) * 100) / 100);
        const targetDate = String(fd.get('targetDate') || '').trim();
        const note = String(fd.get('note') || '').trim();
        if (!name || !(target > 0)) return;

        if (isEdit) {
          Object.assign(goal, { name, target, saved, monthlyPlan, targetDate, note });
        } else {
          state.goals.push({ id: uid('goal'), name, target, saved, monthlyPlan, targetDate, note });
        }
        closeModal();
        persistAndRender(isEdit ? 'Savings goal updated.' : 'Savings goal created.');
      });
    }
  );
}

function openContributeModal(goalId) {
  const goal = state.goals.find((g) => g.id === goalId);
  if (!goal) return;
  openModal(
    `Add Funds — ${goal.name}`,
    `
      <form class="form-grid" id="contrib-form">
        <p class="page-subtitle" style="margin:0;">
          Current balance: <strong class="num">${esc(formatUSD(goal.saved))}</strong> of <strong class="num">${esc(formatUSD(goal.target))}</strong>
        </p>
        <div class="form-field">
          <label for="f-contrib-amt">Contribution Amount (USD)</label>
          <input id="f-contrib-amt" class="input" name="amount" type="number" step="1" min="1" required value="150" />
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
          <button type="submit" class="btn btn-primary">Add to Goal</button>
        </div>
      </form>
    `,
    (root) => {
      root.querySelector('#contrib-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const amt = Math.round(Number(new FormData(e.target).get('amount')) * 100) / 100;
        if (!(amt > 0)) return;
        goal.saved = Math.round((Number(goal.saved) + amt) * 100) / 100;
        closeModal();
        persistAndRender(`Added ${formatUSD(amt)} to ${goal.name}.`);
      });
    }
  );
}

// ============================================================================
// Downloads (Offline CSV / JSON Backup)
// ============================================================================

function triggerDownload(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ============================================================================
// Route Dispatcher & Global Event Delegation
// ============================================================================

function renderRoute() {
  const route = getRoute();
  syncChrome();
  switch (route) {
    case 'transactions':
      renderTransactions();
      break;
    case 'budgets':
      renderBudgets();
      break;
    case 'bills':
      renderBills();
      break;
    case 'goals':
      renderGoals();
      break;
    case 'reports':
      renderReports();
      break;
    case 'dashboard':
    default:
      renderDashboard();
      break;
  }
}

document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-action]');
  if (!target) return;
  const action = target.getAttribute('data-action');
  const id = target.getAttribute('data-id');

  switch (action) {
    case 'close-modal':
      closeModal();
      break;
    case 'open-add-tx':
      openTransactionModal(null);
      break;
    case 'edit-tx':
      openTransactionModal(id);
      break;
    case 'delete-tx': {
      const idx = state.transactions.findIndex((t) => t.id === id);
      if (idx !== -1) {
        state.transactions.splice(idx, 1);
        persistAndRender('Transaction deleted.');
      }
      break;
    }
    case 'clear-tx-filters':
      txFilters.search = '';
      txFilters.category = 'all';
      txFilters.type = 'all';
      txFilters.dateFrom = '';
      txFilters.dateTo = '';
      renderTransactions();
      break;
    case 'open-add-budget':
      openBudgetModal(null, '');
      break;
    case 'edit-budget':
      openBudgetModal(target.getAttribute('data-category'), target.getAttribute('data-limit'));
      break;
    case 'filter-by-cat':
      txFilters.category = target.getAttribute('data-category') || 'all';
      txFilters.type = 'expense';
      txFilters.search = '';
      txFilters.dateFrom = '';
      txFilters.dateTo = '';
      location.hash = '#/transactions';
      break;
    case 'open-add-bill':
      openBillModal(null);
      break;
    case 'edit-bill':
      openBillModal(id);
      break;
    case 'delete-bill': {
      const idx = state.bills.findIndex((b) => b.id === id);
      if (idx !== -1) {
        state.bills.splice(idx, 1);
        persistAndRender('Bill deleted.');
      }
      break;
    }
    case 'toggle-bill': {
      const bill = state.bills.find((b) => b.id === id);
      if (bill) {
        bill.paid = !bill.paid;
        persistAndRender(`${bill.name} marked as ${bill.paid ? 'Paid' : 'Unpaid'}.`);
      }
      break;
    }
    case 'set-bill-filter':
      billFilter = target.getAttribute('data-filter') || 'all';
      renderBills();
      break;
    case 'open-add-goal':
      openGoalModal(null);
      break;
    case 'edit-goal':
      openGoalModal(id);
      break;
    case 'delete-goal': {
      const idx = state.goals.findIndex((g) => g.id === id);
      if (idx !== -1) {
        state.goals.splice(idx, 1);
        persistAndRender('Savings goal removed.');
      }
      break;
    }
    case 'quick-contribute': {
      const goal = state.goals.find((g) => g.id === id);
      const amt = Number(target.getAttribute('data-amount')) || 100;
      if (goal) {
        goal.saved = Math.round((Number(goal.saved) + amt) * 100) / 100;
        persistAndRender(`Added ${formatUSD(amt)} to ${goal.name}.`);
      }
      break;
    }
    case 'open-contribute':
      openContributeModal(id);
      break;
    case 'export-csv': {
      const rows = getRoute() === 'transactions' ? getFilteredTransactions() : state.transactions;
      triggerDownload(`porchlight-transactions-${state.selectedMonth}.csv`, buildTransactionsCsv(rows), 'text/csv;charset=utf-8');
      showToast('CSV exported.');
      break;
    }
    case 'export-json':
      triggerDownload(`porchlight-budget-backup-${state.selectedMonth}.json`, JSON.stringify(state, null, 2), 'application/json');
      showToast('JSON backup downloaded.');
      break;
  }
});

// Static chrome controls
document.getElementById('modal-close')?.addEventListener('click', closeModal);
modalBackdrop?.addEventListener('click', (e) => {
  if (e.target === modalBackdrop) closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modalBackdrop.hidden) closeModal();
});

function handleMonthChange(e) {
  state.selectedMonth = e.target.value;
  persistAndRender(`Switched to ${formatMonthLabel(state.selectedMonth)}.`);
}

document.getElementById('month-select-sidebar')?.addEventListener('change', handleMonthChange);
document.getElementById('month-select-mobile')?.addEventListener('change', handleMonthChange);
document.getElementById('btn-mobile-add')?.addEventListener('click', () => openTransactionModal(null));

document.getElementById('btn-reset-demo')?.addEventListener('click', () => {
  openModal(
    'Reset Sample Data?',
    `
      <div class="form-grid">
        <p style="margin:0;color:var(--text-secondary);">
          This restores the default November 2026 household budget, sample transactions, recurring bills, and savings goals. Any unsaved edits will be cleared.
        </p>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" data-action="close-modal">Cancel</button>
          <button type="button" class="btn btn-primary" id="confirm-reset-btn">Restore Defaults</button>
        </div>
      </div>
    `,
    (root) => {
      root.querySelector('#confirm-reset-btn').addEventListener('click', () => {
        state = resetState();
        txFilters.search = '';
        txFilters.category = 'all';
        txFilters.type = 'all';
        txFilters.dateFrom = '';
        txFilters.dateTo = '';
        billFilter = 'all';
        closeModal();
        persistAndRender('Sample household data restored.');
      });
    }
  );
});

window.addEventListener('hashchange', renderRoute);

// Boot application
if (!location.hash) {
  location.replace('#/dashboard');
}
renderRoute();
