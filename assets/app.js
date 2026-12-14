/* ==========================================================================
   JUSTHIS 아카이브 — 렌더링 · 검색 · 제보 게시판
   데이터는 assets/items.js (work/archive/sources.json에서 생성).
   ========================================================================== */
(function () {
  'use strict';

  var A = window.ARCHIVE || { items: [], cats: [], unverified: [] };
  var ITEMS = A.items || [];
  var CATS = A.cats || [];

  /* ------------------------------------------------------------------ util */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function dots(d) { return String(d || '').replace(/-/g, '.'); }
  function byId(id) { for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i]; return null; }
  function catLabel(key) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].key === key) return CATS[i].label;
    return '';
  }
  function $(id) { return document.getElementById(id); }

  /* --------------------------------------------------------------- 테마 */
  var THEME_KEY = 'jarchive_theme';
  function applyTheme(t) {
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
  }
  var savedTheme = null;
  try { savedTheme = localStorage.getItem(THEME_KEY); } catch (e) { /* noop */ }
  applyTheme(savedTheme);
  var themeBtn = $('theme-btn');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme');
      if (!cur) {
        cur = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      var next = cur === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* noop */ }
    });
  }

  /* --------------------------------------------------------------- 화면 모드
     body[data-view="mobile"|"pc"] — 기본값은 기기 폭·UA, 버튼을 누르면 localStorage에 고정. */
  var VIEW_KEY = 'jarchive_view';
  var viewBtns = [];
  ['view-mobile', 'view-pc'].forEach(function (id) { var b = $(id); if (b) viewBtns.push(b); });
  var mobileBar = $('mobile-bar');
  var tlSection = null, tlToggle = $('tl-toggle');
  try { tlSection = document.querySelector('.timeline'); } catch (e) { /* noop */ }
  var heroEl = null;
  try { heroEl = document.querySelector('.hero'); } catch (e) { /* noop */ }
  var heroMore = $('hero-more');

  var savedView = null;
  try {
    var sv = localStorage.getItem(VIEW_KEY);
    if (sv === 'mobile' || sv === 'pc') savedView = sv;
  } catch (e) { /* noop */ }

  function detectView() {
    var ua = (typeof navigator !== 'undefined' && navigator && navigator.userAgent) || '';
    var mobileUA = /iPhone|iPod|Android.*Mobile|Windows Phone|IEMobile|Opera Mini/i.test(ua);
    var narrow = typeof window.innerWidth === 'number' && window.innerWidth <= 768;
    var mqSmall = !!(window.matchMedia && window.matchMedia('(max-width: 768px)').matches);
    return (narrow || mobileUA || mqSmall) ? 'mobile' : 'pc';
  }

  function syncViewButtons(v) {
    viewBtns.forEach(function (b) {
      var on = (b.dataset ? b.dataset.viewBtn : b.getAttribute('data-view-btn')) === v;
      b.setAttribute('aria-pressed', String(on));
    });
    if (mobileBar) mobileBar.setAttribute('aria-hidden', String(v !== 'mobile'));
  }

  function syncTimelineToggle() {
    if (!tlSection || !tlToggle) return;
    var open = tlSection.classList.contains('tl-open');
    tlToggle.setAttribute('aria-expanded', String(open));
    tlToggle.textContent = open ? '접기 ▴' : '펼치기 ▾';
  }

  function applyView(v, opts) {
    opts = opts || {};
    var mobile = v === 'mobile';
    document.body.setAttribute('data-view', v);
    if (document.documentElement) document.documentElement.setAttribute('data-view', v);
    syncViewButtons(v);
    if (tlSection && !opts.keepTimeline) {
      /* 모바일에서는 시간축을 접어 카드·검색이 바로 보이게, PC에서는 펼침 */
      tlSection.classList.toggle('tl-open', !mobile);
      syncTimelineToggle();
    }
    if (heroMore) heroMore.setAttribute('aria-expanded', String(!mobile ? false : !!(heroEl && heroEl.classList.contains('hero-open'))));
    syncHeaderHeight();
    if (opts.render !== false) render();
  }

  /* sticky 컨트롤이 헤더 바로 아래에 붙도록 실제 헤더 높이를 CSS 변수로 넘긴다 */
  function syncHeaderHeight() {
    var hdr = null;
    try { hdr = document.querySelector('.hdr'); } catch (e) { /* noop */ }
    if (!hdr || typeof hdr.getBoundingClientRect !== 'function') return;
    if (!document.documentElement || !document.documentElement.style ||
        typeof document.documentElement.style.setProperty !== 'function') return;
    var h = Math.round(hdr.getBoundingClientRect().height);
    if (h > 0) document.documentElement.style.setProperty('--hdr-h', h + 'px');
  }

  viewBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var v = (b.dataset ? b.dataset.viewBtn : b.getAttribute('data-view-btn')) || 'pc';
      savedView = v;
      try { localStorage.setItem(VIEW_KEY, v); } catch (e) { /* noop */ }
      applyView(v);
      toast(v === 'mobile' ? '📱 모바일 화면으로 봅니다' : '💻 PC 화면으로 봅니다');
    });
  });

  if (tlToggle && tlSection) {
    tlToggle.addEventListener('click', function () {
      tlSection.classList.toggle('tl-open');
      syncTimelineToggle();
    });
  }
  if (heroMore && heroEl) {
    heroMore.addEventListener('click', function () {
      var open = heroEl.classList.toggle('hero-open');
      heroMore.setAttribute('aria-expanded', String(open));
      heroMore.textContent = open ? '소개 접기' : '소개 더 보기';
    });
  }

  /* 한 손 조작용 하단 바 */
  function scrollToEl(el) {
    if (el && el.scrollIntoView) { try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { el.scrollIntoView(); } }
  }
  function focusLater(el) {
    if (!el || !el.focus) return;
    setTimeout(function () { try { el.focus(); } catch (e) { /* noop */ } }, 280);
  }
  var mbSearch = $('mb-search'), mbBoard = $('mb-board'), mbTop = $('mb-top');
  if (mbSearch) mbSearch.addEventListener('click', function () { scrollToEl($('archive')); focusLater($('q')); });
  if (mbBoard) mbBoard.addEventListener('click', function () { scrollToEl($('board')); focusLater($('f-title')); });
  if (mbTop) mbTop.addEventListener('click', function () {
    if (typeof window.scrollTo !== 'function') return;
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
  });

  /* 헤더 높이는 폰트 로딩·회전으로도 바뀐다 → 다시 재고, 창 크기가 변하면 모드를 자동 재판정 */
  if (typeof window.addEventListener === 'function') {
    window.addEventListener('resize', function () {
      syncHeaderHeight();
      if (!savedView) applyView(detectView(), { render: false });
    });
  }
  setTimeout(syncHeaderHeight, 300);
  setTimeout(syncHeaderHeight, 1200);

  /* 저장된 선택이 없으면 창 크기 변화에 따라 자동 전환 */
  if (window.matchMedia) {
    var mqView = window.matchMedia('(max-width: 768px)');
    var onMq = function () { if (!savedView) applyView(detectView()); };
    if (mqView.addEventListener) mqView.addEventListener('change', onMq);
    else if (mqView.addListener) mqView.addListener(onMq);
  }

  /* --------------------------------------------------------------- 토스트 */
  var toastEl = $('toast'), toastTimer = 0;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2600);
  }

  /* --------------------------------------------------------------- 카드 */
  function whenHtml(it) {
    if (it.cat === 'source') {
      if (!it.dateLabel) return '';
      return '<span class="when" style="white-space:normal;text-align:right">' + esc(it.dateLabel) + '</span>';
    }
    if (!it.date) return '<span class="when">날짜 미확인</span>';
    var pre = String(it.dateLabel || '').replace(/[\d.\-~\s]+$/, '').trim();
    var html = '<span class="when">' + (pre ? esc(pre) + ' ' : '') + '<em>' + esc(dots(it.date)) + '</em>';
    if (it.extraLabel) html += ' <span class="extra">' + esc(it.extraLabel) + '</span>';
    return html + '</span>';
  }

  function cardHtml(it) {
    var cls = 'card' + (it.cat === 'source' ? ' is-link' : '');
    var h = '<article class="' + cls + '" id="card-' + esc(it.id) + '" data-cat="' + esc(it.cat) + '">';

    h += '<div class="card-top">';
    h += '<span class="badge cat-' + esc(it.cat) + '">' + esc(catLabel(it.cat)) + '</span>';
    if (it.cat === 'source' && it.kind) h += '<span class="l-kind">' + esc(it.kind) + '</span>';
    h += whenHtml(it);
    h += '</div>';

    h += '<h3><span class="id">' + esc(it.id) + '</span>' + esc(it.title) + '</h3>';

    if (it.quote) h += '<div class="q-block">' + esc(it.quote) + '</div>';
    if (it.summary) {
      h += '<p class="sum clamp">' + esc(it.summary) + '</p>';
      h += '<button class="more" type="button" hidden aria-expanded="false">자세히 보기</button>';
    }

    if (it.tags && it.tags.length) {
      h += '<div class="tags">';
      for (var i = 0; i < it.tags.length; i++) h += '<span class="tag">#' + esc(it.tags[i]) + '</span>';
      h += '</div>';
    }

    if (it.evidence === '아카이브 요약') {
      h += '<div class="note" title="' + esc(it.caution || '') + '">※ 아카이브 채널의 타임스탬프 요약 기반 — 자막 육성은 미확인</div>';
    } else if (it.caution) {
      h += '<div class="note" title="' + esc(it.caution) + '">※ ' + esc(it.caution) + '</div>';
    }

    if (it.related && it.related.length) {
      h += '<div class="related">';
      for (var r = 0; r < Math.min(it.related.length, 3); r++) {
        var rel = it.related[r];
        h += '<a href="' + esc(rel.url || '#') + '" target="_blank" rel="noopener noreferrer">' +
          esc(rel.title || rel.url) + '</a>';
      }
      h += '</div>';
    }

    h += '<div class="card-foot">';
    h += '<span class="ch" title="' + esc(it.sourceTitle || it.channel) + '">' + esc(it.channel) + '</span>';
    if (it.evidence) {
      h += '<span class="ev' + (it.evidence === '아카이브 요약' ? ' warn' : '') + '">' + esc(it.evidence) + '</span>';
    }
    var btn = it.ts ? '▶ ' + it.ts + ' 원문' : '▶ 원문 열기';
    if (it.url) {
      h += '<a class="btn-src" href="' + esc(it.deepUrl || it.url) + '" target="_blank" rel="noopener noreferrer" ' +
        'title="' + esc(it.url + (it.ts ? ' · ' + it.ts + '부터' : '')) + '">' + esc(btn) + '</a>';
    }
    h += '</div>';

    return h + '</article>';
  }

  /* --------------------------------------------------------------- 상태 */
  var state = { cat: 'all', q: '', sort: 'desc' };

  function matches(it, q) {
    if (!q) return true;
    var hay = [it.title, it.quote, it.summary, (it.tags || []).join(' '), it.channel, it.sourceTitle, it.kind, it.dateLabel]
      .join(' ').toLowerCase();
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    for (var i = 0; i < terms.length; i++) if (hay.indexOf(terms[i]) === -1) return false;
    return true;
  }

  function currentList() {
    var list = ITEMS.filter(function (it) {
      if (state.cat !== 'all' && it.cat !== state.cat) return false;
      return matches(it, state.q);
    });
    list.sort(function (a, b) {
      var da = a.sortDate && a.sortDate !== '0000-00-00' ? a.sortDate : '';
      var db = b.sortDate && b.sortDate !== '0000-00-00' ? b.sortDate : '';
      if (!da && !db) return a.id < b.id ? -1 : 1;
      if (!da) return 1;   /* 날짜 미확인은 항상 뒤로 */
      if (!db) return -1;
      if (da === db) return a.id < b.id ? -1 : 1;
      return state.sort === 'desc' ? (da < db ? 1 : -1) : (da < db ? -1 : 1);
    });
    return list;
  }

  /* --------------------------------------------------------------- 탭 */
  function renderTabs() {
    var box = $('tabs');
    if (!box) return;
    var h = '<button class="tab" type="button" role="tab" data-cat="all" aria-selected="' +
      (state.cat === 'all') + '">전체 <b>' + ITEMS.length + '</b></button>';
    CATS.forEach(function (c) {
      var n = ITEMS.filter(function (i) { return i.cat === c.key; }).length;
      h += '<button class="tab" type="button" role="tab" data-cat="' + esc(c.key) + '" aria-selected="' +
        (state.cat === c.key) + '">' + esc(c.label) + ' <b>' + n + '</b></button>';
    });
    box.innerHTML = h;
    Array.prototype.forEach.call(box.querySelectorAll('.tab'), function (btn) {
      btn.addEventListener('click', function () {
        state.cat = btn.dataset.cat;
        renderTabs();
        render();
      });
    });
  }

  /* --------------------------------------------------------------- 목록 */
  function render() {
    var grid = $('grid'), line = $('result-line'), empty = $('empty');
    var list = currentList();
    grid.innerHTML = list.map(cardHtml).join('');
    grid.classList.toggle('hidden', list.length === 0);
    if (empty) empty.classList.toggle('hidden', list.length !== 0);

    var label = state.cat === 'all' ? '전체' : catLabel(state.cat).replace(/^[^\w가-힣]+\s*/, '');
    var h = '<b>' + list.length + '</b>건';
    h += ' <span>· ' + esc(label) + ' ' + (state.cat === 'all' ? ITEMS.length : ITEMS.filter(function (i) { return i.cat === state.cat; }).length) + '건 중</span>';
    if (state.q) h += ' <span class="q">“' + esc(state.q) + '”</span>';
    line.innerHTML = h;

    /* 요약이 4줄을 넘는 카드에만 ‘자세히 보기’ 노출 */
    Array.prototype.forEach.call(grid.querySelectorAll('.card'), function (card) {
      var sum = card.querySelector('.sum');
      var btn = card.querySelector('.more');
      if (!sum || !btn) return;
      if (sum.scrollHeight - sum.clientHeight > 2) {
        btn.hidden = false;
        btn.addEventListener('click', function () {
          var open = sum.classList.toggle('clamp') === false;
          btn.textContent = open ? '접기' : '자세히 보기';
          btn.setAttribute('aria-expanded', String(open));
          if (!open) {
            card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        });
      }
    });
  }

  /* --------------------------------------------------------------- 시간축 */
  var TRACKS = [
    { name: '🧬 생애·커리어', nodes: [
      ['B01', '1991 출생 — 서울 노원'], ['B02', '2010 ‘TiMe₩iNe’ 데뷔'],
      ['B03', '2014 MVLD 믹스테입'], ['B04', '2015 ‘노원 (No One)’'],
      ['Q01', '2016 정규 1집 2MH41K'], ['B05', '2017 인디고뮤직'],
      ['Q06', '2018 4 the Youth'], ['B06', '2020 쇼미9 프로듀서'],
      ['B07', '2022 그루브린 이적'], ['B08', '2022 쇼미11 프로듀서'],
      ['B09', '2025 독립 — ALL CAPS'], ['Q15', '2025 LIT']
    ] },
    { name: '🎵 음악·사상', nodes: [
      ['Q01', '2MH41K “너무 많은 집”'], ['Q04', '씬 비판 — Doppelganger'],
      ['Q06', '4 the Youth — 힙합의 축제'], ['Q07', 'Do Not Go Gentle — 딜런 토머스'],
      ['Q18', '턱 부상 → 앨범 방향 수정'], ['Q09', 'LIT — 길을 잃은 것을 앨범으로'],
      ['Q11', '좋은 음악 = 새로움 + FEELING'], ['Q14', '“돈보다 하고 싶은 것”']
    ] },
    { name: '🔮 사주', nodes: [
      ['S03', '목양체질·흑염소탕'], ['S01', '“내 일주는 정화”'], ['S02', '명리학 이야기']
    ] },
    { name: '🍶 금주', nodes: [
      ['S22', '주량 — 독주 1병'], ['S04', '“저 술 끊었어요”']
    ] },
    { name: '🎙️ 스튜디오', nodes: [
      ['G01', '개인 스튜디오 신설'], ['G02', '보라색 조명'], ['G03', '새 스튜디오·허브'],
      ['G06', '출근 루틴 FEELING'], ['G05', '방음공사 30일·30평']
    ] },
    { name: '👕 타투', nodes: [
      ['F04', 'GQ 타투 투어'], ['Q08', '딜런 토머스 시'], ['F05', '80% 요르단 프랑켄']
    ] }
  ];

  function renderTimeline() {
    var box = $('tl-list');
    if (!box) return;
    box.innerHTML = TRACKS.map(function (tr) {
      var nodes = tr.nodes.map(function (p) { return { it: byId(p[0]), label: p[1] }; })
        .filter(function (n) { return n.it; })
        .sort(function (a, b) { return a.it.sortDate < b.it.sortDate ? -1 : 1; });
      if (nodes.length < 2) return '';
      var h = '<div class="tl"><span class="tl-name">' + esc(tr.name) + '</span><div class="tl-rail">';
      nodes.forEach(function (n) {
        h += '<button class="tl-node" type="button" data-jump="' + esc(n.it.id) + '" title="' + esc(n.it.title) + '">' +
          '<span class="y">' + esc(String(n.it.sortDate).slice(0, 4)) + '</span>' +
          '<span class="t">' + esc(n.label) + '</span></button>';
      });
      return h + '</div></div>';
    }).join('');

    Array.prototype.forEach.call(box.querySelectorAll('.tl-node'), function (btn) {
      btn.addEventListener('click', function () { jumpTo(btn.dataset.jump); });
    });
  }

  function jumpTo(id) {
    state.cat = 'all';
    state.q = '';
    var qi = $('q'); if (qi) { qi.value = ''; }
    var qc = $('q-clear'); if (qc) qc.hidden = true;
    renderTabs();
    render();
    var card = document.getElementById('card-' + id);
    if (!card) return;
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card.classList.remove('flash');
    /* 애니메이션 재시작 */
    void card.offsetWidth;
    card.classList.add('flash');
  }

  /* --------------------------------------------------------------- 컨트롤 */
  var qEl = $('q'), qClear = $('q-clear');
  if (qEl) {
    qEl.addEventListener('input', function () {
      state.q = qEl.value.trim();
      if (qClear) qClear.hidden = state.q.length === 0;
      render();
    });
  }
  if (qClear) {
    qClear.addEventListener('click', function () {
      qEl.value = ''; state.q = ''; qClear.hidden = true; qEl.focus(); render();
    });
  }
  var sd = $('sort-desc'), sa = $('sort-asc');
  if (sd && sa) {
    sd.addEventListener('click', function () { state.sort = 'desc'; sd.setAttribute('aria-pressed', 'true'); sa.setAttribute('aria-pressed', 'false'); render(); });
    sa.addEventListener('click', function () { state.sort = 'asc'; sa.setAttribute('aria-pressed', 'true'); sd.setAttribute('aria-pressed', 'false'); render(); });
  }

  /* --------------------------------------------------------------- 미확인 항목 */
  function renderUnverified() {
    var box = $('uv-body');
    if (!box) return;
    box.innerHTML = (A.unverified || []).map(function (u) {
      return '<div class="uv"><b>' + esc(u.topic) + '</b>' +
        '<span class="st">' + esc(u.status) + '</span><p>' + esc(u.note) + '</p></div>';
    }).join('');
  }

  /* --------------------------------------------------------------- 게시판 */
  var SB_URL = 'https://dcrrtxtwanwfhltxertv.supabase.co';
  var SB_KEY = 'sb_publishable_n-5KfL3kw81zzWgte3ipOQ_sY-diy_A';
  var TABLE = 'archive_submissions';
  var COLS = 'id,nickname,category,source_title,source_url,source_timestamp,content,likes,status,created_at';

  function sbHeaders(extra) {
    var h = { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }

  function fmtDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10).replace(/-/g, '.');
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate());
  }

  function subHtml(s) {
    var h = '<article class="sub">';
    h += '<div class="sub-top"><span class="sub-nick">' + esc(s.nickname || '익명') + '</span>';
    if (s.category) h += '<span class="sub-cat">' + esc(s.category) + '</span>';
    h += '<span class="sub-date">' + esc(fmtDate(s.created_at)) + '</span></div>';
    h += '<p class="sub-body">' + esc(s.content) + '</p>';
    h += '<div class="sub-foot">';
    if (s.source_title || s.source_url) {
      var label = esc(s.source_title || '출처 열기');
      if (s.source_url) {
        h += '<a class="sub-src" href="' + esc(s.source_url) + '" target="_blank" rel="noopener noreferrer">🔗 ' + label;
        if (s.source_timestamp) h += ' <span class="ts">' + esc(s.source_timestamp) + '</span>';
        h += '</a>';
      } else {
        h += '<span class="sub-src">🔗 ' + label + (s.source_timestamp ? ' <span class="ts">' + esc(s.source_timestamp) + '</span>' : '') + '</span>';
      }
    }
    if (s.likes) h += '<span class="sub-likes">♥ ' + esc(s.likes) + '</span>';
    return h + '</div></article>';
  }

  function loadSubs() {
    var box = $('subs'), cnt = $('sub-count');
    if (!box) return;
    if (typeof fetch !== 'function') {
      box.innerHTML = '<div class="sub-empty">이 브라우저에서는 제보 목록을 불러올 수 없습니다.</div>';
      return;
    }
    var url = SB_URL + '/rest/v1/' + TABLE + '?select=' + encodeURIComponent(COLS) +
      '&order=created_at.desc&limit=60';
    fetch(url, { headers: sbHeaders(), cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw new Error('HTTP ' + r.status + ' ' + t.slice(0, 200)); });
        return r.json();
      })
      .then(function (rows) {
        if (!Array.isArray(rows) || rows.length === 0) {
          box.innerHTML = '<div class="sub-empty">아직 제보가 없습니다. 첫 제보를 남겨 주세요.</div>';
          if (cnt) cnt.textContent = '0건';
          return;
        }
        box.innerHTML = rows.map(subHtml).join('');
        if (cnt) cnt.textContent = rows.length + '건';
      })
      .catch(function (e) {
        box.innerHTML = '<div class="sub-empty">제보 목록을 불러오지 못했습니다.<br><small style="font-size:11px;opacity:.8">' +
          esc(e.message || String(e)) + '</small><br><button class="btn-mini" type="button" id="sub-retry" style="margin-top:8px">다시 시도</button></div>';
        if (cnt) cnt.textContent = '—';
        var rt = $('sub-retry');
        if (rt) rt.addEventListener('click', loadSubs);
      });
  }

  var form = $('sub-form');
  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!window.fetch) { setMsg('이 브라우저에서는 제보를 보낼 수 없습니다.', 'err'); return; }

      var nick = ($('f-nick').value || '').trim() || '익명';
      var cat = $('f-cat').value;
      var title = ($('f-title').value || '').trim();
      var url = ($('f-url').value || '').trim();
      var ts = ($('f-ts').value || '').trim();
      var content = ($('f-content').value || '').trim();

      if (title.length < 2) { setMsg('출처 제목을 적어 주세요.', 'err'); $('f-title').focus(); return; }
      if (content.length < 5) { setMsg('제보 내용을 5자 이상 적어 주세요.', 'err'); $('f-content').focus(); return; }
      if (url && !/^https?:\/\/[^\s.]+\.[^\s]+$/.test(url)) { setMsg('출처 링크는 https:// 로 시작하는 주소여야 합니다.', 'err'); $('f-url').focus(); return; }
      if (ts && !/^\d{1,2}(:\d{2}){1,2}$/.test(ts)) { setMsg('타임스탬프는 34:25 같은 형식으로 적어 주세요.', 'err'); $('f-ts').focus(); return; }
      if (nick.length > 20) { setMsg('닉네임은 20자까지 가능합니다.', 'err'); return; }
      if (content.length > 1000) { setMsg('제보 내용은 1,000자까지 가능합니다.', 'err'); return; }

      var payload = {
        nickname: nick,
        category: cat,
        source_title: title,
        source_url: url || null,
        source_timestamp: ts || null,
        content: content
      };

      var btn = $('f-submit');
      btn.disabled = true;
      setMsg('등록 중…', '');

      post(payload, false)
        .catch(function (e) {
          /* status/likes/created_at에 기본값이 없어 거부된 경우 한 번만 보정해 재시도 */
          var m = (e && e.message) || '';
          if (/null value in column .*(status|likes|created_at)/i.test(m)) {
            payload.status = 'pending';
            payload.likes = 0;
            payload.created_at = new Date().toISOString();
            return post(payload, true);
          }
          throw e;
        })
        .then(function () {
          setMsg('제보를 남겼습니다. 확인 후 반영할게요 🙏', 'ok');
          toast('제보를 남겼어요. 고마워요!');
          $('f-content').value = '';
          $('f-ts').value = '';
          $('f-url').value = '';
          $('f-title').value = '';
          loadSubs();
        })
        .catch(function (e) {
          setMsg('등록하지 못했습니다 — ' + ((e && e.message) || '알 수 없는 오류'), 'err');
        })
        .then(function () { btn.disabled = false; });
    });
  }

  function post(payload, minimal) {
    var url = SB_URL + '/rest/v1/' + TABLE + (minimal ? '' : '?select=id');
    return fetch(url, {
      method: 'POST',
      headers: sbHeaders({ 'Prefer': 'return=minimal' }),
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (!r.ok) {
        return r.text().then(function (t) {
          var msg = t;
          try { var j = JSON.parse(t); msg = j.message || t; } catch (e) { /* noop */ }
          throw new Error(msg.slice(0, 300));
        });
      }
      return true;
    });
  }

  function setMsg(text, kind) {
    var m = $('f-msg');
    if (!m) return;
    m.textContent = text;
    m.className = 'f-msg' + (kind ? ' ' + kind : '');
  }

  var reloadBtn = $('sub-reload');
  if (reloadBtn) reloadBtn.addEventListener('click', loadSubs);

  /* --------------------------------------------------------------- 시작 */
  var tsCount = ITEMS.filter(function (i) { return i.ts && i.deepUrl && i.deepUrl !== i.url; }).length;
  var tsStat = $('stat-ts');
  if (tsStat) tsStat.textContent = tsCount;

  applyView(savedView || detectView(), { render: false });
  renderTabs();
  renderTimeline();
  render();
  renderUnverified();
  loadSubs();
})();
