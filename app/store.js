// Porchlight Budget — Offline data store, sample dataset, and localStorage persistence.

export const STORAGE_KEY = 'porchlight_household_budget_v1';
export const DEFAULT_MONTH = '2026-11';

export const EXPENSE_CATEGORIES = [
  { id: 'Housing', label: 'Housing', color: '#1B6B53' },
  { id: 'Groceries', label: 'Groceries', color: '#3A8D71' },
  { id: 'Utilities', label: 'Utilities', color: '#3B5B8A' },
  { id: 'Transport', label: 'Transport', color: '#5A8499' },
  { id: 'Dining', label: 'Dining', color: '#C86D2D' },
  { id: 'Entertainment', label: 'Entertainment', color: '#7E5A8A' },
  { id: 'Health', label: 'Health', color: '#B84A4A' },
];

export const INCOME_CATEGORIES = [
  { id: 'Salary', label: 'Salary', color: '#1B6B53' },
  { id: 'Freelance', label: 'Freelance', color: '#2E7D6B' },
  { id: 'Other Income', label: 'Other Income', color: '#4A7C8C' },
];

const CATEGORY_COLOR_MAP = Object.fromEntries(
  [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].map((c) => [c.id, c.color])
);

export function getCategoryColor(category) {
  return CATEGORY_COLOR_MAP[category] || '#64748B';
}

export function createSeedState() {
  return {
    selectedMonth: DEFAULT_MONTH,
    householdName: 'Maple Street Household',
    transactions: [
      // November 2026 — Income ($4,550 total: $4,200 Salary + $350 Freelance)
      {
        id: 'tx-202611-01',
        date: '2026-11-01',
        type: 'income',
        category: 'Salary',
        description: 'Monthly Household Salary Payroll',
        account: 'Checking',
        amount: 4200,
      },
      {
        id: 'tx-202611-02',
        date: '2026-11-12',
        type: 'income',
        category: 'Freelance',
        description: 'Freelance Web & Brand Consultation',
        account: 'Checking',
        amount: 350,
      },

      // November 2026 — Housing ($1,200)
      {
        id: 'tx-202611-03',
        date: '2026-11-01',
        type: 'expense',
        category: 'Housing',
        description: 'Maple Street Apartment Rent',
        account: 'Checking',
        amount: 1200,
      },

      // November 2026 — Groceries ($520)
      {
        id: 'tx-202611-04',
        date: '2026-11-03',
        type: 'expense',
        category: 'Groceries',
        description: 'Fresh Market — Weekly Produce & Pantry',
        account: 'Debit Card',
        amount: 168,
      },
      {
        id: 'tx-202611-05',
        date: '2026-11-10',
        type: 'expense',
        category: 'Groceries',
        description: 'Greenleaf Co-op — Weekly Groceries',
        account: 'Debit Card',
        amount: 142,
      },
      {
        id: 'tx-202611-06',
        date: '2026-11-17',
        type: 'expense',
        category: 'Groceries',
        description: 'Neighborhood Market — Family Staples',
        account: 'Debit Card',
        amount: 126,
      },
      {
        id: 'tx-202611-07',
        date: '2026-11-24',
        type: 'expense',
        category: 'Groceries',
        description: 'Corner Bakery & Baking Supplies',
        account: 'Debit Card',
        amount: 84,
      },

      // November 2026 — Transport ($180)
      {
        id: 'tx-202611-08',
        date: '2026-11-04',
        type: 'expense',
        category: 'Transport',
        description: 'Metro Transit Monthly Commuter Pass',
        account: 'Credit Card',
        amount: 95,
      },
      {
        id: 'tx-202611-09',
        date: '2026-11-15',
        type: 'expense',
        category: 'Transport',
        description: 'Fuel Station — Regular Unleaded',
        account: 'Credit Card',
        amount: 52,
      },
      {
        id: 'tx-202611-10',
        date: '2026-11-22',
        type: 'expense',
        category: 'Transport',
        description: 'Downtown Garage Parking & Bridge Tolls',
        account: 'Credit Card',
        amount: 33,
      },

      // November 2026 — Utilities ($210)
      {
        id: 'tx-202611-11',
        date: '2026-11-05',
        type: 'expense',
        category: 'Utilities',
        description: 'City Electric & Natural Gas',
        account: 'Checking',
        amount: 112,
      },
      {
        id: 'tx-202611-12',
        date: '2026-11-08',
        type: 'expense',
        category: 'Utilities',
        description: 'Fiber Home Internet Plan',
        account: 'Checking',
        amount: 65,
      },
      {
        id: 'tx-202611-13',
        date: '2026-11-18',
        type: 'expense',
        category: 'Utilities',
        description: 'Municipal Water & Waste Service',
        account: 'Checking',
        amount: 33,
      },

      // November 2026 — Dining ($160)
      {
        id: 'tx-202611-14',
        date: '2026-11-06',
        type: 'expense',
        category: 'Dining',
        description: 'Friday Dinner at Cedar Bistro',
        account: 'Credit Card',
        amount: 74,
      },
      {
        id: 'tx-202611-15',
        date: '2026-11-14',
        type: 'expense',
        category: 'Dining',
        description: 'Saturday Coffee & Pastries',
        account: 'Debit Card',
        amount: 28,
      },
      {
        id: 'tx-202611-16',
        date: '2026-11-21',
        type: 'expense',
        category: 'Dining',
        description: 'Family Takeout — Lantern Noodle House',
        account: 'Credit Card',
        amount: 58,
      },

      // November 2026 — Entertainment ($120)
      {
        id: 'tx-202611-17',
        date: '2026-11-09',
        type: 'expense',
        category: 'Entertainment',
        description: 'Streaming & Music Family Bundle',
        account: 'Credit Card',
        amount: 34,
      },
      {
        id: 'tx-202611-18',
        date: '2026-11-16',
        type: 'expense',
        category: 'Entertainment',
        description: 'Civic Cinema — Evening Movie Tickets',
        account: 'Credit Card',
        amount: 48,
      },
      {
        id: 'tx-202611-19',
        date: '2026-11-23',
        type: 'expense',
        category: 'Entertainment',
        description: 'Local Bookstore & Board Game Night',
        account: 'Debit Card',
        amount: 38,
      },

      // November 2026 — Health ($90)
      {
        id: 'tx-202611-20',
        date: '2026-11-11',
        type: 'expense',
        category: 'Health',
        description: 'Community Pharmacy — Prescriptions',
        account: 'Debit Card',
        amount: 35,
      },
      {
        id: 'tx-202611-21',
        date: '2026-11-19',
        type: 'expense',
        category: 'Health',
        description: 'Neighborhood Fitness & Swim Pass',
        account: 'Credit Card',
        amount: 55,
      },

      // October 2026 — Prior month real transactions for month comparison
      {
        id: 'tx-202610-01',
        date: '2026-10-01',
        type: 'income',
        category: 'Salary',
        description: 'Monthly Household Salary Payroll',
        account: 'Checking',
        amount: 4200,
      },
      {
        id: 'tx-202610-02',
        date: '2026-10-16',
        type: 'income',
        category: 'Freelance',
        description: 'Weekend Photography Workshop',
        account: 'Checking',
        amount: 150,
      },
      {
        id: 'tx-202610-03',
        date: '2026-10-01',
        type: 'expense',
        category: 'Housing',
        description: 'Maple Street Apartment Rent',
        account: 'Checking',
        amount: 1200,
      },
      {
        id: 'tx-202610-04',
        date: '2026-10-07',
        type: 'expense',
        category: 'Groceries',
        description: 'Fresh Market & Co-op Monthly Groceries',
        account: 'Debit Card',
        amount: 545,
      },
      {
        id: 'tx-202610-05',
        date: '2026-10-08',
        type: 'expense',
        category: 'Utilities',
        description: 'Electric, Fiber Internet & Water',
        account: 'Checking',
        amount: 215,
      },
      {
        id: 'tx-202610-06',
        date: '2026-10-12',
        type: 'expense',
        category: 'Transport',
        description: 'Transit Pass & Fuel',
        account: 'Credit Card',
        amount: 195,
      },
      {
        id: 'tx-202610-07',
        date: '2026-10-18',
        type: 'expense',
        category: 'Dining',
        description: 'Autumn Dinner & Coffee Outings',
        account: 'Credit Card',
        amount: 175,
      },
      {
        id: 'tx-202610-08',
        date: '2026-10-20',
        type: 'expense',
        category: 'Entertainment',
        description: 'Streaming Bundle & Concert Tickets',
        account: 'Credit Card',
        amount: 125,
      },
      {
        id: 'tx-202610-09',
        date: '2026-10-25',
        type: 'expense',
        category: 'Health',
        description: 'Fitness Pass & Dental Supplies',
        account: 'Debit Card',
        amount: 85,
      },
    ],

    // Monthly category spending limits (USD)
    budgets: [
      { id: 'bg-housing', category: 'Housing', limit: 1200 },
      { id: 'bg-groceries', category: 'Groceries', limit: 550 },
      { id: 'bg-utilities', category: 'Utilities', limit: 220 },
      { id: 'bg-transport', category: 'Transport', limit: 200 },
      { id: 'bg-dining', category: 'Dining', limit: 150 },
      { id: 'bg-entertainment', category: 'Entertainment', limit: 140 },
      { id: 'bg-health', category: 'Health', limit: 120 },
    ],

    // Recurring household bills
    bills: [
      {
        id: 'bill-01',
        name: 'Maple Street Apartment Rent',
        category: 'Housing',
        dueDate: '2026-11-01',
        amount: 1200,
        paid: true,
        autopay: true,
        frequency: 'Monthly',
      },
      {
        id: 'bill-02',
        name: 'City Electric & Natural Gas',
        category: 'Utilities',
        dueDate: '2026-11-05',
        amount: 112,
        paid: true,
        autopay: true,
        frequency: 'Monthly',
      },
      {
        id: 'bill-03',
        name: 'Fiber Home Internet',
        category: 'Utilities',
        dueDate: '2026-11-08',
        amount: 65,
        paid: true,
        autopay: true,
        frequency: 'Monthly',
      },
      {
        id: 'bill-04',
        name: 'Streaming & Music Bundle',
        category: 'Entertainment',
        dueDate: '2026-11-09',
        amount: 34,
        paid: true,
        autopay: true,
        frequency: 'Monthly',
      },
      {
        id: 'bill-05',
        name: 'Municipal Water & Waste',
        category: 'Utilities',
        dueDate: '2026-11-18',
        amount: 33,
        paid: true,
        autopay: false,
        frequency: 'Monthly',
      },
      {
        id: 'bill-06',
        name: 'Family Mobile Phone Plan',
        category: 'Utilities',
        dueDate: '2026-11-29',
        amount: 68,
        paid: false,
        autopay: false,
        frequency: 'Monthly',
      },
      {
        id: 'bill-07',
        name: "Renter's & Auto Insurance",
        category: 'Housing',
        dueDate: '2026-11-30',
        amount: 135,
        paid: false,
        autopay: true,
        frequency: 'Monthly',
      },
      {
        id: 'bill-08',
        name: 'Neighborhood Fitness Renewal',
        category: 'Health',
        dueDate: '2026-12-03',
        amount: 55,
        paid: false,
        autopay: true,
        frequency: 'Monthly',
      },
    ],

    // Savings goals
    goals: [
      {
        id: 'goal-01',
        name: '6-Month Emergency Fund',
        target: 12000,
        saved: 8650,
        monthlyPlan: 500,
        targetDate: '2027-06-30',
        note: 'High-yield savings reserve for household security',
      },
      {
        id: 'goal-02',
        name: 'Summer Coastal Road Trip',
        target: 2400,
        saved: 1680,
        monthlyPlan: 200,
        targetDate: '2027-07-15',
        note: 'Lodging, fuel, and national park passes',
      },
      {
        id: 'goal-03',
        name: 'Kitchen Appliance Upgrade',
        target: 1800,
        saved: 1120,
        monthlyPlan: 250,
        targetDate: '2027-03-01',
        note: 'Energy-efficient dishwasher and induction range',
      },
      {
        id: 'goal-04',
        name: 'Holiday Gifts & Hosting',
        target: 900,
        saved: 780,
        monthlyPlan: 120,
        targetDate: '2026-12-15',
        note: 'Family gifts and December dinner hosting',
      },
    ],

    // Earlier 2026 monthly history for 6-month trend chart (Jun-Sep)
    history: [
      { month: '2026-06', income: 4200, spending: 2610 },
      { month: '2026-07', income: 4450, spending: 2740 },
      { month: '2026-08', income: 4200, spending: 2590 },
      { month: '2026-09', income: 4600, spending: 2680 },
    ],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedState();
      saveState(seeded);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.transactions) || !Array.isArray(parsed.budgets)) {
      const seeded = createSeedState();
      saveState(seeded);
      return seeded;
    }
    if (!parsed.selectedMonth) parsed.selectedMonth = DEFAULT_MONTH;
    if (!Array.isArray(parsed.bills)) parsed.bills = createSeedState().bills;
    if (!Array.isArray(parsed.goals)) parsed.goals = createSeedState().goals;
    if (!Array.isArray(parsed.history)) parsed.history = createSeedState().history;
    return parsed;
  } catch {
    return createSeedState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in private browsing modes
  }
}

export function resetState() {
  const fresh = createSeedState();
  saveState(fresh);
  return fresh;
}

export function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatUSD(amount, options = {}) {
  const num = Number(amount) || 0;
  const decimals = options.decimals ?? (Number.isInteger(num) ? 0 : 2);
  const abs = Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  if (num < 0) return `-$${abs}`;
  if (options.showPlus && num > 0) return `+$${abs}`;
  return `$${abs}`;
}

export function formatMonthLabel(ym, style = 'long') {
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return 'All Months';
  const [y, m] = ym.split('-').map(Number);
  const namesLong = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const namesShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (style === 'short') return namesShort[m - 1] || ym;
  if (style === 'compact') return `${namesShort[m - 1]} ${y}`;
  return `${namesLong[m - 1]} ${y}`;
}

export function formatDateShort(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
  const [, m, d] = iso.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[m - 1]} ${d}`;
}

export function getMonthTransactions(state, month = state.selectedMonth) {
  return state.transactions
    .filter((tx) => !month || tx.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export function getMonthlySummary(state, month = state.selectedMonth) {
  const txs = getMonthTransactions(state, month);
  let income = 0;
  let spending = 0;
  const spendingByCategory = {};

  for (const tx of txs) {
    const val = Number(tx.amount) || 0;
    if (tx.type === 'income') {
      income += val;
    } else {
      spending += val;
      spendingByCategory[tx.category] = (spendingByCategory[tx.category] || 0) + val;
    }
  }

  const balance = income - spending;
  const savingsRate = income > 0 ? (balance / income) * 100 : 0;

  return {
    month,
    income,
    spending,
    balance,
    savingsRate,
    spendingByCategory,
    transactionCount: txs.length,
  };
}

export function getBudgetRows(state, month = state.selectedMonth) {
  const { spendingByCategory } = getMonthlySummary(state, month);
  const seen = new Set();
  const rows = [];

  for (const b of state.budgets) {
    seen.add(b.category);
    const spent = spendingByCategory[b.category] || 0;
    const limit = Number(b.limit) || 0;
    const remaining = limit - spent;
    const pct = limit > 0 ? (spent / limit) * 100 : spent > 0 ? 100 : 0;
    const status = spent > limit ? 'over' : pct >= 90 && spent < limit ? 'warn' : 'ok';
    rows.push({
      id: b.id,
      category: b.category,
      color: getCategoryColor(b.category),
      limit,
      spent,
      remaining,
      pct,
      status,
    });
  }

  // Include any ad-hoc spending category not yet in budgets
  for (const [cat, spent] of Object.entries(spendingByCategory)) {
    if (!seen.has(cat)) {
      rows.push({
        id: `adhoc-${cat}`,
        category: cat,
        color: getCategoryColor(cat),
        limit: 0,
        spent,
        remaining: -spent,
        pct: 100,
        status: 'over',
      });
    }
  }

  return rows;
}

export function getSixMonthSeries(state) {
  // Combine baseline history (Jun-Sep) with live transaction totals for Oct & Nov (and any newer months)
  const monthMap = new Map();
  for (const h of state.history) {
    monthMap.set(h.month, { month: h.month, income: h.income, spending: h.spending });
  }

  const txMonths = new Set(state.transactions.map((t) => t.date.slice(0, 7)));
  txMonths.add(DEFAULT_MONTH);
  if (state.selectedMonth) txMonths.add(state.selectedMonth);

  for (const ym of txMonths) {
    const sum = getMonthlySummary(state, ym);
    // Replace baseline if actual transactions exist for that month
    if (sum.transactionCount > 0 || !monthMap.has(ym)) {
      monthMap.set(ym, { month: ym, income: sum.income, spending: sum.spending });
    }
  }

  return Array.from(monthMap.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(-6)
    .map((m) => {
      const balance = m.income - m.spending;
      const savingsRate = m.income > 0 ? (balance / m.income) * 100 : 0;
      return { ...m, label: formatMonthLabel(m.month, 'short'), balance, savingsRate };
    });
}

export function getAvailableMonths(state) {
  const set = new Set([DEFAULT_MONTH, '2026-10']);
  for (const tx of state.transactions) {
    if (/^\d{4}-\d{2}/.test(tx.date)) set.add(tx.date.slice(0, 7));
  }
  return Array.from(set).sort().reverse();
}

export function getAllExpenseCategories(state) {
  const names = new Set(EXPENSE_CATEGORIES.map((c) => c.id));
  for (const b of state.budgets) names.add(b.category);
  for (const tx of state.transactions) {
    if (tx.type === 'expense') names.add(tx.category);
  }
  return Array.from(names);
}

export function getAllCategories(state) {
  const names = new Set([
    ...EXPENSE_CATEGORIES.map((c) => c.id),
    ...INCOME_CATEGORIES.map((c) => c.id),
  ]);
  for (const b of state.budgets) names.add(b.category);
  for (const tx of state.transactions) names.add(tx.category);
  return Array.from(names);
}

export function buildTransactionsCsv(transactions) {
  const header = ['Date', 'Type', 'Category', 'Description', 'Account', 'Amount (USD)'];
  const escapeCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [header.join(',')];
  for (const tx of transactions) {
    const signed = tx.type === 'income' ? Number(tx.amount) : -Number(tx.amount);
    lines.push(
      [tx.date, tx.type, tx.category, tx.description, tx.account || 'Checking', signed.toFixed(2)]
        .map(escapeCell)
        .join(',')
    );
  }
  return lines.join('\n');
}
