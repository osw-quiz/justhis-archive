/* ──────────────────────────────────────────────────────────────
   02 / DISCOGRAPHY — 링 · 스파인 셀프 · 전체 보기
   · 01 RING   화면 밖으로 나가는 방사형 3D 링 (IMG_1682 · unveil)
   · 02 SHELF  대칭 커버플로우 스파인 선반 (IMG_1683)
   · 03 GRID   전체 보기
   · 음반은 진짜 3D 박스 — 두께·스파인·개구부·상하 엣지, 뒷면도 커버
   · 링은 360° 무한 순환 — 마지막 앨범에서 다음으로 넘기면 첫 앨범으로 이어진다
   · 셸프는 순환하지 않는 '한 덱' — 01 … 13 이 처음과 끝으로 분명히 있고,
     양옆 |← · →| 버튼으로 처음/끝 앨범으로 바로 건너뛴다
   · 정면 스포트 앨범만 셸프처럼 위로 떠오르고 커지며 조명을 받는다 (나머지는 작게)
   · 링 카드는 스포트 배율만큼 크게 깔고 1/K 로 줄여 그린다 — 스포트 앨범이 배율 1로
     래스터돼 확대된 화면에서도 쨍하다 (비트맵을 늘리지 않는다)
   · 링 전체 크기는 무대에 실제로 재어 맞춘다 — 위·아래 어느 쪽도 잘리지 않는다
   · 세로 스크롤은 브라우저 기본(touch-action: pan-y)에 맡긴다 — JS가 페이지를 밀지 않는다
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
  var layoutBusy = false;

  /* ── 공통 ────────────────────────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* 문장 단위로 줄을 떨어뜨린다 — PC 상세 패널의 앨범 소개가 문장 중간에서
     어색하게 꺾이거나 마지막 한 낱말만 다음 줄로 떨어지지 않게. 너무 짧은
     앞 문장(예: "정규 2집.")은 다음 문장과 붙여 둔다. */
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

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function mod(i) { return ((i % N) + N) % N; }
  function wrapMod(i, m) { return ((i % m) + m) % m; }

  function luminance(hex) {
    var h = String(hex || '').replace('#', '');
    if (h.length !== 6) return 0;
    var r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  /* 두께 — 전 음반 공통 6px. CD 자켓 두께로 통일해 슬림하게 세운다 */
  function thickness(r) {
    return 6;
  }

  function objHTML(r) {
    var pal = r.pal || {};
    var th = thickness(r);
    var spineCol = r.form === 'lp' ? ((r.lp && r.lp.color) || '#171717')
      : (r.form === 'cd' ? '#d9dde0' : '#1c1c1c');
    var lum = luminance(spineCol);
    var tx = (r.form === 'cd') ? '#14161a' : (lum > 0.55 ? 'rgba(10,10,10,.88)' : 'rgba(255,255,255,.88)');
    /* 두께는 v142 그대로 — layout 이 아니라 '화면 픽셀'로 잡는다.
       옆면은 3D 로 돌아서 있어 카드의 scale(--ps)을 받지 않으므로, 여기에 --k 를 곱하면
       화면에서만 두꺼운 벽돌이 되고 옆으로 선 카드가 두꺼운 막대로 떠 보인다 */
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
      /* 링·셸프 커버는 eager + sync — 돌리는 순간 빈 카드가 뜨지 않게(init 에서 미리 디코드) */
      '<span class="dg-f dg-front"><img src="' + r.cover + '" alt="' + esc(r.title + ' — ' + r.artist) +
      '" loading="eager" decoding="sync" draggable="false" width="900" height="900"></span>' +
      '</span>';
  }

  /* 링 바퀴 — 음반 13장을 LAPS 바퀴만큼 돌려 깐다 (39장이 링 둘레를 채운다)
     v145i — 4바퀴(52장)는 앞쪽 카드를 벌렸을 때 옆이 너무 빽빽했다. 한 바퀴 줄인
     3바퀴(39장)로 밀도를 낮춘다. 모바일은 링 모드 자체가 없어졌다(RING_MOB_LAPS 는 예비). */
  var LAPS = 3;
  function ringPool() {
    var out = [];
    for (var n = 0; n < LAPS; n++) out = out.concat(REL);
    return out;
  }

  /* ── 커버 프리로드 ─────────────────────────────────────
     링을 빠르게 돌리면 카드가 교체되며 커버 디코드가 밀린다. 13장을 미리 받아
     전부 디코드해 두면 어떤 속도로 돌려도 커버가 즉시 뜬다. */
  var warmed = [];
  function warmCovers() {
    REL.forEach(function (r) {
      if (!r.cover) return;
      var img = new Image();
      img.decoding = 'sync';
      img.src = r.cover;
      warmed.push(img);
      if (img.decode) { img.decode().catch(function () {}); }
    });
  }

  /* ── DOM ─────────────────────────────────────────────── */
  var views = {};
  var light, detail, tracksBox;
  var ringIn, ringItems = [], shelfItems = [], gridCells = [], tipEl;

  function build() {
    stage.innerHTML =
      '<div class="dg-view dg-ring" id="dg-ring"><div class="dg-ring-in" id="dg-ring-in">' +
      '<div class="dg-ring-floor" aria-hidden="true"></div><div class="dg-ring-orbit" aria-hidden="true"></div>' +
      ringPool().map(function (r, i) {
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
      '</div>' +
      /* 처음·끝으로 점프 — 한 덱(01…13)의 양 끝으로 바로 건너뛴다 */
      '<div class="dg-jumps">' +
        '<button class="dg-jump is-first" type="button" data-jump="first" aria-label="처음 앨범으로" title="처음 앨범(01)으로">' +
          '<span class="dg-jump-g" aria-hidden="true">|←</span><em>처음으로</em></button>' +
        '<button class="dg-jump is-last" type="button" data-jump="last" aria-label="마지막 앨범으로" title="마지막 앨범(13)으로">' +
          '<em>끝으로</em><span class="dg-jump-g" aria-hidden="true">→|</span></button>' +
      '</div></div>' +

      '<div class="dg-view dg-grid" id="dg-grid"><div class="dg-grid-in">' +
      REL.map(function (r, i) {
        return '<div class="dg-gcell dg-item" data-i="' + i + '" role="button" tabindex="0" aria-label="' +
          esc(r.title + ', ' + r.year) + '"><span class="dg-gcell-art"><img src="' + r.cover +
          '" alt="' + esc(r.title + ' — ' + r.artist) + '" loading="lazy" decoding="async" style="transition-delay:' + (i * 26) + 'ms"><span class="dg-gform">' +
          esc(TYPE[r.kind] || r.kind) + '</span></span><span class="dg-gcell-meta"><span>' + r.year + '</span><span>' +
          esc(FORM[r.form]) + '</span></span><span class="dg-gcell-t">' + esc(r.title) + '</span></div>';
      }).join('') +
      '</div></div>' +

      '<div class="dg-ringfade" aria-hidden="true"></div>' +

      '<div class="dg-tip" id="dg-tip" role="status">CLICK FOR TRACKS<em>누르면 수록곡</em></div>';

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
    views.shelfIn = $('#dg-shelf-in');
    ringItems = $$('.dg-ritem', views.ring);
    shelfItems = $$('.dg-sitem', views.shelf);
    gridCells = $$('.dg-gcell', views.grid);
    light = document.getElementById('dg-light');
    tipEl = document.getElementById('dg-tip');
    detail = document.getElementById('dg-detail');
    tracksBox = document.getElementById('dg-tracks');

    /* 조명 — 무대 바깥(.dg-stagewrap)의 2D 레이어. 무대는 overflow: clip 이라
       안에 두면 위아래가 뚝 잘린다. 카드·궤도는 무대(z-index 1) 안에 있으므로
       조명이 앨범 앞면을 덮을 수 없다. */
    if (!light || !light.parentNode) {
      var lw0 = document.createElement('div');
      lw0.className = 'dg-light';
      lw0.id = 'dg-light';
      lw0.setAttribute('aria-hidden', 'true');
      lw0.innerHTML = '<i class="dg-l-air"></i><i class="dg-l-warm"></i>' +
        '<i class="dg-l-cool"></i><i class="dg-l-core"></i>';
      wrap.insertBefore(lw0, stage);
      light = lw0;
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
  /* 정면 스포트: 셸프처럼 위로 떠오르고 커진다 / 나머지는 작게 */
  var SPOT_PS_PC = 1.92;   /* 정면 앨범 확대 배율 — PC */
  /* v143 — 모바일 링은 카드·궤도를 함께 줄이고, 스포트 앨범은 화면상 크기를 v142와
     똑같이(약 232px) 유지한다. 카드가 88px 이므로 배율을 그만큼 올려 상쇄한다. */
  /* v145h — 모바일도 앞쪽 카드를 스포트 앨범 간격만큼 좌우로 벌린다. 3바퀴(39장)를 깔면
     벌린 자리 옆에서 다시 빽빽하게 뭉쳐 보이므로 한 바퀴 줄여 26장으로 돌린다. */
  var RING_MOB_LAPS = 2;   /* 모바일 링 바퀴 수 — 앞쪽을 벌리면 3바퀴(39장)는 옆이 빽빽해 보인다 */
  /* 링 카드 한 변은 화면 폭에 맞춘다 — 430 무대에서 88px, 393 폰에서 약 81px.
     이러면 어떤 폰 폭에서도 링 좌우 양끝이 화면 안에 들어온다(여백 약 10px). */
  var RING_MOB_FIT = 0.206;
  var SPOT_PX_MOB = 232;   /* 스포트 앨범의 화면상 한 변 — v142와 같게 유지 */
  var spotFixMob = 1;      /* 실측으로 한 번 보정하는 배율 */
  var RING_MOB_R = 0.92;   /* 모바일 궤도 반경 배율 — 좌우 가장자리에서 잘리지 않게 */
  /* PC 스포트 배율 확인용(미리보기 전용) — ?spotl=1.6 처럼 넘기면 그 값으로 그린다 */
  (function () {
    var m = /[?&]spotl=([0-9]*\.?[0-9]+)/.exec(location.search);
    if (m) { var v = parseFloat(m[1]); if (v > 0.5 && v < 4) SPOT_PS_PC = v; }
  })();
  var SPOT_Y_PC = 0.47;    /* 스포트 앨범 중심이 놓일 무대 높이 비율 (무대 정가운데보다 살짝 위) */
  var SPOT_Y_MOB = 0.31;
  var FRONT_LIFT = 0.56;   /* dgw 대비 위로 뜨는 높이 (여기에 정렬 보정이 더해진다) */
  var FRONT_PUSH = 0.88;   /* dgw 대비 앞으로 나오는 깊이 — 옆 카드가 관통하지 못하는 거리 */
  var NEAR_PS = 0.9;       /* 정면 바로 옆 */
  var FAR_PS = 0.72;       /* 뒤쪽 */
  /* 뒤쪽 소멸 페이드 — 이 각도에서 내려가기 시작해 저 각도에서 완전히 투명 */
  var FADE_FROM_DEG = 116, FADE_TO_DEG = 165;

  var ring = {
    rot: 0, vel: 0, target: 0, R: 900, rz: -270, ry: 0,
    slots: N * 2, step: 360 / (N * 2), dgw: 200, basis: N * 2,
    front: -1, frontEl: null, lastRot: null, lastNear: -1, idle: false, degPerPx: 0.1,
    spotAdj: 0,          /* 스포트 앨범을 무대 정중앙(모바일은 위쪽)에 앉히는 3D Y 보정 */
    k: 1,                /* 카드 DOM 배율 — 스포트 앨범이 화면상 배율 1로 래스터되게 */
    hold: null,          /* 클릭·버튼으로 정한 목표 슬롯 — 도착 전까지 이 칸이 스포트를 받는다 */
    frontAt: 0,          /* 마지막으로 정면 슬롯이 바뀐 시각 — 잦은 교체면 전환을 끈다 */
    burst: false,        /* 정면이 0.3초 안에 연달아 바뀌는 중(빠른 회전) */
    burstT: 0,
    spotHalf: 150        /* 스포트 앨범의 화면상 반폭(px) — 옆 카드를 이만큼 밖으로 밀어 벌린다 */
  };

  function ringPos() { return -ring.rot / ring.step; }

  function ringAlign(album, posHint) {
    /* item i 의 앨범 = i % N — 같은 앨범이 slots/N 개 그려져 있으므로 가장 가까운 사본을 고른다 */
    var best = album, bd = Infinity;
    for (var n = 0; n * N < ring.slots; n++) {
      var s = album + n * N;
      var d = Math.abs(s - posHint);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  function setRingGeom(w) {
    /* w = 화면상 카드 한 변(px). 링 기하·원근은 전부 이 값으로 잡는다.
       카드 DOM 은 스포트 배율(K)만큼 크게 깔고 모든 카드를 1/K 로 줄여 그린다.
       → 정면 스포트 앨범은 배율 1로 그려진다. 작은 카드를 늘려 그리지 않으므로
         PC(1.92배)·모바일(2.6배) 모두에서 커버가 뭉개지지 않는다. */
    ring.dgw = w;
    ring.k = MOB ? clamp(SPOT_PX_MOB / Math.max(40, w), 1.2, 4) : SPOT_PS_PC;
    if (views.ring) {
      views.ring.style.setProperty('--dgw', w.toFixed(2) + 'px');
      views.ring.style.setProperty('--k', ring.k.toFixed(3));
    }
    /* 반지름은 '기준 바퀴(basis)'로만 정한다 — 바퀴를 더 깔아도 링 크기·구도는 그대로,
       둘레에 앨범이 더 촘촘하게 서는 것만 달라진다 */
    ring.R = Math.max(120, w * 1.06 * ring.basis / (2 * Math.PI)) * (MOB ? RING_MOB_R : 1);
    ring.rz = -ring.R * 0.34;
    stage.style.setProperty('--R', ring.R.toFixed(1));
    stage.style.setProperty('--rz', ring.rz.toFixed(1) + 'px');
  }

  function ringBox() {
    var sr = stage.getBoundingClientRect();
    var top = Infinity, bottom = -Infinity;
    for (var i = 0; i < ring.slots; i++) {
      var el = ringItems[i];
      if (!el || el.style.display === 'none') continue;
      /* 실제로 그려지는 카드는 .dg-pop (스포트 확대·리프트 포함) — 아이템 박스로 재면 잘림을 놓친다 */
      var card = el.querySelector('.dg-pop') || el;
      var b = card.getBoundingClientRect();
      if (!b.width && !b.height) continue;
      var t = b.top - sr.top, bt = b.bottom - sr.top;
      if (t < top) top = t;
      if (bt > bottom) bottom = bt;
    }
    if (!isFinite(top)) { top = 0; bottom = 0; }
    return { top: top, bottom: bottom, h: bottom - top };
  }

  function layoutRing() {
    var W = stage.clientWidth || 1200;
    var H = stage.clientHeight || 660;
    var basis = N * (W >= 820 ? 2 : 1);
    var keepAlbum = mod(ring.front >= 0 ? ring.front : state.focus, N);

    ring.basis = basis;
    /* 스포트 정렬 보정은 매 레이아웃에서 새로 잡는다 — 이전 값이 남으면
       측정 상자가 위로 부풀어 여백 보정이 발산한다 */
    ring.spotAdj = 0;
    /* 모바일은 순환덱을 한 바퀴 줄인다(39장) — 좁은 화면에서 카드가 과하게 빽빽하지 않게 */
    ring.slots = N * (MOB ? RING_MOB_LAPS : LAPS);
    ring.step = 360 / ring.slots;

    /* 이전 레이아웃의 스포트 클래스를 먼저 닦는다 — 두 장이 동시에 정면이 되면 안 된다 */
    ringItems.forEach(function (el) { el.classList.remove('is-front'); });
    ring.front = -1;
    ring.frontEl = null;

    ringItems.forEach(function (el, i) {
      if (i < ring.slots) {
        el.style.display = '';
        el.style.setProperty('--ai', (i * ring.step).toFixed(3) + 'deg');
      } else {
        el.style.display = 'none';
      }
    });

    var base = MOB ? clamp(Math.round(W * RING_MOB_FIT), 56, 104)
                   : (parseFloat(getComputedStyle(stage).getPropertyValue('--dgw')) || 200);
    var avail = Math.max(120, H - (MOB ? 14 : 26));
    var w = base;
    var box = null;

    layoutBusy = true;
    stage.classList.add('is-measuring');
    ring.ry = 0;
    stage.style.setProperty('--ry', '0px');

    /* 무대 높이에 실제로 맞출 때까지 카드 크기를 줄여 본다 — 잘림 없음 보장 */
    for (var pass = 0; pass < 4; pass++) {
      setRingGeom(w);
      ringItems.forEach(function (el) { el.__sv = {}; });
      spotRing();
      applyRing(true);
      box = ringBox();
      if (box.h <= avail) break;
      w = Math.max(36, w * (avail / box.h) * (pass === 3 ? 1 : 0.998));
    }

    /* 위·아래 여백을 고르게 앉힌다 */
    if (box) {       var shift = ((H - box.bottom) - box.top) / 2;
      ring.ry = shift;
      stage.style.setProperty('--ry', shift.toFixed(1) + 'px');
      for (var c = 0; c < 4; c++) {
        var b2 = ringBox();
        var overTop = 2 - b2.top;              /* 위가 잘리면 내린다 */
        var overBottom = b2.bottom - (H - 2);  /* 아래가 잘리면 올린다 */
        var over = overTop > 0 ? overTop : (overBottom > 0 ? -overBottom : 0);
        if (over === 0) break;
        ring.ry += over * 0.9;
        stage.style.setProperty('--ry', ring.ry.toFixed(1) + 'px');
      }
      /* 바닥 그림자(.dg-ring-floor)는 카드 상자보다 아래까지 퍼진다 — 무대 밑선에
         닿아 잘리지 않도록 그림자의 아래끝(+블러 여유)을 재서 링을 통째로 올린다.
         위쪽 여유를 넘지 않는 만큼만 올린다(위가 잘리면 안 된다). */
      var fl = $('.dg-ring-floor', views.ring);
      if (fl) {
        var FLOOR_PAD = 40;    /* 그림자 블러(34px) + 여유 */
        for (var f2 = 0; f2 < 3; f2++) {
          var sr2 = stage.getBoundingClientRect();
          var fb2 = fl.getBoundingClientRect();
          var overF = (fb2.bottom - sr2.top) + FLOOR_PAD - H;
          if (overF <= 0.5) break;
          var topGap = Math.max(0, ringBox().top - 2);
          var move = Math.min(overF, topGap);
          if (move <= 0.5) break;
          ring.ry -= move;
          stage.style.setProperty('--ry', ring.ry.toFixed(1) + 'px');
        }
      }
    }
    /* 모바일 — 링 궤도 자체를 아래로 내려 스포트 앨범과 확실히 분리한다
       (스포트 앨범은 위쪽 정중앙에 크게 뜨고, 링은 그 아래에서 돈다).
       내린 만큼은 아래 alignSpot() 이 스포트 앨범을 다시 제자리에 올린다. */
    if (MOB) {
      ring.ry += H * 0.17;
      stage.style.setProperty('--ry', ring.ry.toFixed(1) + 'px');
    }

    /* 스포트 앨범은 모바일에서 화면상 크기를 v142(232px)로 고정한다 —
       링 카드가 폰 폭에 따라 달라져도 마지막에 실측으로 한 번 보정한다. */
    spotFixMob = 1;

    /* 스포트 앨범을 링 영역 정중앙(모바일은 위쪽 정중앙)에 앉힌다 */
    alignSpot();

    stage.classList.remove('is-measuring');
    layoutBusy = false;

    /* 지금 보던 앨범을 유지한 채 각도 앉히기 */
    var align = ringAlign(keepAlbum, ringPos());
    ring.rot = -align * ring.step;
    ring.target = align;
    ring.degPerPx = 57.2958 / Math.max(200, ring.R * (persp / Math.max(120, persp - (ring.rz + ring.R))));

    ring.lastRot = null;
    ring.lastNear = -1;
    ring.front = -1;
    ring.frontEl = null;
    ringItems.forEach(function (el) { el.classList.remove('is-front'); });
    spotRing();
    applyRing(true);
    /* 최종 각도까지 앉힌 뒤 스포트 앨범 크기를 실측 보정하고 다시 세로 정렬 */
    if (MOB) { calibrateSpot(); alignSpot(); }
    spotRing();
    applyRing(true);
    /* 스포트 앨범의 화면 폭을 재서 옆 카드를 벌리는 기준으로 쓴다 */
    measureSpotWidth();
    spotRing();
    applyRing(true);
    ringSpread();
    flushDetail();
  }

  /* 정면 스포트 앨범의 화면상 반폭 — 앞쪽 링 카드를 이 폭의 바깥으로 밀어낸다.
     배율·원근은 뷰포트마다 달라서 계산식보다 실제 그려진 사각형이 정확하다(레이아웃 때 1회). */
  function measureSpotWidth() {
    var card = ring.frontEl && ring.frontEl.querySelector('.dg-pop');
    if (!card) return;
    /* 전환을 끈 채로 재야 중간값(작은 크기)을 쓰지 않는다 */
    stage.classList.add('is-measuring');
    var b = card.getBoundingClientRect();
    stage.classList.remove('is-measuring');
    if (b.width > 20) ring.spotHalf = b.width / 2;
  }

  /* 모바일 스포트 앨범의 화면상 크기를 v142와 같게 맞춘다(실측).
     전환을 끈 상태에서 재야 중간값을 재지 않는다. */
  function calibrateSpot() {
    if (!MOB || !ring.frontEl) return;
    stage.classList.add('is-measuring');
    for (var pass = 0; pass < 3; pass++) {
      var card = ring.frontEl.querySelector('.dg-pop');
      if (!card) break;
      var w = card.getBoundingClientRect().width;
      if (!w) break;
      if (Math.abs(w - SPOT_PX_MOB) < 1.5) break;
      spotFixMob *= SPOT_PX_MOB / w;
      ringItems.forEach(function (el) { el.__sv = {}; });
      spotRing();
      applyRing(true);
    }
    stage.classList.remove('is-measuring');
  }

  /* 스포트 앨범을 무대 기준 정위치(PC 정중앙 · 모바일 위쪽 정중앙)에 앉힌다.
     링의 기울기·원근·리프트가 얽혀 계산으로는 어긋나므로, 실제 그려진 카드의
     화면 좌표를 재서 3D Y 보정값을 몇 번에 걸쳐 맞춘다(측정 중 전환은 꺼져 있다). */
  function alignSpot() {
    if (!ring.frontEl) return;
    var fracY = MOB ? SPOT_Y_MOB : SPOT_Y_PC;
    var k = Math.max(0.55, Math.cos(tilt * Math.PI / 180));
    for (var pass = 0; pass < 5; pass++) {
      var card = ring.frontEl.querySelector('.dg-pop');
      if (!card) return;
      var sr = stage.getBoundingClientRect();
      var cb = card.getBoundingClientRect();
      if (!cb.height) return;
      var want = sr.top + sr.height * fracY;
      var dy = (cb.top + cb.height / 2) - want;
      if (Math.abs(dy) < 1) return;
      ring.spotAdj -= dy / k;
      ringItems.forEach(function (el) { el.__sv = {}; });
      spotRing();
      applyRing(true);
    }
  }

  /* 정면에 가까운 앨범만 셸프처럼 뜨고 커진다 — 나머지는 작게 */
  function spotRing() {
    if (!ring.dgw) return;
    var slots = ring.slots, d0 = ring.dgw, K = ring.k || 1, front = ring.front < 0 ? 0 : ring.front;
    /* 밀도를 예전 슬롯 기준으로 환산 — 바퀴가 늘어도 스포트 계단이 같게 보인다 */
    var dens = slots / (ring.basis || slots);
    var full = !MOB;
    for (var i = 0; i < slots; i++) {
      var el = ringItems[i];
      if (!el || el.style.display === 'none') continue;
      var raw = Math.abs(i - front);
      if (raw > slots / 2) raw = slots - raw;
      /* 부호 있는 칸 거리 — 정면 기준 왼쪽(-) / 오른쪽(+) */
      var ad = raw / dens;
      var ps, py, pz, br, op;
      /* 정면 판정은 '실제 슬롯 거리'로 — 밀도 환산값으로 하면 옆 카드까지 스포트를 받는다 */
      if (raw < 0.5) {
        /* 앞으로 크게 나와 세워 둔다 — 옆 카드(반폭 ≈ 0.45·dgw)보다 반드시 앞이라
           어떤 카드도 정면 앨범을 관통하거나 가리지 않는다.
           py 에는 무대 기준 정렬 보정(spotAdj)을 더해 링 영역 정중앙(모바일은 위쪽)에 앉힌다 */
        ps = (MOB ? (SPOT_PX_MOB / d0) * spotFixMob : SPOT_PS_PC) / K;
        py = -d0 * FRONT_LIFT + ring.spotAdj;
        pz = d0 * FRONT_PUSH; br = 1;
        op = 1;
      } else {
        var f = Math.min(1, (ad - 1) / 2.4);
        ps = (NEAR_PS + (FAR_PS - NEAR_PS) * f) / K;
        py = 0; pz = 0;
        br = Math.max(0.6, 0.94 - Math.min(ad, 6) * 0.045);
        /* 뒤쪽 카드는 9시·3시 방향까지 그대로 보이고(흐릿하게), 그 뒤로는 넓게
           서서히 사라져 12시(정면 반대쪽) 부근에서 완전히 0 이 된다.
           v145i — 예전에는 150°→170°(약 20°)에서 급히 꺼져 11시·1시 근처에서
           카드가 뚝 사라지는 것처럼 보였다. 116°부터 완만하게 내려가 165°에서 0 이
           되는 smoothstep 으로 넓혀, 뒤로 돌아간 카드가 녹아들었다가 반대편에서
           자연스럽게 나타난다. */
        var ang = raw * ring.step;                                /* 0° 정면 · 180° 맨 뒤 */
        var ft = clamp((FADE_TO_DEG - ang) / (FADE_TO_DEG - FADE_FROM_DEG), 0, 1);
        op = ft * ft * (3 - 2 * ft);
      }
      /* 뒤 반구 — 은은한 피사계 심도 블러. PC(perf=full)에서만 건다 */
      var bl = 0;
      if (full && raw >= 0.5) {
        var depth2 = Math.cos(raw * ring.step * Math.PI / 180);
        if (depth2 < 0.18) {
          var kk = Math.min(1, (0.18 - depth2) / 0.62);
          bl = Math.round(kk * d0 * 0.09 * 4) / 4;   /* 0.25px 단위 */
        }
      }
      setProp(el, '--ps', ps.toFixed(3));
      setProp(el, '--py', py.toFixed(1) + 'px');
      setProp(el, '--pz', pz.toFixed(1) + 'px');
      /* 모바일 lite 는 밝기·블러 필터를 끄므로 두 변수는 쓰지 않는다 (쓰기 수 절반) */
      if (full) setProp(el, '--br', br.toFixed(3));
      if (full) setProp(el, '--blur', bl.toFixed(2) + 'px');
      setProp(el, '--op', op.toFixed(3));
    }
    /* 좌우로 벌리는 거리는 각도에 따라 매 프레임 달라진다 — 여기서 한 번 더 맞춘다 */
    ringSpread();
  }

  /* 링 카드를 스포트 앨범 좌우 바깥으로 밀어 벌리는 거리(--sx).
     연속 각도(posR)로 계산하므로 돌리는 동안 카드가 미끄러지듯 벌어지고,
     정면에 정확히 선 앨범은 sx 가 0 이 되어 무대 정중앙에 앉는다.
     front 가 바뀌는 순간에만 계산하던 예전 방식은 회전이 멈춘 뒤에도 카드가
     벌어진 채로 굳어 스포트 앨범을 옆으로 밀어 놓았다 — 매 프레임 다시 그린다. */
  function ringSpread() {
    var slots = ring.slots, d0 = ring.dgw || 100;
    if (!slots) return;
    var spreadA = Math.max(0, (ring.spotHalf || d0 * 1.2) + d0 * 0.30 - d0 * 0.62);
    /* 모바일은 스포트 앨범(232px)이 링 지름(약 320px)에 맞먹어 그 폭을 그대로 쓰면
       앞쪽 카드가 링 밖으로 날아가 바닥이 텅 빈다 — 링 반지름에 맞춰 짧게 잡는다 */
    if (MOB) spreadA = Math.min(spreadA, ring.R * 0.30);
    var posR = ringPos();
    /* 벌어지는 구간은 '각도'로 잡는다 — 바퀴 수(슬롯 밀도)가 달라도 같은 모양 */
    var FULL_DEG = 34, TAPER_DEG = 92;
    for (var i = 0; i < slots; i++) {
      var el = ringItems[i];
      if (!el || el.style.display === 'none') continue;
      var sdC = i - posR;
      if (sdC > slots / 2) sdC -= slots; else if (sdC < -slots / 2) sdC += slots;
      var ang = Math.abs(sdC) * ring.step;
      var sx = 0;
      if (spreadA > 0 && ang > 0.4) {
        /* 앞쪽 몇 장은 같은 거리만큼 통째로 밖으로 — 칸 사이 간격은 그대로 두어
           카드가 서로 뭉치지 않고, 링이 정면에서 양옆으로 열린다 */
        var fall = Math.max(0, Math.min(1, 1 - (ang - FULL_DEG) / (TAPER_DEG - FULL_DEG))) *
                   Math.min(1, ang / 8);
        sx = (sdC < 0 ? -1 : 1) * spreadA * fall;
      }
      setSx(el, sx);
    }
  }

  /* 같은 값이면 쓰지 않는다 — 매 프레임 불러도 DOM 비용이 거의 들지 않게 */
  function setSx(el, v) {
    var c = el.__sx;
    if (c !== undefined && Math.abs(c - v) < 0.06) return;
    el.__sx = v;
    el.style.setProperty('--sx', v.toFixed(1) + 'px');
  }

  /* 프레임마다 하는 일: 컨테이너 각도 한 번, 정면 슬롯이 바뀔 때 클래스 한 번 */
  function applyRing(force) {
    if (!ringIn) return;
    var near = wrapMod(Math.round(ringPos()), ring.slots);
    if (!force && ring.lastRot !== null && Math.abs(ring.rot - ring.lastRot) < 0.006 && near === ring.lastNear) return;
    ring.lastRot = ring.rot;
    ring.lastNear = near;
    ringIn.style.setProperty('--rot', ring.rot.toFixed(3) + 'deg');

    /* 클릭·버튼으로 이동을 시작하면 목표 칸이 '지금부터' 스포트를 받고,
       링이 그 칸에 닿으면 놓아준다 — 회전이 끝나기를 기다리지 않는다 */
    if (ring.hold != null && near === wrapMod(ring.hold, ring.slots)) ring.hold = null;
    var showFront = ring.hold != null ? wrapMod(ring.hold, ring.slots) : near;

    if (ring.front !== showFront) {
      /* 정면이 자주 바뀌면(빠른 회전·휠) 전환을 꺼 둠다 — 0.26초 확대가 끝나기 전에
         다음 장이 정면을 받으면 카드들이 중간 크기로 흔어져 사라진 것처럼 보인다.
         클래스는 is-front 보다 먼저 붙여야 그 프레임에 바로 적용된다. */
      var nowF = Date.now();
      if (nowF - ring.frontAt < 300) ring.burst = true;
      ring.frontAt = nowF;
      if (ring.burst && views.ring) {
        views.ring.classList.add('is-fast');
        /* 짧은 전환은 자체 타이머로 닿는다 — rAF 가 멈춰도 클래스가 남지 않는다 */
        clearTimeout(ring.burstT);
        ring.burstT = setTimeout(function () {
          ring.burst = false;
          if (views.ring) views.ring.classList.remove('is-fast');
        }, 330);
      }
      var cur = ringItems[showFront];
      if (ring.frontEl && ring.frontEl !== cur) ring.frontEl.classList.remove('is-front');
      if (cur) cur.classList.add('is-front');
      ring.frontEl = cur;
      ring.front = showFront;
      spotRing();
      placeLightSoon();
      hideTip();
    }

    var album = mod(showFront, N);
    if (album !== state.focus) setFocus(album, false);
  }

  /* ── 02 SHELF ────────────────────────────────────────── */
  /* pos·goal 은 '앨범 단위'의 연속 좌표. 한 덱(01…13)이고 순환하지 않는다 —
     0 보다 작거나 N-1 보다 크면 끝에서 멈춘다. 처음과 끝이 분명히 존재한다.
     goal 은 정수 칸으로 떨어지는 목표, spread 는 '멈췄을 때 벌어지는 양옆 간격'. */
  var shelf = {
    pos: N - 1, goal: N - 1, vel: 0, pitch: 200, lift: 90,
    last: null, lastSpread: null, lastFocus: -1, dgw: 220, persp: 1700, fit: 0,
    spread: 1.3, spreadTo: 1.3,
    hold: null,     /* 클릭·버튼으로 정한 목표 앨범 — 도착 전까지 이 앨범이 스포트를 받는다 */
    open: false,    /* 클릭·버튼으로 옮기는 중 — 도착 전까지 양옆 간격을 열어 둔다 */
    fitAt: null     /* 마지막으로 높이를 다시 잡은 앨범 — 안착 뒤 한 번만 맞춘다 */
  };
  /* 멈춰 있을 때 중앙 스포트 앨범과 바로 양옆 사이의 간격을 벌려주는 양
   (피치 대비 비율) — 움직이는 동안에는 0 으로 좁아진다 */
  var SPREAD_WIDE_PC = 0.42;
  var SPREAD_WIDE_MOB = 0.26;
  var SPREAD_TIGHT = 0;
  var SHELF_GAIN = 1.28;    /* 손가락 이동량 대비 서가 이동량 — 링처럼 가볍게 */

  /* 같은 값이면 DOM에 쓰지 않는다 — 스타일 재계산을 줄이는 핵심 */
  function setProp(el, k, v) {
    var c = el.__sv || (el.__sv = {});
    if (c[k] === v) return;
    c[k] = v;
    el.style.setProperty(k, v);
  }

  /* 앨범 i 가 지금 중심에서 몇 칸 떨어져 있는지 — 한 덱이므로 그냥 차이 */
  function shelfDelta(i) { return i - shelf.pos; }
  /* 지금 중앙에 서 있는 앨범(0..N-1) */
  function shelfAlbum() { return clamp(Math.round(shelf.pos), 0, N - 1); }
  /* 지금 앨범 → album 까지 (한 덱이라 방향만 남는다) */
  function shelfStep(album) { return clamp(album, 0, N - 1) - shelfAlbum(); }
  /* 목표를 정수 칸으로 잡는다 (관성 없이 바로 그 칸으로 미끄러진다) */
  function shelfAim(step) {
    shelf.vel = 0;
    shelf.goal = clamp(Math.round(shelf.pos) + (step || 0), 0, N - 1);
  }
  /* 옆 앨범을 누르거나 ←/→·점프로 옮길 때 — 양옆 간격을 그 자리에서 열기 시작한다.
     (간격은 프레임마다 v142 의 0.16 이징으로 부드럽게 벌어져, 누른 앨범이 가운데로
     들어오는 동안 양옆이 함께 비켜준다) */
  function shelfOpenNow() {
    shelf.open = true;
    shelf.spreadTo = 1;
  }
  /* 서가 좌표를 덱 범위 안으로 — 끝에서는 살짝 늘어나다 돌아오는 고무줄 */
  function shelfClampPos(v) {
    if (v < 0) return v * 0.45;
    if (v > N - 1) return (N - 1) + (v - (N - 1)) * 0.45;
    return v;
  }

  function layoutShelf() {
    var cs = getComputedStyle(views.shelf);
    var sd = parseFloat(cs.getPropertyValue('--dgw')) || dgw;
    shelf.dgw = sd;
    shelf.persp = parseFloat(cs.perspective) || 1700;
    /* 양옆 앨범까지 한 피치로 고르게 — 드래그가 1:1 로 따라온다 */
    shelf.pitch = sd * 0.9;
    shelf.lift = sd * (MOB ? 0.4 : 0.42);
    shelfItems.forEach(function (el) { el.__sv = {}; });
    applyShelf(true);
    shelfFit();
  }

  /* 서가 무대 높이를 내용에 맞춰 다시 잡는다 — 위는 marginTop, 아래는 바닥선 바로 뒤까지만.
     (예전에는 380~440px 고정 높이에 중앙 앨범이 위로 뜨면서 윗부분이 잘렸다) */
  function shelfFit() {
    if (!views.shelfIn || !shelfItems.length) return;
    if (state.mode !== 'shelf') { stage.style.height = ''; return; }
    stage.classList.add('is-measuring');
    views.shelfIn.style.setProperty('--sy', '0px');
    var mt = MOB ? 18 : 14;
    /* 아래 여유 — 바닥선·바닥 그림자(.dg-shelf-shadow, 150px)가 무대 밑선에 닿아
       잘리지 않게 조금 더 넉넉하게 잡는다 */
    var pad = MOB ? 56 : 72;
    var H = stage.clientHeight;
    var top0 = 0, bot0 = 0;
    for (var pass = 0; pass < 4; pass++) {
      var sr = stage.getBoundingClientRect();
      top0 = Infinity; bot0 = -Infinity;
      for (var i = 0; i < N; i++) {
        var it = shelfItems[i];
        var card = it && it.querySelector('.dg-pop');
        if (!card) continue;
        var b = card.getBoundingClientRect();
        if (!b.width && !b.height) continue;
        var t = b.top - sr.top, bt = b.bottom - sr.top;
        if (t < top0) top0 = t;
        if (bt > bot0) bot0 = bt;
      }
      if (!isFinite(top0)) { top0 = 0; bot0 = 0; }
      var target = Math.round(mt + (bot0 - top0) + pad);
      if (target < 236) target = 236;
      if (Math.abs(target - H) <= 2) break;
      stage.style.height = target + 'px';
      H = stage.clientHeight;
    }
    var sy = mt - top0;
    shelf.fit = sy;
    views.shelfIn.style.setProperty('--sy', sy.toFixed(1) + 'px');
    /* 바닥선·그림자는 무대 안쪽 좌표(컨테이너가 --sy 만큼 내려간다) */
    views.shelfIn.style.setProperty('--floorY', ((H / 2) + shelf.dgw * 0.34).toFixed(1) + 'px');
    stage.classList.remove('is-measuring');
  }

  function applyShelf(force) {
    var moved = force || shelf.last === null || Math.abs(shelf.pos - shelf.last) > 0.0015;
    var spreadMoved = force || shelf.lastSpread === null || Math.abs(shelf.spread - shelf.lastSpread) > 0.0006;
    var changed = moved || spreadMoved;
    if (shelf.hold != null && shelfAlbum() === shelf.hold) { shelf.hold = null; shelf.open = false; }
    var focusIdx = shelf.hold != null ? shelf.hold : shelfAlbum();
    for (var i = 0; i < N; i++) {
      var el = shelfItems[i];
      if (!el) continue;
      if (changed || force) {
        var d = shelfDelta(i);
        var ad = Math.abs(d);
        var near = Math.max(0, 1 - ad);
        /* 양옆 간격은 spread 로 늘었다 줄었다 한다 — 중앙 앨범은 제자리.
           넓어지는 건 중앙 바로 옆 칸이 중심 — 바깥으로 갈수록 원래 피치로 돌아온다 */
        var extra = 0;
        if (ad >= 1) {
          var prof = ad <= 1 ? 1 : (ad <= 2 ? 1 - 0.4 * (ad - 1) : Math.max(0, 0.6 - 0.5 * (ad - 2)));
          var eMax = (MOB ? SPREAD_WIDE_MOB : SPREAD_WIDE_PC) * shelf.pitch;
          extra = (d < 0 ? -1 : 1) * eMax * prof * shelf.spread;
        }
        setProp(el, '--xi', (d * shelf.pitch + extra).toFixed(2) + 'px');
        setProp(el, '--zi', (112 - Math.min(ad, 5) * 26).toFixed(1) + 'px');
        setProp(el, '--ang', (ad <= 1 ? -d * 52 : (d < 0 ? 1 : -1) * (52 + Math.min(ad - 1, 2) * 5)).toFixed(2) + 'deg');
        setProp(el, '--br', (1 - Math.min(ad, 5) * 0.09).toFixed(3));
        /* 주연은 크게·위로, 조연은 작게 — 셸프 중앙만 확연히 뜬다.
           PC에서는 멀어질수록 은은한 피사계 심도 블러 (링과 같은 방식, 모바일은 제외) */
        var bl = 0;
        if (!MOB && ad > 1.5) {
          var kb = Math.min(1, (ad - 1.5) / 3.2);
          bl = Math.round(kb * shelf.dgw * 0.05 * 4) / 4;
        }
        setProp(el, '--py', (-shelf.lift * near).toFixed(1) + 'px');
        setProp(el, '--pz', (104 * near).toFixed(1) + 'px');
        setProp(el, '--ps', (0.64 + 0.52 * near).toFixed(3));
        setProp(el, '--blur', bl.toFixed(2) + 'px');
      }
      var f = (i === focusIdx);
      if (el.__front !== f) { el.__front = f; el.classList.toggle('is-front', f); }
      var z = f ? 12 : 1;
      if (el.__z !== z) { el.__z = z; el.style.zIndex = z; }
    }
    if (moved) shelf.last = shelf.pos;
    if (spreadMoved) shelf.lastSpread = shelf.spread;
    if (focusIdx !== shelf.lastFocus) {
      shelf.lastFocus = focusIdx;
      setFocus(focusIdx, false);
      placeLightSoon();
    }
    updateJumps();   /* 처음·끝 점프는 덱의 끝에서만 나타난다 */
  }

  /* ── 선택(튀어나옴) ──────────────────────────────────── */
  function focusEl() {
    if (state.mode === 'ring') return ringItems[ring.front] || null;
    if (state.mode === 'shelf') return shelfItems[shelfAlbum()] || null;
    return null;
  }

  /* ── 조명 ─────────────────────────────────────────────
     v145j — 조명은 앨범 카드(3D) 안이 아니라 무대 바깥(wrap)의 2D 레이어다.
     위치·크기는 포커스 앨범이 화면에 그려진 사각형에서 계산해 --lx/--ly/--lw/--lh 로
     넣는다. 그래서 리프트·확대·원근이 끝난 뒤에도 앨범 뒤에 정확히 앉고, 카드보다
     뒤(z-index 0 < 무대 1)라 앞면을 덮지 않는다. */
  var lightTimer = 0, lightFocus = -1, lightDirty = false, lightSettle = 0;

  /* 조명의 색(--l/--r/--d)만 즉시 맞춘다 — 스포트 앨범이 바뀔 때만 부른다 */
  function tintLight() {
    if (!light) return;
    var r = REL[state.focus], pal = r.pal || {};
    light.style.setProperty('--l', pal.l || '#FF6B13');
    light.style.setProperty('--r', pal.r || '#0158B9');
    light.style.setProperty('--d', pal.d || '#FF6B13');
    lightFocus = state.focus;
  }

  function placeLightSoon() {
    tintLight();
    if (state.drag) { lightDirty = true; return; }
    if (lightTimer) return;
    lightTimer = setTimeout(function () { lightTimer = 0; placeLight(); }, 0);
  }

  function placeLight() {
    if (!light) return;
    if (state.mode === 'grid') { light.classList.remove('is-on'); return; }
    tintLight();
    var el = focusEl(), wrap = stage.parentNode;
    if (el && wrap) {
      var card = el.querySelector('.dg-pop') || el;
      var cr = card.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
      if (cr.width > 4 && wr.width > 4) {
        var mob = isMobileView();
        /* 조명은 앨범보다 넉넉히 넓게 — 넓게 퍼지되 무대 위아래로 넘치지 않게 */
        var lw = cr.width * (mob ? 2.6 : 3.05);
        var lh = Math.max(cr.height * (mob ? 2.15 : 2.35), lw * 0.6);
        light.style.setProperty('--lx', (cr.left - wr.left + cr.width / 2).toFixed(1) + 'px');
        light.style.setProperty('--ly', (cr.top - wr.top + cr.height / 2).toFixed(1) + 'px');
        light.style.setProperty('--lw', lw.toFixed(1) + 'px');
        light.style.setProperty('--lh', lh.toFixed(1) + 'px');
      }
    }
    light.classList.add('is-on');
  }

  /* 모드·앨범이 바뀐 직후 — 전환(0.26s)이 끝난 자리에서 한 번 더 맞춘다 */
  function placeLightSettled() {
    placeLight();
    if (lightSettle) clearTimeout(lightSettle);
    lightSettle = setTimeout(function () { lightSettle = 0; placeLight(); }, 340);
  }

  function hideTip() {
    if (!state.tip || !tipEl) return;
    state.tip = false;
    tipEl.classList.add('is-off');
    setTimeout(function () { if (tipEl && tipEl.parentNode) tipEl.parentNode.removeChild(tipEl); }, 520);
  }

  /* ── 포커스 · 상세 ───────────────────────────────────── */
  var detailTimer = 0, focusAt = 0, detailDirty = false;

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
    /* 링을 빠르게 돌리는 동안 상세 패널을 매 슬롯마다 다시 그리면 그 자리에서 끊긴다.
       드래그 중에는 상세·트랙 패널을 아예 그리지 않고 손을 뗀 뒤 한 번만 그린다 */
    var spinning = !!state.drag || (now - focusAt) < 60;
    focusAt = now;
    state.focus = i;

    if (state.drag) detailDirty = true;
    else if (spinning) scheduleDetail(60);
    else flushDetail();
    if (state.mode === 'grid') {
      syncGrid();
      gridCells.forEach(function (c, k) { c.classList.toggle('is-focus', k === i); });
    }
    var cnt = document.getElementById('dg-i');
    if (cnt) cnt.textContent = String(i + 1).padStart(2, '0');
    if (layoutBusy) return;
    if (state.open && !state.drag) {
      renderTracks();
      requestAnimationFrame(function () {
        if (state.open && tracksBox) tracksBox.style.maxHeight = tracksBox.scrollHeight + 'px';
      });
    }
    if (changed) placeLightSoon();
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
        '<p class="dg-d-note">' + (isMobileView()
            ? esc(r.note)
            : sentLines(r.note).map(esc).join('<br>')) + '</p>' +
        '<dl class="dg-d-spec">' +
          '<dt>발매</dt><dd>' + r.date.replace(/-/g, '.') + ' · ' + esc(r.label) + '</dd>' +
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
  /* 모바일 뷰(data-view="mobile")에서는 RING 모드를 쓰지 않는다 — SHELF · GRID 두 가지뿐 */
  function isMobileView() { return document.body.dataset.view === 'mobile'; }

  function setMode(m, instant) {
    /* 모바일로 넘어가면 ring 은 받지 않는다 — 저장된 모드·버튼·키가 모두 shelf 로 모인다 */
    if (m === 'ring' && isMobileView()) m = 'shelf';
    if (m === state.mode && !instant) return;
    state.mode = m;
    stage.dataset.mode = m;
    if (m === 'grid') { endDrag(); state.drag = null; }
    try { localStorage.setItem('ja_dg_mode', m); } catch (e) {}
    $$('.dg-mode', document).forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.dgMode === m));
    });
    [['ring', views.ring], ['shelf', views.shelf], ['grid', views.grid]].forEach(function (p) {
      p[1].classList.toggle('is-on', p[0] === m);
    });
    hideTip();
    ring.hold = null; shelf.hold = null; shelf.open = false;
    if (m === 'shelf') {
      shelf.pos = state.focus;
      shelf.goal = state.focus;
      shelf.vel = 0;
      shelf.spread = 1;
      shelf.spreadTo = 1;
      shelf.fitAt = null;
    }
    if (m === 'ring') ring.target = ringAlign(state.focus, ringPos());
    ring.vel = 0; shelf.vel = 0;
    /* 그리드는 무대 높이가 내용에 맞게 바뀌고, 돌아올 때는 다시 고정 높이 기준으로 잰다 */
    relayout(true);
    if (m === 'grid') { views.grid.classList.add('is-in'); syncGrid(); }
    placeLightSettled();
    var hint = $('#dg-hint');
    if (hint) {
      hint.innerHTML = m === 'ring' ? '<b>DRAG</b> 또는 <b>휠</b>로 링 회전'
        : m === 'shelf' ? '<b>DRAG</b> · <b>휠</b> · <b>← →</b> 로 서가 넘기기'
        : '<b>CLICK</b> 이면 바로 트랙리스트';
    }
    syncModeBar();
    syncModeNums();
    kick();
  }

  /* 모드 버튼 — 모바일에서는 RING 을 감추고 남은 두 개를 01 · 02 로 다시 번호 매긴다 */
  function syncModeNums() {
    var mob = isMobileView();
    var num = function (mode, n) {
      var b = document.querySelector('.dg-mode[data-dg-mode="' + mode + '"]');
      var i = b && b.querySelector('i');
      if (i && i.textContent !== n) i.textContent = n;
      if (b) {
        b.hidden = (mode === 'ring' && mob);
        if (mode === 'ring' && mob) b.setAttribute('aria-hidden', 'true');
        else b.removeAttribute('aria-hidden');
      }
    };
    num('ring', '01');
    num('shelf', mob ? '01' : '02');
    num('grid', mob ? '02' : '03');
  }

  function syncModeBar() {
    var rock = document.querySelector('.dg-mode[data-dg-mode="' + state.mode + '"]');
    if (rock) rock.setAttribute('aria-pressed', 'true');
  }

  function syncGrid() {
    var el = gridCells[state.focus];
    if (!el || state.mode !== 'grid') return;
    var box = views.grid;
    if (box.scrollHeight <= box.clientHeight + 2) return;   /* 스크롤 영역이 아니면 아무것도 하지 않는다 */
    var top = el.offsetTop - box.offsetTop;
    if (top < box.scrollTop || top + el.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTo({ top: Math.max(0, top - 12), behavior: REDUCE ? 'auto' : 'smooth' });
    }
  }

  function go(i) {
    if (state.mode === 'ring') {
      /* 한 칸씩 — 앨범 인덱스가 아니라 현재 각도 기준이라 13 → 1 로 이어진다 */
      var dir = i >= state.focus ? 1 : -1;
      ring.vel = 0;
      ring.target = Math.round(ring.target) + dir;
      /* 누른 순간 목표 앨범이 스포트·조명·정보를 받는다 — 회전이 끝날 때까지 기다리지 않는다 */
      ring.hold = wrapMod(Math.round(ring.target), ring.slots);
      setFocus(mod(ring.hold, N), true);
      applyRing(true);
      kick();
      return;
    }
    if (state.mode === 'shelf') {
      /* 한 덱 — 0..12 사이에서만 움직이고 양 끝은 막힌다 */
      var step = shelfStep(i);
      if (!step) return;
      shelfAim(step);
      shelf.hold = shelf.goal;
      shelfOpenNow();
      setFocus(shelf.goal, true);
      applyShelf(true);
      kick();
      return;
    }
    i = clamp(i, 0, N - 1);
    setFocus(i, true);
  }

  /* 처음(01) · 끝(13) 으로 바로 건너뛰기 — 셸프는 부드럽게 미끄러진다 */
  function jumpTo(which) {
    var target = which === 'first' ? 0 : N - 1;
    if (state.mode === 'shelf') {
      if (target === shelfAlbum() && Math.abs(shelf.pos - target) < 0.02) return;
      shelf.vel = 0;
      shelf.goal = target;
      shelf.hold = target;
      shelfOpenNow();
      setFocus(target, true);
      applyShelf(true);
      kick();
      return;
    }
    if (state.mode === 'ring') {
      var s = ringAlign(target, ringPos());
      ring.vel = 0;
      ring.target = s + Math.round((ring.target - s) / ring.slots) * ring.slots;
      ring.hold = wrapMod(s, ring.slots);
      setFocus(target, true);
      applyRing(true);
      kick();
      return;
    }
    setFocus(target, true);
  }

  /* 처음·끝 점프 — 한 덱(01…13)의 끝에 섰을 때만 반대쪽 끝 점프가 앨범 옆에 나타난다.
     모바일에서는 버튼이 앨범 위에 겹치므로 중간 구간에서는 숨긴다.
     · 첫 앨범(01) → '끝으로 →|'   · 마지막 앨범(13) → '|← 처음으로' */
  var jumpFirstEl = null, jumpLastEl = null, jumpAt = -1;
  function updateJumps() {
    if (!jumpFirstEl || !jumpLastEl) return;
    var at = shelfAlbum();
    if (at === jumpAt) return;
    jumpAt = at;
    jumpFirstEl.classList.toggle('is-show', at >= N - 1);
    jumpLastEl.classList.toggle('is-show', at <= 0);
  }

  /* ── 루프 ────────────────────────────────────────────── */
  var raf = null, lastT = 0;

  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  function setIdle(on) {
    if (ring.idle === on) return;
    ring.idle = on;
    views.ring.classList.toggle('is-idle', on);
    if (on) {
      /* 멈출 때 한 번 — 조명 위치·상세 패널을 정리한다 */
      lightDirty = false;
      placeLightSettled();
      if (detailDirty) { detailDirty = false; flushDetail(); }
    }
  }

  function frame(t) {
    raf = null;
    var running = state.visible && !document.hidden;
    if (!running) { lastT = 0; return; }
    var dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
    lastT = t;
    var busy = false;

    if (state.mode === 'ring') {
      var rot0 = ring.rot;
      if (!state.drag) {
        if (Math.abs(ring.vel) > 0.04) {
          ring.rot += ring.vel;
          ring.vel *= 0.9;
          ring.target = Math.round(ringPos());
          busy = true;
        } else {
          ring.vel = 0;
          var tgt = -ring.target * ring.step;
          var d0 = tgt - ring.rot;
          if (Math.abs(d0) > 0.02) { ring.rot += d0 * 0.18; busy = true; }
          else if (ring.rot !== tgt) { ring.rot = tgt; }
        }
        var settled = Math.abs(ring.vel) < 0.04 && Math.abs(-ring.target * ring.step - ring.rot) < 0.08;
        setIdle(settled);
        /* 각도를 작게 유지 — 360° 는 화면상 같은 자리다.
           target 은 '슬롯' 단위이므로 rot 과 같은 방향으로 옮겨야 한다:
           rot -= n·360 이면 target += n·slots. (부호를 뒤집으면 720° 넘게 돌린 뒤
           멈췄을 때 링이 저 혼자 1440° 를 더 굴러간다 — v139 의 자동 회전 버그) */
        if (settled && Math.abs(ring.rot) > 720) {
          var n = Math.round(ring.rot / 360);
          ring.rot -= n * 360;
          ring.target += n * ring.slots;
          ring.lastRot = null;
          busy = true;
        }
      } else {
        setIdle(false);
      }
      applyRing(false);
      /* 벌리는 거리(--sx)는 각도에 연속으로 달려 있다 — 움직이는 프레임마다 맞춰야
         링을 돌린 뒤 스포트 앨범이 정중앙에서 벗어나지 않는다 */
      if (ring.rot !== rot0) ringSpread();
    } else if (state.mode === 'shelf') {
      if (!state.drag) {
        if (Math.abs(shelf.vel) > 0.02) {
          shelf.pos += shelf.vel;
          shelf.vel *= 0.88;
          /* 한 덱 — 끝을 넘어가면 고무줄처럼 조금만 늘어나다 돌아온다 */
          if (shelf.pos < -0.28) shelf.pos = -0.28;
          if (shelf.pos > N - 1 + 0.28) shelf.pos = N - 1 + 0.28;
          busy = true;
        } else {
          shelf.vel = 0;
          var dd = shelf.goal - shelf.pos;
          if (Math.abs(dd) > 0.002) { shelf.pos += dd * 0.2; busy = true; }
          else if (shelf.pos !== shelf.goal) shelf.pos = shelf.goal;
        }
      }
      /* 양옆 간격 — v142 와 같은 규칙:
         · 드래그하는 동안: 0 (균일 간격으로 매끄럽게 슬라이드. 옆 앨범이 들석이지 않는다)
         · 손을 뗀 뒤 스포트가 제 칸에 안착했을 때: 서서히 넓어진다(v142 의 0.16 이징)
         · 옆 앨범 클릭·←→·점프로 옮기는 중: 누른 순간부터 넓어지기 시작해 도착과 함께 완성 */
      var resting = !state.drag && Math.abs(shelf.vel) < 0.02 && Math.abs(shelf.goal - shelf.pos) < 0.02;
      if (resting) shelf.open = false;
      shelf.spreadTo = state.drag ? SPREAD_TIGHT : ((shelf.open || resting) ? 1 : SPREAD_TIGHT);
      if (Math.abs(shelf.spread - shelf.spreadTo) > 0.0006) {
        shelf.spread += (shelf.spreadTo - shelf.spread) * 0.16;
        busy = true;
      } else if (shelf.spread !== shelf.spreadTo) {
        shelf.spread = shelf.spreadTo;
      }
      /* 회전·드래그 중 미뤄 둔 조명을 멈춘 뒤 한 번만 앉힌다 */
      if (resting && lightDirty) { lightDirty = false; placeLight(); }
      /* 안착한 뒤 한 번 — 앨범이 최종 크기·높이로 뜬 상태에서 서가 높이를 다시 잡는다.
         (전환 중에 잰 값으로 높이를 잡으면 스포트 앨범 윗부분이 무대 밖으로 나간다) */
      if (resting && shelf.fitAt !== shelf.goal) { shelf.fitAt = shelf.goal; shelfFit(); }
      applyShelf(false);
    }

    /* 조명은 카드 안에 심겨 있으므로 이동 중엔 다시 배치할 필요가 없다 */

    if (busy) kick();
  }

  /* ── 입력 ──────────────────────────────────────────────
     세로 스크롤은 브라우저 기본(touch-action: pan-y)에 맡긴다.
     JS가 scrollTop/scrollBy 로 페이지를 밀지 않는다 — 급발진 없음.
     가로 드래그만 우리가 받는다. */
  function onPointerDown(e) {
    if (state.mode === 'grid') return;                 /* 전체 보기는 세로 스크롤 영역 */
    /* 처음으로·끝으로 버튼은 드래그 시작이 아니다 */
    if (e.target.closest && e.target.closest('.dg-jump')) return;
    if (e.pointerType === 'mouse' && e.button != null && e.button !== 0) return;
    /* 손으로 직접 돌리기 시작하면 클릭으로 잡아 둔 목표는 놓아준다 */
    ring.hold = null;
    shelf.hold = null;
    state.moved = 0;
    var it = e.target.closest ? e.target.closest('.dg-item') : null;
    state.drag = {
      id: e.pointerId,
      x0: e.clientX, y0: e.clientY, t0: Date.now(), moved: 0, axis: null,
      touch: e.pointerType !== 'mouse',
      rot0: ring.rot, pos0: shelf.pos, item: it,
      last: e.clientX, lastY: e.clientY, lastT: Date.now(), vx: 0
    };
    if (views.ring) views.ring.classList.add('is-drag');
    if (views.shelf) views.shelf.classList.add('is-drag');
    /* 마우스만 캡처 — 터치는 캡처하면 세로 스크롤이 죽는다 */
    if (e.pointerType === 'mouse') {
      try { if (stage.setPointerCapture && e.pointerId != null) stage.setPointerCapture(e.pointerId); } catch (err) {}
    }
    stage.addEventListener('pointermove', onPointerMove, { passive: false });
    stage.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointercancel', onPointerUp);
    stage.addEventListener('touchmove', onTouchMove, { passive: false });
  }

  /* 터치: 가로 드래그로 확정된 때만 기본 동작을 막는다 — 세로 스크롤은 절대 건드리지 않는다.
     (touch-action: pan-y 를 무시하는 브라우저에서도 가로 드래그가 스크롤에 먹히지 않게) */
  function onTouchMove(e) {
    if (!state.drag || state.drag.axis !== 'x') return;
    if (e.cancelable) e.preventDefault();
  }

  function endDrag() {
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
    /* 단추를 이미 뗐는데 up 을 놓친 경우 — 드래그를 끝내 두지 않으면
       이후 마우스만 움직여도 링이 저 혼자 따라 돈다 */
    if (e.pointerType === 'mouse' && e.buttons === 0) { onPointerUp(e); return; }
    if (d.id != null && e.pointerId != null && e.pointerId !== d.id) return;
    var now = Date.now();
    var dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    var stepX = e.clientX - d.last;
    var dtm = Math.max(8, now - d.lastT);
    d.last = e.clientX; d.lastY = e.clientY; d.lastT = now;
    d.moved = Math.max(d.moved, Math.abs(dx) + Math.abs(dy));

    if (!d.axis) {
      if (d.moved < 4) return;
      d.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      if (d.axis === 'y') {
        if (d.touch) { endDrag(); state.drag = null; kick(); return; }  /* 세로는 브라우저 스크롤 */
        d.axis = 'x';                                                  /* 마우스는 계속 회전 */
      }
      hideTip();
    }

    if (state.mode === 'ring') {
      /* 손가락이 움직인 거리 = 링 위 카드가 움직인 거리 (1:1) */
      d.vx = (stepX / dtm) * 16 * ring.degPerPx;
      ring.rot = d.rot0 + dx * ring.degPerPx;
      ring.target = Math.round(ringPos());
    } else if (state.mode === 'shelf') {
      var pitch = shelf.pitch;
      d.vx = (stepX / dtm) * 16 / pitch;
      /* 한 덱 — 양 끝에서 고무줄처럼 조금만 늘어난다 */
      shelf.pos = shelfClampPos(d.pos0 - (dx / pitch) * SHELF_GAIN);
    }
    kick();
  }

  function onPointerUp(e) {
    var d = state.drag;
    if (d && e && d.id != null && e.pointerId != null && e.pointerId !== d.id) return;
    var cancelled = !!(e && e.type === 'pointercancel');
    endDrag();
    state.drag = null;
    if (!d) return;
    try { if (stage.releasePointerCapture && d.id != null) stage.releasePointerCapture(d.id); } catch (err) {}
    state.moved = d.moved;

    if (cancelled) { ring.target = Math.round(ringPos()); shelf.goal = Math.round(shelf.pos); kick(); return; }

    var quick = Date.now() - d.t0 < 620;
    if (d.moved < 9 && quick) {
      var it = d.item;
      if (it) handleItemTap(it);
      return;
    }

    if (state.mode === 'ring') {
      ring.vel = clamp(d.vx * (d.touch ? 1.5 : 1), -20, 20);
      ring.target = Math.round(ringPos());
    } else if (state.mode === 'shelf') {
      /* 튕기면 그 방향으로 몇 칸 미끄러진 뒤 제 칸에 멈춘다 */
      var proj = Math.abs(d.vx) > 0.02 ? clamp(d.vx * 5, -3, 3) : 0;
      shelf.vel = 0;
      shelf.goal = clamp(Math.round(shelf.pos + proj), 0, N - 1);
      setFocus(shelf.goal, true);
    }
    kick();
  }

  function handleItemTap(it) {
    var i = +it.dataset.i;
    hideTip();
    if (state.mode === 'ring') {
      var s = +it.dataset.s;
      /* 뒤쪽 앨범을 누르면 그 자리로 — 가까운 사본으로 돌려 세운다 */
      if (s !== ring.front) {
        ring.vel = 0;
        /* 같은 앨범의 가까운 사본으로 — 멀리 돌아가지 않는다 */
        ring.target = s + Math.round((ring.target - s) / ring.slots) * ring.slots;
        /* 누른 즉시 그 앨범이 스포트를 받는다 */
        ring.hold = s;
        setFocus(i, true);
        applyRing(true);
        kick();
        return;
      }
      toggleTracks(!state.open);
      return;
    }
    if (state.mode === 'shelf') {
      if (shelfAlbum() !== i) {
        shelfAim(shelfStep(i));
        shelf.hold = shelf.goal;
        shelfOpenNow();
        setFocus(shelf.goal, true);
        applyShelf(true);
        kick();
        return;
      }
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
    ring.hold = null; shelf.hold = null;   /* 휠로 직접 돌리면 클릭 목표는 놓는다 */
    if (state.mode === 'ring') {
      ring.rot -= dv * 0.06;
      ring.vel = 0;
      ring.target = Math.round(ringPos());
      applyRing(false);
      setIdle(false);
      kick();
    } else if (state.mode === 'shelf') {
      shelf.pos = shelfClampPos(shelf.pos + dv * 0.006);
      shelf.goal = clamp(Math.round(shelf.pos), 0, N - 1);
      var k2 = shelfAlbum();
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
    if (e.key === 'Home') { jumpTo('first'); e.preventDefault(); return; }
    if (e.key === 'End') { jumpTo('last'); e.preventDefault(); return; }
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
    /* PC→모바일로 바뀌면 링 위에 서 있던 상태를 셸프로 옮긴다 */
    if (isMobileView() && state.mode === 'ring') { setMode('shelf'); return; }
    syncModeNums();
    measure();
    if (state.mode !== 'shelf') stage.style.height = '';
    layoutRing();
    layoutShelf();
    placeLight();
  }

  /* ── 초기화 ──────────────────────────────────────────── */
  function init() {
    warmCovers();   /* 커버 13장 프리로드·디코드 — 링을 빨리 돌려도 빈 카드가 없다 */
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

    /* 셸프 양옆 처음으로 · 끝으로 */
    jumpFirstEl = $('.dg-jump.is-first');
    jumpLastEl = $('.dg-jump.is-last');
    $$('.dg-jump').forEach(function (b) {
      b.addEventListener('click', function (e) {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        jumpTo(b.dataset.jump);
      });
    });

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
