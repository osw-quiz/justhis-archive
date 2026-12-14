/* Welcome to my Home-page — 시안 동작 (로컬 미리보기 전용) */
(function () {
  'use strict';

  var D = window.ARCHIVE || { items: [], timeline: [], tracks: [], awards: [], counts: { all: 0 } };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var START = 1991, END = 2026;
  var pct = function (y) { return ((y - START) / (END - START)) * 100; };
  var fmt = function (iso) { return iso ? String(iso).slice(0, 10).replace(/-/g, '.') : ''; };
  var trackMeta = {};
  (D.tracks || []).forEach(function (t) { trackMeta[t.key] = t; });

  /* 시간축은 4개 핵심 트랙(생애·음악·수상·사상)만 — 나머지 기록은 아카이브 카드에 그대로 */
  var CORE_TL = (D.timeline || []).filter(function (e) { return !!trackMeta[e.track]; });
  [['tl-scenes', CORE_TL.length], ['tlc-scenes', CORE_TL.length]].forEach(function (p) {
    var el = document.getElementById(p[0]); if (el) el.textContent = CORE_TL.length;
  });

  /* ── 모션 — 스크롤 리빌 ─────────────────────────────── */
  var REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var io = null;
  if (!REDUCE && 'IntersectionObserver' in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        en.target.classList.add('is-in');
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
  }

  function revealWatch(list, step, cap) {
    if (!io || !list) return;
    step = step == null ? 40 : step;
    cap = cap == null ? 320 : cap;
    list.forEach(function (el, i) {
      if (!el || el.dataset.rv) return;
      el.dataset.rv = '1';
      el.setAttribute('data-reveal', '');
      el.style.setProperty('--rv-d', Math.min(i * step, cap) + 'ms');
      el.addEventListener('animationend', function (e) {
        if (e.target !== el) return;
        el.removeAttribute('data-reveal');
        el.classList.remove('is-in');
        el.style.removeProperty('--rv-d');
        delete el.dataset.rv;
      }, { once: true });
      io.observe(el);
    });
  }

  /* ── 숫자 채우기 ─────────────────────────────────────── */
  var counts = D.counts || { all: 0 };
  var meta = D.meta || {};
  ['k-count', 'a-count'].forEach(function (id) {
    var el = document.getElementById(id); if (el) el.textContent = counts.all;
  });
  var fCount = document.getElementById('f-count'); if (fCount) fCount.textContent = counts.all;
  ['a-src', 'f-src'].forEach(function (id) {
    var el = document.getElementById(id); if (el) el.textContent = meta.sourceCount || '';
  });
  var aTs = document.getElementById('a-ts'); if (aTs) aTs.textContent = meta.tsCount || '';
  ['m-count'].forEach(function (id) { var e = document.getElementById(id); if (e) e.textContent = counts.all; });
  ['m-src'].forEach(function (id) { var e = document.getElementById(id); if (e) e.textContent = meta.sourceCount || ''; });
  ['m-ts'].forEach(function (id) { var e = document.getElementById(id); if (e) e.textContent = meta.tsCount || ''; });
  var mbCount = $('.mbar-btn[href="#archive"] .mb-s');
  if (mbCount) mbCount.textContent = counts.all + '건';

  /* ── 01 / 시간축 레일 ───────────────────────────────── */
  function buildAxis() {
    var axis = document.getElementById('tl-axis');
    if (!axis) return;
    axis.innerHTML = '';

    var head = document.createElement('div');
    head.className = 'tl-head-row';
    head.innerHTML = '<span class="tl-name-sp"></span>';
    var years = document.createElement('div');
    years.className = 'tl-years';
    for (var y = START; y <= END; y++) {
      var t = document.createElement('i');
      t.className = 'tl-minor';
      t.style.left = pct(y) + '%';
      years.appendChild(t);
    }
    var marks = [];
    for (var m = START; m <= END; m += 5) marks.push(m);
    if (marks[marks.length - 1] !== END) marks.push(END);
    marks.forEach(function (m) {
      var s = document.createElement('span');
      s.className = 'tl-yr' + (m === START || m === END ? ' edge' : '') +
        (m === START ? ' at-start' : m === END ? ' at-end' : '');
      s.style.left = pct(m) + '%';
      s.textContent = m;
      years.appendChild(s);
    });
    head.appendChild(years);
    axis.appendChild(head);

    var rows = document.createElement('div');
    rows.className = 'tl-rows';

    var grid = document.createElement('div');
    grid.className = 'tl-grid';
    marks.forEach(function (m) {
      var g = document.createElement('i');
      g.className = 'tl-gridline' + (m === START || m === END ? ' edge' : '');
      g.style.left = pct(m) + '%';
      grid.appendChild(g);
    });
    rows.appendChild(grid);

    var trackOrder = (D.tracks || []).map(function (t) { return t.key; });
    var byTrack = {};
    (D.timeline || []).forEach(function (e) {
      (byTrack[e.track] = byTrack[e.track] || []).push(e);
    });

    var plots = [];
    trackOrder.forEach(function (key) {
      var evs = (byTrack[key] || []).slice().sort(function (a, b) { return a.year - b.year; });
      if (!evs.length) return;
      var tm = trackMeta[key] || { ko: key, en: key };
      var row = document.createElement('div');
      row.className = 'tl-row' + (key === 'music' ? ' is-blue' : key === 'award' ? ' is-warm' :
        key === 'life' ? ' is-amber' : key === 'thought' ? ' is-sage' : '');
      row.innerHTML = '<div class="tl-name"><b>' + tm.ko + '</b><span>' + tm.en + '</span></div>';
      var plot = document.createElement('div');
      plot.className = 'tl-plot';
      row.appendChild(plot);
      rows.appendChild(row);

      evs.forEach(function (ev) {
        var dot = document.createElement('i');
        dot.className = 'tl-ev' + (ev.res === 'win' ? ' is-win' : ev.res === 'nom' ? ' is-nom' : '') +
          (ev.id ? ' is-link' : '');
        dot.style.left = pct(ev.year) + '%';
        dot.title = ev.year + ' — ' + ev.text.replace(/<[^>]+>/g, '');
        if (ev.id) dot.dataset.id = ev.id;
        plot.appendChild(dot);
      });
      plots.push({ plot: plot, evs: evs });
    });
    axis.appendChild(rows);

    /* 라벨 배치 — 겹치면 아래 줄로, 두 줄도 차면 생략. 폭 밖으로는 밀지 않는다. */
    requestAnimationFrame(function () {
      plots.forEach(function (item) {
        var plot = item.plot;
        var w = plot.clientWidth || 1;
        var lastRight = [-1e9, -1e9];
        item.evs.forEach(function (ev) {
          if (!ev.rail) return;
          var cap = document.createElement('span');
          cap.className = 'tl-cap';
          cap.innerHTML = '<span class="cy">' + ev.year + '</span>' + ev.rail;
          cap.style.left = '0px';
          cap.style.visibility = 'hidden';
          plot.appendChild(cap);
          var cw = cap.offsetWidth || 0;
          var cx = (pct(ev.year) / 100) * w;
          var left = Math.max(0, Math.min(w - cw, cx - cw / 2));
          var slot = -1;
          if (left > lastRight[0] + 10) slot = 0;
          else if (left > lastRight[1] + 10) slot = 1;
          if (slot < 0) { cap.remove(); return; }
          cap.classList.add(slot === 0 ? 'row-up' : 'row-dn');
          cap.style.left = left + 'px';
          cap.style.setProperty('--stem', (cx - left) + 'px');
          cap.style.visibility = '';
          lastRight[slot] = left + cw;
        });
      });
      buildGapBand();
    });
  }

  function buildGapBand() {
    var firstPlot = document.querySelector('.tl-row .tl-plot');
    if (!firstPlot || firstPlot.querySelector('.tl-nodata')) return;
    var nb = document.createElement('div');
    nb.className = 'tl-nodata';
    nb.style.left = pct(1992.5) + '%';
    nb.style.width = (pct(2009.5) - pct(1992.5)) + '%';
    nb.innerHTML = '<span>1992 — 2009 · 공개된 기록 없음</span>';
    firstPlot.appendChild(nb);
  }

  /* ── 01 / 연대기 인덱스 ─────────────────────────────── */
  function buildIndex() {
    var ol = document.getElementById('tl-index');
    if (!ol) return;
    var order = (D.tracks || []).map(function (t) { return t.key; });
    var evs = CORE_TL.slice().sort(function (a, b) {
      return a.year - b.year || order.indexOf(a.track) - order.indexOf(b.track);
    });
    ol.innerHTML = evs.map(function (e) {
      var tm = trackMeta[e.track] || { en: '' };
      return '<li' + (e.track === 'award' ? ' class="is-award"' : '') + '>' +
        '<span class="y">[' + e.year + ']<i class="tg">' + tm.en + '</i></span>' +
        '<span class="tx">' + e.text + '</span></li>';
    }).join('');
  }

  /* ── 01 / 수상·후보 전적 ────────────────────────────── */
  function buildAwards() {
    var host = document.getElementById('aw-table');
    if (!host) return;
    var rows = (D.awards || []).slice().sort(function (a, b) {
      return a.year - b.year || (a.result === b.result ? 0 : a.result === 'win' ? -1 : 1);
    });
    var html = ['<div class="aw-row head" role="row">' +
      '<span role="columnheader">연도</span>' +
      '<span role="columnheader">시상식</span>' +
      '<span role="columnheader">부문</span>' +
      '<span role="columnheader">작품</span>' +
      '<span class="aw-res" role="columnheader">결과</span></div>'];
    var prevYear = null;
    rows.forEach(function (a) {
      var win = a.result === 'win';
      html.push('<div class="aw-row' + (win ? ' win' : '') + (a.year === prevYear ? '' : ' y-start') + '" role="row">' +
        '<span class="aw-y' + (a.year === prevYear ? ' y-dup' : '') + '" role="cell">' + a.year + '</span>' +
        '<span class="aw-show" role="cell">' + a.show + '</span>' +
        '<span class="aw-cat" role="cell">' + a.category + '</span>' +
        '<span class="aw-work" role="cell">' + a.work + '</span>' +
        '<span class="aw-res" role="cell">' + (win ? '■ 수상' : '□ 후보') + '</span>' +
        (a.note ? '<span class="aw-note">' + a.note + '</span>' : '') +
        '</div>');
      prevYear = a.year;
    });
    host.innerHTML = html.join('');
    var tally = document.getElementById('aw-tally');
    if (tally && D.awardStats) {
      tally.innerHTML = '수상 <b>' + D.awardStats.win + '</b> · 후보 <b>' + D.awardStats.nom + '</b>';
    }
  }

  /* ── 02 / 아카이브 ──────────────────────────────────── */
  var CATS = [
    { key: 'all', ko: '전체', en: 'ALL' },
    { key: 'life', ko: '생애', en: 'LIFE' },
    { key: 'studio', ko: '작업실', en: 'STUDIO' },
    { key: 'style', ko: '패션·타투', en: 'STYLE' },
    { key: 'saju', ko: '사주·건강', en: 'SAJU' },
    { key: 'works', ko: '어록·가사', en: 'WORKS' },
    { key: 'source', ko: '원문', en: 'SOURCE' }
  ];

  var state = { cat: 'all', q: '', sort: 'desc', limit: 12 };

  function tabs() {
    var host = document.getElementById('tabs');
    if (!host) return;
    host.innerHTML = CATS.map(function (c) {
      var n = c.key === 'all' ? counts.all : (counts[c.key] || 0);
      return '<button class="tab" type="button" role="tab" data-cat="' + c.key + '" aria-selected="' +
        (c.key === state.cat) + '"><span>' + c.ko + '</span><span class="cnt">' + n + '</span></button>';
    }).join('');
    host.addEventListener('click', function (e) {
      var b = e.target.closest('.tab'); if (!b) return;
      state.cat = b.dataset.cat;
      state.limit = 12;
      $$('.tab', host).forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
      render();
    });
  }

  function has(it, q) {
    return (it.title + ' ' + it.quote + ' ' + it.summary + ' ' + it.channel + ' ' + it.catKo + ' ' + fmt(it.date))
      .toLowerCase().indexOf(q) >= 0;
  }

  function render() {
    var grid = document.getElementById('grid');
    if (!grid) return;
    var q = state.q.trim().toLowerCase();
    var list = (D.items || []).filter(function (it) {
      if (state.cat !== 'all' && it.cat !== state.cat) return false;
      return q ? has(it, q) : true;
    });
    list.sort(function (a, b) {
      var da = a.date || '9999-99-99', db = b.date || '9999-99-99';
      if (da === db) {
        var na = parseInt(a.n, 10) || 0, nb = parseInt(b.n, 10) || 0;
        return state.sort === 'desc' ? nb - na : na - nb;
      }
      return state.sort === 'desc' ? (da < db ? 1 : -1) : (da > db ? 1 : -1);
    });

    var sliced = list.slice(0, state.limit);
    grid.innerHTML = sliced.map(function (it) {
      var TYPE_KO = { live: '라이브 다시보기', interview: '인터뷰', article: '지면 기사', pictorial: '화보',
        concert: '공연 실황', live_performance: '라이브 퍼포먼스', podcast: '팟캐스트',
        documentary: '다큐멘터리', playlist: '재생목록' };
      var body = it.quote || it.summary || '';
      var isMeta = false;
      var kind = '';
      if (!body && it.cat === 'source') {
        /* 본문 요약이 없는 원문 카드 — 출처는 푸터가 맡고, 본문엔 자료 유형만 */
        kind = TYPE_KO[it.type] || '원문';
        isMeta = true;
      }
      if (!body && !kind && it.channel) body = it.channel + (it.date ? ' · ' + fmt(it.date) : '');
      var src = [it.channel, fmt(it.date), it.ts].filter(Boolean).join(' · ');
      var href = it.url || '#archive';
      return '<a class="card" data-cat="' + (it.cat || '') + '" id="card-' + it.id + '" href="' + href + '" target="_blank" rel="noopener">' +
        '<div class="c-top"><span class="c-n">[' + it.n + ']</span>' +
        '<span class="c-cat">' + (it.catEn || '') + '</span>' +
        (it.ev ? '<span class="c-ev">' + it.ev + '</span>' : '') +
        '</div>' +
        '<h3>' + esc(it.title) + '</h3>' +
        (isMeta
          ? '<p class="c-kind">' + esc(kind) + '</p>'
          : '<p class="c-q">' + (it.quote ? '“' : '') + esc(body) + (it.quote ? '”' : '') + '</p>') +
        '<div class="c-foot"><span class="c-src">' + esc(src) + '</span>' +
        '<span class="c-go"><span class="c-go-tx">원문</span>' +
        '<i class="c-go-ar" aria-hidden="true">↗</i></span></div>' +
        '</a>';
    }).join('');

    /* 마지막 줄 채우기 */
    var cols = document.body.dataset.view === 'mobile' ? 1 : 3;
    var rest = (cols - (sliced.length % cols)) % cols;
    if (sliced.length && rest) {
      for (var i = 0; i < rest; i++) {
        var f = document.createElement('div');
        f.className = 'cfiller';
        f.textContent = i === rest - 1 ? '— ' + list.length + '건 중 ' + sliced.length + '건 —' : '';
        grid.appendChild(f);
      }
    }

    /* 더 보기 */
    var more = document.getElementById('more');
    var moreN = document.getElementById('more-n');
    var moreBtn = document.getElementById('more-btn');
    var moreAll = document.getElementById('more-all');
    if (more) {
      var left = list.length - sliced.length;
      more.hidden = list.length === 0;
      more.classList.toggle('done', left <= 0);
      if (moreN) moreN.innerHTML = '<b>' + sliced.length + '</b> / ' + list.length + '건 표시';
      if (moreBtn) {
        moreBtn.hidden = left <= 0;
        moreBtn.querySelector('span').textContent = '+' + Math.min(12, left);
      }
      if (moreAll) {
        moreAll.hidden = left <= 0;
        moreAll.textContent = '전체 ' + list.length + '건 펼치기';
      }
    }
    var empty = document.getElementById('empty');
    if (empty) empty.hidden = list.length !== 0;

    var res = document.getElementById('result');    if (res) {
      var catKo = (CATS.filter(function (c) { return c.key === state.cat; })[0] || {}).ko || '';
      res.innerHTML = (q ? '‘<b>' + esc(state.q.trim()) + '</b>’ 검색 · ' : '') +
        '<b>' + list.length + '</b>건' +
        (state.cat === 'all' && !q ? '' : ' / 전체 ' + counts.all + '건') +
        ' · ' + (state.sort === 'desc' ? '최신순' : '오래된순');
    }
    syncMobileMeta(list.length);
    /* 새로 렌더된 카드도 같은 페이드 리듬으로 (28ms 스태거) */
    revealWatch($$('#grid .card'), 28, 200);
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function syncMobileMeta(n) {
    var el = $('.mbar-btn[href="#archive"] .mb-s');
    if (el) el.textContent = n + '건';
  }

  /* ── 03 / 원문 ──────────────────────────────────────── */
  function buildSources() {
    var ol = document.getElementById('src-list');
    if (!ol) return;
    var links = (D.items || []).filter(function (it) { return it.cat === 'source'; });
    ol.innerHTML = links.map(function (it) {
      var label = { live: 'LIVE', interview: 'INTERV', article: 'TEXT', playlist: 'LIST' }[it.type] || '';
      return '<li><span class="src-d">' + (fmt(it.date) || '—') + '</span>' +
        '<a class="src-t" href="' + it.url + '" target="_blank" rel="noopener">' + esc(it.title) +
        '<em>' + esc(it.channel) + (label ? ' / ' + label : '') + '</em></a></li>';
    }).join('');
  }

  /* ── 이벤트 ─────────────────────────────────────────── */
  function wire() {
    /* 화면 모드 */
    var btns = $$('.viewsw-btn');
    var qEl = document.getElementById('q');
    function setSearchPh(v) {
      if (!qEl) return;
      var ph = v === 'mobile' ? qEl.dataset.phMb : qEl.dataset.phPc;
      if (ph) qEl.setAttribute('placeholder', ph);
    }
    function setView(v) {
      document.body.setAttribute('data-view', v);
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.setView === v)); });
      try { localStorage.setItem('ja2_view', v); } catch (e) {}
      setSearchPh(v);
      render();
    }
    setSearchPh(document.body.dataset.view);
    btns.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.setView === document.body.dataset.view));
      b.addEventListener('click', function () { setView(b.dataset.setView); });
    });

    /* 테마 */
    var themeBtn = document.getElementById('theme-btn');
    var thTx = themeBtn ? themeBtn.querySelector('.th-tx') : null;
    function applyTheme(t) {
      document.body.setAttribute('data-theme', t);
      if (thTx) thTx.textContent = t === 'dark' ? 'LIGHT' : 'DARK';
      try { localStorage.setItem('ja2_theme', t); } catch (e) {}
    }
    var savedTheme = 'light';
    try { savedTheme = localStorage.getItem('ja2_theme') || 'light'; } catch (e) {}
    applyTheme(savedTheme);
    if (themeBtn) themeBtn.addEventListener('click', function () {
      applyTheme(document.body.dataset.theme === 'dark' ? 'light' : 'dark');
    });

    /* 검색·정렬 */
    var q = document.getElementById('q');
    if (q) q.addEventListener('input', function () {
      state.q = q.value; state.limit = 12; render();
    });
    var moreBtn = document.getElementById('more-btn');
    if (moreBtn) moreBtn.addEventListener('click', function () {
      state.limit += 12; render();
    });
    var moreAll = document.getElementById('more-all');
    if (moreAll) moreAll.addEventListener('click', function () {
      state.limit = 9999; render();
    });
    $$('.sort button').forEach(function (b) {
      b.addEventListener('click', function () {
        state.sort = b.dataset.sort;
        $$('.sort button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        render();
      });
    });

    /* 시간축 접기/펼치기 */
    var tlBtn = document.getElementById('tl-toggle');
    var tlBody = document.getElementById('tl-body');
    var tlCol = document.getElementById('tl-collapsed');
    var ttTx = document.getElementById('tt-tx');
    function setOpen(open, instant) {
      tlBtn.setAttribute('aria-expanded', String(open));
      ttTx.textContent = '1991—2026 핵심 타임라인 ' + (open ? '접기' : '펼치기');
      tlBtn.querySelector('.tt-glyph').textContent = open ? '−' : '+';
      if (open) {
        tlCol.hidden = true;
        tlBody.hidden = false;
        buildAxisOnce();
        if (instant || REDUCE) { tlBody.style.height = 'auto'; tlBody.style.opacity = ''; return; }
        var h = tlBody.scrollHeight;
        tlBody.style.height = '0px';
        tlBody.style.opacity = '0';
        tlBody.classList.add('is-anim');
        void tlBody.offsetHeight;
        tlBody.style.height = h + 'px';
        tlBody.style.opacity = '1';
        var rows = $$('#tl-index li');
        rows.forEach(function (li, i) { li.style.animationDelay = Math.min(i * 24, 460) + 'ms'; });
        tlBody.classList.add('is-opening');
        window.setTimeout(function () {
          tlBody.style.height = 'auto';
          tlBody.classList.remove('is-anim');
        }, 680);
        window.setTimeout(function () {
          tlBody.classList.remove('is-opening');
          rows.forEach(function (li) { li.style.animationDelay = ''; });
        }, 1240);
      } else {
        if (instant || REDUCE) {
          tlBody.hidden = true; tlCol.hidden = false;
          tlBody.style.height = ''; tlBody.style.opacity = '';
          return;
        }
        tlCol.hidden = false;
        tlBody.style.height = tlBody.scrollHeight + 'px';
        tlBody.classList.add('is-anim');
        void tlBody.offsetHeight;
        tlBody.style.height = '0px';
        tlBody.style.opacity = '0';
        window.setTimeout(function () {
          tlBody.hidden = true;
          tlBody.style.height = ''; tlBody.style.opacity = '';
          tlBody.classList.remove('is-anim');
        }, 680);
      }
    }
    var axisBuilt = false;
    function buildAxisOnce() { if (!axisBuilt) { buildAxis(); axisBuilt = true; } }
    if (tlBtn) tlBtn.addEventListener('click', function () {
      setOpen(tlBtn.getAttribute('aria-expanded') !== 'true');
    });
    $$('a[href="#timeline"]').forEach(function (a) {
      a.addEventListener('click', function () { setOpen(true); });
    });

    /* 제보 */
    var form = document.getElementById('sform');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = document.getElementById('smsg');
      var body = document.getElementById('f-body');
      if (!body.value.trim()) {
        msg.textContent = '제보 내용을 적어 주세요 — 어떤 발언이 어디에 있는지.';
        body.focus();
        return;
      }
      msg.textContent = '시안 미리보기입니다 — 실제로 전송되지 않습니다. 지금 사이트에서는 제보 게시판에 바로 등록됩니다.';
      form.reset();
    });

    /* 시간축 점 → 카드 */
    document.addEventListener('click', function (e) {
      var dot = e.target.closest('.tl-ev.is-link');
      if (!dot) return;
      var el = document.getElementById('card-' + dot.dataset.id);
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.style.outline = '2px solid var(--accent)';
      setTimeout(function () { el.style.outline = ''; }, 1600);
    });

    /* 해시로 들어오면 시간축 펼침 */
    if (location.hash === '#timeline' && tlBtn) setOpen(true, true);
  }

  /* ── 시작 ───────────────────────────────────────────── */
  tabs();
  buildIndex();
  buildAwards();
  buildSources();
  render();
  wire();

  /* 첫 화면 코레오그래피 — 타이틀 → 개요 → 소개 → 제보 레저 (80ms 간격) */
  revealWatch([$('.mast'), $('.spec'), $('.hero-foot'), $('.submit-in')], 80, 400);
  /* 섹션·목록 진입 리빌 */
  revealWatch($$('.sec-head'), 0, 0);
  revealWatch([$('.awards'), $('.foot-in')], 0, 0);
  revealWatch($$('#src-list li'), 22, 180);
  revealWatch($$('.bd-list li'), 26, 160);
  revealWatch($$('#nt-list li'), 26, 160);

  var tlBtn = document.getElementById('tl-toggle');
  if (tlBtn) {
    var openByDefault = document.body.dataset.view !== 'mobile';
    tlBtn.setAttribute('aria-expanded', String(openByDefault));
    document.getElementById('tl-body').hidden = !openByDefault;
    document.getElementById('tl-collapsed').hidden = openByDefault;
    document.getElementById('tt-tx').textContent =
      '1991—2026 핵심 타임라인 ' + (openByDefault ? '접기' : '펼치기');
    tlBtn.querySelector('.tt-glyph').textContent = openByDefault ? '−' : '+';
    if (openByDefault) buildAxis();
  }
})();
