/* ──────────────────────────────────────────────────────────────
   02 / DISCOGRAPHY — 스파인 셀프 · 전체 보기
   · 01 SHELF  대칭 커버플로우 스파인 선반 (IMG_1683)
   · 02 GRID   전체 보기
   · 음반은 진짜 3D 박스 — 두께·스파인·개구부·상하 엣지, 뒷면도 커버
   · 셸프는 순환하지 않는 '한 덱' — 01 … 13 이 처음과 끝으로 분명히 있고,
     양옆 |← · →| 버튼으로 처음/끝 앨범으로 바로 건너뛴다
   · 정면 스포트 앨범만 셸프처럼 위로 떠오르고 커지며 조명을 받는다 (나머지는 작게)
   · 세로 스크롤은 브라우저 기본(touch-action: pan-y)에 맡긴다 — JS가 페이지를 밀지 않는다
   · v147 — 드래그 중 좌우 간격 곡선을 연속으로: ad=1 경계에서 옆 앨범이 한 프레임에
     튀던 점프(PC 83px)를 없앴고, 카드가 커진 만큼 늘 밀어 두는 몫을 더해
     움직이는 동안에도 중앙 앨범과 옆 앨범이 겹치지 않는다
   · v146 — 셸프는 순환하지 않는 한 덱(01…13): 양 끝에서 멈추고 |← · →| 로 처음/끝 점프
   · v146 — 드래그 중 조명 색 실시간 전환(중앙 앨범 인덱스 기준), 위치는 무대 중앙 고정
   · v145k — RING 모드를 완전히 걷어냈다 (PC·모바일 공통 SHELF · GRID 두 가지)
   · v145l — 셸프 조명 튜닝: PC는 조금 더 진하고 좁게, 모바일은 라이브(v142)처럼
     앨범 뒤에서 진하고 또렷하게(공기층 복원). 드래그·전환 중 조명이 옆으로 흘러가던
     좌표 문제를 없애고, 좌표는 정지 후 한 번만 잰다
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
  var FEAT = window.FEATURING || [];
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
    mvld: 'MVLD', nowon: '노원', venividi: 'VENI VIDI BITCH', twomh: '2MH41K', inst: '2MH41K INST',
    truerich: 'TRU RICH', youth: '4 THE YOUTH', justice: 'THISISJUSTHIS', retired: 'RE: TIRED.',
    momo: 'MOMO', thataint: "THAT AIN'T REAL", just2: 'THISISJUSTHIS II', gjus: 'G+JUS',
    youthfr: '4 THE YOUTH F&R', dng1: 'DNGIITGN', sellsoul21: 'SELL THE SOUL 2021', you: 'YOU',
    dng2: 'DNGIITGN II', youremix: 'YOU REMIX', arewedone: 'ARE WE DONE', farewell: 'FAREWELL',
    thisismylife: 'THIS IS MY LIFE', sse2: 'SSEEOOUULL II', dissapoint: 'DISS-A-POINT', goat: 'GOAT',
    vivid: 'VIVID', lit: 'LIT', saljjak: 'SALJJAK'
  };
  var TYPE = { album: '정규', ep: 'EP', mixtape: '믹스테입', single: '싱글', remix: '리믹스' };
  function typeLabel(r) {
    if (r.kind === 'album' && /&/.test(r.artist || '')) return '합작 정규';
    return TYPE[r.kind] || r.kind;
  }
  var FORM = { lp: 'LP', cd: 'CD', digital: 'DIGITAL' };

  var state = {
    mode: 'shelf',
    /* v210 — 처음 열었을 때는 첫 번째 앨범(01 / 30)부터 보인다 */
    focus: 0,
    open: false,
    /* v212 — 모바일 GRID 플로팅 설명 시트 (탭했을 때만 열린다) */
    sheetOpen: false,
    sheetTracks: false,
    drag: null,
    visible: false,
    sel: false,
    moved: 0,
    tip: true,
    tab: 'rel'
  };
  /* v145k — 모드는 SHELF · GRID 둘뿐이다. 예전에 저장된 'ring' 이나 모르는 값은
     SHELF 로 열고, 저장값도 SHELF 로 고쳐 다음 방문부터 그대로 열리게 한다 */
  try {
    var saved = localStorage.getItem('ja_dg_mode');
    state.mode = (saved === 'grid' || saved === 'feat') ? saved : 'shelf';
  } catch (e) {}

  var dgw = 200;
  var tilt = 13;
  var persp = 2600;

  /* ── 03 FEATURING ─────────────────────────────────────── */
  /* v256p — 행 전체가 유튜브 링크이던 구조를 그대로 두고, 링크를 행을 덮는
     투명 a(.dg-frow-hit)로 바꿔 `가사` 버튼을 링크 안에 넣지 않게 했다. */
  function featDate(f) {
    var d = String(f.date || '');
    return d ? d.replace(/-/g, '.') : String(f.year || '');
  }
  function featRow(f, i) {
    var yt = /youtube\.com/.test(f.url || '');
    var SRCNAME = { yt: 'YouTube', am: 'Apple Music', vibe: 'VIBE', melon: 'Melon' };
    var srcName = SRCNAME[f.src] || (yt ? 'YouTube' : 'Apple Music');
    return '<div class="dg-frow" data-frow="' + i + '">' +
      '<a class="dg-frow-hit" href="' + esc(f.url) + '" target="_blank" rel="noopener noreferrer"' +
        ' data-src="' + (yt ? 'yt' : 'am') + '" aria-label="' + esc(f.title + ', ' + f.artist + ', ' + f.year + ' — 새 창에서 원본 열기') + '"' +
        ' title="' + esc(f.album + ' · ' + featDate(f) + ' · ' + srcName) + '"></a>' +
      '<span class="dg-frow-art">' +
        (f.cover ? '<img src="' + f.cover + '" alt="" width="44" height="44" loading="lazy" decoding="async"' +
          ' style="transition-delay:' + ((i % 24) * 12) + 'ms">' : '') +
      '</span>' +
      '<span class="dg-frow-tx"><span class="dg-frow-t">' + esc(f.title) + '</span>' +
        '<span class="dg-frow-a">' + esc(f.artist) + '</span></span>' +
      '<span class="dg-frow-y">' + esc(f.year) + '</span>' +
      '<span class="dg-frow-o" aria-hidden="true">' + (yt ? '▶' : '↗') + '</span>' +
    '</div>';
  }

  /* ── 03 FEATURING — 접기/펼치기 (v149) ─────────────────
     처음에는 5줄(PC 10곡 · 모바일 5곡)만, 펼치면 전체 곡. 펼친 동안에는
     하단 '접기'와 함께 화면 아래에 플로팅 '접기 ↑'가 따라다닌다(03/아카이브와 같은 방식). */
  var FEAT_ROWS = 5;          /* 접힌 상태에서 남기는 줄 수 */
  var featOpen = false;

  /* v257p (#23057) — 피처링 정렬: 오래된 순(기본) · 최신 순 · 가나다순.
     탭 목록과 가사 모달이 같은 상태를 보고, 둘 중 어디서 눌러도 함께 따른다.
     FEAT 자체는 발매일 오름차순이므로 `최신 순`은 뒤집기만 하면 된다. */
  var featSort = 'asc';
  var FEAT_SORTS = [['asc', '오래된 순'], ['desc', '최신 순'], ['az', '가나다순']];
  function featIdx() {
    var idx = FEAT.map(function (f, i) { return i; });
    if (featSort === 'desc') return idx.reverse();
    if (featSort === 'az') {
      idx.sort(function (a, b) {
        return String(FEAT[a].title).localeCompare(String(FEAT[b].title), 'ko');
      });
    }
    return idx;
  }
  function featAt(pos) { var o = featIdx(); return FEAT[o[pos]]; }
  function featPosOf(idx) { var p = featIdx().indexOf(idx); return p < 0 ? 0 : p; }

  function featSortHTML() {
    return '<div class="feat-sort" id="dg-feat-sort" role="group" aria-label="피처링 정렬">' +
      FEAT_SORTS.map(function (s) {
        return '<button type="button" data-feat-sort="' + s[0] + '" aria-pressed="' +
          (featSort === s[0]) + '">' + s[1] + '</button>';
      }).join('') + '</div>';
  }
  function featPaintList() {
    var gin = document.getElementById('dg-feat-in');
    if (gin && FEAT.length) gin.innerHTML = featIdx().map(function (i) { return featRow(FEAT[i], i); }).join('');
    document.querySelectorAll('[data-feat-sort]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-feat-sort') === featSort));
    });
  }
  /* 정렬을 바꾼다 — 탭 목록을 다시 그리고, 열려 있는 가사 창의 순서도 따른다 */
  function featSetSort(key, keepInModal) {
    if (!FEAT_SORTS.some(function (s) { return s[0] === key; })) return;
    var cur = (typeof LYFEAT !== 'undefined' && LYFEAT && FEATI >= 0) ? featAt(FEATI) : null;
    featSort = key;
    featPaintList();
    if (!keepInModal) return;
    if (LYREL < 0 && document.body.classList.contains('ly-feat')) {
      var sel = document.getElementById('ly-alb-sel');
      if (sel) sel.innerHTML = '';
      if (cur) {
        FEATI = featPosOf(FEAT.indexOf(cur));
        LYFEAT = featRelAt(FEATI);
      }
      lyPaint(-1, 0);
    }
  }

  function featHalf() { return Math.max(1, Math.ceil(FEAT.length / 2)); }
  function featShown() {
    if (featOpen) return FEAT.length;
    return isMobileView() ? FEAT_ROWS : FEAT_ROWS * 2;
  }
  /* 접힘·펼침에 따라 목록 규격(--frows)과 버튼·카운터·플로팅 접기를 한 번에 맞춘다 */
  function applyFeatChrome() {
    var box = document.getElementById('dg-feat');
    if (!box) return;
    var shown = featShown();
    var left = Math.max(0, FEAT.length - shown);
    box.setAttribute('data-collapsed', featOpen ? 'false' : 'true');
    var gin = document.getElementById('dg-feat-in');
    /* v153 — 배치는 행 우선(v148)이다. --frows 는 예전 컬럼 우선 시절 값이라
       지금은 쓰이지 않지만, 남겨 두면 모바일 규칙(grid-template-rows: none)과
       함께 접힌 줄 수를 그대로 알려 준다 */
    if (gin) gin.style.setProperty('--frows', String(featOpen ? featHalf() : FEAT_ROWS));
    var nEl = document.getElementById('dg-feat-n');
    if (nEl) nEl.innerHTML = '<b>' + shown + '</b> / ' + FEAT.length + '곡 표시';
    var moreBtn = document.getElementById('dg-feat-more');
    if (moreBtn) {
      moreBtn.hidden = featOpen || left <= 0;
      moreBtn.setAttribute('aria-expanded', String(!!featOpen));
      moreBtn.setAttribute('aria-controls', 'dg-feat-in');
      moreBtn.innerHTML = '나머지 ' + left + '곡 더 보기 <span aria-hidden="true">+' + left + '</span>';
    }
    var fl = document.getElementById('dg-feat-fl');
    if (fl) fl.hidden = !featOpen;
    var bf = document.getElementById('dg-feat-fold2');
    if (bf) bf.hidden = !featOpen;
  }
  function setFeatOpen(open, scrollBack) {
    featOpen = !!open;
    applyFeatChrome();
    /* 접을 때는 목록 끝에 남지 않게 디스코그래피 머리로 돌려준다 */
    if (!featOpen && scrollBack) {
      var sec = document.getElementById('discography');
      if (sec) sec.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'start' });
    }
    kick();
  }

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

  /* ── 커버 프리로드 ─────────────────────────────────────
     서가를 빠르게 넘기면 카드가 교체되며 커버 디코드가 밀린다. 13장을 미리 받아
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
  var light, detail, tracksBox, dgSec, mfloat, msheet;
  var shelfItems = [], gridCells = [], tipEl;

  function build() {
    stage.innerHTML =
      '<div class="dg-view dg-shelf" id="dg-shelf"><div class="dg-shelf-in" id="dg-shelf-in">' +
      '<div class="dg-shelf-shadow" aria-hidden="true"></div><div class="dg-shelf-floor" aria-hidden="true"></div>' +
      REL.map(function (r, i) {
        return '<div class="dg-sitem dg-item" data-i="' + i + '" role="button" tabindex="0" aria-label="' +
          esc(r.title + ', ' + r.year) + '"><div class="dg-pop">' +
          /* v177 — 모바일 라이트에서만 보이는 거울 반사판. 앨범과 같은 3D 평면에
             뒤집혀 깔리고, CSS가 블러·페이드를 건다(다른 모드는 display:none) */
          '<div class="dg-mirror" aria-hidden="true"><img src="' + r.cover + '" alt="" loading="lazy" decoding="async"></div>' +
          objHTML(r) + '</div></div>';
      }).join('') +
      '</div>' +
      /* 처음·끝으로 점프 — 한 덱(01…13)의 양 끝으로 바로 건너뛴다 */
      '<div class="dg-jumps">' +
        '<button class="dg-jump is-first" type="button" data-jump="first" aria-label="처음 앨범으로" title="처음 앨범(01)으로">' +
          '<span class="dg-jump-g" aria-hidden="true">|←</span><em>Earliest</em></button>' +
        '<button class="dg-jump is-last" type="button" data-jump="last" aria-label="마지막 앨범으로" title="마지막 앨범(13)으로">' +
          '<em>Latest</em><span class="dg-jump-g" aria-hidden="true">→|</span></button>' +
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

      /* 03 FEATURING — 작은 커버 아이콘 + 곡명·아티스트·연도, 누르면 원문(유튜브)으로
         v149 — 처음에는 5줄만. 그 아래 03/아카이브와 같은 규격의 펼치기 줄,
         펼치면 하단 접기 + 따라다니는 플로팅 접기 */
      '<div class="dg-view dg-feat" id="dg-feat" data-collapsed="true">' +
      '<div class="dg-feat-fl" id="dg-feat-fl" hidden><div class="dg-feat-fl-in">' +
        '<button class="ar-float-fold" id="dg-feat-fold" type="button">접기 ↑</button>' +
      '</div></div>' +
      featSortHTML() +
      '<div class="dg-feat-in" id="dg-feat-in">' +
        (FEAT.length ? featIdx().map(function (i) { return featRow(FEAT[i], i); }).join('') : '<p class="dg-feat-empty">피처링 목록을 불러오지 못했습니다.</p>') +
      '</div>' +
      '<div class="dg-feat-morewrap" id="dg-feat-morewrap">' +
        '<div class="more" id="dg-feat-more-box">' +
          '<p class="more-n" id="dg-feat-n">—</p>' +
          '<div class="more-btns">' +
            /* v261 (#23556) — 곡 행마다 붙던 `가사` 칩을 걷고, 여기 하단 한 곳에서 전체 가사 모달을 연다 */
            '<button class="dg-feat-lybtn" id="dg-feat-ly" type="button">가사 보기</button>' +
            '<button class="more-more" id="dg-feat-more" type="button">나머지 곡 더 보기 <span aria-hidden="true">+</span></button>' +
            '<button class="more-all" id="dg-feat-fold2" type="button" hidden>접기 ↑</button>' +
          '</div>' +
        '</div>' +
      '</div></div>' +

      '<div class="dg-tip" id="dg-tip" role="status">CLICK FOR TRACKS<em>누르면 수록곡</em></div>';

    var wrap = stage.parentNode;


    views.shelf = $('#dg-shelf');
    views.grid = $('#dg-grid');
    views.feat = $('#dg-feat');
    views.shelfIn = $('#dg-shelf-in');
    shelfItems = $$('.dg-sitem', views.shelf);
    gridCells = $$('.dg-gcell', views.grid);
    light = document.getElementById('dg-light');
    tipEl = document.getElementById('dg-tip');
    detail = document.getElementById('dg-detail');
    tracksBox = document.getElementById('dg-tracks');

    /* v212 — 모바일 GRID 플로팅 설명 시트. #discography 첫 자식으로 sticky 래퍼를 두어
       섹션 안에서만 하단 바(.mbar) 바로 위에 따라다니고, 섹션을 벗어나면 함께 사라진다.
       처음에는 hidden — 앨범을 탭했을 때만 JS 가 연다 */
    dgSec = document.getElementById('discography');
    if (dgSec && !document.getElementById('dg-mfloat')) {
      var fl = document.createElement('div');
      fl.className = 'dg-mfloat';
      fl.id = 'dg-mfloat';
      fl.hidden = true;
      fl.innerHTML = '<div class="dg-msheet" id="dg-msheet" role="region" aria-label="선택한 음반 설명"></div>';
      dgSec.insertBefore(fl, dgSec.firstChild);
    }
    mfloat = document.getElementById('dg-mfloat');
    msheet = document.getElementById('dg-msheet');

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
    layoutShelf();
  }

  function measure() {
    var cs = getComputedStyle(stage);
    dgw = parseFloat(cs.getPropertyValue('--dgw')) || 200;
    tilt = parseFloat(cs.getPropertyValue('--tilt')) || 13;
    persp = parseFloat(cs.getPropertyValue('--persp')) || 2600;
  }

  /* ── 02 SHELF ────────────────────────────────────────── */
  /* pos·goal 은 '앨범 단위'의 연속 좌표. 셸프는 순환하지 않는 한 덱(01…13)이다 —
     처음 앨범 왼쪽·마지막 앨범 오른쪽에서 더 밀면 이어지지 않고 그 자리에서 멈춘다.
     goal 은 정수 칸으로 떨어지는 목표, spread 는 '멈췄을 때 벌어지는 양옆 간격'. */
  var shelf = {
    /* v210 — 셸프도 처음에는 첫 앨범(01)에 서서 '끝으로 →|' 가 뜨게 */
    pos: 0, goal: 0, vel: 0, pitch: 200, lift: 90,
    last: null, lastSpread: null, lastFocus: -1, dgw: 220, persp: 1700, fit: 0,
    spread: 1.3, spreadTo: 1.3
  };
  /* 멈춰 있을 때 중앙 스포트 앨범과 바로 양옆 사이의 간격을 벌려주는 양
   (피치 대비 비율) — 움직이는 동안에는 0 으로 좁아진다.
   v147 — 예전 0.42/0.26 중 겹침 방지(CLEAR) 몫을 덜어낸 값이다. 둘을 합치면
   정지했을 때 간격이 v146 과 똑같아진다(PC 0.42·모바 0.26) — 서 있는 모습은
   그대로 두고 움직이는 동안의 겹침만 없앤다. */
  var SPREAD_WIDE_PC = 0.335;
  var SPREAD_WIDE_MOB = 0.112;
  var SPREAD_TIGHT = 0;
  /* v147 — 카드가 중앙에 가까워져 커진 만큼 늘 밀어내 두는 여유(피치 대비).
     드래그 중에는 spread 가 0 이라 간격이 완전히 닫혔고, 그래서 커진 중앙 앨범과
     한 칸 옆 앨범(둘 다 0.9배로 커진 순간)의 가장자리가 PC 30px·모바일 37px 씩
     겹쳤다. 이 몫은 움직이는 동안에도 켜져 있어 겹치지 않는다. */
  var CLEAR_PC = 0.115;
  var CLEAR_MOB = 0.20;
  var SHELF_GAIN = 1.28;    /* 손가락 이동량 대비 서가 이동량 — 링처럼 가볍게 */

  /* ── 곡선 두 개 (v147) ──────────────────────────────────
     예전 extra 는 ad<1 에서 0, ad>=1 에서 곧바로 1 이었다. 그래서 ad=1 을 지나는
     한 프레임에 옆 앨범이 eMax(PC 83px) 만큼 순간이동하고, 그 전 구간에서는 간격이
     0 이라 겹쳤다. 이제 두 몫 모두 ad=0 과 ad=1 에서 값이 이어지고 기울기도 꺾이지
     않는다. */
  function shelfSS(t) {                       /* smoothstep 0→1, 양 끝 기울기 0 */
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t * t * (3 - 2 * t);
  }
  /* ① 겹침 방지 몫 — ad 0.45~0.7 에서 최대, 1.5 칸 밖에서는 0.
     ad=0 에서 0 이라 중앙 앨범은 제자리(부호가 뒤집혀도 튀지 않는다) */
  function shelfClear(ad) { return shelfSS(ad / 0.62) * (1 - shelfSS((ad - 0.75) / 0.75)); }
  /* ② 멈췄을 때 벌어지는 몫 — 0→1 로 매끄럽게 올라 ad=1 에서 1,
     ad=2 에서 0.6, ad=3.2 에서 0 (바깥으로 갈수록 원래 피치로 돌아온다) */
  function shelfProf(ad) {
    if (ad <= 0) return 0;
    if (ad < 1) return shelfSS(ad);
    if (ad < 2) return 1 - 0.4 * shelfSS(ad - 1);
    if (ad < 3.2) return 0.6 * (1 - shelfSS((ad - 2) / 1.2));
    return 0;
  }

  /* 같은 값이면 DOM에 쓰지 않는다 — 스타일 재계산을 줄이는 핵심 */
  function setProp(el, k, v) {
    var c = el.__sv || (el.__sv = {});
    if (c[k] === v) return;
    c[k] = v;
    el.style.setProperty(k, v);
  }

  /* 앨범 i 가 지금 중심에서 몇 칸 떨어져 있는지 — 한 덱이므로 그냥 차이 */
  function shelfDelta(i) { return i - shelf.pos; }
  /* 지금 중앙에 서 있는 앨범(0..N-1) — 덱의 끝을 넘보지 않는다 */
  function shelfAlbum() { return clamp(Math.round(shelf.pos), 0, N - 1); }
  /* 지금 앨범 → album 까지 (한 덱이라 방향만 남는다) */
  function shelfStep(album) { return clamp(album, 0, N - 1) - shelfAlbum(); }
  /* 목표를 정수 칸으로 잡는다 (관성 없이 바로 그 칸으로 미끄러진다) */
  function shelfAim(step) {
    shelf.vel = 0;
    shelf.goal = clamp(Math.round(shelf.pos) + (step || 0), 0, N - 1);
  }
  /* 서가 좌표를 덱 범위 안으로 — 양 끝에서는 살짝 늘어났다 돌아오는 고무줄 */
  function shelfClampPos(v) {
    if (v < 0) return v * 0.32;
    if (v > N - 1) return (N - 1) + (v - (N - 1)) * 0.32;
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
    /* 무대 가로폭·양옆 페이드 폭 — 끝단 블러 계산용.
       CSS 의 `--sfade: clamp(52px, 9.2vw, 176px)` 와 같은 값을 쓴다. */
    var sw = views.shelf.clientWidth || stage.clientWidth || window.innerWidth || 1200;
    shelf.halfW = sw / 2;
    shelf.fadeW = Math.min(176, Math.max(52, sw * 0.092));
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
    /* 모바일 라이트 — 앨범 밑 거울 반사가 무대 밑선에 칼같이 잘리지 않게 아래를 더 준다
       (v185 반사 시작을 내린 간격만큼 여유를 늘려 페이드 끝이 밑선에 닿지 않게.
        v186에서 반사 간격을 6.5%→10%(약 +8px)로 더 내린 만큼 114→122.
        v194 — 반사 간격을 10%→13.5%로 더 벌리면서, 무대 밑선(그 아래 단 검은 선)을
        사용자 요청대로 조금 위로 당겨 122→105. 반사 페이드 끝은 마스크를 58%→61%로
        앞당겨 밑선에서 약 9px 위에서 이미 0 에 닿게 했다 (픽셀 확인, 잘림 없음).
        v195 — "블러 밑에 줄이랑 정보들 좀만 땡기셈": 아래 여유 105→86(약 -19px)으로
        무대 밑선과 그 아래 앨범 정보를 함께 위로 당긴다. 밑선이 19px 올라온 만큼
        반사 페이드 0 지점도 CSS 에서 61%→68%(약 15px 위)로 당겨, 잘린 칼선 없이
        밑선 바로 위에서 스러지게 했다 (픽셀 확인). */
    if (MOB && document.body.getAttribute('data-theme') === 'light') pad = 86;
    /* v206 — PC 라이트 거울 반사를 철회하며 v200 의 반사용 여유(카드 높이 × 0.19)도 함께 걷어냈다.
       PC 라이트 셸프는 v199 이전처럼 바닥 그림자용 기본 여유(pad 72)를 쓴다. */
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
    var focusIdx = shelfAlbum();
    for (var i = 0; i < N; i++) {
      var el = shelfItems[i];
      if (!el) continue;
      if (changed || force) {
        var d = shelfDelta(i);
        var ad = Math.abs(d);
        var near = Math.max(0, 1 - ad);
        /* 양옆 간격 — ① 카드가 커진 만큼 늘 벌려 두는 여유 + ② 멈췄을 때 더 벌어지는 공기.
           중앙 앨범은 제자리이고 바깥으로 갈수록 원래 피치로 돌아온다 */
        var extra = 0;
        if (d !== 0) {
          /* ① 겹침 방지(늘 켜짐) + ② 정지했을 때 벌어지는 공기(spread) —
             둘 다 shelf.pitch 배율. ad=0·1 에서 값이 이어져 경계 점프가 없다. */
          var gapK = (MOB ? CLEAR_MOB : CLEAR_PC) * shelfClear(ad) +
                     (MOB ? SPREAD_WIDE_MOB : SPREAD_WIDE_PC) * shelfProf(ad) * shelf.spread;
          extra = (d < 0 ? -1 : 1) * shelf.pitch * gapK;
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
        /* v174p — 무대 좌우 끝으로 밀려나는 앨범은 더 흐려진다.
           끝단은 mask 로 투명해지지만 그 앞 구간은 초점이 풀린 채 남아야
           '잘린 판'이 아니라 '무대 밖으로 이어지는 서가'로 읽힌다. */
        if (!MOB) {
          var xiA = Math.abs(d * shelf.pitch + extra);
          var hw = shelf.dgw * (0.64 + 0.52 * near) * 0.53;   /* 앞면 절반 + 두께 여유 */
          var room = (shelf.halfW || 600) - (xiA + hw);        /* 무대 끝선까지 남은 여유 */
          if (room < (shelf.fadeW || 140)) {
            var ke = Math.min(1, Math.max(0, ((shelf.fadeW || 140) - room) / ((shelf.fadeW || 140) + hw)));
            var be = ke * ke * shelf.dgw * 0.080;
            if (be > bl) bl = be;
          }
        }
        setProp(el, '--py', (-shelf.lift * near).toFixed(1) + 'px');
        /* v178 — 모바일 라이트 거울 반사는 스포트에서 멀어지면 옅어진다.
           반대로 부딪치는 블러 레이어 수를 줄이는 성능 가드이기도 하다(먼 앨범은 0) */
        setProp(el, '--mop', Math.max(0, Math.min(1, 1.55 - ad * 0.52)).toFixed(3));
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
    if (state.mode === 'shelf') return shelfItems[shelfAlbum()] || null;
    return null;
  }

  /* ── 조명 ─────────────────────────────────────────────
     v145j — 조명은 앨범 카드(3D) 안이 아니라 무대 바깥(wrap)의 2D 레이어다.
     위치·크기는 포커스 앨범이 화면에 그려진 사각형에서 계산해 --lx/--ly/--lw/--lh 로
     넣는다. 그래서 리프트·확대·원근이 끝난 뒤에도 앨범 뒤에 정확히 앉고, 카드보다
     뒤(z-index 0 < 무대 1)라 앞면을 덮지 않는다.
     v146 — 색은 드래그 중에도 중앙 앨범이 바뀔 때마다 즉시 전환('따다다닥'), 좌표는
     드래그 중 무대 중앙에 고정한 채 손을 뗀 뒤에만 다시 잰다.
     v145l — 좌표는 '멈춰서 전환(0.26s)까지 끝난' 순간에만 잰다(lightGeom 캐시).
     드래그 중에는 스포트 카드가 옆으로 밀려 있고, 손을 뗀 직후에는 .dg-pop 이 아직
     커지는 중이라 그 사각형을 재면 조명이 엉뚱한 자리·크기로 튀었다. 또 셸프의 스포트
     앨범은 언제나 무대 정중앙에 서므로 x 는 아예 재지 않고 무대 중앙으로 고정한다. */
  var lightTimer = 0, lightFocus = -1, lightDirty = false, lightSettle = 0;
  var lightGeom = null;   /* 정지 상태에서 한 번 잰 셸프 조명 기하 — 앨범이 바뀌어도 같다 */
  var lightStill = false; /* 전환이 끝나 좌표를 믿어도 되는 순간인가 */
  /* 빛의 넓이 — 앨범 실측 크기 대비 배율. v145l: PC 를 조금 좁혀 앨범 뒤에 응축,
     모바일은 라이브 v142 셸프처럼 앨범 바로 뒤에서 진하고 또렷하게 */
  var LMUL_PC = { w: 2.6, h: 2.1 }, LMUL_MOB = { w: 2.6, h: 2.15 };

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
    /* 색은 언제나 즉시 — 드래그 중에도 중앙을 지나는 앨범 색으로 따다다닥 바뀐다.
       (중앙 앨범이 바뀌는 순간 applyShelf → placeLightSoon 이 불린다) */
    tintLight();
    /* 위치·크기는 드래그 중에 재지 않는다 — 스포트 카드가 밀린 좌표를 따라가면
       조명만 옆으로 흘러간다. 캐시한 무대 중앙 좌표를 그대로 두고, 멈춘 뒤 한 번 잰다 */
    if (state.drag) { lightDirty = true; return; }
    if (lightTimer) return;
    lightTimer = setTimeout(function () { lightTimer = 0; placeLight(); }, 0);
  }

  /* 지금 그려진 스포트 앨범의 사각형을 잰다 — 정지 상태에서만 부른다 */
  function measureLight() {
    var el = focusEl(), wrap = stage.parentNode;
    if (!el || !wrap) return null;
    var card = el.querySelector('.dg-pop') || el;
    var cr = card.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
    if (cr.width <= 4 || wr.width <= 4) return null;
    return {
      key: Math.round(wr.width) + (isMobileView() ? 'm' : 'p'),
      x: wr.width / 2,                                  /* 셸프 스포트는 늘 무대 중앙 */
      y: cr.top - wr.top + cr.height / 2,
      w: cr.width, h: cr.height
    };
  }

  function applyLight(g) {
    if (!light || !g) return;
    var m = isMobileView() ? LMUL_MOB : LMUL_PC;
    /* 조명은 앨범보다 넉넉히 넓게 — 넓게 퍼지되 무대 위아래로 넘치지 않게 */
    var lw = g.w * m.w;
    var lh = Math.max(g.h * m.h, lw * 0.6);
    light.style.setProperty('--lx', g.x.toFixed(1) + 'px');
    light.style.setProperty('--ly', g.y.toFixed(1) + 'px');
    light.style.setProperty('--lw', lw.toFixed(1) + 'px');
    light.style.setProperty('--lh', lh.toFixed(1) + 'px');
  }

  function placeLight() {
    if (!light) return;
    if (state.mode !== 'shelf') { light.classList.remove('is-on'); lightGeom = null; return; }
    tintLight();
    var wrap = stage.parentNode;
    var wr = wrap ? wrap.getBoundingClientRect() : null;
    if (!wr || wr.width < 5) { light.classList.add('is-on'); return; }
    var key = Math.round(wr.width) + (isMobileView() ? 'm' : 'p');
    if (lightStill) {
      var g = measureLight();
      if (g) lightGeom = g;
    } else if (!lightGeom || lightGeom.key !== key || lightGeom.h < 5) {
      /* 캐시가 없거나 폭·모드가 바뀐 첫 순간 — 어쩔 수 없이 한 번 재고,
         정지한 뒤의 정확한 측정이 곧 덮어쓴다 */
      var g2 = measureLight();
      if (g2) lightGeom = g2;
    }
    applyLight(lightGeom);
    light.classList.add('is-on');
  }

  /* 모드·앨범이 바뀐 직후 — 캐시로 즉시 앉히고, 전환(0.26s)이 끝난 자리에서 다시 잰다 */
  function placeLightSettled() {
    lightStill = false;
    placeLight();
    if (lightSettle) { clearTimeout(lightSettle); lightSettle = 0; }
    kick();
  }

  /* 조명을 다시 잴 시점 — 멈춘 자리에 앉은 뒤 .dg-pop 전환(.26s)까지 기다린다 */
  function lightSettleSoon() {
    if (lightSettle) return;
    lightSettle = setTimeout(function () {
      lightSettle = 0;
      if (state.drag) return;
      lightStill = true;
      tintLight();
      placeLight();
    }, 300);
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
    detail.innerHTML =
      '<div class="dg-d-l">' +
        /* v253p — 사용자 지시(#22227): 숫자 옆 `RELEASE / 30` 을 지우고 `01 · DIGITAL · 믹스테입` 만 */
        '<p class="dg-d-ix"><b>' + num + '</b><span>' + (FORM[r.form]) + ' · ' + esc(TYPE[r.kind] || r.kind) + '</span></p>' +
        '<h3 class="dg-d-tt">' + esc(r.title) + '</h3>' +
        '<p class="dg-d-ko">' + esc(r.artist) + '</p>' +
      '</div>' +
      '<div class="dg-d-r">' +
        '<dl class="dg-d-spec">' +
          '<dt>발매</dt><dd>' + r.date.replace(/-/g, '.') + ' · ' + esc(r.label) + '</dd>' +
          '<dt>수록</dt><dd>' + r.tracks.length + '곡 · ' + runtime(r) + '</dd>' +
          '<dt>판본</dt><dd>' + esc(r.edShort || (r.editions || []).join(' · ')) + '</dd>' +
        '</dl>' +
        '<div class="dg-d-acts">' +
          '<button class="dg-ghost dg-lybtn" type="button" id="dg-ly">가사 전체보기</button>' +
          '<button class="dg-cta" type="button" id="dg-open">트랙 ' + r.tracks.length + '곡 보기 <span aria-hidden="true">→</span></button>' +
          '<button class="dg-ghost" type="button" id="dg-prev2">← 이전</button>' +
          '<button class="dg-ghost" type="button" id="dg-next2">다음 →</button>' +
        '</div>' +
      '</div>';
    var o = $('#dg-open', detail);
    if (o) o.addEventListener('click', function () { toggleTracks(!state.open); });
    var lb = $('#dg-ly', detail);
    if (lb) lb.addEventListener('click', function () { lyOpen(state.focus, -1); });
    $('#dg-prev2').addEventListener('click', function () { go(state.focus - 1); });
    $('#dg-next2').addEventListener('click', function () { go(state.focus + 1); });
    if (state.sheetOpen && sheetOpenAllowed()) renderSheet();
  }

  /* v237 — 행 구조: 번호 · 곡명(가사) · 시간 · 가사 칩 · 유튜브 원문.
     곡명과 `가사` 칩은 그 트랙 가사를 열고, 끝의 ↗ 만 유튜브로 나간다. */
  function trackRowsHTML(r) {
    return r.tracks.map(function (t, i) {
      var n = String(i + 1).padStart(2, '0');
      var known = typeof t._ly !== 'undefined';
      var has = known ? !!t._ly : true;
      var lyr = has
        ? '<button class="dg-tr-ly" type="button" data-lygo="' + i + '" aria-label="' + esc(t.title) + ' 가사 보기">가사</button>'
        : '<span class="dg-tr-ly is-off">가사 없음</span>';
      var right = t.yt
        ? '<a class="dg-tr-a" href="' + esc(t.yt) + '" target="_blank" rel="noopener" title="' +
            esc((t.ytTitle || t.title) + (t.ytCh ? ' — ' + t.ytCh : '')) + '" aria-label="유튜브에서 듣기">↗</a>'
        : '<span class="dg-tr-a is-off" aria-hidden="true">·</span>';
      return '<div class="dg-tr">' +
        '<span class="dg-tr-n">' + n + '</span>' +
        '<button class="dg-tr-t dg-tr-go" type="button" data-lygo="' + i + '" title="가사 보기">' + esc(t.title) + '</button>' +
        '<span class="dg-tr-d">' + esc(t.dur || '') + '</span>' +
        lyr + right +
        '</div>';
    }).join('');
  }

  function renderTracks() {
    if (!tracksBox) return;
    var r = REL[state.focus];
    var lk = r.tracks.filter(function (t) { return t.yt; }).length;
    var rows = trackRowsHTML(r);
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

  /* ── v212 GRID 플로팅 설명 시트 ─────────────────────────
     GRID 에서 앨범을 탭하면 화면 바닥(모바일은 하단 바 바로 위)에 선택한 앨범의
     설명이 뜬다. v232 부터 PC 도 같은 시트를 쓴다 — 화면 바닥에 빈 틈 없이 붙고
     본문 폭에 맞춰 가운데 선다. SHELF·FEATURING 에서는 뜨지 않는다.
     스크롤해서 격자 끝을 지나거나 디스코그래피 영역을 벗어나면 스스로 닫힌다. */
  function sheetOpenAllowed() { return state.mode === 'grid'; }

  /* 하단 바(.mbar) 실제 높이를 재서 CSS 로 넘긴다 — 시트 아랫변을 바 위에 틈 0 으로 */
  function measureSheetBar() {
    var bar = document.querySelector('.mbar');
    var h = (isMobileView() && bar) ? bar.getBoundingClientRect().height : 0;
    document.documentElement.style.setProperty('--dg-bar-h', (h || 0) + 'px');
  }

  function sheetBarTop() {
    if (isMobileView()) {
      var bar = document.querySelector('.mbar');
      if (bar && bar.getBoundingClientRect().height) return bar.getBoundingClientRect().top;
    }
    return window.innerHeight;
  }

  /* v253p (#22487) — GRID 에서 아래 상세 패널이 이미 화면 안(하단 바 위)에 들어와 있는지.
     들어와 있으면 플로팅 시트를 띄우지 않는다 — 마지막 줄 앨범을 누르거나 스크롤로
     상세가 올라오면 같은 앨범 설명이 한 화면에 두 번 보였다. */
  function detailInView() {
    if (!detail) return false;
    var r = detail.getBoundingClientRect();
    return r.height > 0 && r.top < sheetBarTop() - 2;
  }

  /* 시트가 더는 화면 아래에 붙어 있을 자리가 없으면 닫는다 — 격자가 모두 시트 위로
     올라갔거나(영역 끝 도달), 디스크그래피 섹션의 바닥이 하단 선을 지나갔다면.
     상세 패널이 화면에 들어와도 접는다 (#22487) */
  function checkSheetBounds() {
    if (!state.sheetOpen || !msheet || !views.grid) return;
    if (mfloat && mfloat.hidden) return;
    if (detailInView()) { closeSheet(); return; }
    var line = sheetBarTop();
    var sh = msheet.getBoundingClientRect();
    var g = views.grid.getBoundingClientRect();
    var sec = dgSec ? dgSec.getBoundingClientRect() : null;
    if (g.bottom <= sh.top + 1 || g.top >= line - 1 || (sec && sec.bottom <= line + 1)) closeSheet();
  }

  var sheetTick = false;
  function onSheetScroll() {
    if (!state.sheetOpen || sheetTick) return;
    sheetTick = true;
    requestAnimationFrame(function () { sheetTick = false; checkSheetBounds(); });
  }

  function renderSheet() {
    if (!msheet) return;
    var r = REL[state.focus];
    var num = String(state.focus + 1).padStart(2, '0');
    var lk = r.tracks.filter(function (t) { return t.yt; }).length;
    var open = !!state.sheetTracks;
    msheet.innerHTML =
      '<div class="dg-ms-head">' +
        '<span class="dg-ms-cover"><img src="' + r.cover + '" alt="" loading="lazy" decoding="async"></span>' +
        '<div class="dg-ms-tx">' +
          /* v253p — GRID 시트도 `01 · DIGITAL · 믹스테입` (`/ 30` 제거) */
          '<p class="dg-ms-ix"><b>' + num + '</b><span>' + esc(FORM[r.form] || r.form) + '</span><span>' + esc(typeLabel(r)) + '</span></p>' +
          '<h3 class="dg-ms-tt">' + esc(r.title) + '</h3>' +
          '<p class="dg-ms-sub">' + esc(r.artist) + ' · ' + r.date.replace(/-/g, '.') + '</p>' +
        '</div>' +
        '<button class="dg-ms-close" id="dg-ms-close" type="button" aria-label="설명 닫기"><span aria-hidden="true">✕</span></button>' +
      '</div>' +
      '<div class="dg-ms-mid">' +
        '<dl class="dg-ms-spec">' +
          '<dt>발매</dt><dd>' + r.date.replace(/-/g, '.') + ' · ' + esc(r.label) + '</dd>' +
          '<dt>수록</dt><dd>' + r.tracks.length + '곡 · ' + runtime(r) + '</dd>' +
          '<dt>판본</dt><dd>' + esc(r.edShort || (r.editions || []).join(' · ')) + '</dd>' +
        '</dl>' +
      '</div>' +
      '<div class="dg-ms-acts">' +
        '<p class="dg-ms-meta">수록 ' + r.tracks.length + '곡</p>' +
        '<div class="dg-ms-btns">' +
          '<button class="dg-ghost dg-lybtn" id="dg-ms-ly" type="button">가사 전체보기</button>' +
          '<button class="dg-cta dg-ms-btn" id="dg-ms-tracks" type="button" aria-expanded="' + open + '">' +
            (open ? '트랙 접기' : '트랙 ' + r.tracks.length + '곡 보기') +
            ' <span aria-hidden="true">' + (open ? '↑' : '→') + '</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="dg-ms-tr" id="dg-ms-tr"' + (open ? '' : ' hidden') + '>' +
        '<p class="dg-ms-trh"><span><em>TRACKLIST</em>' + r.tracks.length + '곡</span><span>유튜브 ' + lk + '곡</span></p>' +
        '<div class="dg-tr-list">' + trackRowsHTML(r) + '</div>' +
      '</div>';
  }

  /* v232e — 띡 끊기지 않고 페이드 인/아웃. .is-open 이 opacity·visibility·transform 을
     전환하고, hidden 은 전환이 끝난 뒤에야 붙인다(모션 최소화 설정이면 바로) */
  var sheetFadeTimer = 0;

  function openSheet() {
    if (!sheetOpenAllowed()) return;
    /* v253p (#22487) — 아래 상세(.dg-detail)가 이미 화면에 걸쳐 있으면 같은 앨범 정보를
       한 화면에 두 번 띄우지 않는다. 시트를 열지 않고, 열려 있으면 접는다 */
    if (detailInView()) { if (state.sheetOpen) closeSheet(); return; }
    state.sheetOpen = true;
    measureSheetBar();
    renderSheet();
    if (!mfloat) return;
    clearTimeout(sheetFadeTimer);
    mfloat.hidden = false;
    requestAnimationFrame(function () {
      if (state.sheetOpen && mfloat) mfloat.classList.add('is-open');
    });
  }

  function closeSheet() {
    state.sheetOpen = false;
    state.sheetTracks = false;
    if (!mfloat) return;
    mfloat.classList.remove('is-open');
    clearTimeout(sheetFadeTimer);
    sheetFadeTimer = setTimeout(function () {
      if (!state.sheetOpen && mfloat) mfloat.hidden = true;
    }, REDUCE ? 0 : 300);
  }

  function toggleSheetTracks(open) {
    state.sheetTracks = !!open;
    renderSheet();
  }

  /* ── 모드 ────────────────────────────────────────────── */
  /* 뷰 판정 — 모바일 뷰에서도 모드는 SHELF · GRID 두 가지로 같다 */
  function isMobileView() { return document.body.dataset.view === 'mobile'; }

  function setMode(m, instant) {
    /* v148 — 모드는 SHELF · GRID · FEATURING 세 가지. 모르는 값은 SHELF 로 모인다 */
    if (m !== 'grid' && m !== 'feat') m = 'shelf';
    if (m === state.mode && !instant) return;
    state.mode = m;
    stage.dataset.mode = m;
    if (dgSec) dgSec.setAttribute('data-dgmode', m);
    if (m !== 'grid' && state.sheetOpen) closeSheet();
    if (m !== 'shelf') { endDrag(); state.drag = null; }
    try { localStorage.setItem('ja_dg_mode', m); } catch (e) {}
    $$('.dg-mode', document).forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.dgMode === m));
    });
    [['shelf', views.shelf], ['grid', views.grid], ['feat', views.feat]].forEach(function (p) {
      if (p[1]) p[1].classList.toggle('is-on', p[0] === m);
    });
    hideTip();
    if (m === 'shelf') {
      shelf.pos = state.focus;
      shelf.goal = state.focus;
      shelf.vel = 0;
      shelf.spread = 1;
      shelf.spreadTo = 1;
    }
    shelf.vel = 0;
    /* 그리드·피처링은 무대 높이가 내용에 맞게 바뀌고, 돌아올 때는 다시 고정 높이 기준으로 잰다 */
    relayout(true);
    /* v150 — 피처링을 떠날 때는 펼침도 함께 접는다. 펼친 채 GRID 로 오가도
       .dg-feat 이 흐름에서 빠져(CSS) 여백이 남지 않고, 다시 FEATURING 으로
       돌아오면 늘 접힌 5줄에서 시작한다 */
    if (m !== 'feat' && featOpen) setFeatOpen(false, false);
    if (m === 'grid') { views.grid.classList.add('is-in'); syncGrid(); }
    if (m === 'feat') { views.feat.classList.add('is-in'); setFeatOpen(false, false); }
    /* 피처링 모드에서는 앨범용 상세 패널·트랙리스트를 걷어낸다 */
    if (m === 'feat' && state.open) { toggleTracks(false); }
    placeLightSettled();
    syncModeBar();
    syncFeatChrome();
    updateJumps();
    syncNavPlace();
    kick();
  }

  /* 섹션 설명문 — 모드에 따라 앨범용 ↔ 피처링용으로 바뀐다
     (v247p: 제목 옆 옆말(.t-num)을 걷어 이제 제목은 건드리지 않는다) */
  var secTxt = null;
  function cacheSecText() {
    var el = $('.dg .sec-sub');
    secTxt = { el: el, el0: el ? el.innerHTML : '' };
  }
  /* v251p — 부연설명이 PC·모바일 한 문장으로 통일돼(.sub-pc/.sub-mb 없음)
     피처링 모드에서도 같은 한 줄 톤으로만 바꾼다 */
  var FEAT_SUB = '피처링 참여곡 목록.';

  /* 피처링 모드에서는 좌우 화살표·카운터가 의미가 없다 — 감추고 머리말 숫자·설명문을 바꿔 단다 */
  function syncFeatChrome() {
    var feat = state.mode === 'feat';
    var nav = $('.dg-nav');
    if (nav) nav.hidden = feat;
    var meta = document.getElementById('dg-meta');
    if (meta) meta.textContent = feat ? (FEAT.length + ' FEATURING TRACKS') : (N + ' RELEASES');
    if (secTxt && secTxt.el) secTxt.el.innerHTML = feat ? FEAT_SUB : secTxt.el0;
    document.body.classList.toggle('dg-feat-on', feat);
  }

  /* 모드 버튼 — SHELF · GRID · FEATURING 세 개, 번호(01·02·03)는 HTML 그대로 둔다 */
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
    if (state.mode === 'feat') return;
    if (state.mode === 'shelf') {
      /* 한 덱 — 0..N-1 사이에서만 움직이고 양 끝은 막힌다 */
      var step = shelfStep(i);
      if (!step) return;
      shelfAim(step);
      kick();
      return;
    }
    i = clamp(i, 0, N - 1);
    setFocus(i, true);
  }

  /* 처음(01) · 끝(13) 으로 바로 건너뛰기 — 셸프는 부드럽게 미끄러진다 */
  function jumpTo(which) {
    if (state.mode === 'feat') return;
    var target = which === 'first' ? 0 : N - 1;
    if (state.mode === 'shelf') {
      if (target === shelfAlbum() && Math.abs(shelf.pos - target) < 0.02) return;
      shelf.vel = 0;
      shelf.goal = target;
      setFocus(target, true);
      kick();
      return;
    }
    setFocus(target, true);
  }

  /* 처음·끝 점프 — 한 덱(01…13)의 끝에 섰을 때만 반대쪽 끝 점프가 앨범 옆에 나타난다.
     모바일에서는 버튼이 앨범 위에 겹치므로 중간 구간에서는 숨긴다.
     · 첫 앨범(01) → '끝으로 →|'   · 마지막 앨범(13) → '|← 처음으로' */
  /* v201 — 모바일에서는 무대 위 버튼(.dg-jump)을 CSS 로 숨기고, 같은 버튼이 상단 화살표 줄
     (.dg-navjump)에 뜬다. 둘을 함께 켜고 끈다 — 셸프 모드의 양 끝에서만. */
  var jumpFirstEl = null, jumpLastEl = null, navJumpFirstEl = null, navJumpLastEl = null, jumpKey = '';
  function updateJumps() {
    if (!jumpFirstEl || !jumpLastEl) return;
    var at = shelfAlbum();
    var shelfOn = state.mode === 'shelf';
    var key = at + ':' + (shelfOn ? 's' : state.mode);
    if (key === jumpKey) return;
    jumpKey = key;
    /* v212 — SHELF 에서는 모든 음반(01~30)에서 '처음으로·끝으로'를 항상 띄운다.
       양 끝(01·30)에서는 그 방향 버튼만 연하게 누를 수 없게('is-edge') 둔다.
       GRID·FEATURING 에서는 예전처럼 숨긴다. */
    var atFirst = shelfOn && at <= 0;
    var atLast = shelfOn && at >= N - 1;
    jumpFirstEl.classList.toggle('is-show', shelfOn && atLast);
    jumpLastEl.classList.toggle('is-show', shelfOn && atFirst);
    if (navJumpFirstEl) {
      navJumpFirstEl.classList.toggle('is-show', shelfOn);
      navJumpFirstEl.classList.toggle('is-edge', atFirst);
      navJumpFirstEl.setAttribute('aria-disabled', atFirst ? 'true' : 'false');
    }
    if (navJumpLastEl) {
      navJumpLastEl.classList.toggle('is-show', shelfOn);
      navJumpLastEl.classList.toggle('is-edge', atLast);
      navJumpLastEl.setAttribute('aria-disabled', atLast ? 'true' : 'false');
    }
    syncNavPlace();
  }

  /* ── v253p · 모바일에서 `|← Earliest` · `Latest →|` 두 버튼만 무대 아래로 ──
     사용자 지시(#22237 · #22240 → #22258 정정).
       · 모바일 SHELF: 두 버튼은 앨범 커버 무대(.dg-stage) 아래, 상세 시작 전
         가로 실선(.dg-detail 의 border-top) 바로 위 `#dg-navb` 양 끝에 선다.
         `01 / 30` 카운터는 위쪽(`SHELF GRID FEATURING` 아래) 그대로.
       · PC: 두 버튼은 지금처럼 `.dg-nav` 안 카운터 양옆 그대로.
     버튼 자체를 옮기므로 참조(jumpFirstEl 등)와 리스너는 그대로 살아 있다. */
  var navBarEl = null;
  function syncNavPlace() {
    var nav = $('.dg-nav');
    navBarEl = navBarEl || document.getElementById('dg-navb');
    if (!nav || !navBarEl || !navJumpFirstEl || !navJumpLastEl) return;
    var mob = isMobileView();
    if (mob) {
      if (navJumpFirstEl.parentNode !== navBarEl) {
        navBarEl.appendChild(navJumpFirstEl);
        navBarEl.appendChild(navJumpLastEl);
      }
    } else if (navJumpFirstEl.parentNode !== nav) {
      var cnt = $('.dg-count', nav);
      if (cnt) {
        nav.insertBefore(navJumpFirstEl, cnt);
        nav.insertBefore(navJumpLastEl, cnt.nextSibling);
      }
    }
    /* SHELF 가 아닐 때(GRID·FEATURING)는 예전처럼 두 버튼이 숨어 줄도 사라진다 */
    navBarEl.hidden = !(mob && state.mode === 'shelf');
  }

  /* ── 루프 ────────────────────────────────────────────── */
  var raf = null, lastT = 0;

  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  /* 무대가 멈췄을 때 한 번 — 조명 위치·상세 패널을 정리한다 */
  function setIdle(on) {
    if (!on) return;
    lightDirty = false;
    placeLightSettled();
    if (detailDirty) { detailDirty = false; flushDetail(); }
  }

  function frame(t) {
    raf = null;
    var running = state.visible && !document.hidden;
    if (!running) { lastT = 0; return; }
    var dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
    lastT = t;
    var busy = false;

    if (state.mode === 'shelf') {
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
      /* 멈춰 있으면 양옆 간격이 벌어지고(v142 의 0.16 이징), 드래그·이동 중에는 좁아진다 */
      var resting = !state.drag && Math.abs(shelf.vel) < 0.02 && Math.abs(shelf.goal - shelf.pos) < 0.02;
      shelf.spreadTo = resting ? 1 : SPREAD_TIGHT;
      if (Math.abs(shelf.spread - shelf.spreadTo) > 0.0006) {
        shelf.spread += (shelf.spreadTo - shelf.spread) * 0.16;
        busy = true;
      } else if (shelf.spread !== shelf.spreadTo) {
        shelf.spread = shelf.spreadTo;
      }
      /* 회전·드래그 중 미뤄 둔 조명 — 멈춘 자리에 앉고 전환까지 끝나야 정확히 잰다.
         그 전에는 캐시한 좌표(무대 중앙)를 그대로 유지해 조명이 따라 흘러가지 않는다 */
      var still = resting && Math.abs(shelf.goal - shelf.pos) < 0.002 &&
                  Math.abs(shelf.spread - shelf.spreadTo) < 0.0008;
      if (!still) lightStill = false;
      if (still && lightDirty) { lightDirty = false; tintLight(); placeLight(); }
      if (still) lightSettleSoon();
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
    if (state.mode !== 'shelf') return;                /* 전체 보기·피처링은 세로 스크롤 영역 */
    /* 처음으로·끝으로 버튼은 드래그 시작이 아니다 */
    if (e.target.closest && e.target.closest('.dg-jump')) return;
    if (e.pointerType === 'mouse' && e.button != null && e.button !== 0) return;
    state.moved = 0;
    var it = e.target.closest ? e.target.closest('.dg-item') : null;
    state.drag = {
      id: e.pointerId,
      x0: e.clientX, y0: e.clientY, t0: Date.now(), moved: 0, axis: null,
      touch: e.pointerType !== 'mouse',
      pos0: shelf.pos, item: it,
      last: e.clientX, lastY: e.clientY, lastT: Date.now(), vx: 0
    };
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

    if (state.mode === 'shelf') {
      var pitch = shelf.pitch;
      d.vx = (stepX / dtm) * 16 / pitch;
      /* 한 덱(01…13) — 양 끝에서 더 오면 고무줄처럼 조금만 늘어난다. 순환 없음 */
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
    /* 색은 드래그 내내 중앙 앨범 따라 이미 맞춰져 있다 — 손을 뗀 자리에서 좌표만
       캐시한 무대 중앙 그대로 다시 앉힌다(여기서 좌표를 재지 않는다) */
    placeLightSoon();

    if (cancelled) { shelf.goal = clamp(Math.round(shelf.pos), 0, N - 1); kick(); return; }

    var quick = Date.now() - d.t0 < 620;
    if (d.moved < 9 && quick) {
      var it = d.item;
      if (it) handleItemTap(it);
      return;
    }

    if (state.mode === 'shelf') {
      /* 튕기면 그 방향으로 몇 칸 미끄러진 뒤 제 칸에 멈춘다 — 덱 끝을 넘지 않는다 */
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
    if (state.mode === 'shelf') {
      if (shelfAlbum() !== i) { shelfAim(shelfStep(i)); kick(); return; }
      toggleTracks(!state.open);
      return;
    }
    /* v212 — GRID: 탭하면 화면 바닥의 설명 시트를 연다(모바일·PC 공통). 같은 앨범을
       다시 탭하면 시트 안 트랙리스트를 펼치고 접는다 (아래 .dg-detail 로 스크롤 불필요) */
    if (state.mode === 'grid') {
      if (!state.sheetOpen || state.focus !== i) {
        state.sheetTracks = false;
        if (state.focus !== i) setFocus(i, true);
        openSheet();
      } else {
        toggleSheetTracks(!state.sheetTracks);
      }
      return;
    }
    if (state.focus !== i) { setFocus(i, true); return; }
    toggleTracks(!state.open);
  }

  function onWheel(e) {
    if (state.mode !== 'shelf') return;                /* 그리드·피처링 스크롤은 브라우저에 맡긴다 */
    var horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (!horizontal && !e.shiftKey) return;
    var dv = horizontal ? e.deltaX : e.deltaY;
    if (!dv) return;
    e.preventDefault();
    if (state.mode === 'shelf') {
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
    if (e.key === 'ArrowRight') { go(state.focus + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { go(state.focus - 1); e.preventDefault(); }
    else if (e.key === 'Home') { jumpTo('first'); e.preventDefault(); }
    else if (e.key === 'End') { jumpTo('last'); e.preventDefault(); }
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
    if (state.mode !== 'shelf') stage.style.height = '';
    layoutShelf();
    if (state.mode === 'feat') applyFeatChrome();   /* PC↔모바일 전환 — 접힌 줄 수가 달라진다 */
    lightStill = false;      /* 새 레이아웃 — 정지한 뒤 다시 잰다 */
    placeLight();
    kick();
  }

  /* ──────────────────────────────────────────────────────────────
     v237 · 수록곡 가사 전체보기
     앨범 상세(SHELF 하단)·GRID 시트의 `가사 전체보기`, 또는 트랙 행을 고르면
     라이브러리 가사 색인(assets/lyrics.json, 274곡)과 맞춘 그 앨범 전 트랙의
     가사를 한 창에서 이어 읽는다. 연주·인터미션처럼 가사가 없는 트랙은 `가사 없음`.
     ────────────────────────────────────────────────────────────── */
  var LY = null, LYWAIT = null, LYREL = -1, LYBACK = null;
  var lyTick = false, LYCUR = -1, LYHINT = '';
  /* v256p — 피처링 곡을 같은 가사 모달에서 열기 위한 가상 릴리스(앨범 하나)
     v257p (#22917) — 그 가상 릴리스도 145곡 사이를 상단 전환 바로 오간다 */
  var LYFEAT = null;
  var FEATI = -1;                     /* 피처링 모드에서 지금 보고 있는 곡의 순번 */
  function lyRel(i) { return (i >= 0 ? REL[i] : LYFEAT) || null; }

  /* 제목 정규화 — 두 단계로 맞춘다.
     full: 괄호 안 feat 만 떼고 (Interlude) 같은 표기는 남긴다 → Slump ↔ Slump (Interlude) 구분
     base: 괄호를 통째로 떼고 비교하는 2차 후보 (VIVID (feat. Insooni) ↔ VIVID) */
  function lyFull(s) {
    var t = String(s == null ? '' : s).toLowerCase();
    t = t.replace(/[\(\[\{]\s*(?:feat|ft)\.?[^\)\]\}]*[\)\]\}]/g, ' ');
    t = t.replace(/\s+(?:feat|ft)\.?\s.*$/, ' ');
    return t.replace(/[^0-9a-z가-힣]/g, '');
  }
  function lyBase(s) {
    var t = String(s == null ? '' : s).toLowerCase();
    t = t.replace(/[\(\[\{][^\)\]\}]*[\)\]\}]/g, ' ');
    t = t.replace(/\s+(?:feat|ft)\.?\s.*$/, ' ');
    return t.replace(/[^0-9a-z가-힣]/g, '');
  }

  /* 가사 색인은 라이브러리(04)와 같은 주소로 받아 캐시를 함께 쓴다 */
  function lyLoad() {
    if (LY) return Promise.resolve(LY);
    if (LYWAIT) return LYWAIT;
    LYWAIT = fetch('assets/lyrics.json?v=258pc', { cache: 'force-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { LYWAIT = null; if (d && d.songs) LY = d.songs; return LY; })
      .catch(function () { LYWAIT = null; return null; });
    return LYWAIT;
  }

  /* 트랙 하나에 맞는 가사 키 — 제목(괄호 유지 → 괄호 제거 순) + 앨범·연도로 점수화.
     같은 제목이 여러 곡이면 앨범·연도가 맞는 쪽을 쓰고, 끝까지 갈리면 붙이지 않는다. */
  function lyMatch(r, t) {
    if (!LY || !t) return '';
    if (/instrumental|\binst\.?\b/i.test(t.title)) return '';
    var f = lyFull(t.title), b = lyBase(t.title), ra = lyBase(r.title);
    /* 인스트루멘탈·리믹스 음반은 같은 제목의 원곡 가사를 붙이면 안 된다 — 앨범까지 맞을 때만 */
    var strict = /instrumental|remix/i.test(r.title);
    var best = '', top = 0, tie = false, k, s, sc, sf, sb, alb;
    for (k in LY) {
      s = LY[k];
      if (!s || !s.title || !s.lines || !s.lines.length) continue;
      sf = lyFull(s.title); sb = lyBase(s.title);
      sc = 0;
      if (f && sf === f) sc = 4;
      else if (b && sb === b) sc = 3;
      else if (f && sf && (sf === b || sb === f)) sc = 2;
      if (!sc) continue;
      alb = false;
      if (ra && lyBase(s.album) === ra) { sc += 2; alb = true; }
      if (s.y && r.year && String(s.y) === String(r.year)) sc += 1;
      if (strict && !alb) continue;
      if (sc > top) { top = sc; best = k; tie = false; }
      else if (sc === top) { tie = true; }
    }
    return tie ? '' : best;
  }

  function lyData(r) {
    r.tracks.forEach(function (t) {
      if (typeof t._ly === 'undefined') t._ly = lyMatch(r, t);
    });
  }

  /* ── v253p · 상자 안 앨범 전환 바 ───────────────────────────────
     사용자 지시(#22218) "가사 전체보기에서 다른 앨범끼리 오갈 수 있게 리릭스 상자 안
     상단바". 상자를 닫지 않고 30개 음반을 오간다 — 왼쪽 `← 이전 앨범`, 가운데
     앨범 선택(드롭다운), 오른쪽 `다음 앨범 →`. 양 끝에서는 그 방향이 잠긴다.
     바는 `.ly-scroll` 밖에 있어 가사를 스크롤해도 위에 그대로 남는다. */
  function lyBarBuild() {
    var sel = document.getElementById('ly-alb-sel');
    if (!sel) return null;
    /* v257p (#22917) — 피처링 모드에서는 145곡(발매순)이 이 드롭다운에 들어간다 */
    if (LYREL < 0) {
      if (sel.options.length !== FEAT.length) {
        sel.innerHTML = featIdx().map(function (i, pos) {
          var f = FEAT[i];
          return '<option value="' + pos + '">' +
            String(pos + 1).padStart(3, '0') + ' / ' + FEAT.length + ' · ' +
            esc(f.title) + ' (' + esc(f.artist) + ')</option>';
        }).join('');
      }
      return sel;
    }
    if (!sel.options.length || sel.options.length !== N) {
      sel.innerHTML = REL.map(function (r, i) {
        return '<option value="' + i + '">' +
          String(i + 1).padStart(2, '0') + ' · ' + esc(r.title) + '</option>';
      }).join('');
    }
    return sel;
  }

  function lyBar(i) {
    var r = lyRel(i);
    if (!r) return;
    var feat = i < 0;
    var albs = document.querySelector('.ly-albs');
    if (albs) albs.hidden = !r;        /* v257p (#22917) — 피처링도 전환 바를 그대로 쓴다 */
    var sel = lyBarBuild();
    var pb = document.getElementById('ly-prev-alb'), nb = document.getElementById('ly-next-alb');
    var ptx = document.getElementById('ly-prev-t'), ntx = document.getElementById('ly-next-t');
    var lab = document.querySelector('.ly-albsel .lab');
    var mt = document.getElementById('ly-mode-tx'), mb = document.getElementById('ly-mode');
    var pem = pb ? pb.querySelector('em') : null, nem = nb ? nb.querySelector('em') : null;
    if (mt) mt.textContent = feat ? 'DISCOGRAPHY →' : 'FEATURING →';
    if (mb) mb.setAttribute('aria-label', feat ? '디스코그래피 가사로 전환' : '피처링 가사로 전환');
    if (lab) lab.textContent = feat ? 'FEATURING' : 'ALBUM';
    if (pem) pem.textContent = feat ? '이전 곡' : '이전 앨범';
    if (nem) nem.textContent = feat ? '다음 곡' : '다음 앨범';
    if (feat) {
      var last = FEAT.length - 1;
      if (sel) { sel.value = String(FEATI); lyFitSel(sel); }
      if (ptx) ptx.textContent = FEATI > 0 ? featAt(FEATI - 1).title : '';
      if (ntx) ntx.textContent = FEATI < last ? featAt(FEATI + 1).title : '';
      if (pb) { pb.classList.toggle('is-edge', FEATI <= 0); pb.setAttribute('aria-disabled', String(FEATI <= 0)); }
      if (nb) { nb.classList.toggle('is-edge', FEATI >= last); nb.setAttribute('aria-disabled', String(FEATI >= last)); }
      var fs = document.getElementById('ly-fsort');
      if (fs) {
        fs.hidden = false;
        fs.querySelectorAll('[data-feat-sort]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b.getAttribute('data-feat-sort') === featSort));
        });
      }
      return;
    }
    var fs2 = document.getElementById('ly-fsort');
    if (fs2) fs2.hidden = true;
    if (sel) {
      sel.value = String(i);
      lyFitSel(sel);
    }
    var pb = document.getElementById('ly-prev-alb'), nb = document.getElementById('ly-next-alb');
    var ptx = document.getElementById('ly-prev-t'), ntx = document.getElementById('ly-next-t');
    if (ptx) ptx.textContent = i > 0 ? REL[i - 1].title : '';
    if (ntx) ntx.textContent = i < N - 1 ? REL[i + 1].title : '';
    if (pb) { pb.classList.toggle('is-edge', i <= 0); pb.setAttribute('aria-disabled', String(i <= 0)); }
    if (nb) { nb.classList.toggle('is-edge', i >= N - 1); nb.setAttribute('aria-disabled', String(i >= N - 1)); }
  }

  /* 선택된 제목 길이에 밑줄을 맞춘다 — 짧은 제목 뒤로 빈 밑줄만 길게 남지 않게.
     (칸은 CSS max-width:100% 가 좁은 화면에서 다시 잡아 준다) */
  function lyFitSel(sel) {
    var meas = document.getElementById('ly-alb-measure');
    var wrap = sel && sel.closest ? sel.closest('.selwrap') : null;
    if (!meas || !wrap || sel.selectedIndex < 0) return;
    meas.textContent = sel.options[sel.selectedIndex].textContent;
    var w = Math.ceil(meas.getBoundingClientRect().width);
    wrap.style.width = Math.max(140, Math.min(w + 28, 380)) + 'px';
  }

  /* 다른 앨범으로 — 제목·수록곡·가사를 그 자리에서 갈아 끼운다(창은 그대로) */
  function lyAlbumGo(i) {
    if (!(i >= 0 && i < N) || i === LYREL) return;
    LYREL = i;
    var box = document.getElementById('ly-scroll');
    if (box) box.scrollTop = 0;
    var nav = document.getElementById('ly-nav');
    if (nav) nav.scrollLeft = 0;
    lyPaint(i, -1);
  }

  /* v257p (#22917) — 피처링 곡 하나를 가상 릴리스로(가사가 없으면 `가사 없음`).
     숫자는 지금 정렬(오래된 순·최신 순·가나다순)에서의 순서다. */
  function featRelAt(pos) {
    var f = featAt(pos);
    if (!f) return null;
    return {
      title: f.title, artist: f.artist,
      sub: f.artist + ' · ' + f.album + ' · ' + featDate(f),
      date: f.date || f.year,
      tracks: [{ title: f.title, dur: '', yt: f.url, _ly: featLyKey(f) || '' }]
    };
  }

  function lyFeatGo(i) {
    if (!(i >= 0 && i < FEAT.length) || i === FEATI) return;
    var rel = featRelAt(i);
    if (!rel) return;
    FEATI = i;
    LYFEAT = rel;
    var box = document.getElementById('ly-scroll');
    if (box) box.scrollTop = 0;
    lyPaint(-1, 0);
  }

  /* v257p (#22928) — 앨범 가사 창과 피처링 가사 창을 서로 오간다.
     해석 패널은 다른 곡의 선택을 들고 있으면 안 되니 닫고 넘어간다. */
  function lyModeSwitch() {
    var box = document.getElementById('ly-scroll');
    if (LA_ON) laClose(false);
    if (LYREL >= 0) {
      var rel = featRelAt(0);
      if (!rel) return;
      LYREL = -1; FEATI = 0; LYFEAT = rel;
      document.body.classList.add('ly-feat');
      if (box) box.scrollTop = 0;
      lyPaint(-1, 0);
    } else {
      LYFEAT = null; FEATI = -1; LYREL = 0;
      document.body.classList.remove('ly-feat');
      if (box) box.scrollTop = 0;
      lyPaint(0, -1);
    }
  }

  /* 가사 한 트랙 — 머리(번호·제목·시간·원문)는 스크롤해도 위에 붙는다 */
  function lyTrackHTML(t, i) {
    var s = t._ly ? LY[t._ly] : null;
    var lines = (s && s.lines && s.lines.length) ? s.lines : null;
    var isHint = !!t._ly && t._ly === LYHINT;
    var out = '<section class="ly-trk" id="ly-trk-' + i + '">' +
      '<header class="ly-trkh">' +
        '<span class="ly-trk-n">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<h3 class="ly-trk-t">' + esc(t.title) + '</h3>' +
        '<span class="ly-trk-d">' + esc(t.dur || '') + '</span>' +
        (t.yt ? '<a class="ly-trk-a" href="' + esc(t.yt) + '" target="_blank" rel="noopener noreferrer" aria-label="유튜브에서 듣기">↗</a>' : '') +
        /* v256p (#22727) — 해석이 하나도 없는 곡에서도 바로 보이게, 트랙 머리에 상시 버튼 */
        (lines ? '<button class="ly-trk-add" type="button" data-la-add="' + i + '" aria-label="' + esc(t.title) + ' 가사에 해석 달기">' +
          '<span aria-hidden="true">+</span> 해석 달기</button>' : '') +
      '</header>';
    if (lines) {
      /* v255p — 줄마다 스팬으로 나눠 해석 하이라이트·클릭·구간 선택의 단위로 쓴다.
         빈 줄은 제로폭 문자로 높이를 지킨다(가사 줄 간격 그대로).
         v256p — 가사 본문 맨 위에 얇은 안내 1줄(앨범당 한 번, 첫 가사 트랙). */
      out += '<div class="ly-tx' + (isHint ? ' has-hint' : '') + '" data-key="' + esc(t._ly || '') + '">' +
        (isHint ? '<p class="ly-hint"><span class="ly-hint-pc">가사 줄을 클릭·드래그해 해석 보기·작성</span>' +
          '<span class="ly-hint-mb">가사 줄을 탭해 해석 보기·작성</span></p>' : '') +
        lines.map(function (ln, j) {
          /* v257p (#22901) — `[Verse 1]`·`[Hook]` 같은 구간 머리와 빈 줄을 구분해
             단락이 한눈에 갈라져 보이게 한다(줄 번호는 그대로 둔다). */
          var sec = /^\s*\[[^\]]+\]\s*$/.test(ln || '');
          return '<span class="ly-l' + (sec ? ' is-sec' : '') + (ln ? '' : ' is-gap') + '" data-l="' + (j + 1) + '">' + esc(ln || '\u200b') + '</span>';
        }).join('') + '</div>';
    } else {
      out += '<p class="ly-none"><em>가사 없음</em><span>' +
        (/instrumental/i.test(t.title) ? '연주 트랙입니다.' : '이 트랙의 가사는 색인에 없습니다.') +
        '</span></p>';
    }
    return out + '</section>';
  }

  function lyPaint(relIdx, trackIdx) {
    var r = lyRel(relIdx);
    if (!r) return;
    var box = document.getElementById('ly-scroll'), nav = document.getElementById('ly-nav');
    var tt = document.getElementById('ly-tt'), sub = document.getElementById('ly-sub'), ix = document.getElementById('ly-ix');
    lyBar(relIdx);
    if (tt) tt.textContent = r.title;
    if (ix) ix.textContent = relIdx >= 0
      ? '02 / DISCOGRAPHY · ' + String(relIdx + 1).padStart(2, '0') + ' / ' + N
      : '02 / DISCOGRAPHY · FEATURING ' + (FEATI + 1) + ' / ' + FEAT.length;
    if (sub) sub.textContent = r.sub || (r.artist + ' · ' + String(r.date || '').replace(/-/g, '.'));

    function paint() {
      lyData(r);
      /* v256p — 안내 1줄은 앨범에서 첫 번째로 가사가 있는 트랙 위에만 둔다(곡마다 반복하면 시끄럽다) */
      LYHINT = '';
      for (var hi = 0; hi < r.tracks.length; hi++) {
        var ht = r.tracks[hi];
        if (ht._ly && LY[ht._ly] && LY[ht._ly].lines && LY[ht._ly].lines.length) { LYHINT = ht._ly; break; }
      }
      /* v254 (#22566) — 머리 줄은 아티스트·발매일만(오른쪽 정렬), `수록 N곡 중 N곡 가사` 제거 */
      if (sub) sub.textContent = r.sub || (r.artist + ' · ' + String(r.date || '').replace(/-/g, '.'));
      if (nav) {
        /* v254 (#22592) — 곡명 옆 `가사` 라벨 제거. 가사가 없는 트랙만 흐리게 `—`. */
        nav.innerHTML = r.tracks.map(function (t, i) {
          return '<button class="ly-nvi' + (t._ly ? '' : ' is-none') + '" type="button" data-ly-go="' + i + '">' +
            '<span class="n">' + String(i + 1).padStart(2, '0') + '</span>' +
            '<span class="t">' + esc(t.title) + '</span>' +
            (t._ly ? '' : '<em class="k">—</em>') + '</button>';
        }).join('');
      }
      if (box) box.innerHTML = r.tracks.map(lyTrackHTML).join('');
      laAlbum(r);          /* v255p — 이 앨범 수록곡의 해석을 받아 줄에 표시 */
      LYCUR = -1;
      lySync(false);
      if (typeof trackIdx === 'number' && trackIdx >= 0) lyGo(trackIdx, false);
    }

    if (LY) { paint(); return; }
    if (nav) nav.innerHTML = '';
    if (box) box.innerHTML = '<p class="ly-state">가사를 불러오는 중…</p>';
    lyLoad().then(function (L) {
      if (LYREL !== relIdx) return;
      if (!L) {
        if (box) box.innerHTML = '<p class="ly-state">가사를 불러오지 못했습니다.<br>잠시 뒤 다시 열어 주세요.</p>';
        return;
      }
      paint();
    });
  }

  function lyGo(i, smooth) {
    var box = document.getElementById('ly-scroll'), sec = document.getElementById('ly-trk-' + i);
    if (!box || !sec) return;
    var top = Math.max(0, sec.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 1);
    /* 멀리 건너뛸 때 부드럽게 굴리면 몇 초씩 흐른다 — 4,000px 밖은 바로 이동 */
    var near = Math.abs(top - box.scrollTop) <= 4000;
    box.scrollTo({ top: top, behavior: (smooth && near && !REDUCE) ? 'smooth' : 'auto' });
  }

  function lyOnScroll() {
    if (lyTick) return;
    lyTick = true;
    requestAnimationFrame(function () { lyTick = false; lySync(false); });
  }

  /* 지금 읽는 트랙을 목록에서 표시 — 모바일은 그 칩이 가운데로 오게 가로로 민다 */
  function lySync(jump) {
    var box = document.getElementById('ly-scroll'), nav = document.getElementById('ly-nav');
    if (!box || !nav) return;
    var secs = $$('.ly-trk', box), btns = $$('.ly-nvi', nav);
    if (!secs.length || !btns.length) return;
    var line = box.getBoundingClientRect().top + 64, cur = 0, i, j;
    for (i = 0; i < secs.length; i++) if (secs[i].getBoundingClientRect().top <= line) cur = i;
    for (j = 0; j < btns.length; j++) btns[j].classList.toggle('is-on', j === cur);
    if (cur === LYCUR) return;
    LYCUR = cur;
    var b = btns[cur];
    if (b && document.body.dataset.view === 'mobile' && nav.scrollWidth > nav.clientWidth + 2) {
      var left = b.offsetLeft - nav.clientWidth / 2 + b.offsetWidth / 2;
      var x = Math.max(0, Math.min(left, nav.scrollWidth - nav.clientWidth));
      if (jump || REDUCE) nav.scrollLeft = x;
      else nav.scrollTo({ left: x, behavior: 'smooth' });
    } else if (b && document.body.dataset.view === 'pc') {
      var top = b.offsetTop - nav.clientHeight / 2 + b.offsetHeight / 2;
      var y = Math.max(0, Math.min(top, nav.scrollHeight - nav.clientHeight));
      nav.scrollTo({ top: y, behavior: REDUCE ? 'auto' : 'smooth' });
    }
  }

  function lyTrap(e) {
    var el = document.getElementById('ly');
    if (!el) return;
    var f = $$('a[href], button:not([disabled])', el).filter(function (n) { return n.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  }

  function lyKey(e) {
    if (e.key === 'Escape' || e.keyCode === 27) {
      e.preventDefault();
      if (LA_ON) { laClose(false); return; }   /* v255p — 해석 패널이 열려 있으면 그것만 닫는다 */
      lyClose();
      return;
    }
    if (e.key === 'Tab') lyTrap(e);
  }

  function lyOpen(relIdx, trackIdx) {
    var el = document.getElementById('ly');
    if (!el || !lyRel(relIdx)) return;
    if (relIdx >= 0) {
      LYFEAT = null;
      document.body.classList.remove('ly-feat');
    }
    LYREL = relIdx;
    LYBACK = document.activeElement;
    document.body.classList.add('ly-on');
    clearTimeout(el._t);
    el.hidden = false;
    requestAnimationFrame(function () { el.classList.add('is-open'); });
    document.addEventListener('keydown', lyKey);
    var box = document.getElementById('ly-scroll');
    if (box) { box.scrollTop = 0; box.onscroll = lyOnScroll; }
    lyPaint(relIdx, trackIdx);
    var cb = document.getElementById('ly-close');
    if (cb) setTimeout(function () { try { cb.focus({ preventScroll: true }); } catch (e) { } }, 20);
  }

  function lyClose() {
    var el = document.getElementById('ly');
    if (!el || el.hidden) return;
    el.classList.remove('is-open');
    document.body.classList.remove('ly-on');
    document.removeEventListener('keydown', lyKey);
    var box = document.getElementById('ly-scroll');
    if (box) box.onscroll = null;
    LYCUR = -1;
    clearTimeout(el._t);
    el._t = setTimeout(function () { if (!el.classList.contains('is-open')) el.hidden = true; }, REDUCE ? 0 : 260);
    if (LYBACK && LYBACK.focus) { try { LYBACK.focus({ preventScroll: true }); } catch (e) { } }
    LYBACK = null;
  }

  /* v256p — 피처링 곡 → 가사 키. 데이터에 적힌 ly 를 먼저 쓰고,
     색인이 바뀌었으면 커버·제목+아티스트로 다시 찾는다. */
  function featLyKey(f) {
    if (!f || !LY) return '';
    if (f.ly && LY[f.ly] && LY[f.ly].lines && LY[f.ly].lines.length) return f.ly;
    var k, s;
    for (k in LY) {
      s = LY[k];
      if (s && s.cover && s.cover === f.cover && s.lines && s.lines.length) return k;
    }
    var t = String(f.title || '').trim().toLowerCase(), a = String(f.artist || '').trim().toLowerCase();
    for (k in LY) {
      s = LY[k];
      if (s && String(s.title || '').trim().toLowerCase() === t &&
        String(s.ar || '').trim().toLowerCase() === a && s.lines && s.lines.length) return k;
    }
    return '';
  }

  /* 피처링 탭의 `가사` — 같은 가사 모달을 한 곡짜리 릴리스로 열고,
     v257p (#22917) 부터는 상단 전환 바로 145곡 사이를 오간다.
     안에서는 지니어스식 줄별 해석도 그대로 달린다. */
  function lyOpenFeat(f) {
    if (!f) return;
    function open() {
      var idx = FEAT.indexOf(f);
      FEATI = idx >= 0 ? featPosOf(idx) : 0;
      var rel = featRelAt(FEATI);
      if (!rel) return;
      LYFEAT = rel;
      document.body.classList.add('ly-feat');
      lyOpen(-1, 0);
    }
    if (LY) { open(); return; }
    lyLoad().then(function (L) { if (L) open(); });
  }

  function initLy() {
    var el = document.getElementById('ly');
    if (!el) return;
    el.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#ly-close') || t.closest('.ly-back')) { lyClose(); return; }
      if (t.closest('#ly-mode')) { lyModeSwitch(); return; }
      var fsort = t.closest('#ly-fsort [data-feat-sort]');
      if (fsort) { featSetSort(fsort.getAttribute('data-feat-sort'), true); return; }
      if (t.closest('#ly-prev-alb')) { if (LYREL >= 0) lyAlbumGo(LYREL - 1); else lyFeatGo(FEATI - 1); return; }
      if (t.closest('#ly-next-alb')) { if (LYREL >= 0) lyAlbumGo(LYREL + 1); else lyFeatGo(FEATI + 1); return; }
      var addBtn = t.closest('[data-la-add]');
      if (addBtn) { laAddTrack(+addBtn.getAttribute('data-la-add')); return; }
      var go = t.closest('[data-ly-go]');
      if (go) {
        var i = +go.getAttribute('data-ly-go');
        var btns = $$('.ly-nvi', document.getElementById('ly-nav'));
        for (var j = 0; j < btns.length; j++) btns[j].classList.toggle('is-on', j === i);
        LYCUR = i;
        lyGo(i, true);
      }
    });
    /* 상세 트랙리스트 — 곡명이나 `가사` 칩을 누르면 그 트랙 가사로 연다 */
    var lsel = document.getElementById('ly-alb-sel');
    if (lsel) lsel.addEventListener('change', function () {
      if (LYREL >= 0) lyAlbumGo(+lsel.value); else lyFeatGo(+lsel.value);
    });
    if (tracksBox) {
      tracksBox.addEventListener('click', function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        var go = t.closest('[data-lygo]');
        if (go) { e.preventDefault(); lyOpen(state.focus, +go.getAttribute('data-lygo')); }
      });
    }
    /* v255p — 해석 패널·줄 클릭 (한 번만 건다) */
    if (!el._laBound) { el._laBound = true; laInitPanel(); laBindLines(); }
    /* 유휴 시간에 색인을 미리 받아 둔다 — 라이브러리와 같은 주소라 캐시를 함께 쓴다 */
    setTimeout(function () {
      lyLoad().then(function (L) {
        if (!L) return;
        if (state.open) renderTracks();
        if (state.sheetOpen) renderSheet();
      });
    }, 1600);
  }

  /* ──────────────────────────────────────────────────────────────
     v255p · 가사 줄별 팬 해석 (지니어스식 어노테이션)
     가사 모달의 줄 하나하나를 `.ly-l` 스팬으로 나눠 두고, 해석이 달린 줄은
     은은한 밑줄로 표시한다. 줄을 누르면 오른쪽(PC)·아래(모바일) 패널이 열려
     그 구간의 해석을 읽고, `+ 해석 달기` 로 닉네임·분류·본문을 바로 올린다.
     데이터는 제보 게시판과 같은 Supabase(dcrrtxtwanwfhltxertv) `lyric_annotations`.
     anon 은 읽기·쓰기만 되고(추천은 RPC 로만 +1, 삭제는 운영자 PIN RPC),
     추천수·작성시각 위조는 INSERT 트리거가 막는다.
     ────────────────────────────────────────────────────────────── */
  var LA_URL = 'https://dcrrtxtwanwfhltxertv.supabase.co';
  var LA_KEY = 'sb_publishable_n-5KfL3kw81zzWgte3ipOQ_sY-diy_A';
  var LA_COLS = 'id,track_key,line_start,line_end,selected_text,category,body,nickname,upvotes,source_url,created_at';
  /* v257p (#22837) — `펀치라인` → `워드플레이`. DB 트리거 허용 목록도 같은 이름으로 바뀐다. */
  /* v257p (#23145) — `뇌피셜` 추가(5종). 출처 없이도 되는 건 워드플레이·뇌피셜 둘. */
  var LA_CATS = ['워드플레이', '샘플링', '오마주', '비하인드', '뇌피셜'];
  var LA_FREE_SRC = { '워드플레이': 1, '뇌피셜': 1 };   /* 이 둘만 출처 선택 */
  var LA_PIN_KEY = 'wthp_admin_pin';
  var LA_VOTE_KEY = 'wthp_anno_votes';
  var LA_ON = false;          /* 패널 열림 */
  var AN = {
    sig: '', keys: [], list: [], byKey: {}, cache: {}, counts: {},
    sel: null,                 /* { key, s, e } */
    mode: '',                  /* 'view' | 'form' | 'list' */
    drag: null, skipClick: 0,
    pin: '', adminOk: false, voted: {},
    form: null,                /* { cat, nick, body, busy, msg } */
    editingPin: false
  };
  try { AN.pin = localStorage.getItem(LA_PIN_KEY) || ''; } catch (e) {}
  try { AN.voted = JSON.parse(localStorage.getItem(LA_VOTE_KEY) || '{}') || {}; } catch (e) {}

  function laHeaders(extra) {
    var h = { apikey: LA_KEY, Authorization: 'Bearer ' + LA_KEY, 'Content-Type': 'application/json' };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }
  function laReadErr(r, t) {
    var data = null;
    try { data = t ? JSON.parse(t) : null; } catch (e) {}
    var m = (data && (data.message || data.hint)) || t || ('HTTP ' + r.status);
    var err = new Error(m);
    if (data && data.code) err.code = data.code;
    return err;
  }
  function laRpc(fn, payload) {
    return fetch(LA_URL + '/rest/v1/rpc/' + fn, {
      method: 'POST', headers: laHeaders(), body: JSON.stringify(payload || {})
    }).then(function (r) {
      return r.text().then(function (t) {
        if (!r.ok) throw laReadErr(r, t);
        return t ? JSON.parse(t) : null;
      });
    });
  }
  function laFetchAlbum(keys) {
    var inList = 'in.(' + keys.map(function (k) { return '"' + String(k).replace(/[",()]/g, '') + '"'; }).join(',') + ')';
    var url = LA_URL + '/rest/v1/lyric_annotations?select=' + encodeURIComponent(LA_COLS) +
      '&track_key=' + encodeURIComponent(inList) + '&order=created_at.asc&limit=500';
    return fetch(url, { headers: laHeaders(), cache: 'no-store' }).then(function (r) {
      return r.text().then(function (t) {
        if (!r.ok) throw laReadErr(r, t);
        var rows = t ? JSON.parse(t) : [];
        return Array.isArray(rows) ? rows : [];
      });
    });
  }

  function laIndexTranslations(list) {
    var by = {}, counts = {};
    list.forEach(function (a) {
      (by[a.track_key] = by[a.track_key] || []).push(a);
      for (var i = a.line_start; i <= a.line_end; i++) {
        var k = a.track_key + ':' + i;
        counts[k] = (counts[k] || 0) + 1;
      }
    });
    for (var k2 in by) {
      by[k2].sort(function (x, y) { return x.line_start - y.line_start || x.line_end - y.line_end || (x.created_at > y.created_at ? 1 : -1); });
    }
    AN.byKey = by; AN.counts = counts;
  }

  function laDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate());
  }
  function laNum(n) { return String(n).padStart(2, '0'); }
  function laRange(a) { return a.line_start === a.line_end ? 'L.' + laNum(a.line_start) : 'L.' + laNum(a.line_start) + '–' + laNum(a.line_end); }

  /* v257p (#23001) — `L.13` 대신 `이 앨범에서 해석이 쓰인 순서`(001·002…)로 센다.
     순서는 수록곡 순서 → 그 곡의 줄 순서 → 작성 시각. 목록·카드·패널의 숫자가 같다. */
  var LA_SEQ = {};
  function laSeqMap() {
    var r = lyRel(LYREL), out = {};
    if (!r) return out;
    var order = {};
    r.tracks.forEach(function (t, i) { if (t._ly && order[t._ly] === undefined) order[t._ly] = i; });
    var arr = (AN.list || []).filter(function (a) { return order[a.track_key] !== undefined; });
    arr.sort(function (x, y) {
      var tx = order[x.track_key], ty = order[y.track_key];
      if (tx !== ty) return tx - ty;
      if (x.line_start !== y.line_start) return x.line_start - y.line_start;
      return String(x.created_at || '').localeCompare(String(y.created_at || ''));
    });
    arr.forEach(function (a, i) { out[a.id] = String(i + 1).padStart(2, '0'); });
    return out;
  }
  function laSeq(id) { return LA_SEQ[id] || ''; }
  function laSelRange(s, e) { return s === e ? 'L.' + laNum(s) : 'L.' + laNum(s) + '–' + laNum(e); }

  function laTrackOf(key) {
    var r = lyRel(LYREL);
    if (!r) return '';
    for (var i = 0; i < r.tracks.length; i++) if (r.tracks[i]._ly === key) return r.tracks[i].title;
    return '';
  }
  function laLineText(key, s, e) {
    var sec = LY && LY[key];
    if (!sec || !sec.lines) return '';
    var out = [];
    for (var i = s; i <= e && i <= sec.lines.length; i++) {
      var t = String(sec.lines[i - 1] || '').trim();
      if (t) out.push(t);
    }
    return out.join(' / ').slice(0, 700);
  }

  /* 해석이 있는 줄에 표시를 단다 — 줄 자체는 그대로 두고 클래스만 얹는다 */
  function laMark() {
    var els = $$('.ly-tx .ly-l');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var tx = el.parentNode;
      var key = tx && tx.getAttribute ? tx.getAttribute('data-key') : '';
      var n = AN.counts[key + ':' + el.getAttribute('data-l')] || 0;
      el.classList.toggle('has-an', n > 0);
      if (n > 0) {
        if (!el.hasAttribute('tabindex')) {
          el.setAttribute('tabindex', '0');
          el.setAttribute('role', 'button');
        }
        el.setAttribute('aria-label', '해석 ' + n + '개 — 눌러서 보기');
      } else if (el.hasAttribute('tabindex')) {
        el.removeAttribute('tabindex'); el.removeAttribute('role'); el.removeAttribute('aria-label');
      }
    }
    laSelPaint();
  }

  function laSelPaint() {
    var els = $$('.ly-tx .ly-l');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var tx = el.parentNode;
      var key = tx && tx.getAttribute ? tx.getAttribute('data-key') : '';
      var l = +el.getAttribute('data-l');
      var on = !!AN.sel && key === AN.sel.key && l >= AN.sel.s && l <= AN.sel.e;
      el.classList.toggle('is-sel', on);
    }
  }

  function laCountUI() {
    var btn = document.getElementById('ly-count');
    if (!btn) return;
    var n = AN.list.length;
    btn.hidden = n === 0;
    var b = btn.querySelector('b');
    if (b) b.textContent = n;
    btn.setAttribute('aria-label', '이 앨범의 해석 ' + n + '개 보기');
  }

  /* ── 앨범이 바뀔 때 그 앨범 수록곡들의 해석을 한 번에 받아 둔다 ── */
  function laAlbum(r) {
    var keys = [];
    (r.tracks || []).forEach(function (t) { if (t._ly && keys.indexOf(t._ly) < 0) keys.push(t._ly); });
    AN.keys = keys;
    laClose(false);
    laCountUI();
    if (!keys.length) { AN.sig = ''; AN.list = []; laIndexTranslations([]); laMark(); laCountUI(); return; }
    var sig = keys.join('|');
    if (AN.sig === sig) { laMark(); laCountUI(); return; }
    AN.sig = sig;
    if (AN.cache[sig]) {
      AN.list = AN.cache[sig];
      laIndexTranslations(AN.list); laMark(); laCountUI();
      return;
    }
    AN.list = []; laIndexTranslations([]); laMark(); laCountUI();
    laFetchAlbum(keys).then(function (rows) {
      if (AN.sig !== sig) return;
      AN.list = rows; AN.cache[sig] = rows;
      laIndexTranslations(rows); laMark(); laCountUI();
      if (LA_ON && AN.mode) laRender();
    }).catch(function () { /* 가사는 그대로 읽을 수 있다 — 표시만 비운다 */ });
  }

  /* ── 패널 ─────────────────────────────────────────────── */
  function laPanelEl() { return document.getElementById('la-panel'); }
  function laBodyEl() { return document.getElementById('la-pb'); }

  function laOpen(mode) {
    var p = laPanelEl();
    if (!p) return;
    /* 제보 게시판에서 이미 운영자로 들어와 있으면(localStorage PIN) 한 번만 조용히 확인한다 */
    if (AN.pin && !AN.adminOk && !AN.pinChecked) {
      AN.pinChecked = true;
      laRpc('admin_verify_pin', { p_pin: AN.pin }).then(function (ok) {
        if (ok === true) { AN.adminOk = true; if (LA_ON && AN.mode === 'view') laRender(); }
      }).catch(function () {});
    }
    LA_ON = true;
    AN.mode = mode || 'view';
    p.hidden = false;
    document.body.classList.add('la-on');
    laRender();
    requestAnimationFrame(function () { p.classList.add('is-open'); laKeyboard(); });
  }
  function laClose(keepSel) {
    var p = laPanelEl();
    LA_ON = false;
    AN.mode = '';
    AN.form = null;
    AN.editingPin = false;
    if (p) { p.classList.remove('is-open'); p.hidden = true; }
    document.body.classList.remove('la-on');
    if (!keepSel) { AN.sel = null; laSelPaint(); }
    var box = document.getElementById('ly-scroll');
    if (box) box.classList.remove('la-sel-on');
    laKeyboard();
  }

  function laSelect(key, s, e, mode) {
    if (!key) return;
    AN.sel = { key: key, s: Math.max(1, Math.min(s, e)), e: Math.max(s, e) };
    laSelPaint();
    if (mode === 'form' && !AN.form) AN.form = { cat: '비하인드', nick: '', src: '', body: '', busy: false, msg: '' };
    laOpen(mode || 'view');
    /* 패널(모바일 시트)이 자리를 잡은 뒤에 고른 줄이 가려지지 않게 다시 맞춘다 */
    requestAnimationFrame(function () { laReveal(false); });
    setTimeout(function () { laReveal(true); }, 90);
  }

  /* v256p (#22727) — 트랙 머리의 `+ 해석 달기`.
     지금 보고 있는 줄(헤더에 가리지 않은 첫 줄)이 이 곡의 것이면 그 줄,
     아니면 이 곡의 첫 가사 줄을 골라 바로 작성 폼을 연다. */
  function laVisibleLine(key) {
    var box = document.getElementById('ly-scroll');
    if (!box) return 0;
    var tx = box.querySelector('.ly-tx[data-key="' + String(key).replace(/"/g, '\\"') + '"]');
    if (!tx) return 0;
    var els = $$('.ly-l', tx), line = box.getBoundingClientRect().top + 56, i;
    if (!els.length) return 0;
    for (i = 0; i < els.length; i++) if (els[i].getBoundingClientRect().bottom > line) break;
    if (i >= els.length) i = els.length - 1;
    /* 가리지 않은 첫 줄 — 구간이 걸쳐 있거나 고른 줄이 보이면 그쪽을 따른다 */
    if (AN.sel && AN.sel.key === key && AN.sel.s >= 1) {
      var cur = els[AN.sel.s - 1];
      if (cur && cur.getBoundingClientRect().bottom > box.getBoundingClientRect().top + 8) return AN.sel.s;
    }
    return i + 1;
  }

  function laAddTrack(i) {
    var r = REL[LYREL];
    if (!r || !r.tracks[i]) return;
    var t = r.tracks[i], sec = t._ly ? LY[t._ly] : null;
    var lines = (sec && sec.lines) ? sec.lines : null;
    if (!lines || !lines.length) return;
    var n = laVisibleLine(t._ly);
    /* 빈 줄이 걸리면 위아래로 가장 가까운 가사 줄로 옮긴다 */
    var j;
    if (!String(lines[n - 1] || '').trim()) {
      var found = 0;
      for (j = n - 1; j < lines.length && !found; j++) if (String(lines[j] || '').trim()) found = j + 1;
      for (j = n - 2; j >= 0 && !found; j--) if (String(lines[j] || '').trim()) found = j + 1;
      n = found || 1;
    }
    AN.form = { cat: '비하인드', nick: '', src: '', body: '', busy: false, msg: '' };
    laSelect(t._ly, n, n, 'form');
  }

  /* 고른 줄을 지금 보이는 가사 영역 안으로 — 모바일에서는 시트 위쪽까지만 유효 */
  function laReveal(smooth) {
    var s = AN.sel, box = document.getElementById('ly-scroll');
    if (!s || !box) return;
    var el = box.querySelector('.ly-tx[data-key="' + s.key.replace(/"/g, '\\"') + '"] .ly-l[data-l="' + s.s + '"]');
    if (!el) return;
    var boxR = box.getBoundingClientRect();
    var limit = boxR.bottom;
    var panel = laPanelEl();
    if (LA_ON && panel && !panel.hidden && document.body.dataset.view === 'mobile') {
      limit = Math.min(limit, panel.getBoundingClientRect().top);
    }
    var area = Math.max(120, limit - boxR.top);
    var r = el.getBoundingClientRect();
    var top = r.top - boxR.top;
    /* 목표: 보이는 영역의 위에서 1/3. 이미 그 안에 있으면 건드리지 않는다 */
    if (top > 24 && r.bottom - boxR.top < area - 24) return;
    var delta = top - area / 3;
    box.scrollTo({ top: Math.max(0, box.scrollTop + delta), behavior: smooth && !REDUCE ? 'smooth' : 'auto' });
  }

  function laHit(key, s, e) {
    var arr = AN.byKey[key] || [];
    var out = [];
    for (var i = 0; i < arr.length; i++) if (arr[i].line_start <= e && arr[i].line_end >= s) out.push(arr[i]);
    return out;
  }

  function laCatClass(cat) {
    /* `펀치라인` 은 개명 전 이름 — 혹시 남아 있어도 같은 색으로 그린다 */
    return (cat === '워드플레이' || cat === '펀치라인') ? 'c-punch'
      : (cat === '샘플링' || cat === '샘플링·인용') ? 'c-sample'
      : cat === '오마주' ? 'c-homage' : cat === '뇌피셜' ? 'c-guess' : 'c-behind';
  }

  /* v257p (#22837) — 분류에 따라 출처가 필수/선택으로 갈린다 */
  function laSrcNeeded(cat) { return !LA_FREE_SRC[cat]; }
  function laSrcLabel(cat) { return laSrcNeeded(cat) ? '출처 — URL 또는 근거 (필수)' : '출처 — URL 또는 근거 (선택)'; }

  /* v256p (#22780) — 출처는 URL 이 아니어도 된다(인터뷰·라방 같은 텍스트 근거).
     URL 이면 링크로, 아니면 짧게 줄인 텍스트로 보여 준다. */
  function laSrcHTML(u) {
    if (!u) return '';
    var s = String(u).trim();
    if (/^https?:\/\//i.test(s)) {
      return '<a class="la-src" href="' + esc(s) + '" target="_blank" rel="noopener noreferrer">출처 ↗</a>';
    }
    var short = s.length > 34 ? s.slice(0, 34) + '…' : s;
    return '<span class="la-src is-text" title="' + esc(s) + '">출처 · ' + esc(short) + '</span>';
  }

  function laCard(a) {
    var voted = !!AN.voted[a.id];
    return '<article class="la-card" data-card="' + esc(a.id) + '">' +
      '<div class="la-cm"><span class="la-cat ' + laCatClass(a.category) + '">' + esc(a.category) + '</span>' +
      '<span class="la-ln">' + laSeq(a.id) + '</span></div>' +
      '<p class="la-tx">' + esc(a.body) + '</p>' +
      '<div class="la-cf"><span class="la-nk">' + esc(a.nickname || '익명') + '</span>' +
      '<span class="la-dt">' + esc(laDate(a.created_at)) + '</span>' +
      '<button class="la-up' + (voted ? ' is-voted' : '') + '" type="button" data-up="' + esc(a.id) + '"' +
      ' aria-pressed="' + (voted ? 'true' : 'false') + '" aria-label="' + (voted ? '추천 취소' : '이 해석 추천') + '">▲ <b>' + (a.upvotes || 0) + '</b></button>' +
      (a.source_url ? laSrcHTML(a.source_url) : '') +
      (AN.adminOk ? '<button class="la-del" type="button" data-del="' + esc(a.id) + '">삭제</button>' : '') +
      '</div></article>';
  }

  function laListHTML() {
    var r = lyRel(LYREL);
    if (!r) return '';
    var total = AN.list.length;
    var out = '<div class="la-listhead"><span>이 앨범의 해석</span><b>' + total + '</b></div>';
    var any = false;
    r.tracks.forEach(function (t) {
      var arr = t._ly ? (AN.byKey[t._ly] || []) : [];
      if (!arr.length) return;
      any = true;
      out += '<div class="la-grp"><p class="la-grp-t">' + esc(t.title) + '</p>' +
        arr.map(function (a) {
          return '<button class="la-item" type="button" data-go-anno="' + esc(a.id) + '">' +
            '<span class="la-ln">' + laSeq(a.id) + '</span>' +
            '<span class="la-cat ' + laCatClass(a.category) + '">' + esc(a.category) + '</span>' +
            '<span class="la-itx">' + esc(String(a.body).replace(/\s+/g, ' ').slice(0, 120)) + '</span>' +
            '</button>';
        }).join('') + '</div>';
    });
    if (!any) out += '<p class="la-empty">아직 해석이 없습니다.<br>가사 줄을 눌러 첫 해석을 남겨 보세요.</p>';
    return out;
  }

  function laFormHTML() {
    var s = AN.sel;
    if (!s) return '';
    var f = AN.form || (AN.form = { cat: '비하인드', nick: '', src: '', body: '', busy: false, msg: '' });
    var needSrc = laSrcNeeded(f.cat);
    return '<div class="la-form">' +
      '<div class="la-fh"><span class="la-fk">LINE</span><b class="la-fr">' + laSelRange(s.s, s.e) + '</b>' +
      '<span class="la-fstep"><button type="button" data-step="-1" aria-label="한 줄 줄이기">−</button>' +
      '<button type="button" data-step="1" aria-label="한 줄 늘리기">+</button></span></div>' +
      '<div class="la-cats">' + LA_CATS.map(function (c) {
        return '<button type="button" class="la-chip ' + laCatClass(c) + (f.cat === c ? ' is-on' : '') + '" data-cat="' + esc(c) + '" aria-pressed="' + (f.cat === c) + '">' + esc(c) + '</button>';
      }).join('') + '</div>' +
      '<input class="la-nick" type="text" maxlength="24" placeholder="닉네임 (선택)" value="' + esc(f.nick) + '" aria-label="닉네임">' +
      '<input class="la-src-in" type="text" maxlength="400" placeholder="' + laSrcLabel(f.cat) + '" value="' + esc(f.src || '') + '" aria-label="출처 (' + (needSrc ? '필수' : '선택') + ')"' + (needSrc ? ' required' : '') + '>' +
      '<textarea class="la-body" maxlength="1200" rows="4" placeholder="이 줄에 대한 해석을 적어 주세요. (2~1,200자)" aria-label="해석 본문">' + esc(f.body) + '</textarea>' +
      '<div class="la-fa"><span class="la-msg" role="status" aria-live="polite">' + esc(f.msg) + '</span>' +
      '<button type="button" class="la-cancel" data-act="cancel">취소</button>' +
      '<button type="button" class="la-save" data-act="save"' + (f.busy ? ' disabled' : '') + '>' + (f.busy ? '등록 중…' : '등록') + '</button>' +
      '</div></div>';
  }

  function laPinHTML() {
    if (AN.adminOk) {
      return '<div class="la-op is-ok"><span class="la-fk">OPERATOR ON</span>' +
        '<span class="la-msg">부적절한 해석을 삭제할 수 있습니다.</span></div>';
    }
    return '<div class="la-op"><span class="la-fk">OPERATOR</span>' +
      '<input class="la-pin" type="password" autocomplete="off" placeholder="운영자 PIN" aria-label="운영자 PIN">' +
      '<button type="button" class="la-pinok" data-act="pin">확인</button>' +
      '<span class="la-msg" role="status"></span></div>';
  }

  function laViewHTML() {
    var s = AN.sel;
    if (!s) return '';
    var hits = laHit(s.key, s.s, s.e);
    /* v257p (#23001) — 구간 번호 대신 이 앨범에서의 해석 순서. 없으면 NEW. */
    var snip = laLineText(s.key, s.s, s.e);
    if (snip.length > 46) snip = snip.slice(0, 46).replace(/\s+$/, '') + '…';
    var out = '<div class="la-vh"><span class="la-fk">' + (hits.length ? laSeq(hits[0].id) : 'NEW') + '</span>' +
      (snip ? '<span class="la-vt">' + esc(snip) + '</span>' : '') + '</div>';
    if (hits.length) {
      out += hits.map(laCard).join('');
      out += '<button type="button" class="la-add" data-act="form">+ 해석 달기</button>';
    } else {
      out += '<p class="la-empty">이 ' + (s.s === s.e ? '줄' : '구간') + '에는 아직 해석이 없습니다.</p>' +
        '<button type="button" class="la-add is-cta" data-act="form">+ 해석 달기</button>';
    }
    out += (AN.adminOk || AN.editingPin)
      ? laPinHTML()
      : '<div class="la-opline"><button type="button" class="la-optoggle" data-act="pin-open">운영자</button></div>';
    return out;
  }

  function laRender() {
    var p = laPanelEl(), b = laBodyEl();
    if (!p || !b) return;
    LA_SEQ = laSeqMap();
    var ix = document.getElementById('la-pix'), tt = document.getElementById('la-ptt');
    if (AN.mode === 'list') {
      if (ix) ix.textContent = 'ANNOTATIONS';
      if (tt) tt.textContent = (lyRel(LYREL) ? lyRel(LYREL).title : '') + ' · ' + AN.list.length;
      b.innerHTML = laListHTML();
    } else {
      var key = AN.sel ? AN.sel.key : '';
      if (ix) ix.textContent = AN.mode === 'form' ? 'NEW ANNOTATION' : 'ANNOTATION';
      if (tt) tt.textContent = laTrackOf(key) || '';
      b.innerHTML = AN.mode === 'form' ? laFormHTML() : laViewHTML();
      var ta = b.querySelector ? b.querySelector('.la-body') : null;
      if (ta) setTimeout(function () { try { ta.focus({ preventScroll: true }); } catch (e) {} }, 30);
    }
  }

  function laMsg(m, bad) {
    var el = laBodyEl() ? laBodyEl().querySelector('.la-msg') : null;
    if (!el) return;
    el.textContent = m;
    el.classList.toggle('is-bad', !!bad);
  }

  /* v257p (#22950) — 추천은 토글. 이미 추천한 카드를 다시 누르면 취소(-1)된다. */
  function laVote(id) {
    if (!id) return;
    var voted = !!AN.voted[id];
    var btn = laBodyEl() ? laBodyEl().querySelector('[data-up="' + id + '"]') : null;
    if (btn) { btn.disabled = true; btn.classList.add('is-busy'); }
    laRpc(voted ? 'unvote_annotation' : 'upvote_annotation', { p_id: id }).then(function (n) {
      if (voted) delete AN.voted[id]; else AN.voted[id] = 1;
      try { localStorage.setItem(LA_VOTE_KEY, JSON.stringify(AN.voted)); } catch (e) {}
      laApplyVote(id, n, !voted);
    }).catch(function () {
      if (btn) { btn.disabled = false; btn.classList.remove('is-busy'); }
      laMsg(voted ? '추천을 취소하지 못했습니다. 잠시 뒤 다시 시도해 주세요.'
        : '추천을 남기지 못했습니다. 잠시 뒤 다시 시도해 주세요.', true);
    });
  }
  function laApplyVote(id, n, voted) {
    (AN.list || []).forEach(function (a) { if (a.id === id) a.upvotes = n; });
    for (var k in AN.cache) {
      AN.cache[k].forEach(function (a) { if (a.id === id) a.upvotes = n; });
    }
    var btns = laBodyEl() ? laBodyEl().querySelectorAll('[data-up="' + id + '"]') : [];
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var bb = b.querySelector('b');
      if (bb) bb.textContent = n;
      b.classList.toggle('is-voted', !!voted);
      b.classList.remove('is-busy');
      b.disabled = false;
      b.setAttribute('aria-pressed', voted ? 'true' : 'false');
      b.setAttribute('aria-label', voted ? '추천 취소' : '이 해석 추천');
    }
  }

  function laSave() {
    var s = AN.sel, f = AN.form;
    if (!s || !f) return;
    var body = String(f.body || '').trim();
    var nick = String(f.nick || '').trim();
    var src = String(f.src || '').trim();
    if (body.length < 2) { f.msg = '해석은 두 글자 이상 적어 주세요.'; laRender(); return; }
    if (body.length > 1200) { f.msg = '해석은 1,200자까지 쓸 수 있습니다.'; laRender(); return; }
    /* v257p (#22837) — `워드플레이` 는 출처를 비워도 되고, 나머지 셋은 필수 */
    if (laSrcNeeded(f.cat) && src.length < 2) {
      f.msg = '출처(URL 또는 근거)를 적어 주세요 — ' + f.cat + ' 해석은 근거 없이 올릴 수 없습니다.';
      laRender();
      var si = laBodyEl() ? laBodyEl().querySelector('.la-src-in') : null;
      if (si) setTimeout(function () { try { si.focus({ preventScroll: true }); } catch (e) { } }, 30);
      return;
    }
    if (src.length > 400) { f.msg = '출처는 400자까지 쓸 수 있습니다.'; laRender(); return; }
    f.busy = true; f.msg = '등록 중…';
    laRender();
    var payload = {
      track_key: s.key, line_start: s.s, line_end: s.e,
      selected_text: laLineText(s.key, s.s, s.e),
      category: f.cat, body: body, nickname: nick || null,
      source_url: src || null
    };
    fetch(LA_URL + '/rest/v1/lyric_annotations', {
      method: 'POST',
      headers: laHeaders({ Prefer: 'return=representation' }),
      body: JSON.stringify([payload])
    }).then(function (r) {
      return r.text().then(function (t) {
        if (!r.ok) throw laReadErr(r, t);
        var rows = t ? JSON.parse(t) : [];
        return rows[0];
      });
    }).then(function (row) {
      if (!row) throw new Error('빈 응답');
      AN.list = AN.list.concat([row]);
      if (AN.sig) AN.cache[AN.sig] = AN.list;
      laIndexTranslations(AN.list);
      AN.form = null;
      AN.mode = 'view';
      laMark(); laCountUI(); laRender();
      var card = laBodyEl().querySelector('[data-card="' + row.id + '"]');
      if (card) card.classList.add('is-new');
    }).catch(function (err) {
      var m = err && err.message ? err.message : '';
      f.busy = false;
      if (err && (err.code === '45000' || /duplicate annotation/.test(m))) f.msg = '방금 같은 해석이 이미 올라갔습니다.';
      else if (/body too short/.test(m)) f.msg = '해석은 두 글자 이상 적어 주세요.';
      else if (/char_length|check constraint/i.test(m)) f.msg = '해석이 너무 깁니다. 조금 줄여 주세요.';
      else f.msg = '등록하지 못했습니다. 잠시 뒤 다시 시도해 주세요.';
      laRender();
    });
  }

  function laVerifyPin(pin) {
    if (!pin) return;
    return laRpc('admin_verify_pin', { p_pin: pin }).then(function (ok) {
      if (ok === true) {
        AN.pin = pin; AN.adminOk = true; AN.editingPin = false;
        try { localStorage.setItem(LA_PIN_KEY, pin); } catch (e) {}
        laRender();
        return true;
      }
      laMsg('PIN이 올바르지 않습니다.', true);
      return false;
    }).catch(function () { laMsg('PIN을 확인하지 못했습니다.', true); });
  }

  function laDelete(id) {
    var btn = laBodyEl() ? laBodyEl().querySelector('[data-del="' + id + '"]') : null;
    if (btn) { btn.disabled = true; btn.textContent = '삭제 중…'; }
    function call() {
      return laRpc('admin_delete_annotation', { p_pin: AN.pin, p_id: id }).then(function (res) {
        if (!res || res.deleted !== true) throw new Error('빈 응답');
        AN.list = AN.list.filter(function (a) { return a.id !== id; });
        for (var k in AN.cache) AN.cache[k] = AN.cache[k].filter(function (a) { return a.id !== id; });
        laIndexTranslations(AN.list);
        laMark(); laCountUI();
        if (hitsLeft()) laRender(); else laClose(true);
        return true;
      });
    }
    function hitsLeft() { var s = AN.sel; return !!s && laHit(s.key, s.s, s.e).some(function (a) { return a.id !== id; }); }
    call().catch(function (err) {
      var m = err && err.message ? err.message : '';
      if (err && (err.code === '42501' || /invalid admin pin/i.test(m))) {
        AN.adminOk = false;
        var pin = AN.pin;
        try { localStorage.removeItem(LA_PIN_KEY); } catch (e) {}
        /* 저장돼 있던 PIN 이 만료됐다면 조용히 한 번 더 확인해 본다 */
        if (pin) {
          laRpc('admin_verify_pin', { p_pin: pin }).then(function (ok) {
            if (ok === true) { AN.adminOk = true; laDelete(id); }
            else { AN.pin = ''; laMsg('운영자 PIN을 다시 입력해 주세요.', true); laRender(); }
          }).catch(function () { AN.pin = ''; laMsg('운영자 PIN을 다시 입력해 주세요.', true); laRender(); });
          return;
        }
        laMsg('운영자 PIN을 다시 입력해 주세요.', true);
        laRender();
        return;
      }
      if (err && (err.code === 'P0002' || /annotation not found/i.test(m))) {
        AN.list = AN.list.filter(function (a) { return a.id !== id; });
        laIndexTranslations(AN.list); laMark(); laCountUI(); laRender();
        return;
      }
      if (btn) { btn.disabled = false; btn.textContent = '삭제'; }
      laMsg('삭제하지 못했습니다. 잠시 뒤 다시 시도해 주세요.', true);
    });
  }

  /* 모바일 키보드가 올라오면 시트가 그 위로 올라오게 — iOS/안드로이드 공통
     (visualViewport 가 줄어든 만큼만큼 bottom 을 띄운다. 키보드가 없으면 0) */
  function laKeyboard() {
    var root = document.documentElement;
    if (!root || document.body.dataset.view !== 'mobile' || !window.visualViewport) {
      if (root) root.style.setProperty('--la-kb', '0px');
      return;
    }
    var vv = window.visualViewport;
    var kb = Math.round(window.innerHeight - (vv.height + vv.offsetTop));
    root.style.setProperty('--la-kb', (kb > 90 && LA_ON) ? kb + 'px' : '0px');
  }

  function laInitPanel() {
    var p = laPanelEl();
    if (!p) return;
    if (window.visualViewport && !window._laKbBound) {
      window._laKbBound = true;
      window.visualViewport.addEventListener('resize', laKeyboard);
      window.visualViewport.addEventListener('scroll', laKeyboard);
    }
    var px = document.getElementById('la-px');
    if (px) px.addEventListener('click', function () { laClose(false); });
    var cnt = document.getElementById('ly-count');
    if (cnt) cnt.addEventListener('click', function () {
      if (LA_ON && AN.mode === 'list') { laClose(false); return; }
      AN.sel = AN.sel || null;
      laOpen('list');
    });

    p.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var step = t.closest('[data-step]');
      if (step && AN.sel) {
        var d = +step.getAttribute('data-step');
        var e2 = Math.max(AN.sel.s, Math.min(AN.sel.e + d, AN.sel.s + 39));
        if (e2 !== AN.sel.e) { AN.sel.e = e2; laSelPaint(); laRender(); }
        return;
      }
      var cat = t.closest('[data-cat]');
      if (cat && AN.form) { AN.form.cat = cat.getAttribute('data-cat'); laRender(); return; }
      var up = t.closest('[data-up]');
      if (up) { laVote(up.getAttribute('data-up')); return; }
      var del = t.closest('[data-del]');
      if (del) { laDelete(del.getAttribute('data-del')); return; }
      var goA = t.closest('[data-go-anno]');
      if (goA) {
        var id = goA.getAttribute('data-go-anno');
        var hit = null;
        (AN.list || []).forEach(function (a) { if (a.id === id) hit = a; });
        if (hit) { AN.mode = 'view'; AN.sel = { key: hit.track_key, s: hit.line_start, e: hit.line_end }; laSelPaint(); laRender(); laScrollToSel(); }
        return;
      }
      var act = t.closest('[data-act]');
      if (!act) return;
      var kind = act.getAttribute('data-act');
      if (kind === 'form') {
        AN.form = { cat: '비하인드', nick: '', src: '', body: '', busy: false, msg: '' };
        AN.mode = 'form'; laRender(); return;
      }
      if (kind === 'cancel') { AN.form = null; AN.mode = 'view'; laRender(); return; }
      if (kind === 'save') { laSave(); return; }
      if (kind === 'pin-open') {
        if (AN.pin) { laVerifyPin(AN.pin); return; }
        AN.editingPin = true; laRender();
        var inp = p.querySelector('.la-pin');
        if (inp) setTimeout(function () { try { inp.focus(); } catch (e2) {} }, 30);
        return;
      }
      if (kind === 'pin') {
        var pinEl = p.querySelector('.la-pin');
        laVerifyPin(pinEl ? pinEl.value.trim() : '');
        return;
      }
    });
    p.addEventListener('input', function (e) {
      var t = e.target;
      if (!t || !AN.form) return;
      if (t.classList.contains('la-body')) AN.form.body = t.value;
      else if (t.classList.contains('la-nick')) AN.form.nick = t.value;
      else if (t.classList.contains('la-src-in')) AN.form.src = t.value;
    });
    p.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        if (AN.mode === 'form') { e.preventDefault(); laSave(); }
      }
    });
  }

  function laScrollToSel() { laReveal(true); }

  /* 가사 본문 — 줄 클릭·드래그 선택·키보드 */
  function laBindLines() {
    var box = document.getElementById('ly-scroll');
    if (!box) return;
    box.addEventListener('keydown', function (e) {
      var el = e.target;
      if (!el || !el.classList || !el.classList.contains('ly-l')) return;
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      var tx = el.parentNode, key = tx.getAttribute('data-key');
      var i = +el.getAttribute('data-l');
      laSelect(key, i, i);
    });
    box.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      var el = e.target && e.target.closest ? e.target.closest('.ly-l') : null;
      if (!el) return;
      var tx = el.parentNode;
      AN.drag = { key: tx.getAttribute('data-key'), a: +el.getAttribute('data-l'), b: +el.getAttribute('data-l'), moved: false };
    });
    box.addEventListener('pointermove', function (e) {
      var d = AN.drag;
      if (!d || !(e.buttons & 1)) return;
      var el = document.elementFromPoint(e.clientX, e.clientY);
      el = el && el.closest ? el.closest('.ly-l') : null;
      if (!el) return;
      var tx = el.parentNode;
      if (!tx || tx.getAttribute('data-key') !== d.key) return;
      var i = +el.getAttribute('data-l');
      if (i !== d.b) {
        d.b = i; d.moved = true;
        AN.sel = { key: d.key, s: Math.min(d.a, d.b), e: Math.max(d.a, d.b) };
        laSelPaint();
      }
    });
    box.addEventListener('pointerup', function () {
      var d = AN.drag;
      AN.drag = null;
      if (!d) return;
      if (d.moved) {
        AN.skipClick = Date.now();
        laSelect(d.key, Math.min(d.a, d.b), Math.max(d.a, d.b));
        /* 드래그 중 생긴 브라우저 텍스트 선택(겹쳐 보이는 주황)은 지운다 — 구간 선택이 대신한다 */
        try { var g = window.getSelection && window.getSelection(); if (g && g.removeAllRanges) g.removeAllRanges(); } catch (e) {}
      }
    });
    box.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('a, button, input, textarea, select, label, .la-panel')) return;
      var el = t.closest('.ly-l');
      if (!el) return;
      if (Date.now() - AN.skipClick < 320) return;
      var sel = window.getSelection ? window.getSelection() : null;
      if (sel && String(sel).length > 2) return;    /* 글자를 긁어 복사하는 중이면 건드리지 않는다 */
      var tx = el.parentNode, key = tx && tx.getAttribute ? tx.getAttribute('data-key') : '';
      if (!key) return;
      var i = +el.getAttribute('data-l');
      laSelect(key, i, i);
    });
  }

  /* ── 초기화 ──────────────────────────────────────────── */
  function init() {
    warmCovers();   /* 커버 13장 프리로드·디코드 — 링을 빨리 돌려도 빈 카드가 없다 */
    build();
    cacheSecText();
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

    /* 셸프 양옆 처음으로 · 끝으로 — PC 는 무대 위(.dg-jump), 모바일은 상단 화살표 줄(.dg-navjump) */
    jumpFirstEl = $('.dg-jump.is-first');
    jumpLastEl = $('.dg-jump.is-last');
    navJumpFirstEl = $('.dg-navjump.is-first');
    navJumpLastEl = $('.dg-navjump.is-last');
    $$('.dg-jump, .dg-navjump').forEach(function (b) {
      b.addEventListener('click', function (e) {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        if (b.classList.contains('is-edge')) return;   /* 양 끝 — 이미 그 끝에 서 있다 */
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

    /* 모바일 GRID 플로팅 시트 — 닫기 · 트랙 보기 (내용이 매번 갈리므로 위임) */
    if (msheet) {
      msheet.addEventListener('click', function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        if (t.closest('#dg-ms-close')) { closeSheet(); return; }
        if (t.closest('#dg-ms-tracks')) { toggleSheetTracks(!state.sheetTracks); return; }
        if (t.closest('#dg-ms-ly')) { lyOpen(state.focus, -1); return; }
        var go = t.closest('[data-lygo]');
        if (go) { lyOpen(state.focus, +go.getAttribute('data-lygo')); return; }
      });
    }

    /* 피처링 접기/펼치기 — 펼치기(하단) · 접기(하단·플로팅) */
    if (views.feat) {
      views.feat.addEventListener('click', function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        var ly = t.closest('[data-feat-ly]');
        if (ly) {
          e.preventDefault(); e.stopPropagation();
          lyOpenFeat(FEAT[+ly.getAttribute('data-feat-ly')]);
          return;
        }
        if (t.closest('#dg-feat-ly')) { lyOpenFeat(featAt(0)); return; }
        var sb = t.closest('[data-feat-sort]');
        if (sb) { featSetSort(sb.getAttribute('data-feat-sort'), true); return; }
      });
    }
    var featMoreBtn = document.getElementById('dg-feat-more');
    if (featMoreBtn) featMoreBtn.addEventListener('click', function () { setFeatOpen(true, false); });
    var featFoldBtn = document.getElementById('dg-feat-fold');
    if (featFoldBtn) featFoldBtn.addEventListener('click', function () { setFeatOpen(false, true); });
    var featFold2Btn = document.getElementById('dg-feat-fold2');
    if (featFold2Btn) featFold2Btn.addEventListener('click', function () { setFeatOpen(false, true); });
    applyFeatChrome();

    /* 시트는 화면 바닥에 고정 — 스크롤해서 격자 끝을 지나거나 영역을 벗어나면 닫는다.
       iOS 주소창이 접히고 펴질 때도 높이를 다시 잰다 */
    window.addEventListener('scroll', onSheetScroll, { passive: true });
    window.addEventListener('resize', function () { measureSheetBar(); onSheetScroll(); });
    window.addEventListener('orientationchange', function () { measureSheetBar(); onSheetScroll(); });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', function () { measureSheetBar(); onSheetScroll(); });
    }
    measureSheetBar();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureSheetBar).catch(function () {});

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.setAttribute('tabindex', '0');
    stage.addEventListener('keydown', onKey);

    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(function () { relayout(false); });
      ro.observe(stage);
    }
    window.addEventListener('resize', function () { relayout(false); });

    /* PC ↔ 모바일 전환은 창 크기가 그대로여도 레이아웃·페인트 등급이 바뀐다.
       테마 전환(라이트/다크)도 무대 아래 여유가 달라지므로 함께 다시 잰다 */
    if (window.MutationObserver) {
      new MutationObserver(function () {
        measureSheetBar();
        syncNavPlace();
        relayout(true);
      }).observe(document.body, { attributes: true, attributeFilter: ['data-view', 'data-theme'] });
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
    syncNavPlace();
    initLy();
    views.grid.classList.remove('is-in');
    setTimeout(function () { views.grid.classList.add('is-in'); }, 80);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
