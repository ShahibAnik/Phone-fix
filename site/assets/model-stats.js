/* Phone models card (Home): most / least fixed models, and a details card with
   price stats and the full ticket history for one model. Owner, manager and
   developer only. Prices are before tax. */
(function(root){
  'use strict';
  var ROLES = ['owner', 'manager', 'developer'];
  var PAGE = 8;
  var DAY = 86400000;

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
  function periodStart(period, now){
    var d = new Date(now);
    if (period === '30') return now - 30 * DAY;
    if (period === '90') return now - 90 * DAY;
    if (period === 'year') return new Date(d.getFullYear(), 0, 1).getTime();
    return -Infinity;
  }
  // Group tickets by model, spelling-insensitive. The name shown is the most used spelling.
  function groupModels(records, period, now){
    var from = periodStart(period, now == null ? Date.now() : now), groups = {};
    (records || []).forEach(function(r){
      if (!r || typeof r !== 'object') return;
      var name = String(r.device || '').trim().replace(/\s+/g, ' '), key = modelKey(name);
      if (!key) return;
      var t = +r.createdAt || 0;
      if (from !== -Infinity && (!t || t < from)) return;
      var g = groups[key] || (groups[key] = { key: key, spell: {}, tickets: [] });
      g.spell[name] = (g.spell[name] || 0) + 1;
      g.tickets.push(r);
    });
    return Object.keys(groups).map(function(k){
      var g = groups[k];
      g.name = Object.keys(g.spell).sort(function(a, b){ return g.spell[b] - g.spell[a] || a.localeCompare(b); })[0];
      g.count = g.tickets.length;
      g.stats = modelStats(g.tickets);
      delete g.spell;
      return g;
    });
  }
  function sortModels(list, order){
    return list.slice().sort(function(a, b){
      return (order === 'least' ? a.count - b.count : b.count - a.count) || a.name.localeCompare(b.name);
    });
  }
  // Price stats over tickets with a price. Most common price: the price charged most often;
  // a tie goes to the one charged most recently.
  function modelStats(tickets){
    var priced = [], freq = {}, last = {}, sum = 0, min = Infinity, max = -Infinity;
    tickets.forEach(function(r){
      var p = priceBeforeTax(r);
      if (!(p > 0)) return;
      priced.push(p); sum += p;
      if (p < min) min = p;
      if (p > max) max = p;
      var k = p.toFixed(2);
      freq[k] = (freq[k] || 0) + 1;
      last[k] = Math.max(last[k] || 0, +r.createdAt || 0);
    });
    var prices = Object.keys(freq).map(function(k){ return { price: +k, n: freq[k], last: last[k] }; })
      .sort(function(a, b){ return b.n - a.n || b.last - a.last || b.price - a.price; });
    return {
      count: tickets.length,
      priced: priced.length,
      unpriced: tickets.length - priced.length,
      total: cents(sum),
      average: priced.length ? cents(sum / priced.length) : 0,
      common: prices.length ? prices[0].price : 0,
      commonN: prices.length ? prices[0].n : 0,
      min: priced.length ? min : 0,
      max: priced.length ? max : 0,
      prices: prices
    };
  }

  var api = { modelKey: modelKey, priceBeforeTax: priceBeforeTax, groupModels: groupModels, sortModels: sortModels, modelStats: modelStats, ROLES: ROLES };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  /* ---------------- UI ---------------- */
  var doc = root.document;
  var $ = function(id){ return doc.getElementById(id); };
  var state = { order: 'most', period: 'all', query: '', all: false, open: null };
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function money(n){ return '$' + (+n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function records(){ try { var v = JSON.parse(root.localStorage.getItem('phoneRepairIntakes') || '[]'); return Array.isArray(v) ? v : []; } catch(e){ return []; } }
  function allowed(){ var m = root.PhoneFixAccess && root.PhoneFixAccess.member; return !!m && ROLES.indexOf(m.role) >= 0; }
  function periodLabel(){ return { '30': 'Last 30 days', '90': 'Last 90 days', year: 'This year', all: 'All time' }[state.period]; }
  function fmtDate(r){
    var t = +r.createdAt;
    return t ? new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : (r.dateDisplay || '—');
  }
  function paidBadge(r){
    var st = root.PhoneFixPayments ? root.PhoneFixPayments.status(r) : (r.isPaid ? 'PAID' : 'DUE');
    var cls = st === 'PAID' ? 'paid' : st === 'DUE' ? 'due' : 'part';
    return '<span class="hm-mpay ' + cls + '">' + esc(st === 'PAID' ? 'Paid' : st === 'DUE' ? 'Due' : 'Partial') + '</span>';
  }

  function render(){
    var card = $('hmModelsCard'), detail = $('hmModelDetail');
    if (!card) return;
    var ok = allowed();
    card.hidden = !ok;
    if (!ok) { if (detail) detail.hidden = true; return; }
    var list = sortModels(groupModels(records(), state.period), state.order);
    var q = modelKey(state.query);
    var shown = q ? list.filter(function(g){ return g.key.indexOf(q) >= 0; }) : list;
    var page = state.all || q ? shown : shown.slice(0, PAGE);
    doc.querySelectorAll('#hmModelSort button').forEach(function(b){ var on = b.dataset.msort === state.order; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $('hmDevices').innerHTML = page.length ? page.map(function(g, i){
      return '<button type="button" class="hm-row hm-model-row' + (state.open === g.key ? ' on' : '') + '" data-model="' + esc(g.key) + '">'
        + '<span class="l"><b class="hm-mrank">' + (state.order === 'least' ? '' : (i + 1) + '.') + '</b> ' + esc(g.name) + '</span>'
        + '<span class="r">' + g.count + ' fixed' + (g.stats.priced ? ' · avg ' + money(g.stats.average) : '') + '</span></button>';
    }).join('') : '<div class="hm-empty">' + (q ? 'No model matches “' + esc(state.query) + '” in ' + periodLabel().toLowerCase() + '.' : 'No device data for ' + periodLabel().toLowerCase() + '.') + '</div>';
    var more = $('hmModelsMore');
    more.hidden = !!q || shown.length <= PAGE;
    more.textContent = state.all ? 'Show top ' + PAGE + ' only' : 'Show all ' + shown.length + ' models';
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
    box.hidden = false;
    $('hmMdTitle').textContent = g.name;
    $('hmMdSub').textContent = periodLabel() + ' · prices before tax' + (s.unpriced ? ' · ' + s.unpriced + ' ticket' + (s.unpriced === 1 ? '' : 's') + ' with no price not counted in prices' : '');
    var tiles = [
      ['Times fixed', String(s.count)],
      ['Average price', s.priced ? money(s.average) : '—'],
      ['Most common price', s.priced ? money(s.common) + ' <small>× ' + s.commonN + '</small>' : '—'],
      ['Lowest – highest', s.priced ? money(s.min) + ' – ' + money(s.max) : '—'],
      ['Total charged', money(s.total)]
    ];
    var rows = g.tickets.slice().sort(function(a, b){ return (+b.createdAt || 0) - (+a.createdAt || 0); });
    $('hmMdBody').innerHTML =
      '<div class="hm-md-tiles">' + tiles.map(function(t){ return '<div class="hm-md-tile"><span>' + t[0] + '</span><b>' + t[1] + '</b></div>'; }).join('') + '</div>'
      + (s.prices.length ? '<h4 class="hm-md-h">Prices charged</h4><div class="hm-md-chips">' + s.prices.map(function(p){ return '<span class="hm-md-chip">' + money(p.price) + ' <small>× ' + p.n + '</small></span>'; }).join('') + '</div>' : '')
      + '<h4 class="hm-md-h">Price history <small>(' + rows.length + ' ticket' + (rows.length === 1 ? '' : 's') + ', newest first)</small></h4>'
      + '<div class="hm-md-list" role="table" aria-label="' + esc(g.name) + ' price history">'
      + '<div class="hm-md-row hm-md-headrow" role="row"><span role="columnheader">Date</span><span role="columnheader">Ticket</span><span role="columnheader">Customer</span><span role="columnheader">What was fixed</span><span role="columnheader">Tech</span><span role="columnheader" class="num">Price</span></div>'
      + rows.map(function(r){
          var p = priceBeforeTax(r);
          return '<div class="hm-md-row" role="row">'
            + '<span role="cell" class="d">' + esc(fmtDate(r)) + '</span>'
            + '<span role="cell"><button type="button" class="hm-md-ticket" data-ticket="' + esc(r.id) + '" title="Open ticket">' + esc(r.id) + '</button></span>'
            + '<span role="cell" class="c">' + esc(r.name || '—') + '</span>'
            + '<span role="cell" class="n">' + esc(String(r.notes || '').trim() || '—') + '</span>'
            + '<span role="cell" class="t">' + esc(r.fixedBy || '—') + '</span>'
            + '<span role="cell" class="num">' + (p > 0 ? money(p) : '—') + ' ' + paidBadge(r) + '</span>'
            + '</div>';
        }).join('')
      + '</div>';
  }

  function openModel(key){
    state.open = key;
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
    $('hmModelPeriod').addEventListener('change', function(e){ state.period = e.target.value; render(); });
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
      var tk = e.target.closest('[data-ticket]'); if (tk) openTicket(tk.dataset.ticket);
    });
  }

  root.PhoneFixModelStats = Object.assign(api, { render: function(){ install(); render(); }, open: openModel, state: state });
})(typeof window !== 'undefined' ? window : globalThis);
