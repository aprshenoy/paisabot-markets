'use strict';

/* ── Sparkline path generators ────────────────────────────────── */
function sparkStroke(up) {
  return up
    ? 'M0,24 C8,20 16,18 24,14 C32,10 38,13 46,8 C54,4 60,3 70,2'
    : 'M0,4  C8,8  16,10 24,14 C32,18 38,15 46,20 C54,24 60,25 70,26';
}
function sparkArea(up) {
  return sparkStroke(up) + ' L70,28 L0,28 Z';
}

let gradientId = 0;
function sparkSVG(up, w, h) {
  const id    = 'sg' + (gradientId++);
  const color = up ? '#1A7A4A' : '#C0392B';
  return `<svg viewBox="0 0 70 28" width="${w}" height="${h}" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${color}" stop-opacity=".3"/>
        <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <path d="${sparkArea(up)}" fill="url(#${id})"/>
    <path d="${sparkStroke(up)}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`;
}

function smallSparkSVG(up) {
  const color = up ? '#1A7A4A' : '#C0392B';
  return `<svg class="mktd-spark-sm" viewBox="0 0 70 28" preserveAspectRatio="none" aria-hidden="true">
    <path d="${sparkStroke(up)}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;
}

/* ── Arrow SVG ─────────────────────────────────────────────────── */
function arrowSVG(up) {
  const pts = up
    ? '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>'
    : '<polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/>';
  return `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${pts}</svg>`;
}

/* ── Single card HTML ───────────────────────────────────────────── */
function cardHTML(idx) {
  const up = !!idx.is_up;
  return `<div class="mktd-idx-card">
    <div class="mktd-idx-top">
      <span class="mktd-idx-name">${escHtml(idx.name)}</span>
      <span class="mktd-idx-value">${escHtml(idx.value)}</span>
      <span class="mktd-idx-chg ${up ? 'is-up' : 'is-dn'}">
        ${arrowSVG(up)}
        ${escHtml(idx.abs_change)}
        <span class="mktd-idx-pct">(${escHtml(idx.pct_change)})</span>
      </span>
    </div>
    <div class="mktd-idx-spark-wrap">${sparkSVG(up, '100%', 42)}</div>
  </div>`;
}

/* ── Render index cards (group-aware) ───────────────────────────── */
function renderCards(indices) {
  const sorted = [...indices].sort((a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99));
  const hasGroups = sorted.some(i => i.group);

  const mainGrid   = document.getElementById('cards-grid');
  const globalGrid = document.getElementById('global-cards-grid');
  const expandBtn  = document.getElementById('expand-global');

  if (hasGroups) {
    const indian    = sorted.filter(i => i.group === 'indian');
    const commodity = sorted.filter(i => i.group === 'commodity');
    const global    = sorted.filter(i => i.group === 'global');

    if (mainGrid)   mainGrid.innerHTML   = [...indian, ...commodity].map(cardHTML).join('');
    if (globalGrid) globalGrid.innerHTML = global.map(cardHTML).join('');
    if (expandBtn)  expandBtn.style.display = global.length ? '' : 'none';
  } else {
    // Legacy: show first 4 only
    if (mainGrid)  mainGrid.innerHTML = sorted.slice(0, 4).map(cardHTML).join('');
    if (expandBtn) expandBtn.style.display = 'none';
  }
}

/* ── Global markets expand toggle ───────────────────────────────── */
function initGlobalExpand() {
  const btn     = document.getElementById('expand-global');
  const section = document.getElementById('global-section');
  if (!btn || !section) return;
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    section.classList.toggle('is-open', !open);
    section.setAttribute('aria-hidden', String(open));
    const hint = btn.querySelector('.mktd-expand-btn-text');
    if (hint) hint.textContent = open ? 'Global Markets' : 'Hide Global Markets';
  });
}

/* ── Language-aware home links ───────────────────────────────────── */
function applyLangRef() {
  const params = new URLSearchParams(location.search);
  const from   = params.get('from');
  const langHomes = { hi: 'https://hi.paisabot.com', ml: 'https://ml.paisabot.com', tel: 'https://tel.paisabot.com' };
  if (from && langHomes[from]) {
    document.querySelectorAll('.home-link').forEach(a => { a.href = langHomes[from]; });
  }
  // Highlight the active lang pill
  const activeLang = from || 'en';
  document.querySelectorAll('.lang-pill').forEach(p => {
    p.classList.toggle('active', p.dataset.lang === activeLang);
  });
}

/* ── Render ticker ─────────────────────────────────────────────── */
function renderTicker(items) {
  const inner = document.getElementById('ticker-inner');
  if (!inner) return;
  const doubled = [...items, ...items]; // infinite scroll
  inner.innerHTML = doubled.map(t => {
    const cls = t.is_up ? 't-up' : 't-dn';
    return `<div class="ticker-item">
      <span class="t-name">${escHtml(t.name)}</span>
      <span class="t-price">${escHtml(t.price)}</span>
      <span class="${cls}">${t.is_up ? '▲' : '▼'} ${escHtml(t.change_val)}</span>
    </div>`;
  }).join('');
}

/* ── Render constituents table ─────────────────────────────────── */
let allConstituents = [];
function renderTable(rows) {
  const tbody = document.getElementById('tbl-body');
  if (!tbody) return;
  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="tbl-loading">No data available.</td></tr>';
    return;
  }
  tbody.innerHTML = rows.map(r => {
    const up = !!r.is_up;
    return `<tr class="mktd-tr" data-up="${up ? '1' : '0'}">
      <td>
        <div class="mktd-stock">
          <span class="mktd-stock-n">${escHtml(r.name)}</span>
          <span class="mktd-stock-s">${escHtml(r.symbol)}</span>
        </div>
      </td>
      <td class="mktd-td-r mktd-mono">${escHtml(r.price)}</td>
      <td class="mktd-td-r mktd-mono ${up ? 'mktd-up' : 'mktd-dn'}">${escHtml(r.chg_pct)}</td>
      <td class="mktd-td-r mktd-mono ${up ? 'mktd-up' : 'mktd-dn'}">${escHtml(r.chg_abs)}</td>
      <td class="mktd-td-r mktd-mono">${escHtml(r.volume)}</td>
      <td class="mktd-td-r">${smallSparkSVG(up)}</td>
    </tr>`;
  }).join('');
}

/* ── Tab filtering ─────────────────────────────────────────────── */
function initTabs() {
  const tabs = document.querySelectorAll('.mktd-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => { t.classList.remove('is-active'); t.setAttribute('aria-selected', 'false'); });
      tab.classList.add('is-active'); tab.setAttribute('aria-selected', 'true');
      const f = tab.dataset.f;
      if (f === 'all') {
        renderTable(allConstituents);
      } else if (f === 'gainers') {
        renderTable(allConstituents.filter(r => r.is_up));
      } else if (f === 'losers') {
        renderTable(allConstituents.filter(r => !r.is_up));
      } else if (f === 'volume') {
        const sorted = [...allConstituents].sort((a, b) => {
          const va = parseFloat(a.volume.replace('M', ''));
          const vb = parseFloat(b.volume.replace('M', ''));
          return vb - va;
        });
        renderTable(sorted);
      }
    });
  });
}

/* ── Render gainers / losers sidebar ──────────────────────────── */
function renderMovers(gainers, losers) {
  const gList = document.getElementById('gainers-list');
  const lList = document.getElementById('losers-list');

  function moverHTML(rows, up) {
    return rows.map(r => `<li class="mktd-mover">
      <div class="mktd-mover-l">
        <span class="mktd-mover-name">${escHtml(r.name)}</span>
        <span class="mktd-mover-sym">${escHtml(r.symbol)}</span>
      </div>
      <div class="mktd-mover-r">
        <span class="mktd-mover-price">${escHtml(r.price)}</span>
        <span class="mktd-mover-chg ${up ? 'mktd-up' : 'mktd-dn'}">${escHtml(r.chg_pct)}</span>
      </div>
    </li>`).join('');
  }

  if (gList) gList.innerHTML = moverHTML(gainers, true);
  if (lList) lList.innerHTML = moverHTML(losers, false);
}

/* ── Live clock ─────────────────────────────────────────────────── */
function startClock() {
  const el = document.getElementById('mktd-clock');
  if (!el) return;
  function tick() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    el.textContent = `${h}:${m}:${s} IST`;

    // Market hours: 9:15 - 15:30 IST (UTC+5:30)
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const ist = new Date(utc + 5.5 * 3600000);
    const hIST = ist.getHours(), mIST = ist.getMinutes();
    const open   = (hIST > 9 || (hIST === 9 && mIST >= 15)) && (hIST < 15 || (hIST === 15 && mIST <= 30));
    const dot    = document.getElementById('market-dot');
    const status = document.getElementById('market-status-text');
    if (dot) dot.classList.toggle('is-closed', !open);
    if (status) {
      const timeSpan = `<span class="mktd-clock" id="mktd-clock">${h}:${m}:${s} IST</span>`;
      status.innerHTML = open
        ? `Markets open &middot; ${timeSpan} &middot; Closes 15:30`
        : `Markets closed &middot; ${timeSpan} &middot; Opens 09:15`;
    }
  }
  tick();
  setInterval(tick, 1000);
}

/* ── Top bar date ───────────────────────────────────────────────── */
function setTopbarDate() {
  const el = document.getElementById('topbar-date');
  if (!el) return;
  const d = new Date();
  const days   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  el.textContent = `${days[d.getDay()]}, ${String(d.getDate()).padStart(2,'0')} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

/* ── Footer year ─────────────────────────────────────────────────── */
function setFooterYear() {
  const el = document.getElementById('footer-year');
  if (el) el.textContent = new Date().getFullYear();
}

/* ── Sticky header shadow ────────────────────────────────────────── */
function initStickyHeader() {
  const hdr = document.getElementById('site-header');
  if (!hdr) return;
  const obs = new IntersectionObserver(
    ([e]) => hdr.classList.toggle('scrolled', !e.isIntersecting),
    { threshold: 1, rootMargin: '-64px 0px 0px 0px' }
  );
  const sentinel = document.createElement('div');
  sentinel.style.cssText = 'position:absolute;top:150px;width:1px;height:1px;';
  document.body.prepend(sentinel);
  obs.observe(sentinel);
}

/* ── Back-to-top ────────────────────────────────────────────────── */
function initBackTop() {
  const btn = document.getElementById('back-top');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    btn.classList.toggle('is-visible', window.scrollY > 500);
  }, { passive: true });
  btn.addEventListener('click', () => window.scrollTo({ top:0, behavior:'smooth' }));
}

/* ── Mobile nav ─────────────────────────────────────────────────── */
function initMobileNav() {
  const hamburger = document.getElementById('hamburger');
  const nav       = document.getElementById('mob-nav');
  const close     = document.getElementById('mob-nav-close');
  if (!hamburger || !nav) return;

  function open() { nav.classList.add('is-open'); nav.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; }
  function closeNav() { nav.classList.remove('is-open'); nav.setAttribute('aria-hidden','true'); document.body.style.overflow=''; }

  hamburger.addEventListener('click', open);
  if (close) close.addEventListener('click', closeNav);
  nav.addEventListener('click', e => { if (e.target === nav) closeNav(); });
}

/* ── Last updated text ──────────────────────────────────────────── */
function setLastUpdated(ts) {
  const el = document.getElementById('last-updated-text');
  if (!el || !ts) return;
  try {
    const d = new Date(ts);
    el.textContent = 'Last updated: ' + d.toLocaleString('en-IN', { dateStyle:'short', timeStyle:'short' });
  } catch(_) {
    el.textContent = 'Last updated: ' + ts;
  }
}

/* ── HTML escape ─────────────────────────────────────────────────── */
function escHtml(str) {
  return String(str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

/* ── Fetch & render ──────────────────────────────────────────────── */
async function loadData() {
  try {
    const res  = await fetch('/api/data');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();

    renderCards(data.indices || []);
    renderTicker(data.ticker || []);
    allConstituents = data.constituents || [];
    renderTable(allConstituents);
    renderMovers(data.gainers || [], data.losers || []);
    setLastUpdated(data.lastUpdated);
  } catch (err) {
    console.error('Failed to load market data:', err);
    const tbody = document.getElementById('tbl-body');
    if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="tbl-loading">Failed to load data. Retrying…</td></tr>';
    setTimeout(loadData, 10000);
  }
}

/* ── Bootstrap ───────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  setTopbarDate();
  setFooterYear();
  startClock();
  initTabs();
  initStickyHeader();
  initBackTop();
  initMobileNav();
  initGlobalExpand();
  applyLangRef();
  loadData();

  // Auto-refresh every 15 seconds
  setInterval(loadData, 15000);
});
