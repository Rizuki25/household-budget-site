// Porchlight Budget — Pure SVG charts (no external libraries, crisp at any resolution).
// Loaded on demand by Reports via dynamic import() to keep first load ultra-light.

import { formatUSD, getCategoryColor } from './store.js';

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Renders a 6-month grouped bar chart (Income vs. Spending) as clean, accessible SVG.
 */
export function renderMonthlyBarChart(series) {
  const width = 640;
  const height = 290;
  const pad = { top: 26, right: 20, bottom: 42, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxData = Math.max(
    1000,
    ...series.map((d) => Math.max(d.income, d.spending))
  );
  // Round ceiling up to a tidy $1,000 multiple
  const yMax = Math.ceil(maxData / 1000) * 1000;
  const gridSteps = 5;

  const yPos = (val) => pad.top + plotH - (val / yMax) * plotH;

  let gridSvg = '';
  for (let i = 0; i <= gridSteps; i++) {
    const value = (yMax / gridSteps) * i;
    const y = yPos(value);
    const label = value === 0 ? '$0' : `$${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
    gridSvg += `
      <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}"
        stroke="${i === 0 ? '#CBD2D9' : '#ECEAE2'}" stroke-width="1" />
      <text x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end"
        fill="#616E7C" font-size="11" font-family="inherit">${label}</text>
    `;
  }

  const slotW = plotW / Math.max(series.length, 1);
  const barW = Math.min(26, Math.max(14, slotW * 0.28));
  const barGap = 7;

  let barsSvg = '';
  series.forEach((d, idx) => {
    const cx = pad.left + slotW * idx + slotW / 2;
    const incH = Math.max(2, (d.income / yMax) * plotH);
    const spdH = Math.max(2, (d.spending / yMax) * plotH);
    const incY = pad.top + plotH - incH;
    const spdY = pad.top + plotH - spdH;
    const incX = cx - barW - barGap / 2;
    const spdX = cx + barGap / 2;
    const isCurrent = idx === series.length - 1;

    barsSvg += `
      <g class="chart-group" data-month="${esc(d.month)}">
        ${isCurrent ? `<rect x="${(cx - slotW * 0.42).toFixed(1)}" y="${pad.top - 6}" width="${(slotW * 0.84).toFixed(1)}" height="${plotH + 10}" rx="8" fill="#F2F6F4" />` : ''}
        <rect x="${incX.toFixed(1)}" y="${incY.toFixed(1)}" width="${barW.toFixed(1)}" height="${incH.toFixed(1)}"
          rx="4" fill="#1B6B53">
          <title>${esc(d.label)} Income: ${esc(formatUSD(d.income))}</title>
        </rect>
        <rect x="${spdX.toFixed(1)}" y="${spdY.toFixed(1)}" width="${barW.toFixed(1)}" height="${spdH.toFixed(1)}"
          rx="4" fill="#C86D2D">
          <title>${esc(d.label)} Spending: ${esc(formatUSD(d.spending))}</title>
        </rect>
        <text x="${(incX + barW / 2).toFixed(1)}" y="${(incY - 6).toFixed(1)}" text-anchor="middle"
          fill="#1B6B53" font-size="10" font-weight="600">${esc(formatUSD(d.income))}</text>
        <text x="${(spdX + barW / 2).toFixed(1)}" y="${(spdY - 6).toFixed(1)}" text-anchor="middle"
          fill="#A1531E" font-size="10" font-weight="600">${esc(formatUSD(d.spending))}</text>
        <text x="${cx.toFixed(1)}" y="${height - 16}" text-anchor="middle"
          fill="${isCurrent ? '#182026' : '#52606D'}" font-size="12" font-weight="${isCurrent ? '700' : '500'}">${esc(d.label)}</text>
      </g>
    `;
  });

  return `
    <svg class="svg-chart" viewBox="0 0 ${width} ${height}" role="img"
      aria-label="Monthly Income versus Spending bar chart for the last ${series.length} months">
      ${gridSvg}
      ${barsSvg}
    </svg>
  `;
}

/**
 * Renders a category spending breakdown donut chart as crisp, accessible SVG.
 */
export function renderCategoryDonutChart(spendingByCategory, totalSpending) {
  const entries = Object.entries(spendingByCategory)
    .filter(([, amt]) => amt > 0)
    .sort((a, b) => b[1] - a[1]);

  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 84;
  const strokeWidth = 34;
  const circumference = 2 * Math.PI * radius;

  if (entries.length === 0 || totalSpending <= 0) {
    return `
      <svg class="svg-donut" viewBox="0 0 ${size} ${size}" role="img" aria-label="No spending recorded this month">
        <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="#E4E2DA" stroke-width="${strokeWidth}" />
        <text x="${cx}" y="${cy - 4}" text-anchor="middle" fill="#52606D" font-size="13" font-weight="600">No Spending</text>
        <text x="${cx}" y="${cy + 16}" text-anchor="middle" fill="#7B8794" font-size="12">$0</text>
      </svg>
    `;
  }

  let offset = 0;
  let arcsSvg = '';
  for (const [category, amount] of entries) {
    const fraction = amount / totalSpending;
    const dashLen = Math.max(0, fraction * circumference - 2);
    const color = getCategoryColor(category);
    const pct = (fraction * 100).toFixed(1);

    arcsSvg += `
      <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none"
        stroke="${color}" stroke-width="${strokeWidth}"
        stroke-dasharray="${dashLen.toFixed(2)} ${circumference.toFixed(2)}"
        stroke-dashoffset="${(-offset).toFixed(2)}"
        transform="rotate(-90 ${cx} ${cy})">
        <title>${esc(category)}: ${esc(formatUSD(amount))} (${pct}%)</title>
      </circle>
    `;
    offset += fraction * circumference;
  }

  return `
    <svg class="svg-donut" viewBox="0 0 ${size} ${size}" role="img"
      aria-label="Spending breakdown by category totaling ${esc(formatUSD(totalSpending))}">
      <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="#F0EFEA" stroke-width="${strokeWidth}" />
      ${arcsSvg}
      <text x="${cx}" y="${cy - 8}" text-anchor="middle" fill="#52606D" font-size="11" font-weight="600" letter-spacing="0.06em">SPENT</text>
      <text x="${cx}" y="${cy + 16}" text-anchor="middle" fill="#182026" font-size="22" font-weight="700">${esc(formatUSD(totalSpending))}</text>
    </svg>
  `;
}
