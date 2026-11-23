/* RoboGazeBench leaderboard. Data: static/js/leaderboard-data.js (window.RG_LB).
   Three views share one URL state (?view=&metric=&access=&backbone=&methods=&c=&d=),
   so any ranking can be linked. Rows move to their new rank with a FLIP animation. */
(function () {
  'use strict';
  var DATA = window.RG_LB;
  if (!DATA || !DATA.versions || !DATA.versions.length) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function by(list, key) { var m = {}; list.forEach(function (x) { m[x[key || 'id']] = x; }); return m; }

  var MAIN = ['cot', 'gplus', 'rg'];
  var V, BB, ME, MT;            // current version and lookups
  var S = {                     // UI state
    view: 'evaluators', ver: null, metric: 'f1', access: 'all', backbone: '',
    methods: MAIN.slice(), cond: 'all', dim: 'pp', open: null,
    condSort: ['gain', -1], dimSort: ['rg', -1]
  };

  /* ---------------------------------------------------------------- formatting */
  function fmt(v, unit) {
    if (v == null) return '–';
    if (unit === 'frac') return (v < 1 ? '.' + v.toFixed(2).slice(2) : v.toFixed(2));
    return v.toFixed(1);
  }
  function fmtM(v, id) { return fmt(v, MT[id].unit); }
  function sgn(v) { return (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(1); }
  function diffM(a, b, id) {          // a − b in the metric's own unit
    var d = a - b;
    if (MT[id].unit === 'frac') return (d >= 0 ? '+' : '−') + '.' + Math.abs(d).toFixed(2).slice(2);
    return sgn(d);
  }
  function scaleMax(id) { return MT[id].unit === 'frac' ? 1 : 80; }

  /* ---------------------------------------------------------------- URL state */
  function readURL() {
    var q = new URLSearchParams(location.search);
    if (q.get('view') && /^(evaluators|conditions|dimensions)$/.test(q.get('view'))) S.view = q.get('view');
    if (q.get('version')) S.ver = q.get('version');
    if (q.get('metric')) S.metric = q.get('metric');
    if (/^(all|proprietary|open)$/.test(q.get('access') || '')) S.access = q.get('access');
    if (q.get('backbone')) S.backbone = q.get('backbone');
    if (q.get('methods')) S.methods = q.get('methods') === 'all' ? null : q.get('methods').split(',');
    if (q.get('c')) S.cond = q.get('c');
    if (q.get('d')) S.dim = q.get('d');
  }
  function writeURL() {
    var q = new URLSearchParams();
    if (S.view !== 'evaluators') q.set('view', S.view);
    if (S.ver !== DATA.versions[0].id) q.set('version', S.ver);
    if (S.view === 'evaluators') {
      if (S.metric !== 'f1') q.set('metric', S.metric);
      if (S.backbone) q.set('backbone', S.backbone); else if (S.access !== 'all') q.set('access', S.access);
      var m = S.methods.slice().sort().join(','), def = MAIN.slice().sort().join(',');
      if (S.methods.length === V.methods.length) q.set('methods', 'all'); else if (m !== def) q.set('methods', S.methods.join(','));
    }
    if (S.view === 'conditions' && S.cond !== 'all') q.set('c', S.cond);
    if (S.view === 'dimensions') q.set('d', S.dim);
    var s = q.toString();
    try { history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash); } catch (e) {}
  }

  /* ---------------------------------------------------------------- FLIP */
  function flipFirst(container) {
    var pos = new Map();
    [].forEach.call(container.children, function (c) { pos.set(c, c.getBoundingClientRect().top); });
    return pos;
  }
  function flipPlay(container, pos) {
    if (reduce) return;
    [].forEach.call(container.children, function (c) {
      var before = pos.get(c);
      if (before == null) { c.classList.remove('lb-enter'); void c.offsetWidth; c.classList.add('lb-enter'); return; }
      var dy = before - c.getBoundingClientRect().top;
      if (Math.abs(dy) < 1) return;
      c.style.transition = 'none'; c.style.transform = 'translateY(' + dy + 'px)';
      void c.offsetWidth;
      c.style.transition = ''; c.style.transform = '';
    });
  }

  /* ---------------------------------------------------------------- generic chips */
  function chip(label, on, onClick, extra, key) {
    var b = el('button', 'lb-chip' + (extra ? ' ' + extra : ''), label);
    b.type = 'button'; if (key) b.setAttribute('data-k', key);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.addEventListener('click', onClick);
    return b;
  }

  /* ================================================================ VIEW 1: evaluators */
  var rows = new Map(), prevRank = new Map(), lastSig = '';

  function evalControls() {
    var seg = $('metricSeg'); seg.innerHTML = '';
    V.metrics.forEach(function (m) {
      var b = el('button', 'seg-b', esc(m.short));
      b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('data-k', 'metric:' + m.id);
      b.setAttribute('aria-checked', S.metric === m.id ? 'true' : 'false');
      b.title = m.name;
      b.addEventListener('click', function () { S.metric = m.id; update(); });
      seg.appendChild(b);
    });
    var mt = MT[S.metric];
    $('metricNote').innerHTML = '<b>' + esc(mt.name) + '.</b> ' + esc(mt.desc) + (mt.unit === 'pct' ? ' Percent, higher is better.' : ' Fraction, higher is better.');

    var ac = $('accessChips'); ac.innerHTML = '';
    [['all', 'All backbones'], ['proprietary', 'Proprietary'], ['open', 'Open-weight']].forEach(function (a) {
      var b = chip(a[1], !S.backbone && S.access === a[0], function () { S.access = a[0]; S.backbone = ''; update(); }, null, 'access:' + a[0]);
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', b.getAttribute('aria-pressed')); b.removeAttribute('aria-pressed');
      ac.appendChild(b);
    });
    var sel = $('backboneSel');
    if (!sel.options.length) {
      sel.appendChild(new Option('One backbone…', ''));
      V.backbones.forEach(function (b) { sel.appendChild(new Option(b.name, b.id)); });
      sel.addEventListener('change', function () { S.backbone = sel.value; if (!sel.value) S.access = 'all'; update(); });
    }
    sel.value = S.backbone;
    sel.classList.toggle('on', !!S.backbone);

    var mc = $('methodChips'); mc.innerHTML = '';
    V.methods.forEach(function (m) {
      var on = S.methods.indexOf(m.id) >= 0;
      mc.appendChild(chip(esc(m.name), on, function () {
        var i = S.methods.indexOf(m.id);
        if (i >= 0) { if (S.methods.length > 1) S.methods.splice(i, 1); } else S.methods.push(m.id);
        update();
      }, 'k-' + m.kind, 'method:' + m.id));
    });
  }

  function entryKey(r) { return r[0] + '|' + r[1]; }

  function buildRow(r) {
    var m = ME[r[0]], b = BB[r[1]];
    var item = el('div', 'lb-item k-' + m.kind + (r[0] === 'rg' ? ' is-rg' : ''));
    item.setAttribute('role', 'listitem');
    var row = el('button', 'lb-row');
    row.type = 'button'; row.setAttribute('data-k', 'row:' + entryKey(r));
    row.setAttribute('aria-expanded', 'false');
    row.innerHTML =
      '<span class="c-rank"><b class="rk"></b><i class="mv" aria-hidden="true"></i></span>' +
      '<span class="c-name"><b>' + esc(m.name) + '</b><span class="bb">' + esc(b.name) +
      '<em class="acc acc-' + b.access + '">' + (b.access === 'open' ? 'open' : 'API') + '</em></span>' +
      '<span class="bar"><i></i><s class="hu"></s></span></span>' +
      '<span class="c-mets">' + V.metrics.map(function (mt) {
        return '<span class="cell" data-m="' + mt.id + '">' + fmtM(r[2][mt.id], mt.id) + '</span>';
      }).join('') + '</span>' +
      '<span class="c-chev" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span>';
    var det = el('div', 'lb-detail'); det.hidden = true;
    item.appendChild(row); item.appendChild(det);
    row.addEventListener('click', function () {
      var k = entryKey(r);
      S.open = S.open === k ? null : k;
      renderEvaluators(true);
      restoreFocus('row:' + k);
    });
    item._r = r;
    return item;
  }

  function detailHTML(r) {
    var m = ME[r[0]], b = BB[r[1]], id = S.metric, mt = MT[id], v = r[2][id];
    var same = V.results.filter(function (x) { return x[1] === r[1] && x[2][id] != null; })
      .sort(function (a, c) { return c[2][id] - a[2][id]; });
    var mx = Math.max(scaleMax(id) === 1 ? 1 : 0, V.human[id] || 0, same.length ? same[0][2][id] : 0) * (mt.unit === 'pct' ? 1.08 : 1);
    if (mt.unit === 'pct') mx = Math.max(mx, 80);
    var bars = same.map(function (x) {
      var me = x === r;
      return '<div class="mini' + (me ? ' me' : '') + (x[0] === 'rg' ? ' rg' : '') + '"><span>' + esc(ME[x[0]].name) + '</span><i><b style="width:' + (x[2][id] / mx * 100).toFixed(1) + '%"></b></i><em>' + fmtM(x[2][id], id) + '</em></div>';
    }).join('');
    if (V.human[id] != null) bars += '<div class="mini hum"><span>Human agreement</span><i><b style="width:' + (V.human[id] / mx * 100).toFixed(1) + '%"></b></i><em>' + fmtM(V.human[id], id) + '</em></div>';

    var facts = [];
    var g = V.results.filter(function (x) { return x[0] === 'gplus' && x[1] === r[1]; })[0];
    if (r[0] !== 'gplus' && g && g[2][id] != null) facts.push(['vs. GLiDE+ on this backbone', diffM(v, g[2][id], id)]);
    if (V.human[id] != null) facts.push(['Gap to human agreement', diffM(v, V.human[id], id)]);
    var cot = V.results.filter(function (x) { return x[0] === 'cot' && x[1] === r[1]; })[0];
    if (id === 'f1' && r[0] !== 'cot' && cot && V.human.f1) {
      var share = (v - cot[2].f1) / (V.human.f1 - cot[2].f1) * 100;
      if (share > 0) facts.push(['CoT-to-human gap closed', share.toFixed(0) + '%']);
    }
    if (r[3]) {
      if (r[3].req != null) facts.push(['VLM requests per clip', r[3].req.toFixed(1)]);
      if (r[3].frames != null) facts.push(['Distinct frames per clip', String(r[3].frames)]);
      facts.push(['Wall-clock per clip', r[3].s + ' s'], ['Cost per clip', 'USD ' + r[3].usd.toFixed(3)]);
    }

    return '<div class="d-col d-about"><p class="d-k">Method</p><p>' + esc(m.desc) + '</p>' +
      '<p class="d-k">Backbone</p><p>' + esc(b.name) + ' · ' + (b.access === 'open' ? 'open-weight' + (b.size ? ', ' + b.size : '') : 'proprietary API') + '</p></div>' +
      '<div class="d-col"><p class="d-k">' + esc(mt.name) + ' of every method on ' + esc(b.name) + '</p>' + bars + '</div>' +
      '<div class="d-col d-facts">' + facts.map(function (f) { return '<div><span>' + esc(f[0]) + '</span><b>' + esc(f[1]) + '</b></div>'; }).join('') +
      (r[3] ? '<p class="d-note">Budget on the Gemma4-31B local deployment (4×L40 GPUs, BF16, USD 1.20 per GPU-hour). Calls within a clip run in parallel, so wall-clock is not proportional to requests.</p>' : '') + '</div>';
  }

  function renderEvaluators(fromClick) {
    var id = S.metric, list = $('boardList');
    var pool = V.results.filter(function (r) {
      if (S.methods.indexOf(r[0]) < 0) return false;
      if (S.backbone) return r[1] === S.backbone;
      return S.access === 'all' || BB[r[1]].access === S.access;
    });
    var ranked = pool.filter(function (r) { return r[2][id] != null; })
      .sort(function (a, b) { return (b[2][id] - a[2][id]) || (b[2].f1 - a[2].f1); });
    var missing = pool.length - ranked.length;

    // header
    $('boardHead').innerHTML = V.metrics.map(function (mt) {
      return '<span class="cell' + (mt.id === id ? ' sel' : '') + '" data-m="' + mt.id + '">' + esc(mt.short) + (mt.id === id ? ' ↓' : '') + '</span>';
    }).join('');

    // column ranges for heat shading
    var rng = {};
    V.metrics.forEach(function (mt) {
      var vals = ranked.map(function (r) { return r[2][mt.id]; }).filter(function (x) { return x != null; });
      rng[mt.id] = vals.length ? [Math.min.apply(null, vals), Math.max.apply(null, vals)] : [0, 1];
    });

    var sig = [id, S.access, S.backbone, S.methods.slice().sort().join(',')].join('/');
    var changed = sig !== lastSig;
    var first = flipFirst(list);

    var keep = new Set();
    var mx = id === 'f1' || id === 'f1iou' ? 80 : 1;
    ranked.forEach(function (r, i) {
      var k = entryKey(r); keep.add(k);
      var it = rows.get(k); if (!it) { it = buildRow(r); rows.set(k, it); }
      it.querySelector('.rk').textContent = i + 1;
      it.classList.toggle('top1', i === 0);
      // movement badge
      var mv = it.querySelector('.mv'), was = prevRank.get(k);
      mv.className = 'mv'; mv.textContent = '';
      if (changed && was != null && was !== i + 1) {
        var up = was > i + 1;
        mv.className = 'mv ' + (up ? 'up' : 'down'); mv.textContent = (up ? '▲' : '▼') + Math.abs(was - (i + 1));
      }
      // cells
      [].forEach.call(it.querySelectorAll('.lb-row .cell'), function (c) {
        var m = c.getAttribute('data-m'), v = r[2][m], R = rng[m];
        c.classList.toggle('sel', m === id);
        c.classList.toggle('na', v == null);
        var t = v == null || R[1] === R[0] ? 0.5 : (v - R[0]) / (R[1] - R[0]);
        c.style.setProperty('--t', v == null ? 0 : (0.15 + t * 0.85).toFixed(3));
      });
      var bar = it.querySelector('.bar');
      bar.firstChild.style.width = (r[2][id] / mx * 100).toFixed(1) + '%';
      var hu = V.human[id];
      bar.lastChild.style.left = hu != null ? (hu / mx * 100).toFixed(1) + '%' : '';
      bar.lastChild.hidden = hu == null;
      // detail
      var isOpen = S.open === k, det = it.querySelector('.lb-detail');
      it.classList.toggle('open', isOpen);
      it.querySelector('.lb-row').setAttribute('aria-expanded', String(isOpen));
      if (isOpen) det.innerHTML = detailHTML(r);
      det.hidden = !isOpen;
      list.appendChild(it);
    });
    [].slice.call(list.children).forEach(function (c) { if (!keep.has(entryKey(c._r))) list.removeChild(c); });
    if (!fromClick) flipPlay(list, first);

    if (changed) { prevRank = new Map(); ranked.forEach(function (r, i) { prevRank.set(entryKey(r), i + 1); }); lastSig = sig; }

    // human reference row
    var hum = $('boardHuman');
    hum.innerHTML = '<span class="c-rank"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/></svg></span>' +
      '<span class="c-name"><b>Human agreement</b><span class="bb">Senior annotators vs. each other, 180-clip gold subset</span></span>' +
      '<span class="c-mets">' + V.metrics.map(function (mt) { return '<span class="cell' + (mt.id === id ? ' sel' : '') + '">' + fmtM(V.human[mt.id], mt.id) + '</span>'; }).join('') + '</span><span class="c-chev"></span>';
    hum.hidden = !ranked.length;
    $('boardEmpty').hidden = !!ranked.length;

    var foot = [];
    foot.push(ranked.length + ' evaluator' + (ranked.length === 1 ? '' : 's') + ' ranked by ' + MT[id].name + '.');
    if (missing) foot.push(missing + ' selected evaluator' + (missing === 1 ? ' is' : 's are') + ' hidden because the paper does not report ' + MT[id].short + ' for ' + (missing === 1 ? 'it' : 'them') + '.');
    var extra = S.methods.some(function (m) { return MAIN.indexOf(m) < 0; });
    if (extra) foot.push('Methods beyond CoT, GLiDE+ and RoboGaze were run on Gemma4-31B and Gemini 3.1 Pro only.');
    if (id === 'sevr') foot.push('Severe-event recall is reported for the Gemma4-31B runs.');
    foot.push('Tap a row for details.');
    $('boardFoot').textContent = foot.join(' ');

    // live summary in the header
    if (ranked.length) {
      var t = ranked[0];
      setTop('<span class="lt-k">Top-ranked</span><b>' + esc(ME[t[0]].name) + '</b><span class="lt-on">on ' + esc(BB[t[1]].name) + '</span><span class="lt-v">' + fmtM(t[2][id], id) + '<small>' + esc(MT[id].short) + '</small></span>' +
        (ranked[1] ? '<span class="lt-n">' + diffM(t[2][id], ranked[1][2][id], id) + ' over #2, ' + esc(ME[ranked[1][0]].name) + ' · ' + esc(BB[ranked[1][1]].name) + '</span>' : ''));
    } else setTop('');
  }

  function setTop(html) {
    var t = $('lbTop');
    if (t._h === html) return;
    t._h = html;
    t.classList.remove('flash'); t.innerHTML = html; t.hidden = !html;
    if (!reduce) { void t.offsetWidth; t.classList.add('flash'); }
  }

  /* ================================================================ VIEW 2/3: slice boards */
  var ENTRANTS = [
    { id: 'rg', name: 'RoboGaze', cls: 'rg' },
    { id: 'gplus', name: 'GLiDE+', cls: 'gl' },
    { id: 'cot', name: 'CoT prompting', cls: 'cot' }
  ];

  function allConds() {
    var out = [Object.assign({ axis: 'All', axisId: 'all' }, V.allSlice)];
    V.axes.forEach(function (a) { a.slices.forEach(function (s) { out.push(Object.assign({ axis: a.name, axisId: a.id }, s)); }); });
    return out;
  }

  function picker(host, groups, current, onPick) {
    host.innerHTML = '';
    groups.forEach(function (g) {
      var wrap = el('div', 'lb-axis');
      if (g.name) wrap.appendChild(el('span', 'lb-axis-l', esc(g.name)));
      var cs = el('div', 'lb-chips');
      g.items.forEach(function (s) {
        var b = chip(esc(s.name) + (s.n ? '<small>' + s.n + '</small>' : '') + (s.heldout ? '<em>held out</em>' : ''), s.id === current, function () { onPick(s.id); }, null, 'pick:' + s.id);
        b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(s.id === current)); b.removeAttribute('aria-pressed');
        cs.appendChild(b);
      });
      wrap.appendChild(cs); host.appendChild(wrap);
    });
  }

  function rankCard(host, kicker, title, sub, entrants, s, extras) {
    var mx = 80;
    var ranked = entrants.filter(function (e) { return s[e.id] != null; }).sort(function (a, b) { return s[b.id] - s[a.id]; });
    var box = host._box;
    if (!box) {
      host.innerHTML = '<div class="rc-head"><p class="rc-k">Ranking on this condition</p><h3></h3><p class="rc-sub"></p></div><div class="rc-list"></div><div class="rc-extra"></div>';
      box = host._box = { h: host.querySelector('h3'), sub: host.querySelector('.rc-sub'), list: host.querySelector('.rc-list'), extra: host.querySelector('.rc-extra'), items: {} };
    }
    host.querySelector('.rc-k').textContent = kicker; box.h.innerHTML = title; box.sub.innerHTML = sub;
    var first = flipFirst(box.list);
    ranked.forEach(function (e, i) {
      var it = box.items[e.id];
      if (!it) {
        it = box.items[e.id] = el('div', 'rc-row rc-' + e.cls, '<b class="rk"></b><span class="nm">' + esc(e.name) + '</span><span class="trk"><i></i></span><em class="vl"></em>');
      }
      it.querySelector('.rk').textContent = e.cls === 'hu' ? '' : (i + 1 - ranked.slice(0, i).filter(function (x) { return x.cls === 'hu'; }).length);
      it.querySelector('.trk i').style.width = (s[e.id] / mx * 100).toFixed(1) + '%';
      it.querySelector('.vl').textContent = s[e.id].toFixed(1);
      box.list.appendChild(it);
    });
    flipPlay(box.list, first);
    box.extra.innerHTML = extras || '';
  }

  function ciBar(g, lo, hi) {
    var sc = function (v) { return (v / 24 * 100).toFixed(1) + '%'; };
    return '<span class="ci" aria-hidden="true"><i style="left:' + sc(g[1]) + ';width:calc(' + sc(g[2]) + ' - ' + sc(g[1]) + ')"></i><b style="left:' + sc(g[0]) + '"></b></span>';
  }

  function sortTable(host, cols, data, sortKey, selId, onSel, onSort) {
    var tbl = host._t;
    if (!tbl) {
      host.innerHTML = '<div class="tb-head"></div><div class="tb-body"></div>';
      tbl = host._t = { head: host.querySelector('.tb-head'), body: host.querySelector('.tb-body'), rows: {} };
    }
    tbl.head.style.gridTemplateColumns = tbl.body.style.gridTemplateColumns = '';
    host.style.setProperty('--cols', cols.map(function (c) { return c.w; }).join(' '));
    tbl.head.innerHTML = '';
    cols.forEach(function (c) {
      var b = el('button', 'th' + (c.num ? ' num' : '') + (sortKey[0] === c.id ? ' on' : ''), esc(c.name) + (sortKey[0] === c.id ? (sortKey[1] < 0 ? ' ↓' : ' ↑') : ''));
      b.type = 'button'; b.setAttribute('data-k', 'th:' + c.id);
      if (c.sort === false) b.disabled = true;
      b.addEventListener('click', function () { onSort(c.id); });
      b.setAttribute('aria-label', 'Sort by ' + c.name);
      tbl.head.appendChild(b);
    });
    var key = cols.filter(function (c) { return c.id === sortKey[0]; })[0];
    var sorted = data.slice().sort(function (a, b) {
      var va = key.val(a), vb = key.val(b);
      if (typeof va === 'string') return sortKey[1] * va.localeCompare(vb);
      return sortKey[1] * (va - vb);
    });
    // heat ranges
    var rng = {}, hv = [];
    cols.forEach(function (c) { if (c.heat) hv = hv.concat(data.map(c.val)); });
    var HR = [Math.min.apply(null, hv), Math.max.apply(null, hv)];
    cols.forEach(function (c) { if (c.heat) rng[c.id] = HR; });
    var first = flipFirst(tbl.body);
    sorted.forEach(function (d) {
      var r = tbl.rows[d.id];
      if (!r) {
        r = tbl.rows[d.id] = el('button', 'tb-row');
        r.type = 'button'; r.setAttribute('data-k', 'tbrow:' + d.id);
        r.addEventListener('click', function () { onSel(d.id); });
      }
      r.innerHTML = cols.map(function (c) {
        var style = '';
        if (c.heat) { var R = rng[c.id], t = R[1] === R[0] ? .5 : (c.val(d) - R[0]) / (R[1] - R[0]); style = ' style="--t:' + (0.15 + t * 0.85).toFixed(3) + '"'; }
        return '<span class="td' + (c.num ? ' num' : '') + (c.heat ? ' heat' : '') + (c.cls ? ' ' + c.cls : '') + '"' + style + '>' + c.html(d) + '</span>';
      }).join('');
      r.classList.toggle('sel', d.id === selId);
      r.setAttribute('aria-pressed', String(d.id === selId));
      tbl.body.appendChild(r);
    });
    flipPlay(tbl.body, first);
  }

  function renderConditions() {
    var conds = allConds(), C = by(conds);
    if (!C[S.cond]) S.cond = 'all';
    var s = C[S.cond];
    var groups = [{ name: 'Overall', items: [V.allSlice] }].concat(V.axes.map(function (a) { return { name: a.name, items: a.slices }; }));
    picker($('condPicker'), groups, S.cond, function (id) { S.cond = id; update(); });

    var all = V.allSlice, g = s.gain;
    var title = esc(s.name) + (s.heldout ? ' <em class="ho">held out</em>' : '');
    var sub = s.n + ' clips' + (s.id === 'all' ? ' · the whole benchmark' : ' · ' + esc(s.axis.toLowerCase())) + ' · mean of 8 backbones';
    var ex = '<div class="gain"><span class="gk">RoboGaze over GLiDE+</span><b>' + sgn(g[0]) + '</b><span class="gci">95% CI ' + g[1].toFixed(1) + ' to ' + g[2].toFixed(1) + '</span>' + ciBar(g) + '</div>';
    if (s.id !== 'all') {
      ex += '<div class="cmp"><span>RoboGaze here vs. all clips</span><b>' + s.rg.toFixed(1) + ' vs. ' + all.rg.toFixed(1) + ' (' + sgn(s.rg - all.rg) + ')</b></div>' +
        '<div class="cmp"><span>Margin here vs. all clips</span><b>' + sgn(g[0]) + ' vs. ' + sgn(all.gain[0]) + '</b></div>';
    }
    rankCard($('condRank'), 'Ranking on this condition', title, sub, ENTRANTS, s, ex);

    var cols = [
      { id: 'name', name: 'Condition', w: 'minmax(0,1.9fr)', val: function (d) { return d.name; }, html: function (d) { return '<b>' + esc(d.name) + '</b><small>' + esc(d.axis) + (d.heldout ? ' · held out' : '') + '</small>'; } },
      { id: 'n', name: 'Clips', w: '.55fr', num: true, val: function (d) { return d.n; }, html: function (d) { return d.n; } },
      { id: 'cot', name: 'CoT', w: '.6fr', num: true, heat: true, cls: 'm-cot', val: function (d) { return d.cot; }, html: function (d) { return d.cot.toFixed(1); } },
      { id: 'gplus', name: 'GLiDE+', w: '.7fr', num: true, heat: true, cls: 'm-gl', val: function (d) { return d.gplus; }, html: function (d) { return d.gplus.toFixed(1); } },
      { id: 'rg', name: 'RoboGaze', w: '.8fr', num: true, heat: true, cls: 'm-rg', val: function (d) { return d.rg; }, html: function (d) { return '<b>' + d.rg.toFixed(1) + '</b>'; } },
      { id: 'gain', name: 'Gain [95% CI]', w: 'minmax(0,1.5fr)', num: true, val: function (d) { return d.gain[0]; }, html: function (d) { return '<b class="gv">' + sgn(d.gain[0]) + '</b>' + ciBar(d.gain); } }
    ];
    sortTable($('condTable'), cols, conds, S.condSort, S.cond, function (id) { S.cond = id; update(); }, function (k) {
      S.condSort = S.condSort[0] === k ? [k, -S.condSort[1]] : [k, k === 'name' ? 1 : -1]; update();
    });

    var r = [s.rg, s.gplus].map(function (x) { return x.toFixed(1); });
    setTop('<span class="lt-k">' + esc(s.name) + '</span><b>RoboGaze</b><span class="lt-v">' + r[0] + '<small>F1</small></span><span class="lt-n">' + sgn(g[0]) + ' over GLiDE+ (' + r[1] + ') on ' + s.n + ' clips</span>');
  }

  function renderDimensions() {
    var D = by(V.dimensions);
    if (!D[S.dim]) S.dim = V.dimensions[0].id;
    var d = D[S.dim];
    var groups = [];
    V.dimensions.forEach(function (x) {
      var g = groups.filter(function (y) { return y.name === x.group; })[0];
      if (!g) groups.push(g = { name: x.group, items: [] });
      g.items.push(x);
    });
    picker($('dimPicker'), groups, S.dim, function (id) { S.dim = id; update(); });

    var gap = d.human - d.rg, gap0 = d.human - d.gplus;
    var closed = (d.rg - d.cot) / (d.human - d.cot) * 100;
    var ex = '<div class="cmp"><span>Gap to human agreement</span><b>' + gap.toFixed(1) + ' F1 (GLiDE+: ' + gap0.toFixed(1) + ')</b></div>' +
      '<div class="cmp"><span>CoT-to-human gap closed by RoboGaze</span><b>' + closed.toFixed(0) + '%</b></div>' +
      '<div class="cmp"><span>RoboGaze over GLiDE+</span><b>' + sgn(d.rg - d.gplus) + '</b></div>';
    rankCard($('dimRank'), 'Ranking on this dimension', esc(d.name), esc(d.group) + ' · 180-clip gold subset · Gemini 3.1 Pro',
      [{ id: 'human', name: 'Human', cls: 'hu' }].concat(ENTRANTS), d, ex);

    var cols = [
      { id: 'name', name: 'Dimension', w: 'minmax(0,1.9fr)', val: function (x) { return x.name; }, html: function (x) { return '<b>' + esc(x.name) + '</b><small>' + esc(x.group) + '</small>'; } },
      { id: 'cot', name: 'CoT', w: '.6fr', num: true, heat: true, cls: 'm-cot', val: function (x) { return x.cot; }, html: function (x) { return x.cot.toFixed(1); } },
      { id: 'gplus', name: 'GLiDE+', w: '.7fr', num: true, heat: true, cls: 'm-gl', val: function (x) { return x.gplus; }, html: function (x) { return x.gplus.toFixed(1); } },
      { id: 'rg', name: 'RoboGaze', w: '.8fr', num: true, heat: true, cls: 'm-rg', val: function (x) { return x.rg; }, html: function (x) { return '<b>' + x.rg.toFixed(1) + '</b>'; } },
      { id: 'human', name: 'Human', w: '.7fr', num: true, cls: 'm-hu', val: function (x) { return x.human; }, html: function (x) { return x.human.toFixed(1); } },
      { id: 'gap', name: 'Gap to human', w: '.95fr', num: true, val: function (x) { return x.human - x.rg; }, html: function (x) { var v = x.human - x.rg; return '<span class="gap"><i style="width:' + (v / 16 * 100).toFixed(1) + '%"></i></span>' + v.toFixed(1); } }
    ];
    sortTable($('dimTable'), cols, V.dimensions, S.dimSort, S.dim, function (id) { S.dim = id; update(); }, function (k) {
      S.dimSort = S.dimSort[0] === k ? [k, -S.dimSort[1]] : [k, k === 'name' ? 1 : -1]; update();
    });

    setTop('<span class="lt-k">' + esc(d.name) + '</span><b>RoboGaze</b><span class="lt-v">' + d.rg.toFixed(1) + '<small>F1</small></span><span class="lt-n">' + gap.toFixed(1) + ' below human agreement (' + d.human.toFixed(1) + ')</span>');
  }

  /* ================================================================ shell */
  function setVersion(id) {
    V = DATA.versions.filter(function (v) { return v.id === id; })[0] || DATA.versions[0];
    S.ver = V.id;
    BB = by(V.backbones); ME = by(V.methods); MT = by(V.metrics);
    if (!MT[S.metric]) S.metric = 'f1';
    if (S.backbone && !BB[S.backbone]) S.backbone = '';
    S.methods = (S.methods || V.methods.map(function (m) { return m.id; })).filter(function (m) { return ME[m]; });
    if (!S.methods.length) S.methods = MAIN.slice();
    rows = new Map(); prevRank = new Map(); lastSig = '';
    $('boardList').innerHTML = '';
    ['condRank', 'condTable', 'dimRank', 'dimTable'].forEach(function (k) { var h = $(k); h._box = null; h._t = null; h.innerHTML = ''; });
    $('lbAboutVer').textContent = V.label;
  }

  function update() {
    var a = document.activeElement, fk = a && a.getAttribute ? a.getAttribute('data-k') : null;
    [].forEach.call(document.querySelectorAll('.lb-tab'), function (t) {
      var on = t.getAttribute('data-view') === S.view;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      $('panel-' + t.getAttribute('data-view')).hidden = !on;
    });
    if (S.view === 'evaluators') { evalControls(); renderEvaluators(); }
    else if (S.view === 'conditions') renderConditions();
    else renderDimensions();
    writeURL();
    restoreFocus(fk);
  }
  function restoreFocus(fk) {   // controls/rows are re-rendered or re-ordered on every update
    var n = fk && document.querySelector('[data-k="' + fk + '"]');
    if (n && n !== document.activeElement) n.focus({ preventScroll: true });
  }

  function init() {
    readURL();
    setVersion(S.ver || DATA.versions[0].id);

    if (DATA.versions.length > 1) {
      var vs = $('lbVersion');
      DATA.versions.forEach(function (v) { vs.appendChild(new Option(v.label + ' (' + v.date + ')', v.id)); });
      vs.value = V.id; $('lbVersionWrap').hidden = false;
      vs.addEventListener('change', function () { setVersion(vs.value); update(); });
    }

    var tabs = [].slice.call(document.querySelectorAll('.lb-tab'));
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { S.view = t.getAttribute('data-view'); update(); });
      t.addEventListener('keydown', function (e) {
        var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!k) return;
        e.preventDefault();
        var n = tabs[(i + k + tabs.length) % tabs.length];
        n.focus(); n.click();
      });
    });
    [].forEach.call(document.querySelectorAll('[data-preset]'), function (b) {
      b.addEventListener('click', function () {
        S.methods = b.getAttribute('data-preset') === 'all' ? V.methods.map(function (m) { return m.id; }) : MAIN.slice();
        update();
      });
    });
    var nav = $('nav');
    function onScroll() { nav.classList.toggle('stuck', window.scrollY > 8); }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    update();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
