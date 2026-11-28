# household-budget-site

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Rizuki25/household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Rizuki25/household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

**Porchlight Budget** is a fast, offline-first household budget website in English (USD) built with vanilla HTML, CSS, and JavaScript. It requires zero build steps and zero network requests, works cleanly on desktop and phone browsers, and persists all edits to `localStorage`.

## Features

- **Dashboard**: Monthly income, spending, net balance, savings rate, category budget pulse, upcoming bills, and savings goal progress at a glance.
- **Transactions**: Add, edit, delete, search, sort, and filter transactions by category, type, and date range, plus CSV export.
- **Budgets**: Category monthly spending limits with live spent totals, remaining headroom, over-budget warnings, inline limit editing, and progress bars.
- **Bills**: Recurring household bills with due dates, amounts, paid/unpaid toggle, quick-pay ledger logging, and filtering.
- **Savings Goals**: Target amounts, saved balances, visual progress bars, quick fund contributions, and goal management.
- **Reports**: Interactive plain-SVG 6-month Income vs. Spending bar chart, Category Breakdown donut chart, and monthly cashflow table.

## Run it

```sh
node serve.ts
```

Then open `http://127.0.0.1:8080` in any browser. To build the make.fun submission output locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
