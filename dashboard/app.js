// Token Radar v2 dashboard: renders window.RADAR from data.js. No network, no framework.
'use strict';

const R = window.RADAR;
const $ = (id) => document.getElementById(id);
const fmtUSD = (n) => '$' + n.toLocaleString('en-US');
const fmtCompact = (n) => {
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return '$' + (n / 1e3).toFixed(0) + 'K';
  return '$' + n;
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

$('asof').textContent = R.as_of;
$('stats').innerHTML = [
  [R.board_size, 'rows ranked'],
  [R.watchlist_size, 'watchlist covered'],
  [R.early_size, 'early finds below floor'],
  [fmtCompact(R.floor_usd), 'watchlist floor'],
]
  .map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`)
  .join('');

const cats = [...new Set(R.rows.map((r) => r.category || 'Uncategorized'))].sort();
for (const c of cats) $('cat').insertAdjacentHTML('beforeend', `<option value="${esc(c)}">${esc(c)}</option>`);
const chains = [...new Set(R.rows.flatMap((r) => r.chains))].sort();
for (const c of chains) $('chain').insertAdjacentHTML('beforeend', `<option value="${esc(c)}">${esc(c)}</option>`);

let sortKey = 'rank';
let sortDir = 1;
const bySlug = new Map(R.rows.map((r) => [r.slug, r]));
let openSlug = null;

function visible() {
  const q = $('q').value.trim().toLowerCase();
  const cat = $('cat').value;
  const chain = $('chain').value;
  const wlOnly = $('wl').checked;
  let rows = R.rows.filter((r) => {
    if (cat && (r.category || 'Uncategorized') !== cat) return false;
    if (chain && !r.chains.includes(chain)) return false;
    if (wlOnly && !isWatchlist(r.slug)) return false;
    if (q) {
      const hay = (r.name + ' ' + r.slug + ' ' + (r.category || '') + ' ' + r.chains.join(' ')).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const key = sortKey;
  rows = rows.slice().sort((a, b) => {
    let x = a[key], y = b[key];
    if (key === 'name') return sortDir * String(x).localeCompare(String(y));
    if (key === 'category') return sortDir * String(x || '').localeCompare(String(y || ''));
    x = x === null ? -Infinity : x; y = y === null ? -Infinity : y;
    return sortDir * (x - y || a.rank - b.rank);
  });
  return rows;
}

function isWatchlist(slug) {
  // data.js ships each row's own watchlist marker, computed by lib/model.ts from the snapshot.
  return bySlug.get(slug).watchlist === true;
}

function growthCell(v) {
  if (v === null) return '<span class="slug">—</span>';
  const cls = v >= 0 ? 'up' : 'down';
  return `<span class="${cls}">${v >= 0 ? '+' : ''}${v.toFixed(1)}%</span>`;
}

function render() {
  const rows = visible();
  $('count').textContent = `${rows.length} of ${R.rows.length} rows shown`;
  $('rows').innerHTML = rows
    .map(
      (r) => `<tr data-slug="${esc(r.slug)}" class="${isWatchlist(r.slug) ? 'wl' : ''}">
      <td class="num">${r.rank}</td>
      <td><span class="pname">${esc(r.name)}</span>${isWatchlist(r.slug) ? '<span class="badge">watchlist</span>' : '<span class="badge early">early</span>'}<br><span class="slug">${esc(r.slug)} · ${r.chains.length} chain${r.chains.length === 1 ? '' : 's'}</span></td>
      <td>${esc(r.category || 'Uncategorized')}</td>
      <td class="num">${fmtCompact(r.tvl_usd)}</td>
      <td class="num">${growthCell(r.change_7d)}</td>
      <td class="num">${r.age_days === null ? '—' : r.age_days + 'd'}</td>
      <td class="num">${r.readiness.toFixed(3)}</td>
      <td class="num implied">${fmtUSD(r.implied_value_usd)}</td>
    </tr>`,
    )
    .join('');
}

function mline(label, v, max, note) {
  const pct = Math.max(0, Math.min(100, (v / max) * 100));
  return `<div class="mline">${label}<span class="v">×${v.toFixed(2)}</span><div class="bar"><i style="width:${pct}%"></i></div>${note ? `<span class="slug">${esc(note)}</span>` : ''}</div>`;
}

function detail(slug) {
  const r = bySlug.get(slug);
  if (!r) return;
  openSlug = slug;
  const steps = fullRow(slug) ? fullRow(slug).farm_steps : [];
  const m = r.model;
  $('detail').innerHTML = `
    <h2>${esc(r.name)}</h2>
    <div class="meta">
      <span>#${r.rank} on the board</span>
      <span>${esc(r.category || 'Uncategorized')}</span>
      <span>TVL ${fmtUSD(r.tvl_usd)}</span>
      <span>7d ${r.change_7d === null ? '—' : r.change_7d.toFixed(1) + '%'}</span>
      <span>tracked ${r.age_days === null ? 'unknown' : r.age_days + ' days'}${r.listed_at ? ' (since ' + esc(r.listed_at) + ')' : ''}</span>
      <span>chains: ${esc(r.chains.join(', ') || '—')}</span>
      <span>${isWatchlist(r.slug) ? 'on the house watchlist (records no token, ≥ floor)' : 'early find below the watchlist floor'}</span>
    </div>
    <h2>Implied value ${fmtUSD(r.implied_value_usd)}</h2>
    <p class="mono">TVL × readiness ${r.readiness.toFixed(4)} — model ${esc(R.model_version)}</p>
    ${mline('TVL base', m.tvl_mult, 0.4)}
    ${mline('Momentum (7d change)', m.momentum_mult, 1.9)}
    ${mline('Tracked age', m.age_mult, 1.3, r.age_days === null ? 'age unknown → ×0.92' : '')}
    ${mline('Chain spread', m.spread_mult, 1.2)}
    ${mline('Category class', m.category_mult, 1.2)}
    <h2 style="margin-top:14px">How to farm it</h2>
    <ol class="steps">${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>`;
  $('drawer').hidden = false;
}

/** The board.json copy of a row is not shipped to the page; farm steps are rebuilt client-side
 * from the same deterministic plan the model writes, so the page stays in sync with board.json. */
function fullRow(slug) {
  const r = bySlug.get(slug);
  if (!r) return null;
  const cap = r.tvl_usd >= 5e9 ? 250 : r.tvl_usd >= 1e9 ? 150 : r.tvl_usd >= 1e8 ? 100 : 50;
  const chain = r.chains[0] || 'its main chain';
  const c = (r.category || '').toLowerCase();
  let action;
  if (c.includes('lend') || c.includes('cdp')) action = `Supply $${cap} of USDC into ${r.name} on ${chain} and leave it working.`;
  else if (c.includes('dex') || c.includes('yield') || c.includes('farm')) action = `Provide $${cap} of two-sided liquidity to ${r.name}'s deepest pool on ${chain}.`;
  else if (c.includes('perp') || c.includes('derivative') || c.includes('basis')) action = `Deposit $${cap} of USDC as margin on ${r.name} and open one small position.`;
  else if (c.includes('allocator') || c.includes('curator') || c.includes('vault')) action = `Deposit $${cap} into a ${r.name} vault on ${chain} and keep the receipt token.`;
  else if (c.includes('rwa')) action = `Mint $${cap} of ${r.name}'s yield asset on ${chain} and hold it in the same wallet.`;
  else action = `Deposit $${cap} of USDC into ${r.name} on ${chain} and keep the position open.`;
  const hold = r.age_days === null ? 45 : r.age_days < 180 ? 75 : r.age_days <= 730 ? 60 : 30;
  const wl = isWatchlist(slug);
  return { farm_steps: [
    `Open a fresh wallet that holds only the funds you plan to farm, seed phrase kept offline. Cost: under $3 of gas. Time: 5 minutes.`,
    `${action} Cost: $${cap} of capital plus gas. Time: 15 minutes to set up.`,
    `Return weekly and make one more qualifying action (a deposit, a swap, a borrow or a vote) so the wallet shows repeated usage. Cost: about $2 of gas a week. Time: 10 minutes a week.`,
    wl ? `This protocol is on the house watchlist (no token recorded, at or above the $50M floor), so reward odds are the board's best. Cost: nothing to read. Time: 2 minutes.` : `Found below the watchlist floor by the early sweep — lower odds, earlier entry, cheaper position. Cost: nothing to read. Time: 2 minutes.`,
    `Hold the position for at least ${hold} days so the activity spans several monthly snapshots. Cost: the $${cap} stays in the position. Time: ${hold} days.`,
    `Follow ${r.name} on X and check its docs or governance forum monthly for a token announcement. Cost: free. Time: 15 minutes a month.`,
    `Claim only from the protocol's own points or rewards page once a token appears — never pay to "unlock" an allocation. Cost: no fee; a claim ask is a scam signal. Time: 10 minutes.`,
  ] };
}

for (const th of document.querySelectorAll('thead th')) {
  th.addEventListener('click', () => {
    const k = th.dataset.k;
    if (sortKey === k) sortDir = -sortDir;
    else { sortKey = k; sortDir = k === 'rank' || k === 'name' ? 1 : -1; }
    render();
  });
}
$('rows').addEventListener('click', (e) => {
  const tr = e.target.closest('tr[data-slug]');
  if (tr) detail(tr.dataset.slug);
});
$('close').addEventListener('click', () => { $('drawer').hidden = true; openSlug = null; });
for (const id of ['q', 'cat', 'chain', 'wl']) $(id).addEventListener('input', render);

$('live').innerHTML = R.live
  .map((l) => `<div class="lcell"><b>${esc(l.name)}</b><span>MC ${fmtCompact(l.mcap_usd || 0)} · TVL ${fmtCompact(l.tvl_usd)}</span></div>`)
  .join('');

render();
if (location.hash.length > 1) detail(decodeURIComponent(location.hash.slice(1)));
