/* ──────────────────────────────────────────────────────────────
   02 / DISCOGRAPHY — 링 · 스파인 셀프 · 유년 프로젝션 · 전체 보기
   · 01 RING   화면 밖으로 나가는 방사형 3D 링 (IMG_1682 · unveil)
   · 02 SHELF  대칭 커버플로우 스파인 선반 (IMG_1683)
   · 03 PROJECTION  LIT Live Performance 〈유년〉 투사면
   · 음반은 진짜 3D 박스 — 두께·스파인·개구부·상하 엣지
   · 드래그 중에는 조명 없음 → 음반을 누르면 위로 튀어나오며 커버 색 조명이 켜진다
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
    visible: false,
    sel: false,
    moved: 0,
    tip: true
  };
  try {
    var saved = localStorage.getItem('ja_dg_mode');
    if (saved && ['ring', 'shelf', 'proj', 'grid'].indexOf(saved) >= 0) state.mode = saved;
  } catch (e) {}

  var dgw = 200;
  var tilt = 13;
  var persp = 2600;

  /* ── 공통 ────────────────────────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function mod(i) { return ((i % N) + N) % N; }

  function luminance(hex) {
    var h = String(hex || '').replace('#', '');
    if (h.length !== 6) return 0;
    var r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  /* 두께 — 실물 판본에 맞춘다 (2LP/트라이폴드 18, 1LP 11, CD 11, 디지털 4) */
  function thickness(r) {
    if (r.form === 'lp') {
      var d = (r.lp && r.lp.discs) || 1;
      var tf = r.lp && r.lp.sleeve === 'trifold';
      if (d >= 2) return tf ? 26 : 24;
      return 20;
    }
    if (r.form === 'cd') return 16;
    return 8;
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
    var th = thickness(r);
    var spineCol = r.form === 'lp' ? ((r.lp && r.lp.color) || '#171717')
      : (r.form === 'cd' ? '#d9dde0' : '#1c1c1c');
    var lum = luminance(spineCol);
    var tx = (r.form === 'cd') ? '#14161a' : (lum > 0.55 ? 'rgba(10,10,10,.88)' : 'rgba(255,255,255,.88)');
    var st = '--th:' + th + 'px;--l:' + (pal.l || '#FF6B13') + ';--r:' + (pal.r || '#0158B9') +
      ';--d:' + (pal.d || '#FF6B13') + ';--spine:' + spineCol + ';--disc:' + spineCol + ';--spineTx:' + tx + ';';
    var lbl = esc(r.artist) + ' <em>' + esc(SHORT[r.id] || r.title) + '</em>';
    var disc = r.form === 'lp' ? '<span class="dg-disc" aria-hidden="true"></span>' : '';
    return '<span class="dg-obj" data-form="' + r.form + '"' + (th < 8 ? ' data-thin="1"' : '') + ' style="' + st + '">' +
      disc +
      '<span class="dg-f dg-back" style="background-image:url(\'' + r.cover + '\')" aria-hidden="true"></span>' +
      '<span class="dg-f dg-spine"><span class="dg-spine-tx">' + lbl + '</span></span>' +
      '<span class="dg-f dg-mouth" aria-hidden="true"></span>' +
      '<span class="dg-f dg-topf" aria-hidden="true"></span>' +
      '<span class="dg-f dg-botf" aria-hidden="true"></span>' +
      '<span class="dg-f dg-front"><img src="' + r.cover + '" alt="' + esc(r.title + ' — ' + r.artist) +
      '" loading="lazy" decoding="async" width="900" height="900"></span>' +
      '</span>';
  }

  /* ── DOM ─────────────────────────────────────────────── */
  var views = {};
  var light, detail, tracksBox;
  var ringIn, ringItems = [], shelfItems = [], gridCells = [], shots = [], tipEl;

  function build() {
    stage.innerHTML =
      '<div class="dg-light" id="dg-light" aria-hidden="true"></div>' +

      '<div class="dg-view dg-ring" id="dg-ring"><div class="dg-ring-in" id="dg-ring-in">' +
      '<div class="dg-ring-floor" aria-hidden="true"></div><div class="dg-ring-orbit" aria-hidden="true"></div>' +
      REL.concat(REL).map(function (r, i) {
        return '<div class="dg-ritem dg-item" data-i="' + (i % N) + '" data-s="' + i + '" role="button" tabindex="0" aria-label="' +
          esc(r.title + ', ' + r.year) + '"><div class="dg-yaw"><div class="dg-pop">' + objHTML(r) + '</div></div></div>';
      }).join('') +
      '</div></div>' +

      '<div class="dg-view dg-shelf" id="dg-shelf"><div class="dg-shelf-in" id="dg-shelf-in">' +
      '<div class="dg-shelf-shadow" aria-hidden="true"></div><div class="dg-shelf-floor" aria-hidden="true"></div>' +
      REL.map(function (r, i) {
        return '<div class="dg-sitem dg-item" data-i="' + i + '" role="button" tabindex="0" aria-label="' +
          esc(r.title + ', ' + r.year) + '"><div class="dg-pop">' + objHTML(r) + '</div></div>';
      }).join('') +
      '</div></div>' +

      '<div class="dg-view dg-proj" id="dg-proj"><div class="dg-pj-gate"><div class="dg-pj-screen">' +
      '<figure class="dg-pj-shot" id="dg-shot-a"><img src="" alt=""></figure>' +
      '<figure class="dg-pj-shot" id="dg-shot-b"><img src="" alt=""></figure>' +
      '<div class="dg-pj-vig" aria-hidden="true"></div>' +
      '<div class="dg-pj-grain" aria-hidden="true"></div>' +
      '<div class="dg-pj-scan" aria-hidden="true"></div>' +
      '<div class="dg-pj-type"><div class="dg-pj-scrim" aria-hidden="true"></div>' +
      '<p class="dg-pj-top">JUSTHIS · LIT LIVE PERFORMANCE — 유년</p>' +
      '<p class="dg-pj-title" id="dg-pj-title"></p>' +
      '<p class="dg-pj-sub" id="dg-pj-sub"></p>' +
      '<p class="dg-pj-cue" id="dg-pj-cue">사진을 누르면 트랙리스트가 열립니다</p>' +
      '<div class="dg-pj-meta"><span id="dg-pj-l"></span><span id="dg-pj-r"></span></div>' +
      '</div>' +
      '<div class="dg-pj-shutter" id="dg-shutter" aria-hidden="true"></div>' +
      '</div></div></div>' +

      '<div class="dg-view dg-grid" id="dg-grid"><div class="dg-grid-in">' +
      REL.map(function (r, i) {
        return '<div class="dg-gcell dg-item" data-i="' + i + '" role="button" tabindex="0" aria-label="' +
          esc(r.title + ', ' + r.year) + '"><span class="dg-gcell-art"><img src="' + r.cover +
          '" alt="' + esc(r.title + ' — ' + r.artist) + '" loading="lazy" decoding="async" style="transition-delay:' + (i * 26) + 'ms"><span class="dg-gform">' +
          esc(FORM[r.form]) + '</span></span><span class="dg-gcell-meta"><span>' + r.year + '</span><span>' +
          esc(TYPE[r.kind] || r.kind) + '</span></span><span class="dg-gcell-t">' + esc(r.title) + '</span></div>';
      }).join('') +
      '</div></div>' +

      '<div class="dg-tip" id="dg-tip" role="status"><i aria-hidden="true">↓</i>음반을 눌러보세요!<em>한 번 더 누르면 트랙리스트</em></div>';

    var wrap = stage.parentNode;
    if (!wrap.querySelector('.dg-hintline')) {
      var hintEl = document.createElement('div');
      hintEl.className = 'dg-hintline';
      hintEl.innerHTML = '<span id="dg-hint"><b>DRAG</b> 또는 <b>휠</b>로 돌리기</span><span>한 번 누르면 선택 · 한 번 더 누르면 트랙</span>';
      wrap.insertBefore(hintEl, stage);
    }

    views.ring = $('#dg-ring');
    views.shelf = $('#dg-shelf');
    views.proj = $('#dg-proj');
    views.grid = $('#dg-grid');
    ringIn = $('#dg-ring-in');
    ringItems = $$('.dg-ritem', views.ring);
    shelfItems = $$('.dg-sitem', views.shelf);
    gridCells = $$('.dg-gcell', views.grid);
    shots = [$('#dg-shot-a'), $('#dg-shot-b')];
    light = document.getElementById('dg-light');
    tipEl = document.getElementById('dg-tip');
    detail = document.getElementById('dg-detail');
    tracksBox = document.getElementById('dg-tracks');

    if (light) {
      light.innerHTML = '<div class="dg-light-photo"></div>' +
        '<div class="dg-light-beam" data-s="l"></div>' +
        '<div class="dg-light-beam" data-s="r"></div>' +
        '<div class="dg-light-pool"></div>';
    }

    measure();
    layoutRing();
    layoutShelf();
  }

  function measure() {
    var cs = getComputedStyle(stage);
    dgw = parseFloat(cs.getPropertyValue('--dgw')) || 200;
    tilt = parseFloat(cs.getPropertyValue('--tilt')) || 13;
    persp = parseFloat(cs.getPropertyValue('--persp')) || 2600;
  }

  /* ── 01 RING ─────────────────────────────────────────── */
  var ring = { rot: 0, vel: 0, R: 900, rz: -270, ry: 0, slots: N * 2, step: 360 / (N * 2), slot: N - 1, lastRot: null, lastFocus: -1, idle: false };

  function layoutRing() {
    var W = stage.clientWidth || 1200;
    var H = stage.clientHeight || 660;
    var k = W >= 820 ? 2 : 1;
    ring.slots = N * k;
    ring.step = 360 / ring.slots;
    var R = dgw * 1.06 * ring.slots / (2 * Math.PI);
    ring.R = R;
    ring.rz = -R * 0.34;

    ringItems.forEach(function (el, i) {
      if (i < ring.slots) {
        el.style.display = '';
        el.style.setProperty('--ai', (i * ring.step).toFixed(3) + 'deg');
      } else {
        el.style.display = 'none';
      }
    });

    ring.slot = clamp(ring.slot, 0, ring.slots - 1);
    ring.rot = -ring.slot * ring.step;

    var t = tilt * Math.PI / 180;
    var nearZ = ring.rz + R, farZ = ring.rz - R;
    var sN = persp / Math.max(120, persp - nearZ);
    var sF = persp / Math.max(120, persp - farZ);
    var bottom = R * Math.sin(t) * sN + (dgw / 2) * sN;
    var top = -(R * Math.sin(t) * sF + (dgw / 2) * sF);
    var padB = W >= 820 ? 34 : 14;
    var ry = H / 2 - bottom - padB;
    var minRy = 6 - top - H / 2;
    if (ry < minRy) ry = minRy;
    ring.ry = ry;

    stage.style.setProperty('--R', R.toFixed(1));
    stage.style.setProperty('--rz', ring.rz.toFixed(1) + 'px');
    stage.style.setProperty('--ry', ring.ry.toFixed(1) + 'px');
    applyRing(true);
  }

  function applyRing(force, drag) {
    if (!ringIn) return;
    var near = clamp(Math.round(-ring.rot / ring.step), 0, ring.slots - 1);
    if (!force && ring.lastRot !== null && Math.abs(ring.rot - ring.lastRot) < 0.008 && near === ring.lastNear) return;
    ring.lastRot = ring.rot;
    ring.lastNear = near;
    ringIn.style.setProperty('--rot', ring.rot.toFixed(3) + 'deg');

    var half = ring.slots / 2;
    for (var i = 0; i < ringItems.length; i++) {
      var el = ringItems[i];
      if (i >= ring.slots) continue;
      var a = ((i - near) * ring.step + 540) % 360 - 180;
      var d = Math.abs(a);
      if (!drag) {
        var br = 1 - Math.min(d, 150) / 150 * 0.46;
        var q = Math.round(br * 40) / 40;
        if (el.__br !== q) { el.__br = q; el.style.setProperty('--br', q.toFixed(3)); }
      }
      var front = (i === near);
      if (el.__front !== front) { el.__front = front; el.classList.toggle('is-front', front); }
    }
    if (near !== ring.lastFocus) {
      ring.lastFocus = near;
      setFocus(mod(near), false);
    }
  }

  /* ── 02 SHELF ────────────────────────────────────────── */
  var shelf = { pos: N - 1, vel: 0, gap: 124, last: null, gapStep: 0 };

  function layoutShelf() {
    var sd = parseFloat(getComputedStyle(views.shelf).getPropertyValue('--dgw')) || dgw;
    shelf.gap = sd * 0.45;
    shelf.pos = clamp(shelf.pos, 0, N - 1);
    applyShelf(true);
  }

  function applyShelf(force, drag) {
    var changed = force || shelf.last === null || Math.abs(shelf.pos - shelf.last) > 0.0015;
    var focusIdx = clamp(Math.round(shelf.pos), 0, N - 1);
    for (var i = 0; i < N; i++) {
      var el = shelfItems[i];
      var d = i - shelf.pos;
      var ad = Math.abs(d);
      var xi = d * shelf.gap;
      var zi = 152 - Math.min(ad, 5) * 30;
      var ang;
      if (ad <= 1) ang = -d * 60;
      else ang = (d < 0 ? 1 : -1) * (60 + Math.min(ad - 1, 2) * 4);
      var near = Math.max(0, 1 - ad);
      var py = -58 * near;
      var pz = 96 * near;
      var ps = 1 + 0.055 * near;
      var br = 1 - Math.min(ad, 5) * 0.09;
      if (changed || force) {
        el.style.setProperty('--xi', xi.toFixed(2) + 'px');
        el.style.setProperty('--zi', zi.toFixed(1) + 'px');
        el.style.setProperty('--ang', ang.toFixed(2) + 'deg');
        el.style.setProperty('--br', br.toFixed(3));
        el.style.setProperty('--py', py.toFixed(1) + 'px');
        el.style.setProperty('--pz', pz.toFixed(1) + 'px');
        el.style.setProperty('--ps', ps.toFixed(3));
      }
      var f = (i === focusIdx);
      if (el.__front !== f) { el.__front = f; el.classList.toggle('is-front', f); }
      el.style.zIndex = f ? 12 : 1;
    }
    if (changed) shelf.last = shelf.pos;
    if (focusIdx !== shelf.lastFocus) {
      shelf.lastFocus = focusIdx;
      setFocus(focusIdx, false);
      placeLight();
      requestAnimationFrame(placeLight);
    }
  }

  /* ── 03 PROJECTION ───────────────────────────────────── */
  var proj = { which: 0, ready: false };

  function renderProj(instant) {
    var r = REL[state.focus];
    var title = SHORT[r.id] || r.title;
    var t = $('#dg-pj-title');
    $('#dg-pj-sub').textContent = r.title;
    $('#dg-pj-l').textContent = r.artist;
    $('#dg-pj-r').innerHTML = '<b>' + String(state.focus + 1).padStart(2, '0') + '</b> / ' + N + ' · ' + r.year;
    t.textContent = title;
    var len = title.length;
    t.style.fontSize = len > 14 ? 'clamp(24px, 3.9vw, 54px)' : (len > 9 ? 'clamp(30px, 5vw, 68px)' : '');
    t.style.letterSpacing = len > 12 ? '.1em' : (len > 7 ? '.14em' : '.18em');

    var cur = shots[proj.which], next = shots[proj.which ^ 1];
    var img = next.querySelector('img');
    img.src = r.cover;
    img.alt = r.title + ' — ' + r.artist;
    next.classList.remove('is-leave');
    if (instant || !proj.ready || REDUCE) {
      cur.classList.remove('is-on', 'is-leave', 'is-enter');
      next.classList.add('is-on');
      next.classList.remove('is-enter');
    } else {
      next.classList.add('is-enter');
      next.classList.remove('is-on');
      // 강제 리플로우 후 전환
      void next.offsetWidth;
      next.classList.remove('is-enter');
      next.classList.add('is-on');
      cur.classList.remove('is-on');
      cur.classList.add('is-leave');
      var sh = $('#dg-shutter');
      if (sh) {
        sh.classList.remove('is-flash');
        void sh.offsetWidth;
        sh.classList.add('is-flash');
      }
    }
    proj.which ^= 1;
    proj.ready = true;
  }

  /* ── 선택(튀어나옴) ──────────────────────────────────── */
  function focusEl() {
    if (state.mode === 'ring') return ringItems[ring.slot] || null;
    if (state.mode === 'shelf') return shelfItems[Math.round(shelf.pos)] || null;
    return null;
  }

  function setSel(on) {
    on = !!on && state.mode !== 'grid' && state.mode !== 'proj';
    if (state.sel === on) { if (on) placeLight(); return; }
    state.sel = on;
    $$('.dg-item', stage).forEach(function (el) { el.classList.remove('is-sel'); });
    if (on) {
      var el = focusEl();
      if (el) el.classList.add('is-sel');
      hideTip();
      if (state.mode === 'shelf') {
        setTimeout(function () { if (state.sel) placeLight(); }, 420);
      }
    }
    placeLight();
  }

  function placeLight() {
    if (!light) return;
    var want = state.mode === 'shelf' || (state.sel && state.mode !== 'grid' && state.mode !== 'proj');
    if (!want) {
      light.classList.remove('is-on');
      return;
    }
    if (state.mode === 'ring' && !ring.idle) { light.classList.remove('is-on'); return; }
    var r = REL[state.focus], pal = r.pal || {};
    light.style.setProperty('--l', pal.l || '#FF6B13');
    light.style.setProperty('--r', pal.r || '#0158B9');
    light.style.setProperty('--d', pal.d || '#FF6B13');
    light.style.setProperty('--dgw', dgw + 'px');
    var ph = $('.dg-light-photo', light);
    if (ph) ph.style.backgroundImage = 'url("' + r.cover + '")';
    var el = focusEl();
    if (el) {
      var b = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
      light.style.setProperty('--lx', (b.left + b.width / 2 - (s.left + s.width / 2)).toFixed(1) + 'px');
      light.style.setProperty('--ly', (b.top + b.height / 2 - (s.top + s.height / 2)).toFixed(1) + 'px');
    }
    light.classList.add('is-on');
  }

  function hideTip() {
    if (!state.tip || !tipEl) return;
    state.tip = false;
    tipEl.classList.add('is-off');
    setTimeout(function () { if (tipEl && tipEl.parentNode) tipEl.parentNode.removeChild(tipEl); }, 520);
  }

  /* ── 포커스 · 상세 ───────────────────────────────────── */
  function setFocus(i, animate) {
    i = clamp(i, 0, N - 1);
    var changed = i !== state.focus;
    state.focus = i;
    if (changed) {
      if (state.mode === 'ring') ring.lastFocus = clamp(Math.round(-ring.rot / ring.step), 0, ring.slots - 1);
      if (state.mode === 'shelf') shelf.lastFocus = clamp(Math.round(shelf.pos), 0, N - 1);
    }
    renderDetail();
    if (state.mode === 'proj') renderProj(!animate);
    if (state.mode === 'grid') syncGrid();
    gridCells.forEach(function (c, k) { c.classList.toggle('is-focus', k === i); });
    var cnt = document.getElementById('dg-i');
    if (cnt) cnt.textContent = String(i + 1).padStart(2, '0');
    if (state.sel) { setSel(false); }
    if (state.open) {
      renderTracks();
      requestAnimationFrame(function () {
        if (state.open && tracksBox) tracksBox.style.maxHeight = tracksBox.scrollHeight + 'px';
      });
    }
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
        '<p class="dg-d-ko">' + esc(r.artist) + '</p>' +
      '</div>' +
      '<div class="dg-d-r">' +
        '<p class="dg-d-note">' + esc(r.note) + '</p>' +
        '<dl class="dg-d-spec">' +
          '<dt>발매</dt><dd>' + r.date.replace(/-/g, '.') + ' · ' + esc(r.label) + '</dd>' +
          '<dt>형태</dt><dd>' + esc(formLabel(r)) + '</dd>' +
          '<dt>수록</dt><dd>' + r.tracks.length + '곡 · ' + runtime(r) + (lk ? ' · 유튜브 ' + lk + '곡 연결' : '') + '</dd>' +
          '<dt>발매 판본</dt><dd>' + esc(r.edShort || (r.editions || []).join(' · ')) + '</dd>' +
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
    var half = Math.ceil(r.tracks.length / 2);
    tracksBox.innerHTML =
      '<div class="dg-tr-head">' +
        '<p class="dg-tr-h"><em>TRACKLIST</em>' + esc(r.title) + '</p>' +
        '<p class="dg-tr-sub">' + r.tracks.length + '곡 · 유튜브 ' + lk + '곡 연결</p>' +
      '</div>' +
      '<div class="dg-tr-list" style="--rows:' + half + '">' + rows + '</div>';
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
    setSel(false);
    if (m === 'ring') { ring.slot = clamp(ring.slot, 0, ring.slots - 1); ring.rot = -ring.slot * ring.step; ring.vel = 0; applyRing(true); }
    if (m === 'shelf') { shelf.pos = state.focus; shelf.vel = 0; applyShelf(true); }
    if (m === 'proj') { renderProj(true); }
    if (m === 'grid') { views.grid.classList.add('is-in'); syncGrid(); }
    placeLight();
    var hint = $('#dg-hint');
    if (hint) {
      hint.innerHTML = m === 'ring' ? '<b>DRAG</b> 또는 <b>휠</b>로 링 회전'
        : m === 'shelf' ? '<b>DRAG</b> · <b>휠</b> · <b>← →</b> 로 서가 넘기기'
        : m === 'proj' ? '<b>DRAG</b> · <b>휠</b> 로 다음 사진'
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
    if (state.mode === 'ring') {
      var dir = i > state.focus ? 1 : -1;
      var s = ring.slot + dir;
      if (s >= 0 && s <= ring.slots - 1) {
        ring.slot = s; ring.vel = 0; setFocus(mod(s), true); kick(); return;
      }
    }
    i = clamp(i, 0, N - 1);
    if (state.mode === 'shelf') {
      shelf.vel = 0; setFocus(i, true);
    } else {
      setFocus(i, true);
    }
    kick();
  }

  /* ── 루프 ────────────────────────────────────────────── */
  var raf = null, lastT = 0;

  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  function setIdle(on) {
    if (ring.idle === on) return;
    ring.idle = on;
    views.ring.classList.toggle('is-idle', on);
    if (on && state.sel) placeLight();
  }

  function frame(t) {
    raf = null;
    var running = state.visible && !document.hidden;
    if (!running) { lastT = 0; return; }
    var dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
    lastT = t;
    var busy = false;

    if (state.mode === 'ring') {
      if (!state.drag) {
        if (Math.abs(ring.vel) > 0.04) { ring.rot += ring.vel; ring.vel *= 0.9; busy = true; }
        else {
          ring.vel = 0;
          var target = -ring.slot * ring.step;
          var d0 = target - ring.rot;
          if (Math.abs(d0) > 0.02) { ring.rot += d0 * 0.14; busy = true; }
          else if (ring.rot !== target) { ring.rot = target; }
        }
        ring.rot = clamp(ring.rot, -(ring.slots - 1) * ring.step, 0);
        var settled = !state.drag && Math.abs(ring.vel) < 0.04 &&
          Math.abs(-ring.slot * ring.step - ring.rot) < 0.08;
        setIdle(settled);
      } else {
        setIdle(false);
      }
      applyRing(false);
    } else if (state.mode === 'shelf') {
      if (!state.drag) {
        if (Math.abs(shelf.vel) > 0.02) { shelf.pos += shelf.vel; shelf.vel *= 0.88; busy = true; }
        else {
          shelf.vel = 0;
          var dd = state.focus - shelf.pos;
          if (Math.abs(dd) > 0.002) { shelf.pos += dd * 0.15; busy = true; }
          else if (shelf.pos !== state.focus) shelf.pos = state.focus;
        }
        shelf.pos = clamp(shelf.pos, 0, N - 1);
      }
      applyShelf(false);
    }

    if (busy) kick();
  }

  /* ── 입력 ────────────────────────────────────────────── */
  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button != null && e.button !== 0) return;
    state.moved = 0;
    var t = e.target.closest ? e.target.closest('.dg-item') : null;
    state.drag = {
      x0: e.clientX, y0: e.clientY, t0: Date.now(), moved: 0, axis: null,
      touch: e.pointerType === 'touch' || e.pointerType === 'pen',
      rot0: ring.rot, pos0: shelf.pos, item: t, last: e.clientX, lastT: Date.now(), vx: 0
    };
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
  }

  /* iOS — 가로 스와이프 동안은 브라우저 스크롤을 확실히 막는다 */
  function onTouchMove(e) {
    var d = state.drag;
    if (!d || d.axis !== 'x') return;
    if (e.cancelable) e.preventDefault();
  }

  function onPointerMove(e) {
    var d = state.drag;
    if (!d) return;
    var dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    d.moved = Math.max(d.moved, Math.abs(dx) + Math.abs(dy));
    var now = Date.now();
    var dtm = Math.max(16, now - d.lastT);
    var stepPx = e.clientX - d.last;
    d.last = e.clientX;
    d.lastT = now;
    if (d.moved < 5) return;
    if (!d.axis) {
      d.axis = Math.abs(dx) > Math.abs(dy) * 1.15 ? 'x' : 'y';
      if (d.axis === 'y') {           // 세로 제스처는 페이지 스크롤에 넘긴다
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        window.removeEventListener('touchmove', onTouchMove);
        state.drag = null;
        return;
      }
    }
    if (d.axis !== 'x') return;
    if (state.sel) setSel(false);
    var K = d.touch ? 0.46 : 0.28;
    if (state.mode === 'ring') {
      d.vx = (stepPx / dtm) * 16 * K;
      var r0 = d.rot0 + dx * K;
      var lo = -(ring.slots - 1) * ring.step;
      if (r0 > 0) r0 *= 0.32;
      else if (r0 < lo) r0 = lo + (r0 - lo) * 0.32;
      ring.rot = r0;
      applyRing(false, true);
    } else if (state.mode === 'shelf') {
      d.vx = (stepPx / dtm) * 16 / shelf.gap;
      var p0 = d.pos0 - dx / shelf.gap;
      if (p0 < 0) p0 *= 0.34;
      else if (p0 > N - 1) p0 = (N - 1) + (p0 - (N - 1)) * 0.34;
      shelf.pos = p0;
      applyShelf(false, true);
    }
    if (e.cancelable) e.preventDefault();
    kick();
  }

  function onPointerUp() {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    window.removeEventListener('touchmove', onTouchMove);
    var d = state.drag;
    state.drag = null;
    if (!d) return;
    state.moved = d.moved;
    var quick = Date.now() - d.t0 < 520;
    if (d.moved < 8 && quick) {
      var it = d.item;
      if (it) handleItemTap(it);
      return;
    }
    if (state.mode === 'proj') {
      if (d.moved > 40) {
        var ddx = d.last - d.x0;
        go(state.focus + (ddx > 0 ? -1 : 1));
      }
      return;
    }
    if (state.mode === 'ring') {
      ring.vel = clamp(d.vx * (d.touch ? 1.35 : 1), -18, 18);
      var k = clamp(Math.round(-ring.rot / ring.step), 0, ring.slots - 1);
      ring.slot = k;
      setFocus(mod(k), true);
    } else if (state.mode === 'shelf') {
      shelf.vel = clamp(d.vx * 9, -0.6, 0.6);
      var k2 = clamp(Math.round(shelf.pos), 0, N - 1);
      setFocus(k2, true);
    }
    kick();
  }

  function handleItemTap(it) {
    var i = +it.dataset.i;
    var isFocus;
    if (state.mode === 'ring') {
      isFocus = (+it.dataset.s === ring.slot);
      if (!isFocus) {
        ring.slot = clamp(+it.dataset.s, 0, ring.slots - 1);
        ring.vel = 0;
        setFocus(i, true);
        setSel(true);
        kick();
        return;
      }
    } else if (state.mode === 'shelf') {
      isFocus = Math.round(shelf.pos) === i;
      if (!isFocus) { shelf.vel = 0; setFocus(i, true); kick(); return; }
      toggleTracks(!state.open);
      return;
    } else if (state.mode === 'grid') {
      if (state.focus !== i) { setFocus(i, true); return; }
      toggleTracks(!state.open);
      return;
    } else {
      toggleTracks(!state.open);
      return;
    }
    if (!state.sel) { setSel(true); }
    else { toggleTracks(!state.open); }
  }

  function onWheel(e) {
    var horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (!horizontal && !e.shiftKey) return;
    var dv = horizontal ? e.deltaX : e.deltaY;
    if (!dv) return;
    e.preventDefault();
    if (state.mode === 'proj') {
      if (Math.abs(dv) < 12) return;
      go(state.focus + (dv > 0 ? 1 : -1));
      return;
    }
    if (state.sel) setSel(false);
    if (state.mode === 'ring') {
      ring.rot = clamp(ring.rot - dv * 0.06, -(ring.slots - 1) * ring.step, 0);
      ring.vel = 0;
      var k = clamp(Math.round(-ring.rot / ring.step), 0, ring.slots - 1);
      ring.slot = k;
      applyRing(false);
      setFocus(mod(k), true);
      setIdle(false);
      kick();
    } else if (state.mode === 'shelf') {
      shelf.pos = clamp(shelf.pos + dv * 0.006, 0, N - 1);
      var k2 = clamp(Math.round(shelf.pos), 0, N - 1);
      if (k2 !== state.focus) setFocus(k2, true);
      applyShelf(false);
      kick();
    }
  }

  function onKey(e) {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    var inside = stage.contains(e.target) || stage === document.activeElement;
    if (!inside) return;
    if (e.key === 'Escape' && state.open) { toggleTracks(false); return; }
    if (e.key === 'ArrowRight') { go(state.focus + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { go(state.focus - 1); e.preventDefault(); }
    else if (e.key === 'Enter' || e.key === ' ') {
      var it = e.target.closest && e.target.closest('.dg-item');
      if (it) { handleItemTap(it); e.preventDefault(); }
    }
  }

  /* ── 초기화 ──────────────────────────────────────────── */
  function init() {
    build();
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

    var gate = $('#dg-proj');
    if (gate) gate.addEventListener('click', function () {
      if (state.moved > 8) return;
      hideTip();
      toggleTracks(!state.open);
    });

    var ro;
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(function () { measure(); layoutRing(); layoutShelf(); });
      ro.observe(stage);
    }
    window.addEventListener('resize', function () { measure(); layoutRing(); layoutShelf(); });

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
    setIdle(true);
    views.grid.classList.remove('is-in');
    setTimeout(function () { views.grid.classList.add('is-in'); }, 80);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
