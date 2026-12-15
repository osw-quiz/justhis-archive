/* ──────────────────────────────────────────────────────────────
   02 / DISCOGRAPHY — 링 · 스파인 셀프 · 유년 프로젝션 · 전체 보기
   · 음반을 한 번 누르면 포커스(중앙 정렬 + 사진 색 조명), 한 번 더 누르면 트랙 패널
   · 조명 색은 각 커버에서 뽑은 l/r/d (styles 의 data 파일 참고)
   ────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var D = window.DISCO;
  var stage = document.getElementById('dg-stage');
  if (!D || !D.releases || !stage) return;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var REL = D.releases;
  var N = REL.length;
  var REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var SHORT = {
    mvld: 'MVLD', nowon: '노원', twomh: '2MH41K', inst: '2MH41K INST', truerich: 'TRU RICH',
    youth: '4 THE YOUTH', justice: 'THISISJUSTHIS', retired: 'RE: TIRED.', thataint: "THAT AIN'T REAL",
    dng1: 'DNGIITGN', dng2: 'DNGIITGN II', vivid: 'VIVID', lit: 'LIT'
  };
  var TYPE = { album: '정규', ep: 'EP', mixtape: '믹스테입', single: '싱글', remix: '리믹스' };
  var FORM = { lp: 'LP', cd: 'CD', digital: 'DIGITAL' };

  var state = {
    mode: 'ring',
    focus: N - 1,
    open: false,
    drag: null,
    px: 0,
    visible: false
  };
  try {
    var saved = localStorage.getItem('ja_dg_mode');
    if (saved && ['ring', 'shelf', 'proj', 'grid'].indexOf(saved) >= 0) state.mode = saved;
  } catch (e) {}

  var dgw = 216;
  var tilt = 12;

  /* ── 공통 마크업 ─────────────────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function formLabel(r) {
    if (r.form === 'lp') {
      var s = r.lp && r.lp.sleeve;
      var extra = s === 'trifold' ? '트라이폴드' : (s === 'gatefold' ? '게이트폴드' : '싱글 포켓');
      return r.lp.discs + 'LP · 12″ ' + extra + (r.lp.seven ? ' + 7″' : '');
    }
    if (r.form === 'cd') return 'CD · 주얼케이스';
    return 'DIGITAL · 실물 판본 없음';
  }

  function objHTML(r) {
    var pal = r.pal || {};
    var style = '--l:' + (pal.l || '#FF6B13') + ';--r:' + (pal.r || '#0158B9') + ';--d:' + (pal.d || '#FF6B13') + ';';
    if (r.form === 'lp' && r.lp) {
      style += '--th:' + r.lp.thick + 'px;';
      style += '--spine:' + (r.lp.color || '#161616') + ';';
      style += '--disc:' + (r.lp.color || '#111') + ';';
      var lum = luminance(r.lp.color || '#161616');
      style += '--spineTx:' + (lum > 0.55 ? 'rgba(10,10,10,.86)' : 'rgba(255,255,255,.86)') + ';';
    } else if (r.form === 'cd') {
      style += '--th:11px;--spine:#d9dde0;--spineTx:#111;';
    } else {
      style += '--th:3px;--spine:#1c1c1c;--spineTx:rgba(255,255,255,.8);';
    }
    var spine = '<span class="dg-spine"><span class="dg-spine-tx">' + esc(r.artist) +
      ' <em>' + esc(SHORT[r.id] || r.title) + '</em></span></span>';
    var disc = r.form === 'lp' ? '<span class="dg-disc" aria-hidden="true"></span>' : '';
    return '<span class="dg-obj" data-form="' + r.form + '" style="' + style + '">' + disc +
      '<span class="dg-face"><img src="' + r.cover + '" alt="' + esc(r.title + ' — ' + r.artist) +
      '" loading="lazy" decoding="async" width="900" height="900"></span>' + spine + '</span>';
  }

  function luminance(hex) {
    var h = String(hex).replace('#', '');
    if (h.length !== 6) return 0;
    var r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  /* ── DOM 구성 ────────────────────────────────────────── */
  var views = {};
  var ringIn, ringItems = [], shelfIn, shelfItems = [], gridCells = [], chips = [], washes = [];
  var light = document.getElementById('dg-light');
  var detail = document.getElementById('dg-detail');
  var tracksBox = document.getElementById('dg-tracks');

  function build() {
    stage.innerHTML =
      '<div class="dg-light" id="dg-light" aria-hidden="true"></div>' +

      '<div class="dg-view dg-ring" id="dg-ring"><div class="dg-ring-in" id="dg-ring-in">' +
      '<div class="dg-ring-orbit"></div>' +
      REL.map(function (r, i) {
        return '<div class="dg-ritem dg-item" data-i="' + i + '" role="button" tabindex="0" aria-label="' +
          esc(r.title + ', ' + r.year + (r.form === 'lp' ? ', LP' : '')) + '">' + objHTML(r) + '</div>';
      }).join('') +
      '</div></div>' +

      '<div class="dg-view dg-shelf" id="dg-shelf"><div class="dg-shelf-in" id="dg-shelf-in">' +
      '<div class="dg-shelf-shadow"></div><div class="dg-shelf-floor"></div>' +
      REL.map(function (r, i) {
        return '<div class="dg-sitem dg-item" data-i="' + i + '" role="button" tabindex="0" aria-label="' +
          esc(r.title + ', ' + r.year) + '">' + objHTML(r) + '</div>';
      }).join('') +
      '</div></div>' +

      '<div class="dg-view dg-proj" id="dg-proj">' +
      '<div class="dg-proj-wash" id="dg-wash-a"></div>' +
      '<div class="dg-proj-wash" id="dg-wash-b"></div>' +
      '<div class="dg-proj-tint"></div>' +
      '<div class="dg-proj-scan"></div>' +
      '<div class="dg-proj-grain"></div>' +
      '<div class="dg-chips" id="dg-chips">' +
      REL.map(function (r, i) {
        var s = '--cw:' + (i % 3 === 0 ? 66 : (i % 3 === 1 ? 52 : 42)) + 'px;';
        return '<button class="dg-chip" type="button" data-i="' + i + '" data-depth="' + (i % 3 === 0 ? 1 : (i % 3 === 1 ? 2 : 3)) +
          '" style="' + s + '" aria-label="' + esc(r.title) + '"><span class="dg-chip-in"><img src="' +
          r.cover + '" alt="" loading="lazy" decoding="async"></span></button>';
      }).join('') +
      '</div>' +
      '<div class="dg-proj-type">' +
      '<p class="dg-proj-top">JUSTHIS · DISCOGRAPHY · PROJECTION</p>' +
      '<p class="dg-proj-title" id="dg-proj-title"></p>' +
      '<p class="dg-proj-cue" id="dg-proj-cue">한 번 더 누르면 트랙</p>' +
      '<div class="dg-proj-meta"><span id="dg-proj-l"></span><span id="dg-proj-r"></span></div>' +
      '<p class="dg-proj-foot">LIT LIVE PERFORMANCE — 유년(Childhood) 배경에서</p>' +
      '</div>' +
      '<figure class="dg-proj-print" id="dg-proj-print">' +
      '<img src="" alt="" id="dg-proj-print-img">' +
      '<figcaption id="dg-proj-print-cap"></figcaption>' +
      '</figure>' +
      '<div class="dg-proj-gate"></div>' +
      '<div class="dg-proj-flash" id="dg-flash"></div>' +
      '</div>' +

      '<div class="dg-view dg-grid" id="dg-grid">' +
      REL.map(function (r, i) {
        var pal = r.pal || {};
        return '<div class="dg-gcell dg-item" data-i="' + i + '" role="button" tabindex="0" style="--l:' +
          (pal.l || '#FF6B13') + ';--r:' + (pal.r || '#0158B9') + ';--d:' + (pal.d || '#FF6B13') + '" aria-label="' +
          esc(r.title + ', ' + r.year) + '"><span class="dg-gcell-art"><img src="' + r.cover +
          '" alt="' + esc(r.title + ' — ' + r.artist) + '" loading="lazy" decoding="async" style="transition-delay:' + (i * 26) + 'ms"><span class="dg-gform">' +
          esc(FORM[r.form]) + '</span></span><span class="dg-gcell-meta"><span>' + r.year + '</span><span>' +
          esc(TYPE[r.kind] || r.kind) + '</span></span><span class="dg-gcell-t">' + esc(r.title) + '</span></div>';
      }).join('') +
      '</div>';

    var hintEl = document.createElement('div');
    hintEl.className = 'dg-hintline';
    hintEl.innerHTML = '<span id="dg-hint"><b>DRAG</b> 또는 <b>휠</b>로 돌리기</span><span>한 번 누르면 선택 · 한 번 더 누르면 트랙</span>';
    stage.parentNode.insertBefore(hintEl, stage);
    views.ring = $('#dg-ring');
    views.shelf = $('#dg-shelf');
    views.proj = $('#dg-proj');
    views.grid = $('#dg-grid');
    ringIn = $('#dg-ring-in');
    shelfIn = $('#dg-shelf-in');
    ringItems = $$('.dg-ritem', views.ring);
    shelfItems = $$('.dg-sitem', views.shelf);
    gridCells = $$('.dg-gcell', views.grid);
    chips = $$('.dg-chip', views.proj);
    washes = [$('#dg-wash-a'), $('#dg-wash-b')];
    light = document.getElementById('dg-light');
    measure();
    layoutRing();
    layoutShelf();
    initChips();
  }

  function measure() {
    var cs = getComputedStyle(stage);
    dgw = parseFloat(cs.getPropertyValue('--dgw')) || 216;
    tilt = parseFloat(cs.getPropertyValue('--tilt')) || 12;
  }

  /* ── RING ────────────────────────────────────────────── */
  var ring = { rot: 0, vel: 0, R: 460, step: 360 / N, lastRot: null, lastFocus: -1 };
  var ringGapRatio = 1.09;

  function layoutRing() {
    ring.step = 360 / N;
    var wMax = (stage.clientWidth || 1096) * 0.44;
    ring.R = Math.max(150, Math.min((dgw * ringGapRatio * N) / (2 * Math.PI), wMax));
    stage.style.setProperty('--R', ring.R.toFixed(1));
    if (ringIn) ringIn.style.setProperty('--lift', (-ring.R * Math.sin(tilt * Math.PI / 180)).toFixed(1) + 'px');
    ringItems.forEach(function (el, i) {
      el.style.setProperty('--ai', (i * ring.step).toFixed(3));
      el.style.setProperty('--br', '1');
    });
    ring.rot = -state.focus * ring.step;
    ringItems.forEach(function (el, i) {
      el.style.setProperty('--ai', (i * ring.step).toFixed(3));
    });
    applyRing(true);
  }

  function applyRing(force) {
    if (!ringIn) return;
    if (!force && ring.lastRot !== null && Math.abs(ring.rot - ring.lastRot) < 0.01) return;
    ring.lastRot = ring.rot;
    ringIn.style.setProperty('--rot', ring.rot.toFixed(3));
    var near = Math.round(-ring.rot / ring.step);
    near = Math.max(0, Math.min(N - 1, near));
    ringItems.forEach(function (el, i) {
      var a = ((i * ring.step + ring.rot) % 360 + 360) % 360;
      var d = Math.abs(a > 180 ? 360 - a : a);
      var br = 1 - Math.min(d, 115) / 115 * 0.45;
      el.style.setProperty('--br', br.toFixed(3));
      el.classList.toggle('is-focus', i === near);
    });
    if (near !== ring.lastFocus) {
      ring.lastFocus = near;
      setFocus(near, false);
    }
  }

  /* ── SHELF ───────────────────────────────────────────── */
  var shelf = { sx: 0, vel: 0, gap: 140, lastSx: null, angs: [], brs: [] };

  function layoutShelf() {
    shelf.gap = dgw * 0.66;
    shelf.angs = new Array(N);
    shelf.brs = new Array(N);
    shelf.sx = -((state.focus - (N - 1) / 2) * shelf.gap);
    for (var i = 0; i < N; i++) { shelf.angs[i] = 37; shelf.brs[i] = 1; }
    applyShelf(true);
  }

  function applyShelf(force) {
    if (!shelfIn) return;
    var moved = force || shelf.lastSx === null || Math.abs(shelf.sx - shelf.lastSx) > 0.05;
    if (moved) {
      shelf.lastSx = shelf.sx;
      shelfIn.style.setProperty('--sx', shelf.sx.toFixed(1) + 'px');
    }
    var focusIdx = Math.max(0, Math.min(N - 1, Math.round(-shelf.sx / shelf.gap + (N - 1) / 2)));
    for (var i = 0; i < N; i++) {
      var el = shelfItems[i];
      var xi = (i - (N - 1) / 2) * shelf.gap;
      var dist = Math.abs(i - focusIdx);
      var angT = i === focusIdx ? 14 : 37;
      var brT = 1 - Math.min(dist, 6) / 6 * 0.30;
      if (force) { shelf.angs[i] = angT; shelf.brs[i] = brT; }
      else {
        shelf.angs[i] += (angT - shelf.angs[i]) * 0.16;
        shelf.brs[i] += (brT - shelf.brs[i]) * 0.16;
      }
      el.style.setProperty('--xi', xi.toFixed(1) + 'px');
      el.style.setProperty('--ang', shelf.angs[i].toFixed(2) + 'deg');
      el.style.setProperty('--br', shelf.brs[i].toFixed(3));
      el.classList.toggle('is-focus', i === focusIdx);
    }
    if (focusIdx !== shelf.lastFocus) {
      shelf.lastFocus = focusIdx;
      setFocus(focusIdx, false);
    }
  }

  /* ── 유년 프로젝션 ───────────────────────────────────── */
  var proj = { chips: [], washed: 0, pointer: { x: 0, y: 0 }, t: 0, last: 0 };

  function initChips() {
    var W = stage.clientWidth, H = stage.clientHeight;
    proj.chips = chips.map(function (el, i) {
      var seed = (i * 137.5) % 100 / 100;
      var cw = parseFloat(el.style.getPropertyValue('--cw')) || 52;
      el.style.setProperty('--cr', (((i * 37) % 15) - 7) + 'deg');
      return {
        el: el, x: (seed * 0.82 + 0.08) * W, y: ((i * 47) % 100) / 100 * (H - 90) + 40,
        vx: (REDUCE ? 0 : (seed - 0.5) * 9), vy: (REDUCE ? 0 : ((i % 5) - 2) * 3.2),
        cw: cw, depth: parseFloat(el.dataset.depth) || 1
      };
    });
  }

  function stepChips(dt) {
    var W = stage.clientWidth, H = stage.clientHeight;
    for (var i = 0; i < proj.chips.length; i++) {
      var c = proj.chips[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      var pad = c.cw + 30;
      if (c.x < -pad) c.x = W + pad;
      if (c.x > W + pad) c.x = -pad;
      if (c.y < -pad) c.y = H + pad;
      if (c.y > H + pad) c.y = -pad;
      var par = (c.depth === 1 ? 10 : c.depth === 2 ? 6 : 3);
      var ox = proj.pointer.x * par, oy = proj.pointer.y * par;
      c.el.style.setProperty('--cx', (c.x + ox).toFixed(1) + 'px');
      c.el.style.setProperty('--cy', (c.y + oy).toFixed(1) + 'px');
      c.el.style.setProperty('--cs', (c.depth === 1 ? 1 : c.depth === 2 ? 0.86 : 0.74).toFixed(2));
      c.el.classList.toggle('is-focus', i === state.focus);
      c.el.style.opacity = i === state.focus ? '0' : (c.depth === 3 ? '.55' : c.depth === 2 ? '.78' : '.95');
    }
  }

  function mixHex(a, b, t) {
    var pa = hex2rgb(a), pb = hex2rgb(b);
    if (!pa || !pb) return b;
    var o = '#';
    for (var i = 0; i < 3; i++) o += ('0' + Math.round(pa[i] * (1 - t) + pb[i] * t).toString(16)).slice(-2);
    return o;
  }
  function hex2rgb(h) {
    h = String(h || '').replace('#', '');
    if (h.length !== 6) return null;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  function renderProj(instant) {
    var r = REL[state.focus];
    var pal = r.pal || {};
    views.proj.style.background = '#cbd8cf';
    views.proj.style.setProperty('--tint', mixHex(pal.d, '#dfe8e1', 0.90));
    var next = washes[proj.washed ^ 1];
    next.style.backgroundImage = 'url("' + r.cover + '")';
    next.classList.add('is-on');
    washes[proj.washed].classList.remove('is-on');
    proj.washed ^= 1;
    var title = $('#dg-proj-title');
    title.textContent = SHORT[r.id] || r.title;
    title.style.fontSize = (SHORT[r.id] || r.title).length > 12 ? 'clamp(26px, 4.4vw, 58px)' : '';
    var pi = $('#dg-proj-print-img');
    pi.src = r.cover;
    pi.alt = r.title + ' — ' + r.artist;
    $('#dg-proj-print-cap').textContent = r.date.replace(/-/g, '.') + ' · ' + (TYPE[r.kind] || r.kind);
    $('#dg-proj-l').textContent = r.artist;
    $('#dg-proj-r').innerHTML = '<b>' + (state.focus + 1) + '</b> / ' + N + ' · ' + r.year;
    if (!instant && !REDUCE) {
      var fl = $('#dg-flash');
      fl.style.transition = 'none';
      fl.style.opacity = '.5';
      requestAnimationFrame(function () {
        fl.style.transition = 'opacity .55s ease';
        fl.style.opacity = '0';
      });
    }
    var cue = $('#dg-proj-cue');
    cue.textContent = '한 번 더 누르면 트랙';
  }

  /* ── 포커스 · 상세 ───────────────────────────────────── */
  function setFocus(i, animate) {
    i = Math.max(0, Math.min(N - 1, i));
    var changed = i !== state.focus;
    state.focus = i;
    if (changed) {
      ring.lastFocus = Math.round(-ring.rot / ring.step);
      shelf.lastFocus = Math.round(-shelf.sx / shelf.gap + (N - 1) / 2);
    }
    updateLight();
    renderDetail();
    if (state.mode === 'proj') renderProj(!animate);
    if (state.mode === 'grid') syncGrid();
    gridCells.forEach(function (c, k) { c.classList.toggle('is-focus', k === i); });
    var cnt = document.getElementById('dg-i');
    if (cnt) cnt.textContent = String(i + 1).padStart(2, '0');
    if (state.open) {
      renderTracks();
      requestAnimationFrame(function () {
        if (state.open && tracksBox) tracksBox.style.maxHeight = tracksBox.scrollHeight + 'px';
      });
    }
  }

  function updateLight() {
    var r = REL[state.focus];
    var pal = r.pal || {};
    var root = state.mode === 'grid' ? gridCells[state.focus] : stage;
    if (light.parentNode !== root) {
      if (state.mode === 'grid') root.insertBefore(light, root.firstChild);
      else stage.insertBefore(light, stage.firstChild);
    }
    light.style.setProperty('--l', pal.l || '#FF6B13');
    light.style.setProperty('--r', pal.r || '#0158B9');
    light.style.setProperty('--d', pal.d || '#FF6B13');
    var ph = $('.dg-light-photo', light);
    if (ph) ph.style.backgroundImage = 'url("' + r.cover + '")';
    light.classList.toggle('is-on', state.mode !== 'proj');
  }

  function runtime(r) {
    var s = 0;
    r.tracks.forEach(function (t) {
      var p = String(t.dur || '0:0').split(':');
      s += (+p[0] || 0) * 60 + (+p[1] || 0);
    });
    return Math.floor(s / 60) + '분 ' + String(s % 60).padStart(2, '0') + '초';
  }

  function renderDetail() {
    if (!detail) return;
    var r = REL[state.focus];
    var num = String(state.focus + 1).padStart(2, '0');
    var lk = r.tracks.filter(function (t) { return t.yt; }).length;
    detail.innerHTML =
      '<div class="dg-d-l">' +
        '<p class="dg-d-ix"><b>' + num + '</b>RELEASE / ' + N + ' · ' + (FORM[r.form]) + ' · ' + esc(TYPE[r.kind] || r.kind) + '</p>' +
        '<h3 class="dg-d-tt">' + esc(r.title) + '</h3>' +
        '<p class="dg-d-ko">' + esc(r.artist) + ' — ' + esc(r.ko || '') + '</p>' +
      '</div>' +
      '<div class="dg-d-r">' +
        '<p class="dg-d-note">' + esc(r.note) + '</p>' +
        '<dl class="dg-d-spec">' +
          '<dt>발매</dt><dd>' + r.date.replace(/-/g, '.') + ' · ' + esc(r.label) + '</dd>' +
          '<dt>형태</dt><dd>' + esc(formLabel(r)) + '</dd>' +
          '<dt>수록</dt><dd>' + r.tracks.length + '곡 · ' + runtime(r) + (lk ? ' · 유튜브 ' + lk + '곡 연결' : '') + '</dd>' +
          '<dt>발매 판본</dt><dd>' + r.editions.map(esc).join('<br>') + '</dd>' +
        '</dl>' +
        '<div class="dg-d-acts">' +
          '<button class="dg-cta" type="button" id="dg-open">트랙 ' + r.tracks.length + '곡 보기 <span aria-hidden="true">→</span></button>' +
          '<button class="dg-ghost" type="button" id="dg-prev2">← 이전</button>' +
          '<button class="dg-ghost" type="button" id="dg-next2">다음 →</button>' +
        '</div>' +
      '</div>';
    var o = $('#dg-open', detail);
    if (o) o.addEventListener('click', function () { toggleTracks(!state.open); });
    $('#dg-prev2').addEventListener('click', function () { go(state.focus - 1); });
    $('#dg-next2').addEventListener('click', function () { go(state.focus + 1); });
  }

  function renderTracks() {
    if (!tracksBox) return;
    var r = REL[state.focus];
    var lk = r.tracks.filter(function (t) { return t.yt; }).length;
    var rows = r.tracks.map(function (t, i) {
      var n = String(i + 1).padStart(2, '0');
      var inner = '<span class="dg-tr-n">' + n + '</span>' +
        '<span class="dg-tr-t">' + esc(t.title) + '</span>' +
        '<span class="dg-tr-d">' + esc(t.dur || '') + '</span>';
      if (t.yt) {
        return '<a class="dg-tr" href="' + esc(t.yt) + '" target="_blank" rel="noopener" title="' +
          esc((t.ytTitle || t.title) + (t.ytCh ? ' — ' + t.ytCh : '')) + '">' + inner +
          '<span class="dg-tr-a" aria-hidden="true">↗</span></a>';
      }
      return '<div class="dg-tr">' + inner + '<span class="dg-tr-a is-off" aria-hidden="true">·</span></div>';
    }).join('');
    tracksBox.innerHTML =
      '<div class="dg-tr-head">' +
        '<p class="dg-tr-h"><em>TRACKLIST</em>' + esc(r.title) + '</p>' +
        '<p class="dg-tr-sub">' + r.tracks.length + '곡 · 유튜브 ' + lk + '곡 연결</p>' +
      '</div>' +
      '<div class="dg-tr-list">' + rows + '</div>';
  }

  function toggleTracks(open) {
    state.open = !!open;
    if (!tracksBox) return;
    if (state.open) {
      renderTracks();
      tracksBox.hidden = false;
      tracksBox.classList.add('is-open');
      requestAnimationFrame(function () {
        tracksBox.style.maxHeight = tracksBox.scrollHeight + 'px';
      });
      var o = $('#dg-open', detail);
      if (o) o.textContent = '트랙 접기 ↑';
    } else {
      tracksBox.style.maxHeight = '0px';
      tracksBox.classList.remove('is-open');
      var b = $('#dg-open', detail);
      if (b) b.innerHTML = '트랙 ' + REL[state.focus].tracks.length + '곡 보기 <span aria-hidden="true">→</span>';
      setTimeout(function () { if (!state.open) tracksBox.hidden = true; }, 640);
    }
    syncModeBar();
  }

  /* ── 모드 ────────────────────────────────────────────── */
  function setMode(m, instant) {
    if (m === state.mode && !instant) return;
    state.mode = m;
    stage.dataset.mode = m;
    try { localStorage.setItem('ja_dg_mode', m); } catch (e) {}
    $$('.dg-mode', document).forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.dgMode === m));
    });
    [['ring', views.ring], ['shelf', views.shelf], ['proj', views.proj], ['grid', views.grid]].forEach(function (p) {
      p[1].classList.toggle('is-on', p[0] === m);
    });
    // 모드마다 위치 초기화
    if (m === 'ring') { ring.rot = -state.focus * ring.step; ring.vel = 0; applyRing(true); }
    if (m === 'shelf') { shelf.sx = -((state.focus - (N - 1) / 2) * shelf.gap); shelf.vel = 0; applyShelf(true); }
    if (m === 'proj') { initChips(); renderProj(true); }
    if (m === 'grid') { views.grid.classList.add('is-in'); syncGrid(); }
    updateLight();
    var hint = $('#dg-hint');
    if (hint) {
      hint.innerHTML = m === 'ring' ? '<b>DRAG</b> 또는 <b>휠</b>로 링 회전'
        : m === 'shelf' ? '<b>DRAG</b> · <b>휠</b> · <b>← →</b> 로 서가 넘기기'
        : m === 'proj' ? '<b>DRAG</b> 로 사진 조각 밀기 · <b>CLICK</b> 으로 선택'
        : '<b>CLICK</b> 으로 선택 · 한 번 더 누르면 트랙';
    }
    syncModeBar();
    kick();
  }

  function syncModeBar() {
    var rock = document.querySelector('.dg-mode[data-dg-mode="' + state.mode + '"]');
    if (rock) rock.setAttribute('aria-pressed', 'true');
  }

  function syncGrid() {
    var el = gridCells[state.focus];
    if (!el || state.mode !== 'grid') return;
    var box = views.grid;
    var top = el.offsetTop;
    if (top < box.scrollTop || top + el.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTo({ top: Math.max(0, top - 12), behavior: REDUCE ? 'auto' : 'smooth' });
    }
  }

  function go(i) {
    i = Math.max(0, Math.min(N - 1, i));
    setFocus(i, true);
    if (state.mode === 'ring') ring.vel = 0;
    if (state.mode === 'shelf') shelf.vel = 0;
    kick();
  }

  /* ── 루프 ────────────────────────────────────────────── */
  var raf = null, lastT = 0;

  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  function frame(t) {
    raf = null;
    var running = state.visible && !document.hidden;
    if (!running) { lastT = 0; return; }
    var dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
    lastT = t;
    var busy = false;

    if (state.mode === 'ring') {
      if (!state.drag) {
        if (Math.abs(ring.vel) > 0.06) { ring.rot += ring.vel; ring.vel *= 0.9; busy = true; }
        else {
          var target = -state.focus * ring.step;
          var d = target - ring.rot;
          if (Math.abs(d) > 0.02) { ring.rot += d * 0.16; busy = true; }
          else if (ring.rot !== target) { ring.rot = target; }
        }
        ring.rot = Math.max(-(N - 1) * ring.step, Math.min(0, ring.rot));
      }
      applyRing(false);
    } else if (state.mode === 'shelf') {
      if (!state.drag) {
        if (Math.abs(shelf.vel) > 0.4) { shelf.sx += shelf.vel; shelf.vel *= 0.9; busy = true; }
        var tg = -((state.focus - (N - 1) / 2) * shelf.gap);
        var dd = tg - shelf.sx;
        if (Math.abs(shelf.vel) < 0.4 && Math.abs(dd) > 0.3) { shelf.sx += dd * 0.16; busy = true; }
        var slo2 = -((N - 1) / 2) * shelf.gap, shi2 = ((N - 1) / 2) * shelf.gap;
        shelf.sx = Math.max(slo2, Math.min(shi2, shelf.sx));
      }
      applyShelf(false);
    } else if (state.mode === 'proj') {
      stepChips(dt);
      busy = !REDUCE;
    }

    if (busy || state.mode === 'proj') kick();
  }

  /* ── 입력 ────────────────────────────────────────────── */
  function onPointerDown(e) {
    if (e.button != null && e.button !== 0) return;
    var t = e.target.closest ? e.target.closest('.dg-item, .dg-chip') : null;
    if (e.target.closest('.dg-proj-print') || e.target.closest('.dg-tr')) t = null;
    state.drag = {
      x0: e.clientX, y0: e.clientY, t0: Date.now(), moved: 0,
      rot0: ring.rot, sx0: shelf.sx, item: t, last: e.clientX, lastT: Date.now(),
      vx: 0, id: e.pointerId
    };
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  }

  function onPointerMove(e) {
    var px = (e.clientX - stage.getBoundingClientRect().left) / stage.clientWidth - 0.5;
    proj.pointer.x = px;
    var py = (e.clientY - stage.getBoundingClientRect().top) / stage.clientHeight - 0.5;
    proj.pointer.y = py;
    stage.style.setProperty('--px', (px * 46).toFixed(1) + 'px');

    var d = state.drag;
    if (!d) return;
    var dx = e.clientX - d.x0;
    var dy = e.clientY - d.y0;
    d.moved = Math.max(d.moved, Math.abs(dx) + Math.abs(dy));
    var now = Date.now();
    var dtm = Math.max(16, now - d.lastT);
    var step = e.clientX - d.last;
    d.last = e.clientX;
    d.lastT = now;

    if (d.moved < 6) return;
    if (state.mode === 'ring') {
      d.vx = (step / dtm) * 16 * 0.32;
      var r0 = d.rot0 + dx * 0.32;
      var lo = -(N - 1) * ring.step;
      if (r0 > 0) r0 *= 0.34;
      else if (r0 < lo) r0 = lo + (r0 - lo) * 0.34;
      ring.rot = r0;
      applyRing(false);
    } else if (state.mode === 'proj') {
      if (d.moved > 6) {
        for (var ci = 0; ci < proj.chips.length; ci++) proj.chips[ci].x += step;
        stepChips(0);
      }
    } else if (state.mode === 'shelf') {
      d.vx = (step / dtm) * 16;
      var s0 = d.sx0 + dx;
      var shi = ((N - 1) / 2) * shelf.gap, slo = -shi;
      if (s0 > shi) s0 = shi + (s0 - shi) * 0.34;
      else if (s0 < slo) s0 = slo + (s0 - slo) * 0.34;
      shelf.sx = s0;
      applyShelf(false);
    }
    if (d.moved > 6 && e.cancelable) e.preventDefault();
    kick();
  }

  function onPointerUp(e) {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    var d = state.drag;
    state.drag = null;
    if (!d) return;
    var quick = Date.now() - d.t0 < 480;
    if (d.moved < 8 && quick) {
      var it = d.item;
      if (it) {
        var idx = +it.dataset.i;
        if (idx === state.focus) toggleTracks(!state.open);
        else { go(idx); if (state.open) toggleTracks(false); }
      }
      return;
    }
    // 관성
    if (state.mode === 'ring') {
      ring.vel = Math.max(-16, Math.min(16, d.vx));
      var k = Math.round(-ring.rot / ring.step);
      k = Math.max(0, Math.min(N - 1, k));
      setFocus(k, true);
    } else if (state.mode === 'shelf') {
      shelf.vel = Math.max(-90, Math.min(90, d.vx));
      var k2 = Math.round(-shelf.sx / shelf.gap + (N - 1) / 2);
      k2 = Math.max(0, Math.min(N - 1, k2));
      setFocus(k2, true);
    }
    kick();
  }

  function onWheel(e) {
    var horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (!horizontal && !e.shiftKey) return;   // 세로 휠은 페이지 스크롤에 넘긴다
    var dv = horizontal ? e.deltaX : e.deltaY;
    if (!dv) return;
    e.preventDefault();
    if (state.mode === 'ring') {
      ring.vel += dv * 0.02;
      ring.vel = Math.max(-14, Math.min(14, ring.vel));
      var k = Math.round(-ring.rot / ring.step);
      k = Math.max(0, Math.min(N - 1, k));
      state.focus = k;
      updateLight(); renderDetail();
    } else if (state.mode === 'shelf') {
      shelf.vel += dv * 0.5;
      shelf.vel = Math.max(-90, Math.min(90, shelf.vel));
      var k2 = Math.round(-shelf.sx / shelf.gap + (N - 1) / 2);
      k2 = Math.max(0, Math.min(N - 1, k2));
      if (k2 !== state.focus) setFocus(k2, true);
    }
    kick();
  }

  function onKey(e) {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    var inside = stage.contains(e.target);
    if (e.key === 'Escape' && state.open) { toggleTracks(false); return; }
    if (!inside) return;
    if (e.key === 'ArrowRight') { go(state.focus + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { go(state.focus - 1); e.preventDefault(); }
    else if (e.key === 'Enter') {
      var it = e.target.closest && e.target.closest('.dg-item');
      if (it) {
        var i = +it.dataset.i;
        if (i === state.focus) toggleTracks(!state.open); else go(i);
        e.preventDefault();
      }
    }
  }

  /* ── 초기화 ──────────────────────────────────────────── */
  function init() {
    build();
    if (light) {
      light.innerHTML = '<div class="dg-light-photo"></div>' +
        '<div class="dg-light-beam" data-s="l"></div>' +
        '<div class="dg-light-beam" data-s="r"></div>' +
        '<div class="dg-light-pool"></div>';
    }
    var meta = document.getElementById('dg-meta');
    if (meta) meta.textContent = N + ' RELEASES';
    var nn = document.getElementById('dg-n');
    if (nn) nn.textContent = N;

    $$('.dg-mode').forEach(function (b) {
      b.addEventListener('click', function () { setMode(b.dataset.dgMode); });
    });
    var prev = document.getElementById('dg-prev'), next = document.getElementById('dg-next');
    if (prev) prev.addEventListener('click', function () { go(state.focus - 1); });
    if (next) next.addEventListener('click', function () { go(state.focus + 1); });

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.setAttribute('tabindex', '0');
    stage.addEventListener('keydown', onKey);
    stage.addEventListener('dblclick', function (e) {
      if (e.target.closest('.dg-item')) { e.preventDefault(); toggleTracks(true); }
    });

    var print = document.getElementById('dg-proj-print');
    if (print) print.addEventListener('click', function () { toggleTracks(!state.open); });

    var ro;
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(function () { measure(); layoutRing(); layoutShelf(); initChips(); });
      ro.observe(stage);
    }
    window.addEventListener('resize', function () { measure(); layoutRing(); layoutShelf(); initChips(); });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          state.visible = en.isIntersecting;
          if (en.isIntersecting) kick();
        });
      }, { rootMargin: '10% 0px' }).observe(stage);
    } else { state.visible = true; }

    setMode(state.mode, true);
    setFocus(state.focus, false);
    views.grid.classList.remove('is-in');
    setTimeout(function () { views.grid.classList.add('is-in'); }, 80);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
