/* Phone models card (Home): most / least fixed models, and a details card with
   price stats and the full ticket history for one model. Owner, manager and
   developer only. Current prices are before tax. Old Records (before Aug 2026)
   are included and marked "Old"; their amounts are used as typed. */
(function(root){
  'use strict';
  var ROLES = ['owner', 'manager', 'developer'];
  var PAGE = 8, HISTORY_PAGE = 100;
  // Clean names (model-names.js): "ip 13 pm" and "iPhone 13 Pro Max" are one model.
  var Names = typeof module !== 'undefined' && module.exports ? require('./model-names.js') : root.PhoneFixModelNames;
  function cleanName(device){
    var raw = String(device || '').trim().replace(/\s+/g, ' ');
    return raw && Names ? Names.canonicalModel(raw) : raw;
  }
  var DAY = 86400000;

  // Same key as the database (database/legacy-model-stats.sql): lower case, letters and digits only.
  function modelKey(s){ return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ''); }
  function cents(n){ return Math.round(n * 100) / 100; }
  // Before-tax price. Older tickets without `subtotal` fall back to the 8% tax rule used at intake.
  function priceBeforeTax(r){
    var sub = parseFloat(r && r.subtotal);
    if (isFinite(sub)) return cents(sub);
    var p = parseFloat(r && r.price);
    if (!isFinite(p)) return 0;
    return cents(r.isTaxable === false ? p : p / 1.08);
  }
  // Old amount paid as typed ('230', '$89.99', '1,200') -> number, else null. Same rule as the database.
  function oldPaid(s){
    var t = String(s == null ? '' : s).replace(/[\s$,]/g, '');
    return /^[0-9]+(\.[0-9]+)?$/.test(t) ? cents(parseFloat(t)) : null;
  }
  function isoTime(iso){ var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : 0; }
  function periodStart(period, now){
    var d = new Date(now);
    if (period === '30') return now - 30 * DAY;
    if (period === '90') return now - 90 * DAY;
    if (period === 'year') return new Date(d.getFullYear(), 0, 1).getTime();
    return -Infinity;
  }
  // First day of the period as YYYY-MM-DD (for the old-records server call), or null for all time.
  function periodFrom(period, now){
    var t = periodStart(period, now == null ? Date.now() : now);
    if (t === -Infinity) return null;
    var d = new Date(t);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  // Old rows -> per-model summary, same shape the server returns. Used for the sample workspace and tests.
  function summarizeOld(rows, from){
    var g = {};
    (rows || []).forEach(function(r){
      var k = modelKey(r.device);
      if (!k || (from && r.date < from)) return;
      var m = g[k] || (g[k] = { key: k, spell: {}, count: 0, freq: {} });
      var nm = String(r.device).trim().replace(/\s+/g, ' ');
      m.spell[nm] = (m.spell[nm] || 0) + 1;
      m.count++;
      var p = oldPaid(r.paid);
      if (p > 0) { var f = m.freq[p] || (m.freq[p] = [p, 0, '']); f[1]++; if (r.date > f[2]) f[2] = r.date; }
    });
    return Object.keys(g).map(function(k){
      var m = g[k];
      return { key: k, count: m.count, name: Object.keys(m.spell).sort(function(a, b){ return m.spell[b] - m.spell[a] || a.localeCompare(b); })[0],
        prices: Object.keys(m.freq).map(function(p){ return m.freq[p]; }) };
    });
  }
  // Group tickets by clean model name and add old-record summaries (`old`, optional).
  // Each old summary is one raw spelling key from the server; `oldKeys` keeps them to fetch history.
  function groupModels(records, period, now, old){
    var from = periodStart(period, now == null ? Date.now() : now), groups = {};
    function group(name){
      var key = modelKey(name);
      return groups[key] || (groups[key] = { key: key, name: name, tickets: [], oldCount: 0, oldPrices: [], oldKeys: [] });
    }
    (records || []).forEach(function(r){
      if (!r || typeof r !== 'object') return;
      var name = cleanName(r.device);
      if (!modelKey(name)) return;
      var t = +r.createdAt || 0;
      if (from !== -Infinity && (!t || t < from)) return;
      group(name).tickets.push(r);
    });
    (old || []).forEach(function(m){
      var raw = modelKey(m && m.key), name = cleanName(m && (m.name || m.key));
      if (!raw || !modelKey(name) || !(m.count > 0)) return;
      var g = group(name);
      g.oldCount += m.count; g.oldPrices = g.oldPrices.concat(m.prices || []); g.oldKeys.push(raw);
    });
    return Object.keys(groups).map(function(k){
      var g = groups[k];
      g.count = g.tickets.length + g.oldCount;
      g.stats = modelStats(g.tickets, g.oldPrices, g.oldCount);
      return g;
    });
  }
  function sortModels(list, order){
    return list.slice().sort(function(a, b){
      return (order === 'least' ? a.count - b.count : b.count - a.count) || a.name.localeCompare(b.name);
    });
  }
  // Price stats over tickets with a price, plus old amounts ([price, times, last YYYY-MM-DD]).
  // Most common price: the price charged most often; a tie goes to the one charged most recently.
  function modelStats(tickets, oldPrices, oldCount){
    var n = 0, freq = {}, last = {}, sum = 0, min = Infinity, max = -Infinity, oldPriced = 0;
    function add(p, times, when){
      n += times; sum += p * times;
      if (p < min) min = p;
      if (p > max) max = p;
      var k = p.toFixed(2);
      freq[k] = (freq[k] || 0) + times;
      last[k] = Math.max(last[k] || 0, when || 0);
    }
    (tickets || []).forEach(function(r){ var p = priceBeforeTax(r); if (p > 0) add(p, 1, +r.createdAt || 0); });
    (oldPrices || []).forEach(function(x){ var p = +x[0], times = +x[1] || 0; if (p > 0 && times > 0) { add(cents(p), times, isoTime(x[2])); oldPriced += times; } });
    var prices = Object.keys(freq).map(function(k){ return { price: +k, n: freq[k], last: last[k] }; })
      .sort(function(a, b){ return b.n - a.n || b.last - a.last || b.price - a.price; });
    var count = (tickets || []).length + (oldCount || 0);
    return {
      count: count,
      oldCount: oldCount || 0,
      oldPriced: oldPriced,
      priced: n,
      unpriced: count - n,
      total: cents(sum),
      average: n ? cents(sum / n) : 0,
      common: prices.length ? prices[0].price : 0,
      commonN: prices.length ? prices[0].n : 0,
      min: n ? min : 0,
      max: n ? max : 0,
      prices: prices
    };
  }

  var api = { modelKey: modelKey, cleanName: cleanName, priceBeforeTax: priceBeforeTax, oldPaid: oldPaid, periodFrom: periodFrom, summarizeOld: summarizeOld,
    groupModels: groupModels, sortModels: sortModels, modelStats: modelStats, ROLES: ROLES };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  /* ---------------- UI ---------------- */
  var doc = root.document;
  var $ = function(id){ return doc.getElementById(id); };
  var PREVIEW = new URLSearchParams(root.location.search).get('preview') === '1';
  // Fictional old rows for the sample workspace (?preview=1), which never reads live data.
  var SAMPLE_OLD = [
    { date: '2026-06-20', name: 'Jordan', device: 'iPhone 11', service: 'Screen', paid: '85' },
    { date: '2026-02-11', name: 'Riley', device: 'iphone 11', service: 'Battery', paid: '$60' },
    { date: '2025-09-03', name: 'Morgan', device: 'iPhone 11', service: 'Screen\nprotector added', paid: '85' },
    { date: '2025-04-17', name: 'Taylor', device: 'iPhone 13', service: 'Back glass', paid: '120' },
    { date: '2024-12-01', name: 'Jamie', device: 'LG Stylo 6', service: 'Charging port', paid: '' },
    { date: '2024-07-22', name: 'Avery', device: 'Galaxy A14', service: 'Screen', paid: 'cash' }
  ];
  var state = { order: 'most', period: 'all', query: '', all: false, open: null, historyLimit: HISTORY_PAGE };
  var oldStats = {}, oldHistory = {};   // cache: period -> {status, models} ; period|key -> {status, rows}
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function money(n){ return '$' + (+n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function records(){ try { var v = JSON.parse(root.localStorage.getItem('phoneRepairIntakes') || '[]'); return Array.isArray(v) ? v : []; } catch(e){ return []; } }
  function allowed(){ var m = root.PhoneFixAccess && root.PhoneFixAccess.member; return !!m && ROLES.indexOf(m.role) >= 0; }
  function periodLabel(){ return { '30': 'Last 30 days', '90': 'Last 90 days', year: 'This year', all: 'All time' }[state.period]; }
  function rpc(name, body){ return Promise.resolve().then(function(){ return root.PhoneFixAuth.request('/rest/v1/rpc/' + name, { method: 'POST', body: JSON.stringify(body) }); }).then(function(j){ if (!j || !j.ok) throw new Error('Request failed'); return j; }); }

  // Old Records come from the server once per period (owner/manager/developer only, checked there too).
  function loadOldStats(period){
    var c = oldStats[period];
    if (c) return c;
    c = oldStats[period] = { status: 'loading', models: [] };
    var from = periodFrom(period);
    var p = PREVIEW ? Promise.resolve({ ok: true, models: summarizeOld(SAMPLE_OLD, from) })
      : (root.PhoneFixAuth ? rpc('pf_legacy_model_stats', { p_from: from }) : Promise.reject(new Error('Not signed in')));
    p.then(function(j){ c.status = 'ok'; c.models = Array.isArray(j.models) ? j.models : []; },
           function(){ c.status = 'error'; setTimeout(function(){ if (oldStats[period] === c) delete oldStats[period]; }, 60000); })
     .then(function(){ if (state.period === period) render(); });
    return c;
  }
  function loadOldHistory(g, period){
    var key = g.key, keys = g.oldKeys.slice().sort(), id = period + '|' + key + '|' + keys.join(','), c = oldHistory[id];
    if (c) return c;
    c = oldHistory[id] = { status: 'loading', rows: [] };
    var from = periodFrom(period);
    var p = PREVIEW ? Promise.resolve({ ok: true, rows: SAMPLE_OLD.filter(function(r){ return keys.indexOf(modelKey(r.device)) >= 0 && (!from || r.date >= from); }) })
      : (root.PhoneFixAuth ? rpc('pf_legacy_model_history', { p_keys: keys, p_from: from }) : Promise.reject(new Error('Not signed in')));
    p.then(function(j){ c.status = 'ok'; c.rows = Array.isArray(j.rows) ? j.rows : []; },
           function(){ c.status = 'error'; setTimeout(function(){ if (oldHistory[id] === c) delete oldHistory[id]; }, 60000); })
     .then(function(){ if (state.open === key && state.period === period) render(); });
    return c;
  }

  function fmtDate(t){ return t ? new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'; }
  function paidBadge(r){
    var st = root.PhoneFixPayments ? root.PhoneFixPayments.status(r) : (r.isPaid ? 'PAID' : 'DUE');
    var cls = st === 'PAID' ? 'paid' : st === 'DUE' ? 'due' : 'part';
    return '<span class="hm-mpay ' + cls + '">' + esc(st === 'PAID' ? 'Paid' : st === 'DUE' ? 'Due' : 'Partial') + '</span>';
  }
  var OLD_BADGE = '<span class="hm-mpay old" title="Old Records (before Aug 2026)">Old</span>';

  function render(){
    var card = $('hmModelsCard'), detail = $('hmModelDetail');
    if (!card) return;
    var ok = allowed();
    card.hidden = !ok;
    if (!ok) { if (detail) detail.hidden = true; return; }
    var old = loadOldStats(state.period);
    var list = sortModels(groupModels(records(), state.period, null, old.models), state.order);
    // Search by typed text or by its clean name: "ip13pm" finds iPhone 13 Pro Max.
    var q = modelKey(state.query), cq = q ? modelKey(cleanName(state.query)) : '';
    var shown = q ? list.filter(function(g){ return g.key === cq || g.key.indexOf(q) >= 0; })
      .sort(function(a, b){ return (b.key === cq) - (a.key === cq); }) : list;
    var page = state.all || q ? shown : shown.slice(0, PAGE);
    doc.querySelectorAll('#hmModelSort button').forEach(function(b){ var on = b.dataset.msort === state.order; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $('hmDevices').innerHTML = page.length ? page.map(function(g, i){
      return '<button type="button" class="hm-row hm-model-row' + (state.open === g.key ? ' on' : '') + '" data-model="' + esc(g.key) + '">'
        + '<span class="l"><b class="hm-mrank">' + (state.order === 'least' ? '' : (i + 1) + '.') + '</b> ' + esc(g.name) + '</span>'
        + '<span class="r">' + g.count + ' fixed' + (g.stats.oldCount ? ' <small class="hm-mold">· ' + g.stats.oldCount + ' old</small>' : '')
        + (g.stats.priced ? ' · avg ' + money(g.stats.average) : '') + '</span></button>';
    }).join('') : '<div class="hm-empty">' + (q ? 'No model matches “' + esc(state.query) + '” in ' + periodLabel().toLowerCase() + '.' : 'No device data for ' + periodLabel().toLowerCase() + '.') + '</div>';
    var more = $('hmModelsMore');
    more.hidden = !!q || shown.length <= PAGE;
    more.textContent = state.all ? 'Show top ' + PAGE + ' only' : 'Show all ' + shown.length + ' models';
    var note = $('hmModelsOld');
    if (note) note.textContent = old.status === 'loading' ? 'Loading old records…'
      : old.status === 'error' ? 'Old records could not be loaded right now. Showing current tickets only.'
      : 'Includes Old Records (before Aug 2026), marked “old”.';
    renderDetail(list);
  }

  function renderDetail(list){
    var box = $('hmModelDetail');
    if (!box) return;
    var g = state.open && list.filter(function(x){ return x.key === state.open; })[0];
    if (!g) {
      if (state.open) { box.hidden = false; $('hmMdTitle').textContent = 'Model'; $('hmMdSub').textContent = periodLabel(); $('hmMdBody').innerHTML = '<div class="hm-empty">No tickets for this model in ' + periodLabel().toLowerCase() + '.</div>'; }
      else box.hidden = true;
      return;
    }
    var s = g.stats;
    var oh = s.oldCount ? loadOldHistory(g, state.period) : { status: 'ok', rows: [] };
    box.hidden = false;
    $('hmMdTitle').textContent = g.name;
    $('hmMdSub').textContent = periodLabel() + ' · current prices before tax'
      + (s.oldCount ? ' · includes ' + s.oldCount + ' old record' + (s.oldCount === 1 ? '' : 's') + ' (amount paid as typed)' : '')
      + (s.unpriced ? ' · ' + s.unpriced + ' with no price not counted in prices' : '');
    var tiles = [
      ['Times fixed', String(s.count) + (s.oldCount ? ' <small>(' + s.oldCount + ' old)</small>' : '')],
      ['Average price', s.priced ? money(s.average) : '—'],
      ['Most common price', s.priced ? money(s.common) + ' <small>× ' + s.commonN + '</small>' : '—'],
      ['Lowest – highest', s.priced ? money(s.min) + ' – ' + money(s.max) : '—'],
      ['Total charged', money(s.total)]
    ];
    var rows = g.tickets.map(function(r){
      var p = priceBeforeTax(r);
      return { t: +r.createdAt || 0, ticket: '<button type="button" class="hm-md-ticket" data-ticket="' + esc(r.id) + '" title="Open ticket">' + esc(r.id) + '</button>',
        name: r.name, what: r.notes, tech: r.fixedBy, price: (p > 0 ? money(p) : '—') + ' ' + paidBadge(r), old: false };
    }).concat(oh.rows.map(function(r){
      var p = oldPaid(r.paid), raw = String(r.paid || '').trim();
      return { t: isoTime(r.date), ticket: OLD_BADGE, name: r.name, what: r.service, tech: '', price: p != null ? money(p) : (raw ? esc(raw) : '—'), old: true };
    })).sort(function(a, b){ return b.t - a.t || (a.old - b.old); });
    var shownRows = rows.slice(0, state.historyLimit);
    var oldNote = s.oldCount && oh.status === 'loading' ? '<div class="hm-empty">Loading old records…</div>'
      : s.oldCount && oh.status === 'error' ? '<div class="hm-empty">Old records could not be loaded right now.</div>' : '';
    $('hmMdBody').innerHTML =
      '<div class="hm-md-tiles">' + tiles.map(function(t){ return '<div class="hm-md-tile"><span>' + t[0] + '</span><b>' + t[1] + '</b></div>'; }).join('') + '</div>'
      + (s.prices.length ? '<h4 class="hm-md-h">Prices charged</h4><div class="hm-md-chips">' + s.prices.map(function(p){ return '<span class="hm-md-chip">' + money(p.price) + ' <small>× ' + p.n + '</small></span>'; }).join('') + '</div>' : '')
      + '<h4 class="hm-md-h">Price history <small>(' + s.count + ' ticket' + (s.count === 1 ? '' : 's') + ', newest first)</small></h4>'
      + '<div class="hm-md-list" role="table" aria-label="' + esc(g.name) + ' price history">'
      + '<div class="hm-md-row hm-md-headrow" role="row"><span role="columnheader">Date</span><span role="columnheader">Ticket</span><span role="columnheader">Customer</span><span role="columnheader">What was fixed</span><span role="columnheader">Tech</span><span role="columnheader" class="num">Price</span></div>'
      + shownRows.map(function(r){
          return '<div class="hm-md-row' + (r.old ? ' is-old' : '') + '" role="row">'
            + '<span role="cell" class="d">' + esc(fmtDate(r.t)) + '</span>'
            + '<span role="cell">' + r.ticket + '</span>'
            + '<span role="cell" class="c">' + esc(r.name || '—') + '</span>'
            + '<span role="cell" class="n">' + esc(String(r.what || '').trim() || '—') + '</span>'
            + '<span role="cell" class="t">' + esc(r.tech || '—') + '</span>'
            + '<span role="cell" class="num">' + r.price + '</span>'
            + '</div>';
        }).join('')
      + '</div>' + oldNote
      + (rows.length > shownRows.length ? '<button type="button" class="hm-models-more" id="hmMdMore">Show ' + Math.min(HISTORY_PAGE, rows.length - shownRows.length) + ' more · ' + (rows.length - shownRows.length) + ' not shown</button>' : '');
  }

  function openModel(key){
    state.open = key; state.historyLimit = HISTORY_PAGE;
    render();
    var box = $('hmModelDetail');
    if (box && !box.hidden && box.scrollIntoView) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function openTicket(id){
    var tb = $('tabIntake'); if (tb) tb.click();
    setTimeout(function(){ if (typeof root.__pfOpenTicket === 'function') root.__pfOpenTicket(id); }, 60);
  }

  function install(){
    if (!$('hmModelsCard') || install.done) return;
    install.done = true;
    $('hmModelSort').addEventListener('click', function(e){
      var b = e.target.closest('button[data-msort]'); if (!b) return;
      state.order = b.dataset.msort; render();
    });
    $('hmModelPeriod').addEventListener('change', function(e){ state.period = e.target.value; state.historyLimit = HISTORY_PAGE; render(); });
    var t;
    $('hmModelSearch').addEventListener('input', function(e){ clearTimeout(t); var v = e.target.value; t = setTimeout(function(){ state.query = v; render(); }, 120); });
    $('hmModelSearch').addEventListener('keydown', function(e){
      if (e.key !== 'Enter') return;
      e.preventDefault(); clearTimeout(t); state.query = e.target.value; render();
      var first = doc.querySelector('#hmDevices [data-model]');
      if (first) openModel(first.dataset.model);
    });
    $('hmDevices').addEventListener('click', function(e){
      var b = e.target.closest('[data-model]'); if (b) openModel(b.dataset.model);
    });
    $('hmModelsMore').addEventListener('click', function(){ state.all = !state.all; render(); });
    $('hmModelDetail').addEventListener('click', function(e){
      if (e.target.closest('#hmMdClose')) { state.open = null; render(); return; }
      if (e.target.closest('#hmMdMore')) { state.historyLimit += HISTORY_PAGE; render(); return; }
      var tk = e.target.closest('[data-ticket]'); if (tk) openTicket(tk.dataset.ticket);
    });
  }

  root.PhoneFixModelStats = Object.assign(api, { render: function(){ install(); render(); }, open: openModel, state: state });
})(typeof window !== 'undefined' ? window : globalThis);
