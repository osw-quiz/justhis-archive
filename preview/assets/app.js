/* Welcome to my Home-page — 시안 동작 (로컬 미리보기 전용) */
(function () {
  'use strict';

  var D = window.ARCHIVE || { items: [], timeline: [], tracks: [], awards: [], counts: { all: 0 } };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var START = 1991, MID = 2010, END = 2026;
  var pct = function (y) {
    if (y <= START) return 0;
    if (y < MID) return ((y - START) / (MID - START)) * 10;
    if (y <= END) return 10 + ((y - MID) / (END - MID)) * 82;
    return 100;
  };
  var fmt = function (iso) { return iso ? String(iso).slice(0, 10).replace(/-/g, '.') : ''; };
  var trackMeta = {};
  (D.tracks || []).forEach(function (t) { trackMeta[t.key] = t; });

  /* 시간축은 4개 핵심 트랙(생애·음악·수상·사상)만 — 나머지 기록은 아카이브 카드에 그대로 */
  var CORE_TL = (D.timeline || []).filter(function (e) { return !!trackMeta[e.track]; });
  [['tl-scenes', CORE_TL.length]].forEach(function (p) {
    var el = document.getElementById(p[0]); if (el) el.textContent = CORE_TL.length;
  });

  /* ── 모션 — 스크롤 리빌 ─────────────────────────────── */
  var REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var io = null;
  if (!REDUCE && 'IntersectionObserver' in window) {
    /* 양방향 페이드 — 화면에 들어오면 서서히 나타나고, 벗어나면 다시 사라진다.
       요소는 계속 관찰해 두어 오르내릴 때마다 반복된다(위치 이동 없이 opacity만). */
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        en.target.classList.toggle('is-in', en.isIntersecting);
      });
    }, { rootMargin: '-4% 0px -6% 0px', threshold: 0.01 });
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
  ['m-cats'].forEach(function (id) { var e = document.getElementById(id); if (e) e.textContent = 12; });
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
    for (var y = MID; y <= END; y++) {
      var t = document.createElement('i');
      t.className = 'tl-minor';
      t.style.left = pct(y) + '%';
      years.appendChild(t);
    }
    var gapMark = document.createElement('span');
    gapMark.className = 'tl-yr-gap';
    gapMark.style.left = '5%';
    gapMark.textContent = '···';
    years.appendChild(gapMark);

    var marks = [START, 2010, 2014, 2018, 2022, END];
    marks.forEach(function (m) {
      var s = document.createElement('span');
      s.className = 'tl-yr' + (m === START || m === END ? ' edge' : '') +
        (m === START ? ' at-start' : '');
      s.style.left = pct(m) + '%';
      s.textContent = m;
      years.appendChild(s);
    });
    var cont = document.createElement('span');
    cont.className = 'tl-yr tl-yr-cont at-end';
    cont.style.left = '100%';
    cont.textContent = '~';
    years.appendChild(cont);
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
        key === 'life' ? ' is-purple' : key === 'thought' ? ' is-sage' : '');
      row.innerHTML = '<div class="tl-name"><b>' + tm.ko + '</b><span>' + tm.en + '</span></div>';
      var plot = document.createElement('div');
      plot.className = 'tl-plot';
      row.appendChild(plot);
      rows.appendChild(row);

      var byYear = {};
      var yearList = [];
      evs.forEach(function (ev) {
        if (!byYear[ev.year]) { byYear[ev.year] = []; yearList.push(ev.year); }
        byYear[ev.year].push(ev);
      });

      yearList.forEach(function (yr) {
        var group = byYear[yr];
        var lead = group[0];
        var dot = document.createElement('i');
        var awardDot = lead.track === 'award';
        var hasWin = group.some(function (e) { return e.res === 'win'; });
        var hasNom = group.some(function (e) { return e.res === 'nom'; });
        var hasLink = group.some(function (e) { return !!(e.id || e.track === 'award'); });
        dot.className = 'tl-ev' + (hasWin ? ' is-win' : hasNom ? ' is-nom' : '') +
          (hasLink ? ' is-link' : '');
        dot.style.left = pct(yr) + '%';
        dot.title = yr + ' — ' + group.map(function (e) { return e.text.replace(/<[^>]+>/g, ''); }).join(' / ');
        if (lead.id) dot.dataset.id = lead.id;
        dot.dataset.year = yr;
        dot.dataset.track = lead.track;
        if (hasLink) {
          dot.tabIndex = 0;
          dot.setAttribute('role', 'button');
          dot.setAttribute('aria-expanded', 'false');
          dot.dataset.xpKey = lead.id || ('aw:' + yr);
          dot.dataset.xpGroup = lead.track + ':' + yr;
          dot.setAttribute('aria-label', dot.title + ' — 영상·기록 펼치기');
        }
        plot.appendChild(dot);
      });
      plots.push({ plot: plot, evs: evs });
    });
    axis.appendChild(rows);

    /* 라벨 배치 — 겹치면 아래 줄로, 두 줄도 차면 생략. 폭 밖으로는 밀지 않는다. */
    window._tlPlots = plots;
    requestAnimationFrame(relayoutAxisCaptions);
  }

  function relayoutAxisCaptions() {
    var plots = window._tlPlots || [];
    plots.forEach(function (item) {
      var plot = item.plot;
      $$('.tl-cap', plot).forEach(function (c) { c.remove(); });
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
  }

  function buildGapBand() {
    var firstPlot = document.querySelector('.tl-row .tl-plot');
    if (!firstPlot || firstPlot.querySelector('.tl-nodata')) return;
    var nb = document.createElement('div');
    nb.className = 'tl-nodata';
    nb.style.left = '1.2%';
    nb.style.width = '7.6%';
    nb.innerHTML = '<span>···</span>';
    firstPlot.appendChild(nb);
  }

  /* ── 01 / 연대기 인덱스 (PC: 연도별 7×2, 모바일: 전체 제목 리스트) ── */
  function buildIndex() {
    var ol = document.getElementById('tl-index');
    if (!ol) return;
    var order = (D.tracks || []).map(function (t) { return t.key; });
    var sorted = CORE_TL.slice().sort(function (a, b) {
      return a.year - b.year || order.indexOf(a.track) - order.indexOf(b.track);
    });
    if (document.body.dataset.view === 'mobile') {
      ol.innerHTML = sorted.map(function (e) {
        var tm = trackMeta[e.track] || { en: '' };
        var key = e.id || (e.track === 'award' ? 'aw:' + e.year : '');
        var cls = [];
        if (e.track === 'award') cls.push('is-award');
        if (key) cls.push('is-link');
        return '<li' + (cls.length ? ' class="' + cls.join(' ') + '"' : '') +
          ' data-year="' + e.year + '" data-track="' + e.track + '"' +
          (key ? ' data-xp-key="' + key + '" tabindex="0" role="button" aria-expanded="false"' +
            ' aria-label="' + esc(e.year + ' ' + e.text.replace(/<[^>]+>/g, '') + ' — 눌러서 펼치기') + '"' : '') + '>' +
          '<span class="y">[' + e.year + ']<i class="tg">' + tm.en + '</i></span>' +
          '<span class="tx">' + e.text + '</span>' +
          (key ? '<span class="tl-plus" aria-hidden="true"><i></i><i></i></span>' : '') + '</li>';
      }).join('');
      return;
    }
    var byYear = {};
    var years = [];
    sorted.forEach(function (e) {
      if (!byYear[e.year]) {
        byYear[e.year] = [];
        years.push(e.year);
      }
      byYear[e.year].push(e);
    });
    ol.innerHTML = years.map(function (yr) {
      var list = byYear[yr];
      var keys = list.map(function (e) {
        return e.id || (e.track === 'award' ? 'aw:' + e.year : '');
      }).filter(Boolean);
      var hasAward = list.some(function (e) { return e.track === 'award'; });
      var cls = ['tl-year-item'];
      if (hasAward) cls.push('is-award');
      if (keys.length) cls.push('is-link');
      return '<li class="' + cls.join(' ') + '"' +
        ' data-year="' + yr + '"' +
        (keys.length ? ' data-xp-keys="' + keys.join(',') + '" tabindex="0" role="button" aria-expanded="false"' +
          ' aria-label="' + yr + '년 기록 ' + list.length + '건 — 눌러서 펼치기"' : '') + '>' +
        '<span class="y">' + yr + '</span>' +
        (keys.length ? '<span class="tl-plus" aria-hidden="true"><i></i><i></i></span>' : '') + '</li>';
    }).join('');
  }

  /* ── 01 / 수상·후보 전적 ────────────────────────────── */
  /* 각 행이 그해 시상식의 실제 결과·후보 페이지로 — 새 탭 */
  var KHA = 'https://koreanhiphopawards.com/';
  function awardUrl(a) {
    var y = a.year, win = a.result === 'win';
    if (a.show.indexOf('힙합 어워즈') >= 0) {
      if (y === 2017) return KHA + '2017/' + (win ? 'winners' : 'nominees') + '.html';
      if (y === 2019) return KHA + '2019/' + (win ? '2019winners' : 'nominees') + '.html';
      if (y === 2020) return KHA + '2020/nominees.html';
      if (y === 2021) return KHA + '2021/' + (win ? '2021winners' : 'nominees') + '.html';
      if (y === 2023) return KHA + '2023/nominees.html';
      if (y === 2026) return KHA + 'nominees.html';
      return KHA;
    }
    if (a.show.indexOf('한국대중음악상') >= 0) {
      if (y === 2017) return 'https://koreanmusicawards.com/project/%EC%A0%80%EC%8A%A4%EB%94%94%EC%8A%A4justhis-2-many-homes-4-1-kid/';
      if (y === 2019) return /노래/.test(a.category)
        ? 'https://koreanmusicawards.com/project/justhispaloalto-switch/'
        : 'https://koreanmusicawards.com/project/justhispaloalto-4-the-youth/';
    }
    if (a.show.indexOf('힙합플레이야') >= 0) {
      return 'https://hiphopkr.com/news/2014-hiphopplaya-award-winners-announced/';
    }
    return '';
  }

  /* 수상 아코디언 트레이에서 쓸 연도별 시상식 결과 페이지 */
  var AWARD_LINKS = {
    2014: 'https://hiphopkr.com/news/2014-hiphopplaya-award-winners-announced/',
    2017: KHA + '2017/winners.html',
    2019: KHA + '2019/2019winners.html',
    2021: KHA + '2021/2021winners.html',
    2023: KHA + '2023/nominees.html',
    2026: KHA + 'nominees.html'
  };

  function buildAwards() {
    var host = document.getElementById('aw-table');
    if (!host) return;
    var rows = (D.awards || []).slice().sort(function (a, b) {
      return a.year - b.year || (a.result === b.result ? 0 : a.result === 'win' ? -1 : 1);
    });
    var html = ['<div class="aw-row head">' +
      '<span>연도</span>' +
      '<span>시상식</span>' +
      '<span>부문</span>' +
      '<span>작품</span>' +
      '<span class="aw-res">결과</span>' +
      '<span class="aw-go" aria-hidden="true"></span></div>'];
    var prevYear = null;
    rows.forEach(function (a) {
      var win = a.result === 'win';
      var url = awardUrl(a);
      var cls = 'aw-row' + (win ? ' win' : ' is-nom') + (a.year === prevYear ? '' : ' y-start');
      var inner =
        '<span class="aw-y' + (a.year === prevYear ? ' y-dup' : '') + '">' + a.year + '</span>' +
        '<span class="aw-show">' + a.show + '</span>' +
        '<span class="aw-cat">' + a.category + '</span>' +
        '<span class="aw-work">' + a.work + '</span>' +
        '<span class="aw-res">' + (win ? '■ 수상' : '□ 후보') + '</span>' +
        '<span class="aw-go' + (url ? '' : ' is-off') + '" aria-hidden="true">↗</span>';
      html.push(url
        ? '<a class="' + cls + '" href="' + url + '" target="_blank" rel="noopener"' +
          ' aria-label="' + a.year + ' ' + a.show + ' ' + a.category + ' — ' +
          (win ? '수상' : '후보') + '. 시상식 결과 페이지 새 탭에서 열기">' + inner + '</a>'
        : '<div class="' + cls + '">' + inner + '</div>');
      prevYear = a.year;
    });
    host.innerHTML = html.join('');
    host.dataset.collapsed = 'true';
    var tally = document.getElementById('aw-tally');
    if (tally && D.awardStats) {
      tally.innerHTML = '수상 <b>' + D.awardStats.win + '</b> · 후보 <b>' + D.awardStats.nom + '</b>';
    }
    var n = document.getElementById('aw-more-n');
    if (n) n.textContent = '(' + rows.length + '건)';
  }

  /* ── 02 / 아카이브 ──────────────────────────────────── */
  var CATS = [
    { key: 'all', ko: '전체', en: 'ALL' },
    { key: 'interview', ko: '인터뷰', en: 'INTERVIEW' },
    { key: 'works', ko: '어록·가사', en: 'WORKS' },
    { key: 'life', ko: '생애', en: 'LIFE' },
    { key: 'studio', ko: '작업실', en: 'STUDIO' },
    { key: 'performance', ko: '공연·라이브', en: 'STAGE' },
    { key: 'sampling', ko: '샘플링', en: 'SAMPLE' },
    { key: 'live', ko: '라방', en: 'LIVE' },
    { key: 'show', ko: '예능·콘텐츠', en: 'SHOW' },
    { key: 'article', ko: '기사·문서', en: 'ARTICLE' },
    { key: 'style', ko: '패션·타투', en: 'STYLE' },
    { key: 'saju', ko: '사주·건강', en: 'SAJU' },
    { key: 'offair', ko: '비공식·여담', en: 'OFF-AIR' }
  ];

  var isPC = function () { return window.innerWidth >= 1020; };
  /* v229 · 화면 모드 기준 — PC 뷰는 1줄 3칸만 먼저 보여 주고 '더 보기'로 한 줄씩 연다.
     모바일 뷰는 기존 5건 그대로. */
  var getArchivePage = function () {
    return document.body.dataset.view === 'mobile' ? 5 : 3;
  };
  var getSrcPage = function () { return isPC() ? 4 : 3; };

  /* v186 · 03/아카이브도 띄어쓰기를 무시해 찾고 관련성 순('rel')으로 세운다.
     검색어가 없을 때는 기존처럼 최신순('desc')이 기본이다. */
  var state = { cat: 'all', q: '', sort: 'desc', limit: getArchivePage(), manualSort: false };
  var srcState = { q: '', all: false, sort: 'desc' };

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
      state.limit = getArchivePage();
      $$('.tab', host).forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
      render();
    });
  }

  function countIn(hay, needle) {
    var n = 0, p = 0;
    if (!needle) return 0;
    while ((p = hay.indexOf(needle, p)) >= 0) { n++; p += needle.length; }
    return n;
  }

  /* v186 · 관련성 점수 — 띄어쓰기를 지워도 잡는다.
     0 제목에 구절 그대로 · 1 요약·발언·출처에 구절 그대로 ·
     2 제목에서 공백을 지운 구절 · 3 본문에서 공백을 지운 구절 · 4 낱말이 다 들어 있음 */
  function itemHit(it, q, cq, tk) {
    var t = (it.title || '').toLowerCase();
    var rest = ((it.quote || '') + ' ' + (it.summary || '') + ' ' + (it.channel || '') +
      ' ' + (it.catKo || '') + ' ' + fmt(it.date)).toLowerCase();
    var all = t + ' ' + rest;
    if (t.indexOf(q) >= 0) return { rank: 0, score: 3 + countIn(t, q) };
    if (rest.indexOf(q) >= 0) return { rank: 1, score: 2 + countIn(rest, q) };
    if (t.replace(/\s+/g, '').indexOf(cq) >= 0) return { rank: 2, score: 2 };
    if (all.replace(/\s+/g, '').indexOf(cq) >= 0) return { rank: 3, score: 1 };
    var i, sc = 0;
    for (i = 0; i < tk.length; i++) {
      if (all.indexOf(tk[i]) < 0) return null;
      sc += countIn(all, tk[i]);
    }
    return { rank: 4, score: sc };
  }

  function dateKey(d, desc) {
    var m = String(d || '').match(/(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);
    if (!m) return desc ? '0000-00-00' : '9999-99-99';
    return m[1] + '-' + (m[2] || '00') + '-' + (m[3] || '00');
  }

  function buildList() {
    var q = state.q.trim().toLowerCase(), cq = q.replace(/\s+/g, '');
    var tk = q ? q.split(/\s+/).filter(Boolean) : [];
    var rows = [];
    (D.items || []).forEach(function (it) {
      if (state.cat !== 'all' && it.cat !== state.cat) return;
      if (!q) { rows.push({ it: it, rank: 9, score: 0 }); return; }
      var h = itemHit(it, q, cq, tk);
      if (h) rows.push({ it: it, rank: h.rank, score: h.score });
    });
    function byDate(a, b) {
      var desc = state.sort !== 'asc';
      var da = dateKey(a.date, desc), db = dateKey(b.date, desc);
      if (da === db) {
        var na = parseInt(a.n, 10) || 0, nb = parseInt(b.n, 10) || 0;
        return desc ? nb - na : na - nb;
      }
      return desc ? (da < db ? 1 : -1) : (da > db ? 1 : -1);
    }
    if (state.sort === 'rel' && q) {
      rows.sort(function (a, b) {
        if (a.rank !== b.rank) return a.rank - b.rank;
        if (a.score !== b.score) return b.score - a.score;
        return byDate(a.it, b.it);
      });
    } else {
      rows.sort(function (a, b) { return byDate(a.it, b.it); });
    }
    return rows.map(function (r) { return r.it; });
  }


  function ytVid(url) {
    var m = String(url || '').match(/(?:v=|youtu\.be\/|\/live\/|\/embed\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : '';
  }

  /* 카드 하단 버튼 라벨 — 링크가 무엇을 여는지(라방·인터뷰·공연·콘서트·롤아웃·기사·문서)로 구분 */
  var VID_LABEL = { 'GhgF4BuxsVQ': '인터뷰', 'W7oCawm7LKU': '인터뷰', 'AEDwYSa4oYo': '인터뷰',
    'h7OjEgNfqK4': '인터뷰', 'LTFu_zq79dk': '인터뷰', 'JGiUWT4g04g': '인터뷰' };
  function footLabel(it) {
    var t = it.type || '', ch = it.channel || '', cat = it.cat || '';
    var title = it.title || '';
    var txt = title + ' ' + (it.summary || '') + ' ' + (it.quote || '');
    var url = it.url || '';
    var isYT = /youtube\.com|youtu\.be/.test(url);
    var vid = (url.match(/(?:v=|youtu\.be\/|\/live\/|\/embed\/)([A-Za-z0-9_-]{11})/) || [])[1];
    if (vid && VID_LABEL[vid]) return VID_LABEL[vid];
    /* 공연·라이브 카테고리는 채널 이름과 상관없이 공연 라벨을 쓴다 */
    if (cat === 'performance') return t === 'concert' ? '콘서트' : '공연';
    if (t === 'podcast' || /팟캐스트|팟빵|라디오/.test(txt + ch)) return '팟캐스트';
    if (t === 'interview' || /인터뷰|Interview/.test(txt) ||
        /GQ KOREA|HIPHOPPLAYA|힙합보부상|보코스|LookSam|IZM|리드머|DAZED/.test(ch)) return '인터뷰';
    if (t === 'concert' || /콘서트|Live In Seoul|투어|단독 공연/.test(title)) return '콘서트';
    if (t === 'live_performance' || /킬링벌스|퍼포먼스|Live Performance/.test(title)) return '공연';
    if (t === 'pictorial' || /화보/.test(title)) return '화보';
    if (cat === 'works' || it.isSource) {
      if (/롤아웃|티저|리스닝 세션|리스닝 파티|발매 ?\d*분 ?전|발매\s*\d+분|아트워크|트랙리스트|언박싱/.test(title)) return '롤아웃';
    }
    if (t === 'show') return '예능';
    if (t === 'live' || /JUSTHIS Archive/.test(ch) || /라이브방송|라이브 다시보기/.test(title)) return '라방';
    if (t === 'documentary') return '영상';
    if (t === 'playlist') return '재생목록';
    if (/나무위키|wikipedia/.test(ch + url)) return '문서';
    if (t === 'article' || /뉴스|노컷|연합|티스토리|매거진|헤럴드|일보/.test(ch)) return '기사';
    return isYT ? '영상' : '문서';
  }

  function render() {
    var grid = document.getElementById('grid');
    if (!grid) return;
    var list = buildList();

    var sliced = list.slice(0, state.limit);
    grid.innerHTML = sliced.map(function (it) {
      var TYPE_KO = { live: '라이브 다시보기', interview: '인터뷰', article: '지면 기사', pictorial: '화보',
        concert: '공연 실황', live_performance: '라이브 퍼포먼스', podcast: '팟캐스트',
        documentary: '다큐멘터리', playlist: '재생목록' };
      var body = it.quote || it.summary || '';
      var isMeta = false;
      var kind = '';
      if (!body && it.isSource) {
        /* 본문 요약이 없는 원문 카드 — 출처는 푸터가 맡고, 본문엔 자료 유형만 */
        kind = TYPE_KO[it.type] || it.catKo || '자료';
        isMeta = true;
      }
      if (!body && !kind && it.channel) body = it.channel + (it.date ? ' · ' + fmt(it.date) : '');
      var src = [it.channel, fmt(it.date), it.ts].filter(Boolean).join(', ');
      var href = it.url || '#archive';
      var vid = ytVid(href);
      var isMob = document.body.dataset.view === 'mobile';
      if (isMob) {
        var mediaHtml = vid
          ? '<a class="xp-c card-mob-link" href="' + href + '" target="_blank" rel="noopener">' +
              '<span class="xp-frame">' +
                '<img class="xp-img" src="https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg" alt="" loading="lazy" decoding="async">' +
                '<span class="xp-veil" aria-hidden="true"></span>' +
                '<span class="xp-top"><i class="xp-ava" aria-hidden="true">▶</i><span class="xp-ch">' + esc(it.channel || 'YouTube') + '</span></span>' +
              '</span>' +
              '<span class="xp-sub">' + esc(src) + ' · ' + footLabel(it) + ' 열기 ↗</span>' +
            '</a>'
          : '<a class="card-mob-ext" href="' + href + '" target="_blank" rel="noopener">' +
              '<span>' + esc(src) + '</span>' +
              '<span class="c-go"><span class="c-go-tx">' + footLabel(it) + '</span><i class="c-go-ar" aria-hidden="true">↗</i></span>' +
            '</a>';
        var thumbMini = vid
          ? '<span class="card-mob-mini"><img src="https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg" alt="" loading="lazy" decoding="async"></span>'
          : '';
        return '<article class="card card-mob-acc' + (vid ? ' has-mini' : ' no-mini') + '" data-cat="' + (it.cat || '') + '" id="card-' + it.id + '">' +
          '<button class="card-mob-btn" type="button" aria-expanded="false">' +
            thumbMini +
            '<span class="card-mob-info">' +
              '<span class="card-mob-meta"><span class="c-n">[' + it.n + ']</span><span class="c-cat">' + (it.catKo || it.catEn || '') + '</span>' + (it.ev ? '<span class="c-ev">' + it.ev + '</span>' : '') + '</span>' +
              '<span class="card-mob-tt">' + esc(it.title) + '</span>' +
            '</span>' +
            '<span class="tl-plus card-mob-plus" aria-hidden="true"><i></i><i></i></span>' +
          '</button>' +
          '<div class="xp-wrap card-mob-xp" hidden>' +
            '<div class="xp-in"><div class="card-mob-body">' +
              '<h3 class="card-mob-full-tt">' + esc(it.title) + '</h3>' +
              (vid ? mediaHtml : '') +
              (isMeta
                ? '<p class="c-kind">' + esc(kind) + '</p>'
                : '<p class="c-q">' + (it.quote ? '“' : '') + sentLines(body).map(esc).join('<br>') + (it.quote ? '”' : '') + '</p>') +
              (!vid ? mediaHtml : '') +
            '</div></div>' +
          '</div>' +
        '</article>';
      }
      var thumbHtml = vid
        ? '<div class="c-thumb">' +
            '<img src="https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg" alt="" loading="lazy" decoding="async">' +
            '<span class="c-thumb-veil" aria-hidden="true"></span>' +
            '<span class="c-thumb-play" aria-hidden="true">▶</span>' +
            (it.ts ? '<span class="c-thumb-ts">' + esc(it.ts) + '</span>' : '') +
          '</div>'
        : '';
      return '<a class="card" data-cat="' + (it.cat || '') + '" id="card-' + it.id + '" href="' + href + '" target="_blank" rel="noopener">' +
        '<div class="c-top"><span class="c-n">[' + it.n + ']</span>' +
        '<span class="c-cat">' + (it.catKo || it.catEn || '') + '</span>' +
        (it.ev ? '<span class="c-ev">' + it.ev + '</span>' : '') +
        '</div>' +
        '<h3>' + esc(it.title) + '</h3>' +
        thumbHtml +
        (isMeta
          ? '<p class="c-kind">' + esc(kind) + '</p>'
          : '<p class="c-q">' + (it.quote ? '“' : '') + sentLines(body).map(esc).join('<br>') + (it.quote ? '”' : '') + '</p>') +
        '<div class="c-foot"><span class="c-src">' + esc(src) + '</span>' +
        '<span class="c-go"><span class="c-go-tx">' + footLabel(it) + '</span>' +
        '<i class="c-go-ar" aria-hidden="true">↗</i></span></div>' +
        '</a>';
    }).join('');

    if (!grid.dataset.mobWired) {
      grid.dataset.mobWired = '1';
      grid.addEventListener('click', function (e) {
        var btn = e.target.closest('.card-mob-btn');
        if (!btn) return;
        var card = btn.closest('.card-mob-acc');
        var wrap = card && card.querySelector('.card-mob-xp');
        if (!wrap) return;
        var open = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!open));
        if (!open) {
          wrap.hidden = false;
          requestAnimationFrame(function () { wrap.classList.add('is-open'); });
        } else {
          wrap.classList.remove('is-open');
          setTimeout(function () { if (!wrap.classList.contains('is-open')) wrap.hidden = true; }, 320);
        }
      });
    }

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
        var page = getArchivePage();
        moreBtn.hidden = left <= 0;
        moreBtn.querySelector('span').textContent = '+' + Math.min(page, left);
      }
      if (moreAll) {
        moreAll.hidden = left <= 0;
        moreAll.textContent = '전체 ' + list.length + '건 펼치기';
      }
    }
    var floatWrap = document.getElementById('ar-float-wrap');
    if (floatWrap) floatWrap.hidden = sliced.length <= getArchivePage();
    var empty = document.getElementById('empty');
    if (empty) empty.hidden = list.length !== 0;

    var res = document.getElementById('result');    if (res) {
      var catKo = (CATS.filter(function (c) { return c.key === state.cat; })[0] || {}).ko || '';
      /* v237 — `q` 는 이 함수의 지역 변수가 아니라 #q 입력 요소를 가리키는 전역이었다.
         그래서 검색어가 비어도 `‘’ 검색 ·` 이 늘 붙었다. 지금 검색어로만 판단한다. */
      var hasQ = !!state.q.trim();
      res.innerHTML = (hasQ ? '‘<b>' + esc(state.q.trim()) + '</b>’ 검색 · ' : '') +
        '<b>' + list.length + '</b>건' +
        (state.cat === 'all' && !hasQ ? '' : ' / 전체 ' + counts.all + '건') +
        ' · ' + (state.sort === 'rel' ? '관련성순' : state.sort === 'desc' ? '최신순' : '오래된순');
    }
    syncMobileMeta(list.length);
    /* 새로 렌더된 카드도 같은 페이드 리듬으로 (28ms 스태거) */
    revealWatch($$('#grid .card'), 28, 200);
  }

  /* 문장 단위로 줄을 떨어뜨린다 (PC 카드 본문) — 문장이 중간에서 꺾여
     마지막 한 낱말만 남는 일이 없게. 너무 짧은 앞 문장은 붙여 둔다. */
  function sentLines(txt) {
    var out = [], last = 0, m, re = /([.!?])\s+/g, t = String(txt || '');
    var ABBR = { feat: 1, ft: 1, vol: 1, no: 1, vs: 1, etc: 1, ex: 1, dr: 1, mr: 1, mrs: 1, prod: 1, ver: 1, op: 1, i: 1, e: 1 };
    while ((m = re.exec(t))) {
      var end = m.index + 1;
      if (t.slice(last, end).trim().length < 15) continue;
      /* feat. No. Vol. 같은 약어 뒤에서는 줄을 끊지 않는다 */
      var w = t.slice(last, m.index).match(/([A-Za-z][A-Za-z.]*)$/);
      if (w && ABBR[w[1].toLowerCase().replace(/\./g, '')]) continue;
      out.push(t.slice(last, end).trim());
      last = end;
      while (t.charAt(last) === ' ') last++;
      re.lastIndex = last;
    }
    if (t.slice(last).trim()) out.push(t.slice(last).trim());
    return out;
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
  /* v235 — 원문 링크에서 유튜브 영상 ID를 뽑아 썸네일 주소로 쓴다 */
  function ytVid(url) {
    var m = /(?:youtube\.com\/(?:watch\?(?:[^#]*?&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/.exec(String(url || ''));
    return m ? m[1] : '';
  }
  function urlHost(url) {
    var m = /^https?:\/\/([^\/?#]+)/i.exec(String(url || ''));
    return m ? m[1].replace(/^www\./, '') : '원문';
  }

  /* v236 — PC 는 두 열 스택(`<ol class="src-col">`), 모바일은 한 열.
     예전에는 CSS 다단(`columns: 2`)이었는데, 한 항목이 인라인으로 펼쳐지면 다단이
     균형을 다시 잡아 아래 항목들이 단 사이를 건너뛰었다. 열을 따로 두면 펼친 행이
     자기 열의 아래 항목만 밀어내므로 재배치가 일어나지 않는다. */
  function srcCols() { return document.body.dataset.view === 'mobile' ? 1 : 2; }

  function buildSources(instant) {
    var ol = document.getElementById('src-list');
    if (!ol) return;
    /* 원문 링크 = 카테고리를 세부 분류로 나눈 뒤에도 107건 전부 (isSource 플래그) */
    var allLinks = (D.items || []).filter(function (it) { return it.isSource; });
    var sq = srcState.q.trim().toLowerCase();
    var matched = sq
      ? allLinks.filter(function (it) {
          return (it.title + ' ' + (it.summary || '') + ' ' + (it.quote || '') + ' ' + it.channel +
            ' ' + fmt(it.date) + ' ' + (it.type || '') + ' ' + (it.catKo || '') + ' ' + (it.catEn || ''))
            .toLowerCase().indexOf(sq) >= 0;
        })
      : allLinks.slice();
    /* v236c — 원문도 날짜순. 기본은 최신순(`date` 내림차순), 날짜 없는 항목은 뒤로.
       검색어와는 별개로 결과 안에서만 순서를 바꾼다. */
    var sdir = srcState.sort === 'asc' ? 1 : -1;
    matched.sort(function (a, b) {
      var ad = a.date || '', bd = b.date || '';
      if (!ad !== !bd) return ad ? -1 : 1;
      if (ad === bd) return 0;
      return (ad < bd ? -1 : 1) * sdir;
    });
    var baseN = getSrcPage();
    var shown = (sq || srcState.all) ? matched : matched.slice(0, baseN);
    var cols = srcCols();
    var per = cols > 1 ? Math.ceil(shown.length / cols) : shown.length;
    var html = '', start = 0, colsRendered = 0;
    for (var ci = 0; ci < cols; ci++) {
      var part = shown.slice(start, start + per);
      start += per;
      if (!part.length) continue;
      colsRendered++;
      html += '<ol class="src-col">' + part.map(function (it) {
      var label = it.catKo || '';   /* 배지 = 세부 분류(인터뷰·라방·공연·라이브·예능·콘텐츠·기사·문서) */
      var vid = ytVid(it.url);
      var meta = esc(it.channel) + (label ? ' / ' + label : '');
      /* v235 — + 를 누르면 펼치는 원문 미리보기. 유튜브면 영상 썸네일, 그 밖의 링크는
         깨진 이미지 대신 도메인 이름 판(plate)을 보여 준다.
         v236 — 겹쳐 뜨는 카드 대신 `01 / TIMELINE` + 처럼 행 아래로 인라인으로 펼친다. */
      var thumb = vid
        ? '<span class="src-thumb">' +
            '<img class="src-thumb-img" src="https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg"' +
              ' alt="' + esc(it.title) + ' 썸네일" loading="lazy" decoding="async" width="480" height="270">' +
            '<span class="src-thumb-plate"><b>YOUTUBE</b><em>미리보기를 불러오지 못했습니다</em></span>' +
            '<span class="src-thumb-play" aria-hidden="true"></span>' +
          '</span>'
        : '<span class="src-thumb is-plain"><span class="src-thumb-plate"><b>' + esc(urlHost(it.url).toUpperCase()) +
            '</b><em>' + esc(label || it.type || '원문 링크') + '</em></span></span>';
      return '<li' + (instant ? ' data-reveal class="is-in"' : '') + '><span class="src-d">' + (fmt(it.date) || '—') + '</span>' +
        '<a class="src-t" href="' + it.url + '" target="_blank" rel="noopener">' + esc(it.title) +
        '<em>' + meta + '</em></a>' +
        '<button class="src-plus" type="button" aria-expanded="false" aria-label="' + esc(it.title) + ' 원문 미리보기 펼치기">' +
          '<span class="src-plus-g" aria-hidden="true"><i></i><i></i></span></button>' +
        '<div class="src-xp"><div class="src-xp-clip"><div class="src-xp-card">' +
          '<a class="src-xp-hit" href="' + it.url + '" target="_blank" rel="noopener">' + thumb +
            '<span class="src-xp-foot"><span class="src-xp-meta">' + meta + '</span>' +
            '<span class="src-xp-go">원문 열기 ↗</span></span></a>' +
        '</div></div></div></li>';
      }).join('') + '</ol>';
    }
    ol.className = 'src-list' + (colsRendered > 1 ? ' is-2' : '');
    ol.innerHTML = html;
    var srcFloatWrap = document.getElementById('src-float-wrap');
    if (srcFloatWrap) srcFloatWrap.hidden = !srcState.all || !!sq || matched.length <= baseN;
    var emptyEl = document.getElementById('src-empty');
    if (emptyEl) emptyEl.hidden = matched.length > 0;
    var moreEl = document.getElementById('src-more');
    var moreN = document.getElementById('src-more-n');
    var moreBtn = document.getElementById('src-more-all');
    if (moreEl) {
      moreEl.hidden = matched.length === 0 || (!!sq);
      if (moreN) moreN.innerHTML = '<b>' + shown.length + '</b> / ' + matched.length + '건 표시';
      if (moreBtn) {
        moreBtn.hidden = matched.length <= baseN;
        moreBtn.textContent = srcState.all ? (baseN + '건만 보기') : ('모두 보기 (' + matched.length + '건)');
      }
    }
  }

  /* ── 이벤트 ─────────────────────────────────────────── */
  function wire() {
    /* 화면 모드 */
    var btns = $$('.viewsw-btn');
    var qEl = document.getElementById('q');
    var libQEl = document.getElementById('lib-q');
    function setSearchPh(v) {
      /* v243p — 검색창이 커진 만큼 모바일에서는 짧은 안내문을 쓴다 */
      [qEl, libQEl].forEach(function (el) {
        if (!el) return;
        var ph = v === 'mobile' ? el.dataset.phMb : el.dataset.phPc;
        if (ph) el.setAttribute('placeholder', ph);
      });
    }
    function updateVp(v) {
      var vp = document.getElementById('viewport-meta');
      if (!vp) return;
      var isPhone = (window.screen && window.screen.width <= 820) ||
        /iPhone|iPod|Android.*Mobile|Windows Phone|IEMobile|Opera Mini/i.test(navigator.userAgent || '');
      if (isPhone && v === 'pc') {
        vp.setAttribute('content', 'width=1140, user-scalable=yes');
      } else {
        vp.setAttribute('content', 'width=device-width, initial-scale=1.0, viewport-fit=cover');
      }
    }

    /* ── v233 · PC 에서만 맨 위 두 줄의 위아래를 맞바꾼다 ────────────────
       킥커+방문자 줄(.hero-top)을 헤더 바(.bar) 위로 올리고, 헤더 바가 그 아래
       두 줄째가 된다. 헤더는 sticky top:0 이라 스크롤하면 화면 맨 위에 붙는다.
       모바일은 v232 그대로 — 히어로 안 제자리에 두고 아무것도 옮기지 않는다. */
    var heroTopEl = $('.hero-top');
    var heroTopHome = heroTopEl ? heroTopEl.parentNode : null;
    var heroTopNext = heroTopEl ? heroTopEl.nextSibling : null;
    var barEl = $('.bar');
    function placeLeadLine(v) {
      if (!heroTopEl || !barEl || !barEl.parentNode) return;
      if (v === 'pc') {
        if (heroTopEl.nextSibling !== barEl) barEl.parentNode.insertBefore(heroTopEl, barEl);
        heroTopEl.classList.add('hero-top--lead');
      } else {
        if (heroTopHome && heroTopEl.parentNode !== heroTopHome) {
          heroTopHome.insertBefore(heroTopEl, heroTopNext);
        }
        heroTopEl.classList.remove('hero-top--lead');
      }
    }

    /* v238 — 모바일도 PC처럼 `03 / ARCHIVE` 정렬 버튼을 결과 줄(`.result-row`) 안에 둔다.
       (v236 에서는 모바일만 검색창 쪽 `.tools` 로 옮겼었다.) 노드는 그대로 옮기므로
       걸어 둔 클릭 리스너도 그대로 산다. */
    function placeArchiveSort(v) {
      var sortEl = document.getElementById('ar-sort');
      var row = document.getElementById('result-row');
      if (!sortEl || !row) return;
      if (sortEl.parentNode !== row) row.appendChild(sortEl);
    }

    function setView(v) {
      var prevInit = getArchivePage();
      document.body.setAttribute('data-view', v);
      placeLeadLine(v);
      placeArchiveSort(v);
      if (state.limit === prevInit) state.limit = getArchivePage();
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.setView === v)); });
      try { localStorage.setItem('ja2_view', v); } catch (e) {}
      setSearchPh(v);
      updateVp(v);
      buildIndex();
      render();
      buildSources(true);   /* 열 수(PC 2 · 모바일 1)가 달라진다 */
    }
    setSearchPh(document.body.dataset.view);
    updateVp(document.body.dataset.view);
    placeLeadLine(document.body.dataset.view);
    placeArchiveSort(document.body.dataset.view);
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
    var savedTheme = 'dark';
    try { savedTheme = localStorage.getItem('ja2_theme') || 'dark'; } catch (e) {}
    applyTheme(savedTheme);
    if (themeBtn) themeBtn.addEventListener('click', function () {
      applyTheme(document.body.dataset.theme === 'dark' ? 'light' : 'dark');
    });

    /* 검색·정렬 — 검색어를 넣으면 관련성순, 지우면 최신순으로 돌아간다(직접 고른 정렬은 그대로 둔다) */
    var q = document.getElementById('q');
    var arSort = document.getElementById('ar-sort');
    function paintSort() {
      if (!arSort) return;
      $$('button', arSort).forEach(function (x) {
        x.setAttribute('aria-pressed', String(x.dataset.sort === state.sort));
      });
    }
    function autoSort() {
      if (state.manualSort) return;
      var want = state.q.trim() ? 'rel' : 'desc';
      if (state.sort !== want) { state.sort = want; paintSort(); }
    }
    if (q) q.addEventListener('input', function () {
      state.q = q.value; state.limit = getArchivePage();
      if (!state.q.trim()) state.manualSort = false;   /* 검색어를 지우면 다음 검색은 다시 관련성순으로 */
      autoSort(); render();
    });
    var moreBtn = document.getElementById('more-btn');
    if (moreBtn) moreBtn.addEventListener('click', function () {
      state.limit += getArchivePage(); render();
    });
    var moreAll = document.getElementById('more-all');
    if (moreAll) moreAll.addEventListener('click', function () {
      state.limit = 9999; render();
    });
    var floatFold = document.getElementById('ar-float-fold');
    if (floatFold) floatFold.addEventListener('click', function () {
      state.limit = getArchivePage();
      render();
      var arSec = document.getElementById('archive');
      if (arSec) arSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    /* 원문 검색·모두 보기 */
    var srcQ = document.getElementById('src-q');
    if (srcQ) srcQ.addEventListener('input', function () {
      srcState.q = srcQ.value;
      buildSources(true);
    });
    var srcMoreAll = document.getElementById('src-more-all');
    if (srcMoreAll) srcMoreAll.addEventListener('click', function () {
      srcState.all = !srcState.all;
      buildSources(true);
    });
    /* v236c — 원문 목록 정렬 (최신 ↓ / 오래된 ↑) */
    var srcSort = document.getElementById('src-sort');
    function paintSrcSort() {
      if (!srcSort) return;
      $$('button', srcSort).forEach(function (x) {
        x.setAttribute('aria-pressed', String(x.dataset.srcSort === srcState.sort));
      });
    }
    if (srcSort) {
      $$('button', srcSort).forEach(function (x) {
        x.addEventListener('click', function () {
          if (srcState.sort === x.dataset.srcSort) return;
          srcState.sort = x.dataset.srcSort;
          paintSrcSort();
          buildSources(true);
        });
      });
      paintSrcSort();
    }
    var srcFloatFold = document.getElementById('src-float-fold');
    if (srcFloatFold) srcFloatFold.addEventListener('click', function () {
      srcState.all = false;
      buildSources(true);
      var srcSec = document.getElementById('sources');
      if (srcSec) srcSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    /* v235 — 원문 목록 + : 항목 아래에 원문 썸네일 미리보기를 펼친다(PC·모바일 공통).
       한 번에 하나만 열리고, 바깥을 누르거나 Esc 로 닫힌다. */
    var srcListEl = document.getElementById('src-list');
    function closeSrcXp(keep) {
      if (!srcListEl) return;
      $$('.src-plus[aria-expanded="true"]', srcListEl).forEach(function (b) {
        if (b === keep) return;
        b.setAttribute('aria-expanded', 'false');
        var li = b.closest('li');
        var xp = li ? li.querySelector('.src-xp') : null;
        if (xp) xp.classList.remove('is-open');
        if (li) li.classList.remove('is-xp-open');
      });
    }
    if (srcListEl) {
      srcListEl.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('.src-plus') : null;
        if (!btn) return;
        var open = btn.getAttribute('aria-expanded') === 'true';
        closeSrcXp(btn);
        btn.setAttribute('aria-expanded', String(!open));
        var li = btn.closest('li');
        var xp = li ? li.querySelector('.src-xp') : null;
        if (xp) xp.classList.toggle('is-open', !open);
        if (li) li.classList.toggle('is-xp-open', !open);
        if (!open && xp) {
          /* 모바일처럼 카드가 화면 밖으로 넘어가면 부드럽게 끌어올린다 */
          setTimeout(function () {
            if (!xp.classList.contains('is-open')) return;
            var r = xp.getBoundingClientRect();
            if (r.bottom > window.innerHeight) {
              xp.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'nearest' });
            }
          }, REDUCE ? 0 : 320);
        }
      });
      /* 유튜브 썸네일이 없거나 막혔을 때 — 깨진 이미지 대신 도메인 판으로 바꿔 준다 */
      srcListEl.addEventListener('error', function (e) {
        var t = e.target;
        if (!t || !t.classList || !t.classList.contains('src-thumb-img')) return;
        var box = t.closest ? t.closest('.src-thumb') : null;
        if (box) box.classList.add('is-imgfail');
      }, true);
    }
    document.addEventListener('click', function (e) {
      if (!srcListEl) return;
      if (e.target.closest && (e.target.closest('.src-plus') || e.target.closest('.src-xp'))) return;
      closeSrcXp(null);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeSrcXp(null);
    });
    if (arSort) {
      $$('button', arSort).forEach(function (b) {
        b.addEventListener('click', function () {
          state.sort = b.dataset.sort;
          state.manualSort = state.sort !== (state.q.trim() ? 'rel' : 'desc');
          paintSort();
          render();
        });
      });
    }

    /* 시간축 접기/펼치기 */
    var tlBtn = document.getElementById('tl-toggle');
    var tlBody = document.getElementById('tl-body');
    var tlCol = document.getElementById('tl-collapsed');
    var ttTx = document.getElementById('tt-tx');
    var animTimer = null;
    var openTimer = null;

    function resetBody() {
      tlBody.style.height = '';
      tlBody.style.marginTop = '';
      tlBody.style.opacity = '';
      tlBody.classList.remove('is-anim', 'is-opening');
    }
    function resetCol() {
      tlCol.style.cssText = '';
      tlCol.classList.remove('is-anim');
    }

    /* v236 — `핵심 타임라인 펼치기/접기` 는 본문(.tl-body)과 접힘 티저(.tl-collapsed)를
       동시에 움직인다. 예전에는 본문만 1176→0px 로 줄고 티저는 애니메이션이 끝난 뒤에야
       나타나서, 닫히는 마지막 순간에 페이지가 티저 높이(296 + 44px 여백 = 340px)만큼
       아래로 뚝 튀었다. 그 한 프레임에서 아래 `02 / DISCOGRAPHY` 가 시간축 위로 겹쳐 보였다.
       이제는 본문이 줄어드는 만큼 티저가 같은 곡선으로 자라 두 높이의 합이 매 프레임
       연속으로 줄어들고, 끝에서 아무것도 튀지 않는다. 여는 쪽도 반대로 같다. */
    function setOpen(open, instant) {
      if (animTimer) { clearTimeout(animTimer); animTimer = null; }
      if (openTimer) { clearTimeout(openTimer); openTimer = null; }
      tlBtn.setAttribute('aria-expanded', String(open));
      ttTx.textContent = '핵심 타임라인 ' + (open ? '접기' : '펼치기');
      tlBtn.querySelector('.tt-glyph').textContent = open ? '−' : '+';

      var still = instant || REDUCE || document.body.dataset.view === 'mobile';

      if (open) {
        buildAxisOnce();
        tlBody.hidden = false;
        if (still) {
          tlCol.hidden = true;
          resetCol();
          resetBody();
          tlBody.style.height = 'auto';
          tlBody.style.opacity = '1';
          return;
        }
        /* 지금 보이는 높이에서 시작한다 — 닫히는 도중에 다시 눌러도 튀지 않게 */
        var fromH = tlBody.classList.contains('is-anim') ? tlBody.offsetHeight : 0;
        var fromColH = tlCol.hidden ? 0 : tlCol.offsetHeight;
        /* 본문의 자연 높이 */
        tlBody.classList.remove('is-anim', 'is-opening');
        tlBody.style.height = 'auto';
        tlBody.style.marginTop = '';
        var h = tlBody.offsetHeight;
        /* 시작값 (티저는 아직 보이는 상태) */
        tlBody.style.height = fromH + 'px';
        tlBody.style.opacity = fromH > 0 ? '1' : '0';
        tlCol.hidden = false;
        tlCol.classList.remove('is-anim');
        tlCol.style.height = fromColH + 'px';
        tlCol.style.marginTop = '';
        tlCol.style.opacity = fromColH > 0 ? '1' : '0';
        void tlBody.offsetHeight;
        /* 전환 */
        tlBody.classList.add('is-anim', 'is-opening');
        tlCol.classList.add('is-anim');
        tlBody.style.height = h + 'px';
        tlBody.style.opacity = '1';
        tlCol.style.height = '0px';
        tlCol.style.marginTop = '0px';
        tlCol.style.opacity = '0';

        animTimer = window.setTimeout(function () {
          tlBody.style.height = 'auto';
          tlBody.classList.remove('is-anim');
          tlCol.hidden = true;
          resetCol();
        }, 340);
        openTimer = window.setTimeout(function () {
          tlBody.classList.remove('is-opening');
        }, 600);
      } else {
        if (still) {
          tlBody.hidden = true;
          tlCol.hidden = false;
          resetBody();
          resetCol();
          if (!instant && !REDUCE) {
            tlCol.style.opacity = '0';
            tlCol.style.transition = 'opacity .22s ease';
            requestAnimationFrame(function () { tlCol.style.opacity = '1'; });
          }
          return;
        }
        var bodyH = tlBody.offsetHeight;
        /* 티저의 자연 높이를 재려면 잠깐 보여야 한다 */
        tlCol.hidden = false;
        tlCol.classList.remove('is-anim');
        tlCol.style.cssText = '';
        var colH = tlCol.offsetHeight;
        /* 시작값 — 본문은 지금 높이, 티저는 0 */
        tlBody.classList.remove('is-anim');
        tlBody.style.height = bodyH + 'px';
        tlCol.style.height = '0px';
        tlCol.style.marginTop = '0px';
        tlCol.style.opacity = '0';
        void tlBody.offsetHeight;
        /* 전환 — 두 높이의 합이 연속으로 줄어든다 */
        tlBody.classList.add('is-anim');
        tlCol.classList.add('is-anim');
        tlBody.style.height = '0px';
        tlBody.style.marginTop = '0px';
        tlBody.style.opacity = '0';
        tlCol.style.height = colH + 'px';
        tlCol.style.marginTop = '';
        tlCol.style.opacity = '1';

        animTimer = window.setTimeout(function () {
          tlBody.hidden = true;
          resetBody();
          resetCol();
        }, 340);
      }
    }
    var axisBuilt = false;
    function buildAxisOnce() { if (!axisBuilt) { buildAxis(); axisBuilt = true; } }
    if (tlBtn) tlBtn.addEventListener('click', function () {
      setOpen(tlBtn.getAttribute('aria-expanded') !== 'true');
    });
    /* v253p — 사용자 지시(#22277): 상단 바·모바일 하단 바의 `시간축` 링크로 들어오면
       섹션으로 스크롤만 하고 핵심 타임라인을 저절로 페지지 않는다. 펼치는 것은
       `핵심 타임라인 펼치기 +` 버튼(#tl-toggle)이나 연대기 행을 누를 때만. */

    /* ── 제보 게시판 실시간 연동 (Supabase archive_submissions) ── */
    var SB_URL = 'https://dcrrtxtwanwfhltxertv.supabase.co';
    var SB_KEY = 'sb_publishable_n-5KfL3kw81zzWgte3ipOQ_sY-diy_A';
    var TABLE = 'archive_submissions';
    var COLS = 'id,nickname,category,source_title,source_url,source_timestamp,content,likes,status,admin_reply,replied_at,created_at';
    /* 운영자 PIN은 이 기기의 localStorage에만 보관한다 — 코드에 하드코딩하지 않음 */
    var ADMIN_LS_KEY = 'wthp_admin_pin';
    var STAMPS = ['접수됨', '확인 중', '해결 완료', '보류', '반려'];
    var STAMP_CLASS = { '접수됨': 'st-recv', '확인 중': 'st-check', '해결 완료': 'st-done', '보류': 'st-hold', '반려': 'st-reject' };
    var subRows = [];
    var adminPin = '';
    var adminOn = false;
    var opDrafts = {};
    var opOpen = {};               /* v243p — 지금 운영자 패널이 열린 제보 id */
    try { adminPin = localStorage.getItem(ADMIN_LS_KEY) || ''; } catch (e) {}

    function sbHeaders(extra) {
      var h = { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' };
      if (extra) for (var k in extra) h[k] = extra[k];
      return h;
    }

    function rpcCall(fn, payload) {
      return fetch(SB_URL + '/rest/v1/rpc/' + fn, {
        method: 'POST',
        headers: sbHeaders(),
        body: JSON.stringify(payload || {})
      }).then(function (r) {
        return r.text().then(function (t) {
          var data = null;
          try { data = t ? JSON.parse(t) : null; } catch (e) {}
          if (!r.ok) {
            var m = (data && (data.message || data.hint)) || t || ('HTTP ' + r.status);
            var err = new Error(m);
            if (data && data.code) err.code = data.code;
            throw err;
          }
          return data;
        });
      });
    }

    function fmtSubDate(iso) {
      if (!iso) return '';
      var d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso).slice(0, 10).replace(/-/g, '.');
      var p = function (n) { return (n < 10 ? '0' : '') + n; };
      return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate());
    }

    function stampClass(st) { return STAMP_CLASS[st] || 'st-recv'; }

    function renderSubRow(s, idx) {
      var num = String(idx).padStart(3, '0');
      var dt = fmtSubDate(s.created_at);
      var cat = esc(s.category || '제보');
      var nick = esc(s.nickname || '익명');
      var body = esc(s.content || '');
      var st = s.status || '접수됨';
      var linkHtml = '';
      if (s.source_url) {
        var label = esc(s.source_title || '출처 링크');
        var tsText = s.source_timestamp ? ' (' + esc(s.source_timestamp) + ')' : '';
        linkHtml = ' <a href="' + esc(s.source_url) + '" target="_blank" rel="noopener" style="color:var(--tone-music,#0158B9);text-decoration:underline;margin-left:6px;">🔗 ' + label + tsText + '</a>';
      }
      var replyHtml = '';
      if (s.admin_reply) {
        replyHtml = '<div class="bd-reply">' +
          '<div class="bd-reply-hd"><span class="bd-reply-tag">운영자</span>' +
          '<span class="bd-reply-d">' + esc(fmtSubDate(s.replied_at || s.created_at)) + '</span></div>' +
          '<p class="bd-reply-tx">' + esc(s.admin_reply) + '</p>' +
          '</div>';
      }
      var opHtml = '';
      var opHint = '';
      var opOpenNow = adminOn && !!opOpen[s.id];
      if (adminOn) {
        opHint = '<button class="bd-op-hint" type="button" data-op="toggle" aria-expanded="' + (opOpenNow ? 'true' : 'false') + '">' + (opOpenNow ? '닫기' : '관리') + '</button>';
        var draft = Object.prototype.hasOwnProperty.call(opDrafts, s.id) ? opDrafts[s.id] : (s.admin_reply || '');
        opHtml = '<div class="bd-op"' + (opOpenNow ? '' : ' hidden') + '>' +
          '<div class="bd-op-row"><span class="bd-op-lb">STAMP</span><div class="bd-op-stamps">' +
          STAMPS.map(function (x) {
            return '<button type="button" class="op-stamp' + (st === x ? ' is-on' : '') + '" data-op="stamp" data-status="' + esc(x) + '" aria-pressed="' + (st === x ? 'true' : 'false') + '">' + esc(x) + '</button>';
          }).join('') +
          '</div></div>' +
          '<div class="bd-op-row bd-op-reply"><span class="bd-op-lb">REPLY</span>' +
          '<textarea class="op-reply-in" rows="1" maxlength="2000" placeholder="운영자 답글을 입력하세요" aria-label="운영자 답글">' + esc(draft) + '</textarea>' +
          '<button type="button" class="op-save" data-op="reply">저장</button>' +
          '</div>' +
          '<div class="bd-op-row bd-op-del"><span class="bd-op-lb">DELETE</span>' +
          '<button type="button" class="op-del" data-op="del">삭제</button>' +
          '<span class="op-del-confirm" hidden>' +
            '<span class="op-del-q">정말 삭제?</span>' +
            '<button type="button" class="op-del-yes" data-op="del-yes">삭제 확인</button>' +
            '<button type="button" class="op-del-no" data-op="del-no">취소</button>' +
          '</span>' +
          '</div>' +
          '<p class="bd-op-msg" role="status" aria-live="polite"></p>' +
          '</div>';
      }
      return '<li class="bd-row" data-id="' + esc(s.id) + '">' +
        '<span class="bd-n">' + num + '</span>' +
        '<span class="bd-d">' + dt + '</span>' +
        '<span class="bd-cat">' + cat + '</span>' +
        '<p class="bd-tx">' + body + linkHtml + '</p>' +
        '<span class="bd-side"><span class="bd-stamp ' + stampClass(st) + '" title="제보 상태: ' + esc(st) + '">' + esc(st) + '</span>' +
        '<span class="bd-nick">' + nick + '</span>' + opHint + '</span>' +
        replyHtml + opHtml +
        '</li>';
    }

    function resizeOpInputs() {
      var tas = document.querySelectorAll('#bd-list .op-reply-in');
      for (var i = 0; i < tas.length; i++) {
        var ta = tas[i];
        var panel = ta.closest ? ta.closest('.bd-op') : null;
        if (panel && panel.hidden) continue;   /* 접힌 패널의 입력칸은 재지 않는다 */
        ta.style.height = 'auto';
        ta.style.height = Math.max(34, ta.scrollHeight) + 'px';
      }
    }

    /* v243p — 운영자 패널은 제보 행을 눌렀을 때 그 항목만 연다(다시 누르거나 다른 항목을 누르면 접힘).
       접혀 있어도 입력 중인 초안은 opDrafts 에 남고, 다시 열면 그대로 돌아온다. */
    function setOpOpen(id, open) {
      var rows = document.querySelectorAll('#bd-list .bd-row[data-id]');
      for (var i = 0; i < rows.length; i++) {
        var rid = rows[i].getAttribute('data-id');
        var on = !!open && rid === id;
        if (on) opOpen[rid] = true; else delete opOpen[rid];
        var panel = rows[i].querySelector('.bd-op');
        if (panel) panel.hidden = !on;
        rows[i].classList.toggle('is-op-open', on);
        var hint = rows[i].querySelector('.bd-op-hint');
        if (hint) {
          hint.setAttribute('aria-expanded', on ? 'true' : 'false');
          hint.textContent = on ? '닫기' : '관리';
        }
        if (on) {
          var ta = rows[i].querySelector('.op-reply-in');
          if (ta) { ta.style.height = 'auto'; ta.style.height = Math.max(34, ta.scrollHeight) + 'px'; }
        }
      }
    }

    function toggleOp(id) { setOpOpen(id, !opOpen[id]); }

    function renderSubs() {
      var bdList = document.getElementById('bd-list');
      var metaCount = document.getElementById('bd-meta-count');
      if (!bdList) return;
      if (!adminOn) opOpen = {};
      if (subRows.length > 0) {
        bdList.innerHTML = subRows.map(function (r, i) { return renderSubRow(r, subRows.length - i); }).join('');
        if (metaCount) metaCount.textContent = subRows.length + ' ENTRIES';
      } else {
        bdList.innerHTML = '<li class="bd-row bd-row-empty" style="grid-column:1/-1;padding:24px 12px;text-align:center;color:var(--dim);font-size:12px;list-style:none;display:block;">아직 등록된 제보가 없습니다. 첫 제보를 남겨 주세요.</li>';
        if (metaCount) metaCount.textContent = '0 ENTRIES';
      }
      resizeOpInputs();
    }

    function loadSubmissions() {
      var bdList = document.getElementById('bd-list');
      if (!bdList) return;
      var url = SB_URL + '/rest/v1/' + TABLE + '?select=' + encodeURIComponent(COLS) + '&order=created_at.desc&limit=30';
      fetch(url, { headers: sbHeaders(), cache: 'no-store' })
        .then(function (r) { if (!r.ok) return null; return r.json(); })
        .then(function (rows) {
          if (Array.isArray(rows)) {
            subRows = rows;
            renderSubs();
          }
        })
        .catch(function () {});
    }

    /* ── 운영자 인증·스탬프·답글 ── */
    function updateOpUI() {
      var btn = document.getElementById('op-toggle');
      var out = document.getElementById('op-logout');
      document.body.classList.toggle('admin-on', !!adminOn);
      if (btn) {
        btn.classList.toggle('is-on', adminOn);
        btn.textContent = adminOn ? '운영자 ON' : '운영자';
        btn.setAttribute('aria-pressed', adminOn ? 'true' : 'false');
      }
      if (out) out.hidden = !adminOn;
    }

    var opModal = document.getElementById('op-modal');
    var opForm = document.getElementById('op-form');
    var opPin = document.getElementById('op-pin');
    var opMsg = document.getElementById('op-msg');
    var opToggle = document.getElementById('op-toggle');
    var opLogout = document.getElementById('op-logout');
    var opCancel = document.getElementById('op-cancel');
    var opOkBtn = document.getElementById('op-submit');

    function openOpModal() {
      if (!opModal) return;
      opModal.hidden = false;
      if (opMsg) opMsg.textContent = '';
      if (opPin) {
        opPin.value = '';
        window.setTimeout(function () { try { opPin.focus(); } catch (e) {} }, 40);
      }
      if (opToggle) opToggle.setAttribute('aria-expanded', 'true');
    }
    function closeOpModal() {
      if (!opModal) return;
      opModal.hidden = true;
      if (opPin) opPin.value = '';
      if (opToggle) opToggle.setAttribute('aria-expanded', 'false');
    }

    if (opToggle) opToggle.addEventListener('click', function () {
      if (adminOn) return;
      openOpModal();
    });
    if (opLogout) opLogout.addEventListener('click', function () {
      adminPin = ''; adminOn = false;
      try { localStorage.removeItem(ADMIN_LS_KEY); } catch (e) {}
      updateOpUI();
      renderSubs();
    });
    if (opModal) opModal.addEventListener('click', function (e) {
      if (e.target === opModal) closeOpModal();
    });
    if (opCancel) opCancel.addEventListener('click', closeOpModal);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && opModal && !opModal.hidden) closeOpModal();
    });
    if (opForm) opForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var pin = (opPin && opPin.value ? opPin.value : '').trim();
      if (!pin) {
        if (opMsg) { opMsg.textContent = 'PIN을 입력해 주세요.'; opMsg.style.color = 'var(--tone-orange, #FF4800)'; }
        if (opPin) opPin.focus();
        return;
      }
      if (opOkBtn) opOkBtn.disabled = true;
      if (opMsg) { opMsg.textContent = '확인 중…'; opMsg.style.color = 'var(--dim)'; }
      rpcCall('admin_verify_pin', { p_pin: pin })
        .then(function (ok) {
          if (ok === true) {
            adminPin = pin; adminOn = true;
            try { localStorage.setItem(ADMIN_LS_KEY, pin); } catch (err) {}
            updateOpUI(); renderSubs(); closeOpModal();
          } else {
            if (opMsg) { opMsg.textContent = 'PIN이 올바르지 않습니다. 다시 확인해 주세요.'; opMsg.style.color = 'var(--tone-orange, #FF4800)'; }
            if (opPin) { opPin.select(); opPin.focus(); }
          }
        })
        .catch(function (err) {
          if (opMsg) { opMsg.textContent = '확인에 실패했습니다 (' + (err.message || '네트워크 오류') + ').'; opMsg.style.color = 'var(--tone-orange, #FF4800)'; }
        })
        .finally(function () { if (opOkBtn) opOkBtn.disabled = false; });
    });

    var bdListEl = document.getElementById('bd-list');
    if (bdListEl) {
      bdListEl.addEventListener('input', function (e) {
        var ta = e.target;
        if (!ta || !ta.classList || !ta.classList.contains('op-reply-in')) return;
        var li = ta.closest ? ta.closest('.bd-row') : null;
        var id = li && li.getAttribute('data-id');
        if (id) opDrafts[id] = ta.value;
        ta.style.height = 'auto';
        ta.style.height = Math.max(34, ta.scrollHeight) + 'px';
      });
      bdListEl.addEventListener('click', function (e) {
        if (!adminOn) return;
        var tgt = e.target;
        var row = tgt && tgt.closest ? tgt.closest('.bd-row[data-id]') : null;
        if (!row) return;
        var id = row.getAttribute('data-id');
        if (!id) return;
        var tg = tgt.closest ? tgt.closest('[data-op="toggle"]') : null;
        if (tg) { toggleOp(id); return; }
        /* 패널 안의 버튼·입력칸·링크, 본문 링크를 누를 때는 접지 않는다 */
        if (tgt.closest('a, button, input, textarea, select, label')) return;
        toggleOp(id);
      });
      bdListEl.addEventListener('click', function (e) {
        if (!adminOn) return;
        var btn = e.target && e.target.closest ? e.target.closest('button[data-op]') : null;
        if (!btn) return;
        var li = btn.closest('.bd-row');
        var opEl = btn.closest('.bd-op');
        var id = li && li.getAttribute('data-id');
        if (!id || !opEl) return;
        var row = null;
        for (var i = 0; i < subRows.length; i++) { if (subRows[i].id === id) { row = subRows[i]; break; } }
        if (!row) return;
        var opMsgEl = opEl.querySelector('.bd-op-msg');
        var kind = btn.getAttribute('data-op');
        if (kind === 'del' || kind === 'del-no') {
          var delBtn0 = opEl.querySelector('.op-del');
          var delConfirm = opEl.querySelector('.op-del-confirm');
          if (kind === 'del') {
            if (delBtn0) delBtn0.hidden = true;
            if (delConfirm) delConfirm.hidden = false;
            if (opMsgEl) opMsgEl.textContent = '';
            var delYes0 = opEl.querySelector('.op-del-yes');
            if (delYes0) { try { delYes0.focus(); } catch (e0) {} }
          } else {
            if (delConfirm) delConfirm.hidden = true;
            if (delBtn0) { delBtn0.hidden = false; try { delBtn0.focus(); } catch (e1) {} }
            if (opMsgEl) opMsgEl.textContent = '';
          }
          return;
        }
        if (kind === 'del-yes') {
          var delAll = opEl.querySelectorAll('button');
          for (var db = 0; db < delAll.length; db++) delAll[db].disabled = true;
          btn.textContent = '삭제 중…';
          if (opMsgEl) { opMsgEl.textContent = '삭제 중…'; opMsgEl.style.color = 'var(--dim)'; }
          rpcCall('admin_delete_submission', { p_pin: adminPin, p_id: id })
            .then(function (res) {
              if (!res || res.deleted !== true || String(res.id) !== id) throw new Error('빈 응답');
              var kept = [];
              for (var n = 0; n < subRows.length; n++) { if (subRows[n].id !== id) kept.push(subRows[n]); }
              subRows = kept;
              delete opDrafts[id];
              renderSubs();
            })
            .catch(function (err) {
              var m = err && err.message ? err.message : '네트워크 오류';
              var code = err && err.code ? err.code : '';
              if (code === '42501' || /invalid admin pin/i.test(m)) {
                adminPin = ''; adminOn = false;
                try { localStorage.removeItem(ADMIN_LS_KEY); } catch (e2) {}
                updateOpUI(); renderSubs(); openOpModal();
                if (opMsg) { opMsg.textContent = 'PIN이 만료되었거나 올바르지 않습니다. 다시 입력해 주세요.'; opMsg.style.color = 'var(--tone-orange, #FF4800)'; }
                return;
              }
              if (code === 'P0002' || /submission not found/i.test(m)) {
                var left = [];
                for (var n2 = 0; n2 < subRows.length; n2++) { if (subRows[n2].id !== id) left.push(subRows[n2]); }
                subRows = left;
                delete opDrafts[id];
                renderSubs();
                return;
              }
              for (var b3 = 0; b3 < delAll.length; b3++) delAll[b3].disabled = false;
              btn.textContent = '삭제 확인';
              if (opMsgEl) { opMsgEl.textContent = '삭제에 실패했습니다 (' + m + ').'; opMsgEl.style.color = 'var(--tone-orange, #FF4800)'; }
            });
          return;
        }
        var payload = null;
        if (kind === 'stamp') {
          var nextStatus = btn.getAttribute('data-status');
          if (!nextStatus || row.status === nextStatus) return;
          payload = { p_pin: adminPin, p_id: id, p_status: nextStatus, p_reply: null };
        } else if (kind === 'reply') {
          var ta = opEl.querySelector('.op-reply-in');
          var reply = ta ? ta.value.trim() : '';
          if (reply.length > 2000) {
            if (opMsgEl) { opMsgEl.textContent = '답글은 2,000자까지 입력할 수 있습니다.'; opMsgEl.style.color = 'var(--tone-orange, #FF4800)'; }
            return;
          }
          payload = { p_pin: adminPin, p_id: id, p_status: null, p_reply: reply };
        }
        if (!payload) return;
        var allBtns = opEl.querySelectorAll('button');
        for (var b = 0; b < allBtns.length; b++) allBtns[b].disabled = true;
        if (opMsgEl) { opMsgEl.textContent = kind === 'stamp' ? '도장을 찍는 중…' : '저장 중…'; opMsgEl.style.color = 'var(--dim)'; }
        rpcCall('admin_update_submission', payload)
          .then(function (res) {
            if (!res) throw new Error('빈 응답');
            row.status = res.status || row.status;
            row.admin_reply = res.admin_reply;
            row.replied_at = res.replied_at;
            if (kind === 'reply') delete opDrafts[id];
            var note = kind === 'stamp'
              ? '스탬프를 「' + row.status + '」로 바꿨습니다.'
              : (row.admin_reply ? '답글을 저장했습니다.' : '답글을 지웠습니다.');
            renderSubs();
            var rows = document.querySelectorAll('#bd-list .bd-row[data-id]');
            for (var j = 0; j < rows.length; j++) {
              if (rows[j].getAttribute('data-id') === id) {
                var nm = rows[j].querySelector('.bd-op-msg');
                if (nm) { nm.textContent = note; nm.style.color = 'var(--dim)'; }
                break;
              }
            }
          })
          .catch(function (err) {
            var m = err && err.message ? err.message : '네트워크 오류';
            for (var b2 = 0; b2 < allBtns.length; b2++) allBtns[b2].disabled = false;
            if (/invalid admin pin/i.test(m)) {
              adminPin = ''; adminOn = false;
              try { localStorage.removeItem(ADMIN_LS_KEY); } catch (e2) {}
              updateOpUI(); renderSubs(); openOpModal();
              if (opMsg) { opMsg.textContent = 'PIN이 만료되었거나 올바르지 않습니다. 다시 입력해 주세요.'; opMsg.style.color = 'var(--tone-orange, #FF4800)'; }
            } else if (opMsgEl) {
              opMsgEl.textContent = '저장에 실패했습니다 (' + m + ').';
              opMsgEl.style.color = 'var(--tone-orange, #FF4800)';
            }
          });
      });
    }

    try {
      new MutationObserver(function () { resizeOpInputs(); }).observe(document.body, { attributes: true, attributeFilter: ['data-view'] });
    } catch (e) {}
    window.addEventListener('resize', resizeOpInputs);

    updateOpUI();
    if (adminPin) {
      rpcCall('admin_verify_pin', { p_pin: adminPin })
        .then(function (ok) {
          if (ok === true) { adminOn = true; updateOpUI(); renderSubs(); }
          else {
            adminPin = ''; adminOn = false;
            try { localStorage.removeItem(ADMIN_LS_KEY); } catch (e) {}
            updateOpUI();
          }
        })
        .catch(function () {});
    }
    loadSubmissions();

    /* ── 실시간 방문자 수 (KST 기준 TODAY · TOTAL) ── */
    (function loadVisits() {
      var vToday = document.getElementById('v-today');
      var vTotal = document.getElementById('v-total');
      if (!vToday || !vTotal) return;
      var kst = new Date(Date.now() + 9 * 3600 * 1000);
      var m = kst.getUTCMonth() + 1;
      var d = kst.getUTCDate();
      var dayKey = 'd-' + kst.getUTCFullYear() + (m < 10 ? '0' : '') + m + (d < 10 ? '0' : '') + d;
      var sessKey = 'wthp_visited_' + dayKey;
      var counted = false;
      var cachedToday = null;
      var cachedTotal = null;
      try {
        counted = localStorage.getItem(sessKey) === '1' || sessionStorage.getItem(sessKey) === '1';
        if (localStorage.getItem('wthp_cache_day') === dayKey) {
          cachedToday = localStorage.getItem('wthp_cache_today');
        }
        cachedTotal = localStorage.getItem('wthp_cache_total');
      } catch (e) {}
      if (cachedToday) vToday.textContent = cachedToday;
      if (cachedTotal) vTotal.textContent = cachedTotal;
      /* 자동 검증(헤드리스·webdriver·?nocheck=1)은 방문자수를 올리지 않고 조회만 한다 */
      var AUTO = false;
      try { if (navigator.webdriver === true) AUTO = true; } catch (e) {}
      try {
        if (/[?&#]nocheck=1(?:&|$)/.test((location.search || '') + (location.hash || ''))) AUTO = true;
      } catch (e) {}
      /* 2026-12-14~15 배포·검증 자동화로 올라간 테스트 히트 보정 (실제 방문자만 표시) */
      var VISIT_OFFSET_TOTAL = 260;                        /* 12-14 + 12-15 자동화 히트 합계 */
      var VISIT_OFFSET_DAY = { 'd-20261215': 200 };        /* 12-15 자동화 히트 */
      var op = (AUTO || counted) ? 'get' : 'hit';
      var base = 'https://abacus.jasoncameron.dev/' + op + '/osw-quiz-wthp/';

      Promise.all([
        fetch(base + dayKey).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
        fetch(base + 'total').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
      ]).then(function (res) {
        if (!counted && (res[0] || res[1])) {
          try {
            localStorage.setItem(sessKey, '1');
            sessionStorage.setItem(sessKey, '1');
          } catch (e) {}
        }
        if (res[0] && typeof res[0].value === 'number') {
          var realToday = Math.max(0, res[0].value - (VISIT_OFFSET_DAY[dayKey] || 0));
          var tv = String(realToday);
          var fmtToday = tv.length < 3 ? ('000' + tv).slice(-3) : Number(realToday).toLocaleString('en-US');
          vToday.textContent = fmtToday;
          try {
            localStorage.setItem('wthp_cache_day', dayKey);
            localStorage.setItem('wthp_cache_today', fmtToday);
          } catch (e) {}
        } else if (!cachedToday) {
          vToday.textContent = '—';
        }
        if (res[1] && typeof res[1].value === 'number') {
          var realTotal = Math.max(0, res[1].value - VISIT_OFFSET_TOTAL);
          var fmtTotal = Number(realTotal).toLocaleString('en-US');
          vTotal.textContent = fmtTotal;
          try { localStorage.setItem('wthp_cache_total', fmtTotal); } catch (e) {}
        } else if (!cachedTotal) {
          vTotal.textContent = '—';
        }
      });
    })();

    var form = document.getElementById('sform');
    var fBody = document.getElementById('f-body');
    var fCat = document.getElementById('f-cat');
    if (fCat && fBody) {
      fCat.addEventListener('change', function () {
        fBody.placeholder = fCat.value === '오류 제보'
          ? '어디에서 어떤 오류가 있는지 적어 주세요 (페이지·링크·오탈자 등)'
          : fCat.value === '기능 추가'
            ? '어떤 기능이 있으면 좋을지, 어떻게 쓰고 싶은지 적어 주세요'
            : '어떤 발언이 어디에 있는지, 들은 그대로 적어 주세요';
      });
    }
    if (fBody && fBody.tagName === 'TEXTAREA') {
      var autoGrow = function () {
        fBody.style.height = 'auto';
        fBody.style.height = Math.max(44, fBody.scrollHeight) + 'px';
      };
      fBody.addEventListener('input', autoGrow);
      fBody.addEventListener('change', autoGrow);
    }
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = document.getElementById('smsg');
      var body = document.getElementById('f-body');
      var urlInput = document.getElementById('f-url');
      var tsInput = document.getElementById('f-ts');
      var nickInput = document.getElementById('f-nick');
      var content = (body.value || '').trim();
      var sUrl = (urlInput ? urlInput.value : '').trim();
      var sTs = (tsInput ? tsInput.value : '').trim();
      var sNick = (nickInput ? nickInput.value : '').trim().slice(0, 20);

      if (!content) {
        msg.textContent = '제보 내용을 적어주세요.';
        msg.style.color = 'var(--tone-orange, #FF4800)';
        body.focus();
        return;
      }
      if (content.length > 1000) {
        msg.textContent = '제보 내용은 1,000자까지 작성할 수 있습니다.';
        msg.style.color = 'var(--tone-orange, #FF4800)';
        body.focus();
        return;
      }
      if (sUrl && !/^https?:\/\/[^\s.]+\.[^\s]+$/.test(sUrl)) {
        msg.textContent = '출처 링크는 https:// 로 시작하는 주소여야 합니다.';
        msg.style.color = 'var(--tone-orange, #FF4800)';
        urlInput.focus();
        return;
      }
      try {
        var lastAt = Number(localStorage.getItem('ja2_sub_last') || '0');
        if (lastAt && (Date.now() - lastAt) < 30000) {
          msg.textContent = '잠시 후(30초 뒤) 다시 제보해 주세요.';
          msg.style.color = 'var(--tone-orange, #FF4800)';
          return;
        }
      } catch (err) {}

      var sBtn = form.querySelector('.sbtn');
      if (sBtn) sBtn.disabled = true;
      msg.textContent = '등록 중…';
      msg.style.color = 'var(--fg-dim)';

      var payload = {
        nickname: sNick || '익명',
        category: fCat && fCat.value ? fCat.value : '아카이브 제보',
        source_title: sUrl ? '출처 링크' : null,
        source_url: sUrl || null,
        source_timestamp: sTs || null,
        content: content,
        likes: 0,
        created_at: new Date().toISOString()
      };

      fetch(SB_URL + '/rest/v1/' + TABLE, {
        method: 'POST',
        headers: sbHeaders({ 'Prefer': 'return=representation' }),
        body: JSON.stringify(payload)
      })
      .then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw new Error(t); });
        return r.json();
      })
      .then(function () {
        try { localStorage.setItem('ja2_sub_last', String(Date.now())); } catch (err) {}
        msg.textContent = '제보가 정상 접수되었습니다. 검토 후 아카이브에 반영됩니다 🙏';
        msg.style.color = '#10B981';
        form.reset();
        if (nickInput) nickInput.value = '';
        if (body) body.value = '';
        if (urlInput) urlInput.value = '';
        if (tsInput) tsInput.value = '';
        if (fBody) fBody.style.height = '';
        loadSubmissions();
      })
      .catch(function (err) {
        msg.textContent = '등록에 실패했습니다 (' + (err.message || '네트워크 오류') + '). 잠시 후 다시 시도해 주세요.';
        msg.style.color = 'var(--tone-orange, #FF4800)';
      })
      .finally(function () {
        if (sBtn) sBtn.disabled = false;
      });
    });

    /* ── 커리어 아코디언 — 점·연대기 행을 누르면 아래로 미디어 트레이 ── */
    var MEDIA = window.MEDIA || {};
    var xpOpen = null;   /* { host: 엘리먼트, node: 트레이 노드 } */
    var sideClose = null; /* PC 패널 닫힘 뒤 정리 예약(전환 끝···안전용 타이머) */

    function mediaKey(ev) {
      if (ev.id) return ev.id;
      if (ev.track === 'award') return 'aw:' + ev.year;
      return '';
    }

    function itemHTML(it) {
      if (it.kind === 'yt') {
        var href = 'https://www.youtube.com/watch?v=' + it.vid + (it.t ? '&t=' + it.t + 's' : '');
        return '<a class="xp-c xp-c-yt" href="' + href + '" target="_blank" rel="noopener">' +
          '<span class="xp-frame">' +
            '<img class="xp-img" src="https://i.ytimg.com/vi/' + it.vid + '/hqdefault.jpg"' +
              ' alt="' + esc(it.title) + ' 썸네일" loading="lazy" width="480" height="270">' +
            '<span class="xp-veil" aria-hidden="true"></span>' +
            '<span class="xp-top"><i class="xp-ava" aria-hidden="true">' + esc(String(it.ch || 'Y').slice(0, 1)) + '</i>' +
              '<span class="xp-ch">' + esc(it.ch) + '</span></span>' +
            '<span class="xp-vt">' + esc(it.title) + '</span>' +
            '<span class="xp-play" aria-hidden="true"></span>' +
          '</span>' +
          '<span class="xp-cap">' + esc(it.cap) + '</span></a>';
      }
      if (it.kind === 'album') {
        return '<a class="xp-c xp-c-album" href="' + esc(it.href || '#timeline') + '" target="_blank" rel="noopener">' +
          '<span class="xp-frame">' +
            '<span class="xp-kick">' + esc(it.kick || 'ALBUM') + '</span>' +
            '<img class="xp-img xp-img-art" src="' + it.img + '" alt="' + esc(it.title) + ' 커버"' +
              ' loading="lazy" width="600" height="600">' +
          '</span>' +
          '<span class="xp-cap">' + esc(it.cap) + '</span></a>';
      }
      if (it.kind === 'photo') {
        var ph = '<span class="xp-frame">' +
          '<span class="xp-kick">' + esc(it.kick || 'PHOTO') + '</span>' +
          '<img class="xp-img" src="' + esc(it.img) + '" alt="' + esc(it.alt || it.title || '') + '"' +
            ' loading="lazy" width="1200" height="800">' +
          '</span><span class="xp-cap">' + esc(it.cap) + '</span>';
        return it.href
          ? '<a class="xp-c xp-c-photo" href="' + esc(it.href) + '" target="_blank" rel="noopener">' + ph + '</a>'
          : '<span class="xp-c xp-c-photo">' + ph + '</span>';
      }
      var inner = '<span class="xp-frame xp-frame-plate">' +
        '<span class="xp-kick">' + esc(it.kick || '') + '</span>' +
        '<span class="xp-wm" aria-hidden="true">' + esc(it.mark || '') + '</span>' +
        '<b class="xp-mark">' + esc(it.mark || '') + '</b>' +
        '<span class="xp-pt">' + esc(it.title || '') + '</span>' +
        '</span><span class="xp-cap">' + esc(it.cap) + '</span>';
      return it.href
        ? '<a class="xp-c xp-c-plate" href="' + esc(it.href) + '" target="_blank" rel="noopener">' + inner + '</a>'
        : '<span class="xp-c xp-c-plate">' + inner + '</span>';
    }

    function trayInner(evOrList, mode) {
      var list = Array.isArray(evOrList) ? evOrList : [evOrList];
      return '<div class="xp-in">' + list.map(function (ev, idx) {
        var m = MEDIA[mediaKey(ev)] || {};
        var items = m.items || [];
        var tm = trackMeta[ev.track] || { ko: ev.track, en: '' };
        var hasCard = (D.items || []).some(function (x) { return x.id === ev.id; });
        var acts = '';
        if (hasCard) acts += '<button class="xp-btn" type="button" data-xp-card="' + ev.id + '">기록 카드 ↓</button>';
        if (ev.track === 'award') acts += '<button class="xp-btn" type="button" data-xp-aw="' + ev.year + '">수상 전적 ↓</button>';
        if (ev.track === 'award' && AWARD_LINKS[ev.year]) {
          acts += '<a class="xp-btn xp-btn-go" href="' + AWARD_LINKS[ev.year] + '" target="_blank" rel="noopener">' +
            '시상식 결과 ↗</a>';
        }
        var title = (mode === 'rail' || mode === 'side') ? '<h4 class="xp-tt">' + ev.text + '</h4>' : '';
        var closeBtn = (mode === 'side' && idx === 0) ? '<button class="xp-close" type="button" aria-label="세부정보 닫기">×</button>' : '';
        var count = items.length ? '<em>' + (items[0].kind === 'yt' ? '영상 ' + items.length : '자료 ' + items.length) + '</em>' : '';
        var sepStyle = idx > 0 ? ' style="border-top:1px solid var(--hair); padding-top:18px;"' : '';
        return '<div class="xp-pad"' + sepStyle + '><div class="xp-hd' + (title ? '' : ' is-compact') + '">' +
          '<p class="xp-k">' + ev.year + '<i>/</i>' + tm.ko + (tm.en ? '<em>' + tm.en + '</em>' : '') + count + '</p>' +
          closeBtn +
          title +
          (acts ? '<div class="xp-acts">' + acts + '</div>' : '') +
          '</div>' +
          (items.length ? '<div class="xp-media">' + items.map(itemHTML).join('') + '</div>' : '') +
          '</div>';
      }).join('') + '</div>';
    }

    function closeTray(instant) {
      if (!xpOpen) return;
      var node = xpOpen.node, host = xpOpen.host, isSide = !!xpOpen.side;
      xpOpen = null;
      if (host) host.setAttribute('aria-expanded', 'false');
      host && host.classList.remove('is-active');
      if (isSide) {
        var stage = document.getElementById('tl-stage');
        var axis = document.getElementById('tl-axis');
        var tlMain = stage ? stage.querySelector('.tl-main') : null;
        if (stage) stage.classList.remove('has-panel');
        var finish = function () {
          if (sideClose) { sideClose.cancel(); sideClose = null; }
          if (xpOpen) return;            /* 그 사이 다른 항목을 다시 열었다 — 지우지 않는다 */
          if (node) { node.innerHTML = ''; node.style.maxHeight = ''; node.scrollTop = 0; }
          if (axis) axis.style.minWidth = '';
          if (tlMain) tlMain.scrollLeft = 0;
          relayoutAxisCaptions();
        };
        if (instant || REDUCE || !stage) { finish(); return; }
        /* v235 — 폭 전환이 실제로 끝난 순간에 내용을 지운다. 고정 360ms 로 지우면
           전환이 끝나기 전에 패널 속이 먼저 비거나(깜빡임), 늦게 도착하면 빈 패널이 한 프레임 남았다. */
        var onEnd = function (e) {
          if (e && (e.target !== stage || e.propertyName !== 'grid-template-columns')) return;
          finish();
        };
        stage.addEventListener('transitionend', onEnd);
        var closeTimer = window.setTimeout(function () { finish(); }, 520);
        sideClose = { cancel: function () {
          stage.removeEventListener('transitionend', onEnd);
          clearTimeout(closeTimer);
        } };
        return;
      }
      node.classList.remove('is-open');
      var kill = function () { if (node.parentNode && !node.classList.contains('is-open')) node.parentNode.removeChild(node); };
      if (instant || REDUCE) kill(); else setTimeout(kill, 310);
    }

    function openTray(ev, host, mode) {
      var side = document.getElementById('tl-side');
      var stage = document.getElementById('tl-stage');
      var axis = document.getElementById('tl-axis');
      var tlMain = stage ? stage.querySelector('.tl-main') : null;
      if (document.body.dataset.view !== 'mobile' && side && stage) {
        if (sideClose) { sideClose.cancel(); sideClose = null; }
        if (xpOpen && xpOpen.host && xpOpen.host !== host) {
          xpOpen.host.setAttribute('aria-expanded', 'false');
          xpOpen.host.classList.remove('is-active');
        }
        if (axis && !stage.classList.contains('has-panel')) {
          axis.style.minWidth = stage.clientWidth + 'px';
        }
        if (axis && axis.offsetHeight > 0) {
          side.style.maxHeight = axis.offsetHeight + 'px';
        }
        side.innerHTML = trayInner(ev, 'side');
        side.scrollTop = 0;
        stage.classList.add('has-panel');
        host.setAttribute('aria-expanded', 'true');
        host.classList.add('is-active');
        xpOpen = { host: host, node: side, side: true };
        if (tlMain && mode === 'rail') {
          var targetLeft = Math.max(0, host.offsetLeft - (tlMain.clientWidth * 0.45));
          setTimeout(function () {
            if (tlMain.scrollTo) tlMain.scrollTo({ left: targetLeft, behavior: REDUCE ? 'auto' : 'smooth' });
            else tlMain.scrollLeft = targetLeft;
          }, REDUCE ? 0 : 80);
        }
        setTimeout(relayoutAxisCaptions, REDUCE ? 0 : 370);
        return;
      }
      closeTray(true);
      var wrap = document.createElement(mode === 'rail' ? 'div' : 'li');
      var cls = 'xp-wrap' + (mode === 'rail' ? ' xp-wrap-rail' : ' xp-wrap-row');
      wrap.className = cls;
      wrap.innerHTML = trayInner(ev, mode);
      if (mode === 'rail') {
        var slot = document.getElementById('tl-rail-xp');
        if (!slot) {
          slot = document.createElement('div');
          slot.id = 'tl-rail-xp';
          slot.className = 'tl-rail-xp';
          var idx = document.getElementById('tl-index');
          idx.parentNode.insertBefore(slot, idx);
        }
        slot.innerHTML = '';
        slot.appendChild(wrap);
      } else {
        host.parentNode.insertBefore(wrap, host.nextSibling);
      }
      host.setAttribute('aria-expanded', 'true');
      host.classList.add('is-active');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          wrap.classList.add('is-open');
        });
      });
      xpOpen = { host: host, node: wrap };
      /* 트레이가 화면 밖 위로 잘리지 않게 애니메이션 끝난 뒤 살짝만 보정 */
      setTimeout(function () {
        if (!wrap.classList.contains('is-open')) return;
        var r = wrap.getBoundingClientRect();
        if (r.bottom > window.innerHeight) {
          window.scrollBy({ top: Math.min(r.bottom - window.innerHeight + 24, r.top - 120), behavior: REDUCE ? 'auto' : 'smooth' });
        }
      }, 300);
    }

    function flash(el) {
      if (!el) return;
      el.classList.add('is-target');
      setTimeout(function () { el.classList.remove('is-target'); }, 2400);
    }

    function goCard(id) {
      var it = (D.items || []).filter(function (x) { return x.id === id; })[0];
      if (!it) return false;
      closeTray(true);
      var el = document.getElementById('card-' + id);
      if (!el) {
        /* 필터·검색·더보기 때문에 아직 안 그려진 카드 — 조건을 풀고 필요한 만큼 펼친다 */
        var grid = document.getElementById('grid');
        if (!grid) return false;
        if (state.cat !== 'all' || state.q.trim()) {
          state.cat = 'all'; state.q = '';
          var qEl = document.getElementById('q');
          if (qEl) qEl.value = '';
          $$('.tab').forEach(function (x) {
            x.setAttribute('aria-selected', String(x.dataset.cat === 'all'));
          });
        }
        var list = buildList();
        var idx = -1;
        list.forEach(function (x, i) { if (x.id === id) idx = i; });
        if (idx < 0) return false;
        var page = getArchivePage();
        var need = Math.ceil((idx + 1) / page) * page;
        if (state.limit < need) state.limit = need;
        render();
        el = document.getElementById('card-' + id);
      }
      if (!el) return false;
      el.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'center' });
      flash(el);
      return true;
    }

    /* 수상 전적 접기/펼치기 — 기본은 수상 5건만, 후보 13건은 접어 둔다 */
    var awMore = document.getElementById('aw-more');
    var awTable = document.getElementById('aw-table');
    function setAwardsOpen(open) {
      if (!awTable) return;
      awTable.dataset.collapsed = open ? 'false' : 'true';
      if (!awMore) return;
      awMore.setAttribute('aria-expanded', String(open));
      var tx = document.getElementById('aw-more-tx');
      if (tx) tx.textContent = open ? '수상 5건만 보기' : '수상·후보 전적 전체 보기';
      var gl = awMore.querySelector('.aw-more-glyph');
      if (gl) gl.textContent = open ? '−' : '+';
    }
    if (awMore) awMore.addEventListener('click', function () {
      setAwardsOpen(awMore.getAttribute('aria-expanded') !== 'true');
    });
    setAwardsOpen(false);

    function goAwardRow(year) {
      var hit = null;
      $$('.aw-row').forEach(function (r) {
        if (hit) return;
        var y = r.querySelector('.aw-y');
        if (y && y.textContent.trim() === String(year)) hit = r;
      });
      if (!hit) return false;
      if (hit.offsetParent === null) setAwardsOpen(true);
      closeTray(true);
      hit.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'center' });
      flash(hit);
      return true;
    }

    function evFrom(el) {
      var key = el.dataset.xpKey;
      if (!key) return null;
      return CORE_TL.filter(function (e) {
        return (e.id || (e.track === 'award' ? 'aw:' + e.year : '')) === key;
      })[0] || null;
    }

    function eventsFrom(el) {
      if (el.dataset.xpKeys) {
        var keys = el.dataset.xpKeys.split(',');
        var yr = parseInt(el.dataset.year, 10);
        var out = [];
        keys.forEach(function (k) {
          if (k.indexOf('aw:') === 0) {
            var awEv = CORE_TL.filter(function (x) { return x.year === yr && x.track === 'award'; })[0];
            if (awEv) out.push(awEv);
          } else {
            var found = CORE_TL.filter(function (x) { return x.id === k; })[0];
            if (found) out.push(found);
          }
        });
        if (out.length) return out;
      }
      var grp = el.dataset.xpGroup;
      if (grp) {
        var parts = grp.split(':');
        var tr = parts[0], yr = parseInt(parts[1], 10);
        var list = CORE_TL.filter(function (e) { return e.track === tr && e.year === yr; });
        if (list.length) return list;
      }
      var ev = evFrom(el);
      return ev ? [ev] : [];
    }

    function toggleFrom(el) {
      var key = el.dataset.xpKey || el.dataset.xpKeys;
      if (!key) return;
      var evs = eventsFrom(el);
      if (!evs.length) return;
      if (xpOpen && xpOpen.host === el) { closeTray(); return; }
      openTray(evs, el, el.classList.contains('tl-ev') ? 'rail' : 'row');
    }

    var HIT = '.tl-ev.is-link, .tl-index li.is-link';

    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.closest && (t.closest('.tl-ev') || t.closest('.tl-index li'))) {
        document.body.classList.add('is-dots-clicked');
      }
      if (t.closest && t.closest('.xp-close')) {
        closeTray();
        return;
      }
      var btn = t.closest ? t.closest('.xp-btn') : null;
      if (btn) {
        if (btn.dataset.xpCard) goCard(btn.dataset.xpCard);
        else if (btn.dataset.xpAw) goAwardRow(btn.dataset.xpAw);
        return;
      }
      var hit = t.closest ? t.closest(HIT) : null;
      if (!hit) return;
      toggleFrom(hit);
    });

    /* 키보드 — 점·연대기 행은 tabIndex 0인 버튼으로 동작 */
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
      var t = e.target;
      if (!t || !t.matches || !t.matches(HIT)) return;
      e.preventDefault();
      toggleFrom(t);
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

  /* 자동 버전 체크 — 새 버전 배포 시 스크롤 위치 유지하며 자동 새로고침 */
  var SITE_VER = '253p';
  (function restoreScrollAfterReload() {
    try {
      var savedY = sessionStorage.getItem('wthp_scroll_y');
      if (savedY !== null) {
        sessionStorage.removeItem('wthp_scroll_y');
        var y = parseInt(savedY, 10);
        if (!isNaN(y) && y > 0) {
          window.scrollTo(0, y);
          setTimeout(function () { window.scrollTo(0, y); }, 50);
          setTimeout(function () { window.scrollTo(0, y); }, 200);
        }
      }
    } catch (e) {}
  })();

  function checkSiteVersion() {
    try {
      fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d || !d.v || String(d.v) === SITE_VER) return;
          try {
            if (sessionStorage.getItem('ja_reloaded_v') === String(d.v)) return;
            sessionStorage.setItem('ja_reloaded_v', String(d.v));
            sessionStorage.setItem('wthp_scroll_y', String(window.scrollY || window.pageYOffset || 0));
          } catch (e) {}
          var u = new URL(location.href);
          u.searchParams.set('v', String(d.v));
          location.replace(u.toString());
        })
        .catch(function () {});
    } catch (e) {}
  }
  checkSiteVersion();
  setInterval(checkSiteVersion, 20000);
  window.addEventListener('focus', checkSiteVersion);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') checkSiteVersion();
  });

  /* 뷰포트 전환 대응 — PC ↔ 모바일 전환 시 초기 노출 개수 동기화 */
  var lastIsPC = isPC();
  window.addEventListener('resize', function () {
    var cur = isPC();
    if (cur !== lastIsPC) {
      lastIsPC = cur;
      if (!srcState.all && !srcState.q.trim()) {
        buildSources(true);
      }
    }
  });

  /* 첫 화면 코레오그래피 — 타이틀 → 개요 → 소개 (80ms 간격) */
  revealWatch([$('.mast'), $('.spec'), $('.hero-foot')], 80, 400);
  /* 섹션·목록 진입 리빌 */
  revealWatch($$('.sec-head'), 0, 0);
  revealWatch([$('.awards'), $('.bd-submit'), $('.foot-in')], 0, 0);
  revealWatch($$('#src-list li'), 22, 180);
  revealWatch($$('.bd-list li'), 26, 160);
  /* v251p (#22056) — 07 NOTES 섹션 제거로 #nt-list 는 더 이상 없다 */

  var portrait = document.getElementById('hero-portrait');
  if (portrait) {
    var toggleLights = function () {
      var lit = document.body.classList.toggle('is-stage-lit');
      document.body.classList.add('is-portrait-clicked');
      portrait.setAttribute('aria-pressed', String(lit));
    };
    portrait.addEventListener('click', toggleLights);
    portrait.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleLights();
      }
    });
  }

  /* F11 전체화면 진입 시 안내 문구 숨김 + 맥 단축키 안내 */
  (function initF11Hint() {
    var f11El = document.getElementById('f11-hint');
    if (f11El && document.body.getAttribute('data-os') === 'mac') {
      f11El.textContent = '⌃ + ⌘ + F 전체화면으로 보시는 걸 추천해요!';
    }
    function syncFs() {
      var isFs = Boolean(document.fullscreenElement) ||
        (window.screen && window.innerHeight >= window.screen.height - 20);
      document.body.classList.toggle('is-fullscreen', isFs);
    }
    syncFs();
    window.addEventListener('resize', syncFs);
    document.addEventListener('fullscreenchange', syncFs);
  })();

  var tlBtn = document.getElementById('tl-toggle');
  if (tlBtn) {
    /* v150 — PC·모바일 모두 처음에는 접힌 상태로 통일 (#timeline 해시 진입 시에만 펼침) */
    var openByDefault = false;
    if (location.hash === '#timeline') openByDefault = true;
    tlBtn.setAttribute('aria-expanded', String(openByDefault));
    document.getElementById('tl-body').hidden = !openByDefault;
    document.getElementById('tl-collapsed').hidden = openByDefault;
    document.getElementById('tt-tx').textContent =
      '핵심 타임라인 ' + (openByDefault ? '접기' : '펼치기');
    tlBtn.querySelector('.tt-glyph').textContent = openByDefault ? '−' : '+';
    if (openByDefault) buildAxis();
  }

  /* ── 방문자 행동·인기 클릭 분석 수집 (abacus.jasoncameron.dev) ── */
  (function initAnalytics() {
    var NS = 'osw-quiz-wthp';
    function track(key) {
      /* 자동 검증 트래픽은 클릭·유입 통계도 오염시키지 않는다 */
      try { if (navigator.webdriver === true) return; } catch (e) {}
      try {
        if (/[?&#]nocheck=1(?:&|$)/.test((location.search || '') + (location.hash || ''))) return;
      } catch (e) {}
      var clean = String(key || '').replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
      if (!clean) return;
      try {
        fetch('https://abacus.jasoncameron.dev/hit/' + NS + '/' + clean, { keepalive: true }).catch(function () {});
      } catch (e) {}
    }

    /* 1. 세션당 1회: 접속 기기 & 유입 경로 */
    try {
      if (!sessionStorage.getItem('wthp_env_sent')) {
        sessionStorage.setItem('wthp_env_sent', '1');
        var isMob = (window.innerWidth || 1200) <= 820 ||
          /iPhone|iPod|Android.*Mobile|Windows Phone|IEMobile|Opera Mini/i.test(navigator.userAgent || '');
        track(isMob ? 'env_mobile' : 'env_pc');

        var ref = (document.referrer || '').toLowerCase();
        var rk = 'ref_direct';
        if (ref.indexOf('dcinside') >= 0) rk = 'ref_dc';
        else if (ref.indexOf('kakao') >= 0) rk = 'ref_kakao';
        else if (ref.indexOf('t.co') >= 0 || ref.indexOf('twitter') >= 0 || ref.indexOf('x.com') >= 0) rk = 'ref_x';
        else if (ref.indexOf('instagram') >= 0) rk = 'ref_insta';
        else if (ref.indexOf('naver') >= 0) rk = 'ref_naver';
        else if (ref.indexOf('google') >= 0) rk = 'ref_google';
        else if (ref.indexOf('fmkorea') >= 0 || ref.indexOf('instiz') >= 0 || ref.indexOf('theqoo') >= 0) rk = 'ref_comm';
        track(rk);
      }
    } catch (e) {}

    /* 2. 클릭 이벤트 위임 */
    document.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest(
        '.tab, [data-xp-key], .tl-ev, .card, .src-list a, #hero-portrait, #tl-toggle, #aw-more, #more-btn, #more-all, #theme-btn, .viewsw-btn, a[href*="justhis-lyrics-quiz"], .sort button'
      ) : null;
      if (!el) return;

      if (el.classList.contains('tab')) {
        track('tab_' + (el.dataset.cat || 'unknown'));
      } else if (el.classList.contains('card')) {
        var cid = (el.id || '').replace(/^card-/, '') || 'unknown';
        track('card_' + cid);
      } else if (el.hasAttribute('data-xp-key')) {
        track('tl_' + el.getAttribute('data-xp-key'));
      } else if (el.classList.contains('tl-ev')) {
        var y = el.dataset.year || '';
        var t = el.dataset.track || '';
        if (y || t) track('tl_' + y + '_' + t);
      } else if (el.closest('.src-list')) {
        track('feat_src_link');
      } else if (el.id === 'hero-portrait') {
        track('feat_lights');
      } else if (el.id === 'tl-toggle') {
        track('feat_tl_toggle');
      } else if (el.id === 'aw-more') {
        track('feat_awards_more');
      } else if (el.id === 'more-btn') {
        track('feat_more_btn');
      } else if (el.id === 'more-all') {
        track('feat_more_all');
      } else if (el.id === 'theme-btn') {
        track('feat_theme_toggle');
      } else if (el.classList.contains('viewsw-btn')) {
        track('feat_view_' + (el.dataset.setView || 'toggle'));
      } else if (el.matches('a[href*="justhis-lyrics-quiz"]')) {
        track('feat_quiz_link');
      } else if (el.closest('.sort')) {
        track('feat_sort_' + (el.dataset.sort || 'btn'));
      }
    });

    /* 3. 검색 사용 (세션당 최초 1회) */
    var qEl = document.getElementById('q');
    if (qEl) {
      var qTracked = false;
      qEl.addEventListener('input', function () {
        if (!qTracked && qEl.value.trim().length >= 2) {
          qTracked = true;
          track('feat_search');
        }
      });
    }
  })();
})();

/* ──────────────────────────────────────────────────────────────
   v166 · 04 / 라이브러리 — 영상 대사 + 가사 검색
   카테고리: 전체 / 영상 대사 / 가사·정규·싱글 / 가사·피처링
   결과는 3개 미리보기 → `나머지 N개 더 보기` → `접기 ↑`
   transcripts.json·lyrics.json 은 유휴 시간에 한 번만 받는다.
   ────────────────────────────────────────────────────────────── */
(function () {
  var qEl = document.getElementById('lib-q');
  if (!qEl) return;

  var resEl = document.getElementById('lib-res');
  var emptyEl = document.getElementById('lib-empty');
  var countEl = document.getElementById('lib-count');
  var chipsEl = document.getElementById('lib-chips');
  var moreEl = document.getElementById('lib-more');
  var moreBtn = document.getElementById('lib-more-btn');
  var lessBtn = document.getElementById('lib-less-btn');
  var libFloatWrap = document.getElementById('lib-float-wrap');
  var libFloatFold = document.getElementById('lib-float-fold');
  var moreNEl = document.getElementById('lib-more-n');
  var metaEl = document.getElementById('lib-meta');
  var stVid = document.getElementById('lib-n-vid');
  var stSeg = document.getElementById('lib-n-seg');
  var tabsEl = document.getElementById('lib-tabs');
  var nAll = document.getElementById('lib-n-all');
  var nTrans = document.getElementById('lib-n-trans');
  var nSong = document.getElementById('lib-n-song');
  var nFeat = document.getElementById('lib-n-feat');

  var T = null, L = null;                 /* transcripts / lyrics */
  var BUSY = false, TRIES = 0;
  var HITS = [], Q = '', CAT = 'all', EXPANDED = false, ELAPSED = 0;
  var SORT = 'rel';                       /* rel 관련성순 · new 최신순 · old 오래된순 */
  var PER = 3;

  function nfmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function mmss(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' + s : s);
  }
  function norm(s) { return String(s || '').toLowerCase(); }
  function tokens() { return Q.split(/\s+/).filter(Boolean).map(norm); }

  /* ── 데이터 로드 ───────────────────────────────────────── */
  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; });
  }
  function load() {
    if (BUSY || (T && L)) return;
    if (TRIES >= 3) { setState('색인을 불러오지 못했습니다 — 잠시 뒤 새로고침해 주세요.'); return; }
    BUSY = true; TRIES++;
    if (!T || !L) setState('색인을 불러오는 중…');
    Promise.all([
      T ? Promise.resolve(T) : getJSON('assets/transcripts.json?v=239'),
      L ? Promise.resolve(L) : getJSON('assets/lyrics.json?v=215')
    ]).then(function (res) {
      BUSY = false;
      if (res[0] && res[0].videos) T = res[0];
      if (res[1] && res[1].songs) L = res[1];
      if (!T && !L) throw new Error('empty');
      paintMeta(); paintTabs();
      if (Q) run(Q, true);
    }).catch(function () {
      BUSY = false;
      setTimeout(load, 1400 * TRIES);
    });
  }
  function setState(html) {
    var el = document.getElementById('lib-stats');
    if (el) el.innerHTML = html;
  }
  function paintMeta() {
    var tm = (T && T.meta) || {}, lm = (L && L.meta) || {};
    var seg = tm.segments || 0, vid = tm.indexedVideos || 0;
    var songs = lm.songs || 0, lines = lm.lines || 0;
    if (stVid) stVid.textContent = nfmt(vid);
    if (stSeg) stSeg.textContent = nfmt(seg);
    if (metaEl) {
      metaEl.textContent = nfmt(vid) + ' VIDEOS / ' + nfmt(seg) + ' CUTS · ' +
        nfmt(songs) + ' SONGS / ' + nfmt(lines) + ' LINES';
    }
    var pending = tm.pendingVideos || 0;
    /* 두 덩이로 나눠 둔다 — PC는 `|`로 한 줄, 모바일은 두 줄로 각각 왼쪽에서 시작 */
    setState('<span class="lstat-a">영상 대사 <b>' + nfmt(vid) + '</b>편 · <b>' + nfmt(seg) + '</b>구간' +
      (pending ? ' <em>· 색인 전 ' + nfmt(pending) + '편</em>' : '') + '</span>' +
      '<span class="lstat-b">가사 <b>' + nfmt(songs) + '</b>곡 · <b>' + nfmt(lines) + '</b>줄</span>');
  }
  function paintTabs() {
    if (!tabsEl) return;
    var tm = (T && T.meta) || {}, lm = (L && L.meta) || {};
    var seg = tm.segments || 0, lines = lm.lines || 0;
    var solo = lm.soloSongs || 0, feat = lm.featSongs || 0;
    if (nAll) nAll.textContent = nfmt(seg + lines);
    if (nTrans) nTrans.textContent = nfmt(seg);
    if (nSong) nSong.textContent = nfmt(solo) + '곡';
    if (nFeat) nFeat.textContent = nfmt(feat) + '곡';
    var btns = tabsEl.querySelectorAll('[data-cat]');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-cat') === CAT;
      btns[i].setAttribute('aria-selected', on ? 'true' : 'false');
      btns[i].classList.toggle('on', on);
    }
  }

  /* ── 검색 ──────────────────────────────────────────────── */
  function countOcc(hay, tk) {
    var n = 0, p = 0;
    if (!tk) return 0;
    while ((p = hay.indexOf(tk, p)) >= 0) { n++; p += tk.length; }
    return n;
  }

  /* v186 · 띄어쓰기·줄바꿈을 무시하는 검색.
     문서를 줄 배열로 보고, 줄을 공백으로 이은 문자열(big)과 공백을 모두 지운 문자열(cc)을
     한 번 만들어 둔다(doc._p). 순위 —
       0 한 줄 안에 구절 그대로 · 1 줄바꿈을 건너 구절 그대로 ·
       2 공백을 지운 구절(줄바꿈·띄어쓰기 무시) ·
       3 인접한 줄(최대 3줄) 안에 낱말이 모두 · 4 곡/영상 어디든 낱말이 모두 */
  var MAX_SPAN = 3;

  function prep(doc) {
    if (doc._p) return doc._p;
    var lines = doc.lines || [], n = lines.length;
    var low = [], clin = [], jstart = [], cstart = [];
    var j = 0, c = 0, i, l, z;
    for (i = 0; i < n; i++) {
      l = norm(lines[i]);
      if (i) j += 1;                 /* 줄 사이는 공백 하나로 잇는다 */
      low.push(l);
      jstart.push(j);
      j += l.length;
      z = l.replace(/\s+/g, '');
      cstart.push(c);
      clin.push(z);
      c += z.length;
    }
    doc._p = { low: low, jstart: jstart, clin: clin, cstart: cstart,
      big: low.join(' '), cc: clin.join('') };
    return doc._p;
  }

  function lineAt(P, key, pos) {
    var a = P[key], lo = 0, hi = a.length - 1, mid;
    while (lo < hi) {
      mid = (lo + hi + 1) >> 1;
      if (a[mid] <= pos) lo = mid; else hi = mid - 1;
    }
    return lo;
  }
  /* 공백을 지운 문자열에서 k번째 글자가 원래 줄의 몇 번째 글자인지 */
  function charAt(lowLine, k) {
    var seen = 0, i;
    for (i = 0; i < lowLine.length; i++) {
      if (/\s/.test(lowLine[i])) continue;
      if (seen === k) return i;
      seen++;
    }
    return lowLine.length;
  }
  function addRange(rng, i, a, b) {
    if (b <= a) return;
    (rng[i] || (rng[i] = [])).push([a, b]);
  }
  /* 한 줄에서 낱말이 나온 자리를 모두 표시한다 */
  function markTokens(rng, lowLine, cline, i, tk) {
    var k, t, p, q;
    for (k = 0; k < tk.length; k++) {
      t = tk[k]; p = 0;
      if (!t) continue;
      while ((q = cline.indexOf(t, p)) >= 0) {
        addRange(rng, i, charAt(lowLine, q), charAt(lowLine, q + t.length - 1) + 1);
        p = q + t.length;
      }
    }
  }

  function findIn(doc, tk) {
    var P = prep(doc), low = P.low, n = low.length;
    if (!n || !tk.length) return null;
    var phr = tk.join(' '), cphr = tk.join('');
    var rng, start, end, pos, e, cs, ce, span, i, j, k, ok, sc, cw, at, first, last;

    /* 0·1순위 — 띄어쓰기까지 그대로인 구절 (한 줄 또는 줄바꿈 직결) */
    pos = P.big.indexOf(phr);
    if (pos >= 0) {
      e = pos + phr.length - 1;
      start = lineAt(P, 'jstart', pos); end = lineAt(P, 'jstart', e);
      rng = [];
      if (start === end) addRange(rng, start, pos - P.jstart[start], e - P.jstart[start] + 1);
      else {
        addRange(rng, start, pos - P.jstart[start], low[start].length);
        for (i = start + 1; i < end; i++) addRange(rng, i, 0, low[i].length);
        addRange(rng, end, 0, e - P.jstart[end] + 1);
      }
      return { rank: start === end ? 0 : 1, score: countOcc(P.big, phr), start: start, end: end, rng: rng };
    }

    /* 2순위 — 공백을 지운 구절 (띄어쓰기·줄바꿈 모두 무시) */
    if (cphr) {
      pos = P.cc.indexOf(cphr);
      if (pos >= 0) {
        e = Math.min(P.cc.length - 1, pos + cphr.length - 1);
        start = lineAt(P, 'cstart', pos); end = lineAt(P, 'cstart', e);
        cs = charAt(low[start], pos - P.cstart[start]);
        ce = charAt(low[end], e - P.cstart[end]) + 1;
        rng = [];
        if (start === end) addRange(rng, start, cs, ce);
        else {
          addRange(rng, start, cs, low[start].length);
          for (i = start + 1; i < end; i++) addRange(rng, i, 0, low[i].length);
          addRange(rng, end, 0, ce);
        }
        return { rank: 2, score: countOcc(P.cc, cphr), start: start, end: end, rng: rng };
      }
    }

    /* 3순위 — 인접한 줄 안에 낱말이 모두 */
    if (tk.length > 1) {
      for (span = 2; span <= MAX_SPAN; span++) {
        for (i = 0; i + span <= n; i++) {
          cw = P.clin.slice(i, i + span).join('');
          ok = true;
          for (k = 0; k < tk.length; k++) if (cw.indexOf(tk[k]) < 0) { ok = false; break; }
          if (!ok) continue;
          sc = 0;
          for (k = 0; k < tk.length; k++) sc += countOcc(cw, tk[k]);
          rng = [];
          for (j = i; j < i + span; j++) markTokens(rng, low[j], P.clin[j], j, tk);
          return { rank: 3, score: sc, start: i, end: i + span - 1, rng: rng };
        }
      }
    }

    /* 4순위 — 곡/영상 어디든 낱말이 모두. 낱말이 가장 많이 모인 3줄 창을 보여 준다 */
    first = -1; last = -1;
    for (k = 0; k < tk.length; k++) {
      at = -1;
      for (i = 0; i < n; i++) if (P.clin[i].indexOf(tk[k]) >= 0) { at = i; break; }
      if (at < 0) return null;
      if (first < 0 || at < first) first = at;
      if (at > last) last = at;
    }
    sc = 0;
    for (i = 0; i < n; i++) for (k = 0; k < tk.length; k++) sc += countOcc(P.clin[i], tk[k]);
    var cov = -1, winStart = first, winLen = 1, endI, c;
    for (i = 0; i < n; i++) {
      endI = Math.min(n - 1, i + MAX_SPAN - 1);
      cw = P.clin.slice(i, endI + 1).join('');
      c = 0;
      for (k = 0; k < tk.length; k++) if (cw.indexOf(tk[k]) >= 0) c++;
      if (c > cov) { cov = c; winStart = i; winLen = endI - i + 1; }
      if (cov === tk.length) break;
    }
    start = winStart; end = winStart + winLen - 1;
    rng = [];
    /* 그 창에 없는 낱말은 곡에서 처음 나온 줄을 따로 세워, 낱말이 떨어진 줄은 카드에서 ⋯로 잇는다 */
    var shown = [], found, li;
    for (i = start; i <= end; i++) {
      for (k = 0; k < tk.length; k++) if (P.clin[i].indexOf(tk[k]) >= 0) { shown.push(i); break; }
    }
    for (k = 0; k < tk.length; k++) {
      found = false;
      for (j = 0; j < shown.length; j++) if (P.clin[shown[j]].indexOf(tk[k]) >= 0) { found = true; break; }
      if (found) continue;
      for (i = 0; i < n; i++) if (P.clin[i].indexOf(tk[k]) >= 0) { shown.push(i); break; }
    }
    shown.sort(function (a, b) { return a - b; });
    var uniq = [];
    for (j = 0; j < shown.length; j++) if (!j || shown[j] !== shown[j - 1]) uniq.push(shown[j]);
    if (uniq.length > 4) uniq = uniq.slice(0, 4);
    for (j = 0; j < uniq.length; j++) {
      li = uniq[j];
      markTokens(rng, low[li], P.clin[li], li, tk);
    }
    return { rank: 4, score: sc, start: start, end: end, rng: rng, snap: uniq };
  }

  function searchTranscript(tk) {
    var out = [], vids = (T && T.videos) || {}, i;
    var one = { lines: [''], _p: null }, two = { lines: ['', ''], _p: null };
    for (var vid in vids) {
      var v = vids[vid], segs = v.segs || [], n = segs.length, solo = [], pairs = [], m, m2, off, ranges;
      for (i = 0; i < n; i++) {
        one.lines[0] = segs[i][1]; one._p = null;
        m = findIn(one, tk);
        if (!m) continue;
        solo[i] = 1;
        out.push({ type: 't', vid: vid, v: v, sec: segs[i][0], text: segs[i][1],
          ranges: m.rng[0] || [], rank: m.rank, score: m.score });
      }
      if (tk.length < 2) continue;
      for (i = 0; i + 1 < n; i++) {
        if (solo[i] || solo[i + 1]) continue;   /* 한 구간만으로 다 맞으면 두 구간은 겹친 것 */
        two.lines[0] = segs[i][1]; two.lines[1] = segs[i + 1][1]; two._p = null;
        m2 = findIn(two, tk);
        if (!m2) continue;
        off = segs[i][1].length + 1;
        ranges = (m2.rng[0] || []).slice();
        for (var r = 0; r < (m2.rng[1] || []).length; r++) {
          ranges.push([m2.rng[1][r][0] + off, m2.rng[1][r][1] + off]);
        }
        pairs.push({ type: 't', vid: vid, v: v, sec: segs[i][0],
          text: segs[i][1] + ' ' + segs[i + 1][1], ranges: ranges, rank: m2.rank, score: m2.score });
      }
      /* 같은 영상에서 줄바꿈 매칭이 우수수 나오지 않게 두 곳까지만 */
      pairs.sort(function (a, b) { return a.rank !== b.rank ? a.rank - b.rank : b.score - a.score; });
      for (i = 0; i < pairs.length && i < 2; i++) out.push(pairs[i]);
    }
    return out;
  }

  function searchLyrics(tk) {
    var out = [], songs = (L && L.songs) || {}, m, s;
    for (var id in songs) {
      s = songs[id];
      if (CAT === 'song' && s.kind === '피처링') continue;
      if (CAT === 'feat' && s.kind !== '피처링') continue;
      m = findIn(s, tk);
      if (!m) continue;
      out.push({ type: 'l', id: id, s: s, idx: m.start, start: m.start, end: m.end,
        rng: m.rng, snap: m.snap, rank: m.rank, score: m.score, text: (s.lines || [])[m.start] || '' });
    }
    return out;
  }

  function run(query, keepExpanded) {
    Q = String(query == null ? qEl.value : query).trim();
    if (!T && !L) { load(); return; }
    var tk = tokens();
    var t0 = Date.now();
    var hits = [];
    if (tk.length) {
      if (CAT !== 'song' && CAT !== 'feat') hits = hits.concat(searchTranscript(tk));
      if (CAT !== 'trans') hits = hits.concat(searchLyrics(tk));
      hits.sort(function (a, b) {
        var da = (a.type === 't' ? a.v.date : a.s.y) || '';
        var db = (b.type === 't' ? b.v.date : b.s.y) || '';
        if (SORT === 'rel') {
          var ra = a.rank || 0, rb = b.rank || 0;
          if (ra !== rb) return ra - rb;
          if (b.score !== a.score) return b.score - a.score;
          if (da !== db) return db < da ? -1 : 1;
        } else {
          if (da !== db) return SORT === 'old' ? (da < db ? -1 : 1) : (da < db ? 1 : -1);
          var sa = a.rank || 0, sb = b.rank || 0;
          if (sa !== sb) return sa - sb;
          if (b.score !== a.score) return b.score - a.score;
        }
        return a.type === b.type ? 0 : (a.type === 't' ? -1 : 1);
      });
    }
    HITS = hits;
    ELAPSED = Date.now() - t0;
    if (!keepExpanded) EXPANDED = false;
    render(tk);
  }

  /* 글자 구간([시작, 끝))을 <mark>로 감싼다 — 띄어쓰기·줄바꿈을 건너 잡힌 자리도 그대로 표시 */
  function paint(text, ranges) {
    if (!ranges || !ranges.length) return esc(text);
    var list = ranges.slice().sort(function (a, b) { return a[0] - b[0]; });
    var out = '', p = 0, i, s, e;
    for (i = 0; i < list.length; i++) {
      s = Math.max(p, list[i][0]);
      e = Math.min(text.length, list[i][1]);
      if (e <= s) continue;
      out += esc(text.slice(p, s)) + '<mark>' + esc(text.slice(s, e)) + '</mark>';
      p = e;
    }
    return out + esc(text.slice(p));
  }

  function transCard(h, tk) {
    var link = 'https://youtu.be/' + h.vid + '?t=' + h.sec;
    var date = h.v.date ? String(h.v.date).replace(/-/g, '.') : '';
    return '<article class="libr">' +
      '<div class="libr-time"><a href="' + link + '" target="_blank" rel="noopener" aria-label="' +
        mmss(h.sec) + '부터 재생">' + mmss(h.sec) + '</a></div>' +
      '<div class="libr-body">' +
        '<div class="libr-top">' +
          '<span class="lib-cat" data-cat="' + esc(h.v.catKo || '') + '">' + esc(h.v.catKo || '영상') + '</span>' +
          '<span class="lib-kind">영상 대사</span>' +
          '<h3 class="libr-t">' + esc(h.v.title || '') + '</h3>' +
        '</div>' +
        (h.v.recTitle && h.v.recTitle !== h.v.title ? '<p class="libr-rec">' + esc(h.v.recTitle) + '</p>' : '') +
        '<p class="libr-meta">' + (h.v.channel ? '<span>' + esc(h.v.channel) + '</span>' : '') +
          (date ? '<i>·</i><span>' + date + '</span>' : '') + '</p>' +
        '<p class="libr-say">' + paint(h.text, h.ranges) + '</p>' +
        '<a class="libr-go" href="' + link + '" target="_blank" rel="noopener">▶ ' + mmss(h.sec) + ' 바로 보기 <span aria-hidden="true">↗</span></a>' +
      '</div></article>';
  }

  function lyricCard(h, tk) {
    var s = h.s, ls = s.lines || [];
    /* 매칭된 줄들을 보여 주고, 낱말이 실제로 놓인 글자만 하이라이트한다.
       한 줄·줄바꿈 매칭이면 그 줄들에 앞뒤 한 줄씩 문맥을 덧붙이고,
       곡 전체에서 떨어진 낱말(4순위)은 그 줄들만 ⋯로 이어 보여 준다. */
    var start = h.start == null ? h.idx : h.start;
    var end = h.end == null ? h.idx : h.end;
    var from = Math.max(0, start - 1), to = Math.min(ls.length - 1, end + 1), i, parts = [], idx = [];
    if (h.snap && h.snap.length) {
      idx = h.snap;
    } else {
      for (i = from; i <= to; i++) idx.push(i);
    }
    for (i = 0; i < idx.length; i++) {
      if (i && idx[i] > idx[i - 1] + 1) parts.push('<span class="lyr-ctx">⋯</span>');
      parts.push((h.rng && h.rng[idx[i]] && h.rng[idx[i]].length)
        ? '<span class="lyr-hit">' + paint(ls[idx[i]], h.rng[idx[i]]) + '</span>'
        : '<span class="lyr-ctx">' + esc(ls[idx[i]]) + '</span>');
    }
    var badge = s.kind === '피처링' ? '피처링' : (s.kind || '곡');
    var where = s.kind === '피처링'
      ? (esc(s.ar || '') + (s.album ? ' · ' + esc(s.album) : ''))
      : esc(s.album || '');
    var link = s.u || ('https://www.youtube.com/results?search_query=' +
      encodeURIComponent('JUSTHIS ' + (s.title || '')));
    return '<article class="libr lyr">' +
      '<div class="libr-time"><span class="lyr-badge" data-kind="' + esc(badge) + '">' + esc(badge) + '</span></div>' +
      '<div class="libr-body">' +
        '<div class="libr-top">' +
          '<span class="lyr-kind">가사</span>' +
          '<h3 class="libr-t">' + esc(s.title || '') + '</h3>' +
        '</div>' +
        '<p class="libr-meta">' + (where ? '<span>' + where + '</span>' : '') +
          (s.y ? '<i>·</i><span>' + esc(s.y) + '</span>' : '') + '</p>' +
        '<p class="libr-say lyr-say">' + parts.join('<br>') + '</p>' +
        '<a class="libr-go" href="' + esc(link) + '" target="_blank" rel="noopener">▶ 곡 듣기 <span aria-hidden="true">↗</span></a>' +
      '</div></article>';
  }

  function render(tk) {
    if (!Q) {
      resEl.innerHTML = '';
      countEl.hidden = true;
      emptyEl.hidden = true;
      moreEl.hidden = true;
      syncLibraryFloat();
      renderChips([]);
      return;
    }
    var nv = {}, i, nl = 0, ntr = 0;
    for (i = 0; i < HITS.length; i++) {
      if (HITS[i].type === 't') { nv[HITS[i].vid] = 1; ntr++; } else { nl++; }
    }
    countEl.hidden = false;
    countEl.innerHTML = '“<b>' + esc(Q) + '</b>” — ' +
      (ntr ? '영상 <b>' + Object.keys(nv).length + '</b>편 · 순간 <b>' + ntr + '</b>곳' : '') +
      (ntr && nl ? ' · ' : '') +
      (nl ? '가사 <b>' + nl + '</b>곡' : '') +
      ' <span style="opacity:.7">(' + ELAPSED + 'ms)</span>';

    if (!HITS.length) {
      resEl.innerHTML = '';
      emptyEl.hidden = false;
      moreEl.hidden = true;
      syncLibraryFloat();
      return;
    }
    emptyEl.hidden = true;

    var lim = EXPANDED ? HITS.length : Math.min(PER, HITS.length);
    var html = '';
    for (i = 0; i < lim; i++) {
      var h = HITS[i];
      html += h.type === 't' ? transCard(h, tk) : lyricCard(h, tk);
    }
    resEl.innerHTML = html;

    if (HITS.length > PER) {
      moreEl.hidden = false;
      moreNEl.textContent = nfmt(lim) + ' / ' + nfmt(HITS.length);
      moreBtn.hidden = EXPANDED;
      if (lessBtn) lessBtn.hidden = !EXPANDED;
      moreBtn.innerHTML = '나머지 ' + nfmt(HITS.length - PER) + '개 더 보기 <span aria-hidden="true">+</span>';
    } else {
      moreEl.hidden = true;
      moreBtn.hidden = false;
      if (lessBtn) lessBtn.hidden = true;
    }
    syncLibraryFloat();
  }

  /* v252p (#22109) — 펼친 상태(EXPANDED)에서만 플로팅 `접기 ↑` 노출 (03 ARCHIVE·06 SOURCES와 같은 방식).
     검색어 변경·초기화·카테고리 전환 때도 render()가 매번 이 상태를 다시 맞춘다. */
  function syncLibraryFloat() {
    if (libFloatWrap) libFloatWrap.hidden = !EXPANDED || HITS.length <= PER;
  }

  /* 하단 접기 버튼과 플로팅 접기 버튼이 같은 동작을 쓴다 */
  function foldLibrary() {
    EXPANDED = false;
    render(tokens());
    var sec = document.getElementById('library');
    if (sec) {
      var y = sec.getBoundingClientRect().top;
      if (y < 0) window.scrollTo({ top: window.pageYOffset + y - 16, behavior: 'smooth' });
    }
  }

  function renderChips() {
    if (!chipsEl) return;
    var chips = (T && T.meta && T.meta.chips) || [];
    var html = '';
    for (var i = 0; i < chips.length; i++) {
      html += '<button class="lib-chip" type="button" data-chip="' + esc(chips[i]) +
        '" aria-pressed="' + (Q === chips[i] ? 'true' : 'false') + '">' + esc(chips[i]) + '</button>';
    }
    chipsEl.innerHTML = html;
  }

  /* ── 이벤트 ────────────────────────────────────────────── */
  var tmr = null;
  qEl.addEventListener('input', function () {
    clearTimeout(tmr);
    tmr = setTimeout(function () { run(qEl.value); }, 120);
  });
  qEl.addEventListener('focus', load);
  qEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { clearTimeout(tmr); run(qEl.value); }
  });

  if (tabsEl) tabsEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]');
    if (!b) return;
    CAT = b.getAttribute('data-cat');
    paintTabs();
    run(Q);
  });

  /* 정렬 — 관련성순 / 최신순 / 오래된순 */
  var sortEl = document.getElementById('lib-sort');
  function paintSort() {
    if (!sortEl) return;
    var bs = sortEl.querySelectorAll('[data-lib-sort]'), i;
    for (i = 0; i < bs.length; i++) {
      bs[i].setAttribute('aria-pressed', String(bs[i].getAttribute('data-lib-sort') === SORT));
    }
  }
  if (sortEl) sortEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-lib-sort]');
    if (!b) return;
    SORT = b.getAttribute('data-lib-sort');
    paintSort();
    if (Q) run(Q);
  });
  paintSort();

  chipsEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-chip]');
    if (!b) return;
    var c = b.getAttribute('data-chip');
    if (Q === c && qEl.value === c) { qEl.value = ''; run(''); }
    else { qEl.value = c; run(c); }
    qEl.focus();
  });

  moreBtn.addEventListener('click', function () {
    EXPANDED = true;
    render(tokens());
  });
  if (lessBtn) lessBtn.addEventListener('click', foldLibrary);
  if (libFloatFold) libFloatFold.addEventListener('click', foldLibrary);

  function idle(fn) {
    if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: 2200 });
    else setTimeout(fn, 1200);
  }
  function boot() {
    load();
    var t = setInterval(function () {
      if (T) { clearInterval(t); renderChips(); }
    }, 200);
  }
  /* load 이벤트가 늦어져도(광고·분석 요청이 끝나지 않는 경우) 색인은 먼저 받는다 */
  function start() { idle(boot); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 700); });
  } else {
    setTimeout(start, 700);
  }
  window.addEventListener('load', function () { if (!T && !L) start(); });
})();
