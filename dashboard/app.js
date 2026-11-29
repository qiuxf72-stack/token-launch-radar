// Token Radar dashboard: renders window.RADAR (written by main.ts into data.js).
// No network, no fetch: the whole dataset is already in the page.
(function () {
  'use strict';
  var D = window.RADAR;
  if (!D || !Array.isArray(D.rows)) {
    document.body.innerHTML = '<p style="padding:40px">Radar data is missing (data.js did not load).</p>';
    return;
  }

  var $ = function (id) { return document.getElementById(id); };
  var rows = D.rows;
  var live = D.live || [];
  var maxImplied = rows.length ? rows[0].implied_value_usd : 1;

  function money(n) {
    if (n === null || n === undefined) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n).toLocaleString('en-US');
  }
  function moneyFull(n) {
    return '$' + Math.round(n).toLocaleString('en-US');
  }
  function pct(n) {
    if (n === null || n === undefined) return '—';
    return (n > 0 ? '+' : '') + n.toFixed(1) + '%';
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ---- header / footer ----
  $('meta').innerHTML =
    '<b>' + D.board_size + ' protocols ranked</b><br>' +
    D.watchlist_size + ' on the watchlist · ' + D.early_size + ' early finds · ' +
    D.derivative_size + ' flagged · ' + D.live_size + ' live tokens<br>' +
    'Snapshot ' + esc(D.as_of) + ' · model ' + esc(D.model_version);
  $('asof').textContent = D.as_of;
  $('foot-note').textContent = 'Farm steps name a cost and a time for every row.';

  // ---- filter options ----
  var cats = [];
  var chains = [];
  rows.forEach(function (r) {
    if (r.category && cats.indexOf(r.category) < 0) cats.push(r.category);
    (r.chains || []).forEach(function (c) { if (chains.indexOf(c) < 0) chains.push(c); });
  });
  cats.sort();
  chains.sort();
  cats.forEach(function (c) {
    var o = document.createElement('option');
    o.value = c; o.textContent = c;
    $('cat').appendChild(o);
  });
  chains.forEach(function (c) {
    var o = document.createElement('option');
    o.value = c; o.textContent = c;
    $('chain').appendChild(o);
  });

  // ---- tabs ----
  var tabs = document.querySelectorAll('.tab');
  function showView(name) {
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-view') === name;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $('view-board').hidden = name !== 'board';
    $('view-live').hidden = name !== 'live';
    $('view-model').hidden = name !== 'model';
    $('view-detail').hidden = true;
    if (name !== 'detail' && location.hash.indexOf('#/protocol/') === 0) history.replaceState(null, '', '#');
  }
  tabs.forEach(function (t) {
    t.addEventListener('click', function () { showView(t.getAttribute('data-view')); });
  });

  // ---- board ----
  function filtered() {
    var q = $('q').value.trim().toLowerCase();
    var cat = $('cat').value;
    var chain = $('chain').value;
    var scope = $('scope').value;
    var list = rows.filter(function (r) {
      if (q && r.name.toLowerCase().indexOf(q) < 0 && r.slug.toLowerCase().indexOf(q) < 0) return false;
      if (cat && r.category !== cat) return false;
      if (chain && (r.chains || []).indexOf(chain) < 0) return false;
      if (scope === 'watchlist' && !r.watchlist) return false;
      if (scope === 'early' && (r.watchlist || r.flag)) return false;
      if (scope === 'derivative' && !r.flag) return false;
      return true;
    });
    var sort = $('sort').value;
    var by = {
      implied: function (a, b) { return b.implied_value_usd - a.implied_value_usd; },
      tvl: function (a, b) { return b.tvl_usd - a.tvl_usd; },
      growth: function (a, b) { return (b.change_7d === null ? -1e9 : b.change_7d) - (a.change_7d === null ? -1e9 : a.change_7d); },
      age: function (a, b) { return (b.age_days === null ? -1 : b.age_days) - (a.age_days === null ? -1 : a.age_days); },
      name: function (a, b) { return a.name.localeCompare(b.name); },
    }[sort] || function (a, b) { return a.rank - b.rank; };
    return list.slice().sort(by);
  }

  function rowHtml(r) {
    var badges = '';
    if (r.watchlist) badges += ' <span class="pill watch">★ Watchlist</span>';
    if (r.flag) badges += ' <span class="pill flag">⚑ Derivative</span>';
    else if (!r.watchlist) badges += ' <span class="pill early">Early find</span>';
    var g = r.change_7d;
    var gCls = g === null ? '' : (g >= 0 ? 'up' : 'down');
    var age = r.age_days === null ? '—' : r.age_days + 'd';
    var pctBar = Math.max(2, Math.round((r.implied_value_usd / maxImplied) * 100));
    return '<tr data-slug="' + esc(r.slug) + '">' +
      '<td class="num">' + r.rank + '</td>' +
      '<td><span class="name">' + esc(r.name) + '</span>' + badges +
      '<span class="slug">' + esc(r.slug) + '</span></td>' +
      '<td>' + esc(r.category || '—') + '</td>' +
      '<td>' + esc((r.chains || []).slice(0, 2).join(', ') || '—') + '</td>' +
      '<td class="num">' + money(r.tvl_usd) + '</td>' +
      '<td class="num ' + gCls + '">' + pct(g) + '</td>' +
      '<td class="num">' + age + '</td>' +
      '<td class="num"><span class="val">' + money(r.implied_value_usd) + '</span>' +
      '<span class="bar"><i style="width:' + pctBar + '%"></i></span></td></tr>';
  }

  function renderBoard() {
    var list = filtered();
    $('rows').innerHTML = list.map(rowHtml).join('');
    $('empty').hidden = list.length > 0;
    $('count').textContent = list.length + ' of ' + rows.length + ' rows';
  }

  ['q', 'cat', 'chain', 'scope', 'sort'].forEach(function (id) {
    $(id).addEventListener('input', renderBoard);
    $(id).addEventListener('change', renderBoard);
  });
  $('rows').addEventListener('click', function (ev) {
    var tr = ev.target.closest('tr[data-slug]');
    if (tr) openDetail(tr.getAttribute('data-slug'));
  });

  // ---- detail ----
  function openDetail(slug) {
    var r = null;
    for (var i = 0; i < rows.length; i++) if (rows[i].slug === slug) { r = rows[i]; break; }
    if (!r) return;
    var g = r.change_7d;
    var gCls = g === null ? '' : (g >= 0 ? 'up' : 'down');
    var flagBox = r.flag
      ? '<div class="flagbox">⚑ Flagged derivative — ' + esc(r.flag_reason || '') +
        '. Its implied value is halved (×0.50) because a token of its own is less likely. Farm it only after the pure pre-token rows.</div>'
      : '';
    var steps = r.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    var chainList = (r.chains || []).slice(0, 5).join(', ') + ((r.chains || []).length > 5 ? ' +' + ((r.chains || []).length - 5) + ' more' : '');
    $('detail').innerHTML =
      '<div class="detail-card">' +
      '<h2>#' + r.rank + ' ' + esc(r.name) + '</h2>' +
      '<p class="slugline">' + esc(r.slug) + ' · ' + esc(r.category || 'Uncategorized') + ' · ' +
      esc(chainList || '—') + ' · ' +
      (r.watchlist ? '★ Watchlist' : (r.flag ? '⚑ Derivative' : 'Early find')) + '</p>' +
      flagBox +
      '<dl class="kv">' +
      '<div><dt>Implied value</dt><dd>' + moneyFull(r.implied_value_usd) + '</dd></div>' +
      '<div><dt>TVL</dt><dd>' + moneyFull(r.tvl_usd) + '</dd></div>' +
      '<div><dt>7-day change</dt><dd class="' + gCls + '">' + pct(g) + '</dd></div>' +
      '<div><dt>No-token days</dt><dd>' + (r.age_days === null ? 'Unknown' : r.age_days + ' <small>days</small>') + '</dd></div>' +
      '<div><dt>Listed</dt><dd>' + esc(r.listed_at || 'Unknown') + '</dd></div>' +
      '</dl>' +
      '<h3>How the value is built — radar-2</h3>' +
      '<div class="factors-grid">' +
      '<div class="factor">Base multiple<span>TVL tier</span><b>×' + r.base_multiple.toFixed(2) + '</b></div>' +
      '<div class="factor">Growth<span>7-day change</span><b>×' + r.growth_multiplier.toFixed(2) + '</b></div>' +
      '<div class="factor">Maturity<span>no-token age</span><b>×' + r.maturity_multiplier.toFixed(2) + '</b></div>' +
      '<div class="factor">Category<span>' + esc(r.category || '—') + '</span><b>×' + r.category_multiplier.toFixed(2) + '</b></div>' +
      '<div class="factor">Derivative<span>flag discount</span><b>×' + r.derivative_multiplier.toFixed(2) + '</b></div>' +
      '</div>' +
      '<h3>Farm plan — ' + r.farm_steps.length + ' steps</h3>' +
      '<ol class="steps">' + steps + '</ol>' +
      '<p class="note">Each step names its cost and time. This plan is generated from the protocol\u2019s own ' +
      'category, chains, TVL and age — not copied from a list. A token launch is not predicted; the ' +
      'value above is what a token would be worth if the record stayed as it is.</p>' +
      '</div>';
    tabs.forEach(function (t) { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
    $('view-board').hidden = true;
    $('view-live').hidden = true;
    $('view-model').hidden = true;
    $('view-detail').hidden = false;
    if (location.hash !== '#/protocol/' + slug) history.replaceState(null, '', '#/protocol/' + slug);
    window.scrollTo(0, 0);
  }
  $('back').addEventListener('click', function () {
    history.replaceState(null, '', '#');
    showView('board');
    window.scrollTo(0, 0);
  });

  // ---- live ----
  $('live-rows').innerHTML = live.map(function (p, i) {
    var g = p.change_7d;
    var gCls = g === null ? '' : (g >= 0 ? 'up' : 'down');
    return '<tr><td class="num">' + (i + 1) + '</td>' +
      '<td><span class="name">' + esc(p.name) + '</span><span class="slug">' + esc(p.slug) + '</span></td>' +
      '<td>' + esc(p.category || '—') + '</td>' +
      '<td>' + esc((p.chains || []).slice(0, 2).join(', ') || '—') + '</td>' +
      '<td class="num">' + money(p.tvl_usd) + '</td>' +
      '<td class="num">' + money(p.mcap_usd) + '</td>' +
      '<td class="num ' + gCls + '">' + pct(g) + '</td></tr>';
  }).join('');

  // ---- routing ----
  function route() {
    var m = location.hash.match(/^#\/protocol\/([A-Za-z0-9._-]+)$/);
    if (m) openDetail(m[1]);
    else showView('board');
  }
  window.addEventListener('hashchange', route);
  renderBoard();
  route();
})();
