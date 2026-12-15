/* ──────────────────────────────────────────────────────────────
   02 / DISCOGRAPHY — 링 · 스파인 셀프 · 전체 보기
   · 01 RING   화면 밖으로 나가는 방사형 3D 링 (IMG_1682 · unveil)
   · 02 SHELF  대칭 커버플로우 스파인 선반 (IMG_1683)
   · 03 GRID   전체 보기
   · 음반은 진짜 3D 박스 — 두께·스파인·개구부·상하 엣지, 뒷면도 커버
   · 카드는 링 궤도에 정확히 수직으로 선다 (카드별 임의 회전 없음)
   · 회전은 링 컨테이너 rotateY 하나로만 — 카드마다 매 프레임 스타일을 갈아 끼우지 않는다
   · 모바일(data-perf="lite")에서는 필터·블러·그림자를 끄고 변환만 탄다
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

  /* 모바일이면 'lite' — 무거운 페인트를 CSS에서 끄고, JS도 카드별 갱신을 건너뛴다 */
  var mobMq = window.matchMedia ? window.matchMedia('(max-width: 900px)') : null;
  var MOB = false;
  function setPerf() {
    MOB = document.body.dataset.view === 'mobile' || !!(mobMq && mobMq.matches);
    stage.setAttribute('data-perf', MOB ? 'lite' : 'full');
  }
  setPerf();

  var SHORT = {
    mvld: 'MVLD', nowon: '노원', twomh: '2MH41K', inst: '2MH41K INST', truerich: 'TRU RICH',
    youth: '4 THE YOUTH', justice: 'THISISJUSTHIS', retired: 'RE: TIRED.', thataint: "THAT AIN'T REAL",
    dng1: 'DNGIITGN', dng2: 'DNGIITGN II', vivid: 'VIVID', lit: 'LIT'
  };
  var TYPE = { album: '정규', ep: 'EP', mixtape: '믹스테입', single: '싱글', remix: '리믹스' };
  function typeLabel(r) {
    if (r.kind === 'album' && /&/.test(r.artist || '')) return '합작 정규';
    return TYPE[r.kind] || r.kind;
  }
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
    if (saved && ['ring', 'shelf', 'grid'].indexOf(saved) >= 0) state.mode = saved;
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

  /* 두께 — 실제 자켓 비율. 2LP 11~12, 1LP 7, CD 6, 디지털 4 */
  function thickness(r) {
    if (r.form === 'lp') {
      var d = (r.lp && r.lp.discs) || 1;
      var tf = r.lp && r.lp.sleeve === 'trifold';
      if (d >= 2) return tf ? 12 : 11;
      return 7;
    }
    if (r.form === 'cd') return 6;
    return 4;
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
    var thin = r.form === 'digital' ? ' data-thin="1"' : '';
    /* 뒷면도 같은 커버 — 링 반대편에서 음반 뒤가 카메라를 향할 때 커버가 그대로 보인다 */
    return '<span class="dg-obj" data-form="' + r.form + '"' + thin + ' style="' + st + '">' +
      '<span class="dg-f dg-back" style="background-image:url(\'' + r.cover + '\')" aria-hidden="true"></span>' +
      '<span class="dg-f dg-spine"><span class="dg-spine-tx">' + lbl + '</span></span>' +
      '<span class="dg-f dg-mouth" aria-hidden="true"></span>' +
      '<span class="dg-f dg-topf" aria-hidden="true"></span>' +
      '<span class="dg-f dg-botf" aria-hidden="true"></span>' +
      '<span class="dg-f dg-front"><img src="' + r.cover + '" alt="' + esc(r.title + ' — ' + r.artist) +
      '" loading="lazy" decoding="async" draggable="false" width="900" height="900"></span>' +
      '</span>';
  }

  /* ── DOM ─────────────────────────────────────────────── */
  var views = {};
  var light, detail, tracksBox;
  var ringIn, ringItems = [], shelfItems = [], gridCells = [], tipEl;

  function build() {
    stage.innerHTML =
      '<div class="dg-light" id="dg-light" aria-hidden="true"></div>' +

      '<div class="dg-view dg-ring" id="dg-ring"><div class="dg-ring-in" id="dg-ring-in">' +
      '<div class="dg-ring-floor" aria-hidden="true"></div><div class="dg-ring-orbit" aria-hidden="true"></div>' +
      REL.concat(REL).map(function (r, i) {
        return '<div class="dg-ritem dg-item" data-i="' + (i % N) + '" data-s="' + i + '" role="button" tabindex="0" aria-label="' +
          esc(r.title + ', ' + r.year) + '"><div class="dg-pop">' + objHTML(r) + '</div></div>';
      }).join('') +
      '</div></div>' +

      '<div class="dg-view dg-shelf" id="dg-shelf"><div class="dg-shelf-in" id="dg-shelf-in">' +
      '<div class="dg-shelf-shadow" aria-hidden="true"></div><div class="dg-shelf-floor" aria-hidden="true"></div>' +
      REL.map(function (r, i) {
        return '<div class="dg-sitem dg-item" data-i="' + i + '" role="button" tabindex="0" aria-label="' +
          esc(r.title + ', ' + r.year) + '"><div class="dg-pop">' + objHTML(r) + '</div></div>';
      }).join('') +
      '</div></div>' +

      '<div class="dg-view dg-grid" id="dg-grid"><div class="dg-grid-in">' +
      REL.map(function (r, i) {
        return '<div class="dg-gcell dg-item" data-i="' + i + '" role="button" tabindex="0" aria-label="' +
          esc(r.title + ', ' + r.year) + '"><span class="dg-gcell-art"><img src="' + r.cover +
          '" alt="' + esc(r.title + ' — ' + r.artist) + '" loading="lazy" decoding="async" style="transition-delay:' + (i * 26) + 'ms"><span class="dg-gform">' +
          esc(FORM[r.form]) + '</span></span><span class="dg-gcell-meta"><span>' + r.year + '</span><span>' +
          esc(TYPE[r.kind] || r.kind) + '</span></span><span class="dg-gcell-t">' + esc(r.title) + '</span></div>';
      }).join('') +
      '</div></div>' +

      '<div class="dg-ringfade" aria-hidden="true"></div>' +

      '<div class="dg-tip" id="dg-tip" role="status"><i aria-hidden="true">↓</i>음반을 눌러보세요!<em>바로 트랙리스트</em></div>';

    var wrap = stage.parentNode;
    if (!wrap.querySelector('.dg-hintline')) {
      var hintEl = document.createElement('div');
      hintEl.className = 'dg-hintline';
      hintEl.innerHTML = '<span id="dg-hint"><b>DRAG</b> 또는 <b>휠</b>로 돌리기</span><span>앨범을 누르면 바로 트랙리스트</span>';
      wrap.insertBefore(hintEl, stage);
    }

    views.ring = $('#dg-ring');
    views.shelf = $('#dg-shelf');
    views.grid = $('#dg-grid');
    ringIn = $('#dg-ring-in');
    ringItems = $$('.dg-ritem', views.ring);
    shelfItems = $$('.dg-sitem', views.shelf);
    gridCells = $$('.dg-gcell', views.grid);
    light = document.getElementById('dg-light');
    tipEl = document.getElementById('dg-tip');
    detail = document.getElementById('dg-detail');
    tracksBox = document.getElementById('dg-tracks');

    if (light) {
      /* 커버 밑광(blurred cover) + 핀포인트 스포트 + 바닥 웅덩이 — 빔은 쓰지 않는다 */
      light.innerHTML = '<div class="dg-light-photo"></div>' +
        '<div class="dg-light-pool"></div>' +
        '<div class="dg-light-spot"></div>';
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
  var ring = {
    rot: 0, vel: 0, R: 900, rz: -270, ry: 0, slots: N * 2, step: 360 / (N * 2),
    slot: N - 1, lastRot: null, lastNear: -1, lastFocus: -1, frontIdx: -1, idle: false
  };

  function layoutRing() {
    var W = stage.clientWidth || 1200;
    var H = stage.clientHeight || 660;
    var k = W >= 820 ? 2 : 1;
    ring.slots = N * k;
    ring.step = 360 / ring.slots;
    /* 카드가 서로 살짝 겹칠 만큼 촘촘하게 — 부채처럼 둘러선다 (IMG_1682) */
    var R = dgw * 0.96 * ring.slots / (2 * Math.PI);
    ring.R = R;
    ring.rz = -R * 0.34;

    ringItems.forEach(function (el, i) {
      if (i < ring.slots) {
        el.style.display = '';
        el.style.setProperty('--ai', (i * ring.step).toFixed(3) + 'deg');
        setSpot(el, false);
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
    /* 정면 스포트 카드는 scale 1.17로 커지고 앞으로 나온다 — 그만큼 여유를 두고 앉힌다 */
    var bottom = R * Math.sin(t) * sN + (dgw / 2) * sN * 1.22;
    var top = -(R * Math.sin(t) * sF + (dgw / 2) * sF * 1.08);
    var padB = W >= 820 ? 34 : 14;
    var ry = H / 2 - bottom - padB;
    var minRy = 6 - top - H / 2;
    if (ry < minRy) ry = minRy;
    ring.ry = ry;

    stage.style.setProperty('--R', R.toFixed(1));
    stage.style.setProperty('--rz', ring.rz.toFixed(1) + 'px');
    stage.style.setProperty('--ry', ring.ry.toFixed(1) + 'px');
    ring.lastRot = null;
    ring.frontIdx = -1;
    ring.lastNear = -1;
    applyRing(true);
  }

  /* 프레임마다 하는 일은 딱 두 가지: 컨테이너 각도 한 번, 정면 슬롯이 바뀔 때 클래스 한 번 */
  function applyRing(force) {
    if (!ringIn) return;
    var near = clamp(Math.round(-ring.rot / ring.step), 0, ring.slots - 1);
    if (!force && ring.lastRot !== null && Math.abs(ring.rot - ring.lastRot) < 0.008 && near === ring.lastNear) return;
    ring.lastRot = ring.rot;
    ring.lastNear = near;
    ringIn.style.setProperty('--rot', ring.rot.toFixed(3) + 'deg');

    if (ring.frontIdx !== near) {
      var old = ringItems[ring.frontIdx];
      if (old) { old.classList.remove('is-front'); setSpot(old, false); }
      var cur = ringItems[near];
      if (cur) { cur.classList.add('is-front'); setSpot(cur, true); }
      ring.frontIdx = near;
      placeLightSoon(state.drag ? 140 : 60);
    }

    /* 깊이감 — 데스크톱에서만, 값이 실제로 바뀔 때만 쓴다 (모바일은 정적 비네트가 대신한다) */
    if (!MOB && !state.drag) {
      for (var i = 0; i < ring.slots; i++) {
        var el = ringItems[i];
        if (!el) continue;
        var a = ((i - near) * ring.step + 540) % 360 - 180;
        var q = Math.round((1 - Math.min(Math.abs(a), 150) / 150 * 0.46) * 40) / 40;
        if (el.__br !== q) { el.__br = q; el.style.setProperty('--br', q.toFixed(3)); }
      }
    }

    if (near !== ring.lastFocus) {
      ring.lastFocus = near;
      setFocus(mod(near), false);
    }
  }

  /* ── 02 SHELF ────────────────────────────────────────── */
  var shelf = { pos: N - 1, vel: 0, gap: 124, hole: 160, lift: 90, last: null, gapStep: 0 };

  /* 같은 값이면 DOM에 쓰지 않는다 — 스타일 재계산을 줄이는 핵심 */
  function setProp(el, k, v) {
    var c = el.__sv || (el.__sv = {});
    if (c[k] === v) return;
    c[k] = v;
    el.style.setProperty(k, v);
  }

  function layoutShelf() {
    var W = stage.clientWidth || 1200;
    var sd = parseFloat(getComputedStyle(views.shelf).getPropertyValue('--dgw')) || dgw;
    shelf.gap = sd * 0.47;
    /* 중앙 스포트 조명 앨범 바로 옆에 빈 칸 하나 — 양옆 앨범은 그 다음 칸부터 선다.
       좁은 화면에서는 무대 폭에 맞춰 빈 칸을 줄인다. */
    shelf.hole = Math.min(sd * 0.9, W * 0.24);
    /* 중앙 앨범이 더 위로 뜨면서도 스테이지 상단에 닿지 않을 만큼만 */
    shelf.lift = Math.min(sd * 0.44, (stage.clientHeight || 600) * 0.17);
    shelf.pos = clamp(shelf.pos, 0, N - 1);
    applyShelf(true);
  }

  function applyShelf(force, drag) {
    var changed = force || shelf.last === null || Math.abs(shelf.pos - shelf.last) > 0.0015;
    var focusIdx = clamp(Math.round(shelf.pos), 0, N - 1);
    for (var i = 0; i < N; i++) {
      var el = shelfItems[i];
      if (!el) continue;
      if (changed || force) {
        var d = i - shelf.pos;
        var ad = Math.abs(d);
        var sign = d < 0 ? -1 : 1;
        /* 빈 칸(hole) 하나를 건너뛰고 배치 — 중앙 앨범 양옆이 휑하게 트인다 */
        var x = d === 0 ? 0 : sign * (shelf.gap + shelf.hole + (ad - 1) * shelf.gap * 0.92);
        var ang = ad <= 1 ? -d * 52 : (d < 0 ? 1 : -1) * (52 + Math.min(ad - 1, 2) * 5);
        var near = Math.max(0, 1 - ad);
        setProp(el, '--xi', x.toFixed(2) + 'px');
        setProp(el, '--zi', (112 - Math.min(ad, 5) * 26).toFixed(1) + 'px');
        setProp(el, '--ang', ang.toFixed(2) + 'deg');
        setProp(el, '--br', (1 - Math.min(ad, 5) * 0.09).toFixed(3));
        /* 주연은 크게, 조연은 작게 — 스포트 받는 중앙만 확연히 뜬다 */
        setProp(el, '--py', (-shelf.lift * near).toFixed(1) + 'px');
        setProp(el, '--pz', (104 * near).toFixed(1) + 'px');
        setProp(el, '--ps', (0.64 + 0.48 * near).toFixed(3));
      }
      var f = (i === focusIdx);
      if (el.__front !== f) { el.__front = f; el.classList.toggle('is-front', f); }
      var z = f ? 12 : 1;
      if (el.__z !== z) { el.__z = z; el.style.zIndex = z; }
    }
    if (changed) shelf.last = shelf.pos;
    if (focusIdx !== shelf.lastFocus) {
      shelf.lastFocus = focusIdx;
      setFocus(focusIdx, false);
      placeLightSoon(state.drag ? 130 : 40);
    }
  }

  /* ── 선택(튀어나옴) ──────────────────────────────────── */
  function focusEl() {
    if (state.mode === 'ring') return ringItems[ring.slot] || null;
    if (state.mode === 'shelf') return shelfItems[Math.round(shelf.pos)] || null;
    return null;
  }

  /* 스포트는 따로 켜지 않는다 — 맨 앞 슬롯에 들어온 앨범이 곧 주인공이다 */
  var lightTimer = 0;
  function placeLightSoon(delay) {
    if (lightTimer) return;
    lightTimer = setTimeout(function () { lightTimer = 0; placeLight(); }, delay || 90);
  }

  /* 맨 앞 앨범만 크게·앞으로 — 뒤쪽 앨범은 작게 */
  function setSpot(el, on) {
    if (!el) return;
    setProp(el, '--ps', on ? '1.17' : '1');
    setProp(el, '--py', on ? (-dgw * 0.12).toFixed(1) + 'px' : '0px');
    setProp(el, '--pz', on ? '22px' : '0px');
  }

  function placeLight() {
    if (!light) return;
    if (state.mode === 'grid') { light.classList.remove('is-on'); return; }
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
  var detailTimer = 0, focusAt = 0;

  function scheduleDetail(delay) {
    if (detailTimer) return;
    detailTimer = setTimeout(function () { detailTimer = 0; renderDetail(); }, delay || 120);
  }
  function flushDetail() {
    if (detailTimer) { clearTimeout(detailTimer); detailTimer = 0; }
    renderDetail();
  }

  function setFocus(i, animate) {
    i = clamp(i, 0, N - 1);
    var changed = i !== state.focus;
    var now = Date.now();
    /* 링을 빠르게 돌리는 동안 상세 패널을 매 슬롯마다 다시 그리면 그 자리에서 끊긴다 */
    var spinning = !!state.drag || (now - focusAt) < 80;
    focusAt = now;
    state.focus = i;
    if (changed) {
      if (state.mode === 'ring') ring.lastFocus = clamp(Math.round(-ring.rot / ring.step), 0, ring.slots - 1);
      if (state.mode === 'shelf') shelf.lastFocus = clamp(Math.round(shelf.pos), 0, N - 1);
    }
    if (spinning) scheduleDetail(130); else flushDetail();
    if (state.mode === 'grid') {
      syncGrid();
      gridCells.forEach(function (c, k) { c.classList.toggle('is-focus', k === i); });
    }
    var cnt = document.getElementById('dg-i');
    if (cnt) cnt.textContent = String(i + 1).padStart(2, '0');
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
    /* 전체 보기에서는 무대가 스크롤을 가로채지 않는다 */
    if (m === 'grid') { endDragListeners(); state.drag = null; stopScrollMomentum(); }
    try { localStorage.setItem('ja_dg_mode', m); } catch (e) {}
    $$('.dg-mode', document).forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.dgMode === m));
    });
    [['ring', views.ring], ['shelf', views.shelf], ['grid', views.grid]].forEach(function (p) {
      p[1].classList.toggle('is-on', p[0] === m);
    });
    hideTip();
    if (m === 'shelf') shelf.pos = state.focus;
    ring.vel = 0; shelf.vel = 0;
    /* 그리드는 무대 높이가 내용에 맞게 바뀌고, 돌아올 때는 다시 고정 높이 기준으로 잰다 */
    relayout(true);
    if (m === 'grid') { views.grid.classList.add('is-in'); syncGrid(); }
    placeLight();
    var hint = $('#dg-hint');
    if (hint) {
      hint.innerHTML = m === 'ring' ? '<b>DRAG</b> 또는 <b>휠</b>로 링 회전'
        : m === 'shelf' ? '<b>DRAG</b> · <b>휠</b> · <b>← →</b> 로 서가 넘기기'
        : '<b>CLICK</b> 이면 바로 트랙리스트';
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
    if (on) placeLight();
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

  /* ── 입력 ──────────────────────────────────────────────
     touch-action: none + 포인터 캡처 + 3px 임계값.
     세로 제스처는 페이지 스크롤을 JS가 대신한다(관성 포함). */
  var scrollMomentum = { raf: 0 };

  function scrollingEl() { return document.scrollingElement || document.documentElement; }

  function startScrollMomentum(v) {
    if (!v || Math.abs(v) < 0.7) return;
    stopScrollMomentum();
    var el = scrollingEl();
    (function step() {
      v *= 0.95;
      if (Math.abs(v) < 0.45) { scrollMomentum.raf = 0; return; }
      el.scrollTop -= v * 16;
      scrollMomentum.raf = requestAnimationFrame(step);
    })();
  }
  function stopScrollMomentum() {
    if (scrollMomentum.raf) { cancelAnimationFrame(scrollMomentum.raf); scrollMomentum.raf = 0; }
  }

  function onPointerDown(e) {
    if (state.mode === 'grid') return;                 /* 전체 보기는 세로 스크롤 영역 */
    if (e.pointerType === 'mouse' && e.button != null && e.button !== 0) return;
    stopScrollMomentum();
    state.moved = 0;
    var t = e.target.closest ? e.target.closest('.dg-item') : null;
    state.drag = {
      id: e.pointerId,
      x0: e.clientX, y0: e.clientY, t0: Date.now(), moved: 0, axis: null,
      touch: e.pointerType !== 'mouse',
      rot0: ring.rot, pos0: shelf.pos, item: t,
      last: e.clientX, lastY: e.clientY, lastT: Date.now(), vx: 0, vy: 0
    };
    if (views.ring) views.ring.classList.add('is-drag');
    if (views.shelf) views.shelf.classList.add('is-drag');
    /* 손가락이 무대 밖으로 나가도 move/up을 계속 받는다 */
    try { if (stage.setPointerCapture && e.pointerId != null) stage.setPointerCapture(e.pointerId); } catch (err) {}
    stage.addEventListener('pointermove', onPointerMove, { passive: false });
    stage.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointercancel', onPointerUp);
    stage.addEventListener('touchmove', onTouchMove, { passive: false });
    if (e.pointerType !== 'mouse' && e.cancelable) e.preventDefault();
  }

  function onTouchMove(e) {
    if (!state.drag) return;
    if (e.cancelable) e.preventDefault();
  }

  function endDragListeners() {
    stage.removeEventListener('pointermove', onPointerMove);
    stage.removeEventListener('pointerup', onPointerUp);
    stage.removeEventListener('pointercancel', onPointerUp);
    stage.removeEventListener('touchmove', onTouchMove);
    if (views.ring) views.ring.classList.remove('is-drag');
    if (views.shelf) views.shelf.classList.remove('is-drag');
  }

  function onPointerMove(e) {
    var d = state.drag;
    if (!d) return;
    if (d.id != null && e.pointerId != null && e.pointerId !== d.id) return;
    var now = Date.now();
    var dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    var stepX = e.clientX - d.last, stepY = e.clientY - d.lastY;
    var dtm = Math.max(8, now - d.lastT);
    d.last = e.clientX; d.lastY = e.clientY; d.lastT = now;
    d.moved = Math.max(d.moved, Math.abs(dx) + Math.abs(dy));

    if (!d.axis) {
      if (d.moved < 3) return;                          /* 3px만 움직여도 바로 방향을 잡는다 */
      d.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      if (d.axis === 'y') return;
      hideTip();
    }

    if (d.axis === 'y') {
      /* 세로 제스처 — 브라우저 대신 페이지를 스크롤한다 */
      d.vy = (stepY / dtm) * 16;
      scrollingEl().scrollTop -= stepY;
      if (e.cancelable) e.preventDefault();
      return;
    }

    hideTip();
    var K = d.touch ? 0.62 : 0.3;
    if (state.mode === 'ring') {
      d.vx = (stepX / dtm) * 16 * K;
      var r0 = d.rot0 + dx * K;
      var lo = -(ring.slots - 1) * ring.step;
      if (r0 > 0) r0 *= 0.32;
      else if (r0 < lo) r0 = lo + (r0 - lo) * 0.32;
      ring.rot = r0;
    } else if (state.mode === 'shelf') {
      d.vx = (stepX / dtm) * 16 / shelf.gap;
      var p0 = d.pos0 - dx / shelf.gap;
      if (p0 < 0) p0 *= 0.34;
      else if (p0 > N - 1) p0 = (N - 1) + (p0 - (N - 1)) * 0.34;
      shelf.pos = p0;
    }
    /* 실제 스타일 쓰기는 rAF 루프 한 곳에서만 */
    if (e.cancelable) e.preventDefault();
    kick();
  }

  function onPointerUp(e) {
    var d = state.drag;
    if (d && e && d.id != null && e.pointerId != null && e.pointerId !== d.id) return;
    endDragListeners();
    state.drag = null;
    if (!d) return;
    try { if (stage.releasePointerCapture && d.id != null) stage.releasePointerCapture(d.id); } catch (err) {}
    state.moved = d.moved;

    if (d.axis === 'y') { startScrollMomentum(d.vy); return; }

    var quick = Date.now() - d.t0 < 620;
    if (d.moved < 9 && quick) {
      var it = d.item;
      if (it) handleItemTap(it);
      return;
    }

    if (state.mode === 'ring') {
      ring.vel = clamp(d.vx * (d.touch ? 1.7 : 1.1), -22, 22);
      var k = clamp(Math.round(-ring.rot / ring.step), 0, ring.slots - 1);
      ring.slot = k;
      setFocus(mod(k), true);
    } else if (state.mode === 'shelf') {
      shelf.vel = clamp(d.vx * 9, -0.7, 0.7);
      var k2 = clamp(Math.round(shelf.pos), 0, N - 1);
      setFocus(k2, true);
    }
    kick();
  }

  function handleItemTap(it) {
    var i = +it.dataset.i;
    hideTip();
    if (state.mode === 'ring') {
      /* 뒤쪽 앨범을 누르면 그 자리로 스냅 — 맨 앞에 오는 순간 스포트가 켜진다.
         맨 앞 앨범을 누르면 기다림 없이 바로 트랙리스트. */
      if (+it.dataset.s !== ring.slot) {
        ring.slot = clamp(+it.dataset.s, 0, ring.slots - 1);
        ring.vel = 0;
        setFocus(i, true);
        kick();
        return;
      }
      toggleTracks(!state.open);
      return;
    }
    if (state.mode === 'shelf') {
      if (Math.round(shelf.pos) !== i) { shelf.vel = 0; setFocus(i, true); kick(); return; }
      toggleTracks(!state.open);
      return;
    }
    if (state.focus !== i) { setFocus(i, true); return; }
    toggleTracks(!state.open);
  }

  function onWheel(e) {
    if (state.mode === 'grid') return;                 /* 그리드 스크롤은 브라우저에 맡긴다 */
    var horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (!horizontal && !e.shiftKey) return;
    var dv = horizontal ? e.deltaX : e.deltaY;
    if (!dv) return;
    e.preventDefault();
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

  /* ── 레이아웃 갱신 (iOS 주소창 높이 변화 같은 잦은 resize는 건너뛴다) ── */
  var lastW = 0, lastH = 0;

  function relayout(force) {
    var w = stage.clientWidth, h = stage.clientHeight;
    if (!force && w === lastW && Math.abs(h - lastH) < 96) return;
    lastW = w; lastH = h;
    setPerf();
    measure();
    layoutRing();
    layoutShelf();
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

    /* 그리드는 드래그 대신 클릭 — 카드를 누르면 바로 상세·트랙리스트 */
    if (views.grid) {
      views.grid.addEventListener('click', function (e) {
        if (state.mode !== 'grid') return;
        var cell = e.target.closest ? e.target.closest('.dg-gcell') : null;
        if (cell) handleItemTap(cell);
      });
    }

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.setAttribute('tabindex', '0');
    stage.addEventListener('keydown', onKey);

    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function () { relayout(false); });
      ro.observe(stage);
    }
    window.addEventListener('resize', function () { relayout(false); });

    /* PC ↔ 모바일 전환은 창 크기가 그대로여도 레이아웃·페인트 등급이 바뀐다 */
    if (window.MutationObserver) {
      new MutationObserver(function () { relayout(true); })
        .observe(document.body, { attributes: true, attributeFilter: ['data-view'] });
    }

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
