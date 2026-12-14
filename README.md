# JUSTHIS 아카이브

저스디스가 라이브방송·인터뷰·팟캐스트에서 **직접 한 발언**만 골라 정리한 팬 아카이브.
카드마다 원문 링크와 해당 구간 타임스탬프가 붙어 있습니다.

- 라이브: <https://osw-quiz.github.io/justhis-archive/>
- 가사 퀴즈: <https://osw-quiz.github.io/justhis-lyrics-quiz/>

## 구성

| 파일 | 내용 |
|---|---|
| `index.html` | 페이지 골격·메타태그(OG)·화면 모드 초기화 |
| `assets/styles.css` | 에디토리얼 페이퍼 테마(라이트/다크) + 모바일/PC 레이아웃 |
| `assets/items.js` | 아카이브 94개 항목 데이터 — `work/archive/sources.json`에서 자동 생성 |
| `assets/app.js` | 탭·검색·정렬·시간축·제보 게시판(Supabase)·화면 모드 전환 |
| `og-image.png` | 공유 썸네일 (THISISJUSTHIS 로고, 1200×1200 정사각형 흰 배경 중앙 배치 — 정사각형 썸네일과 1200×630 크롭 모두 글자 안 잘림) |

## 데이터

`assets/items.js`는 손으로 고치지 않습니다. 검증 원본은 `work/archive/sources.json`(94개 항목, 고유 출처 38곳)이고,
`work/archive/build_site.py`로 다시 생성합니다.

```bash
python3 work/archive/build_site.py   # items.js 재생성
python3 work/archive/test_site.py    # 렌더링·검색·폼·화면 모드 검사(94 checks)
```

## 화면 모드 (📱 모바일 / 💻 PC)

헤더의 `📱 모바일` · `💻 PC` 버튼으로 레이아웃을 바꿉니다. `body[data-view="mobile"|"pc"]`로 전환되고,
선택은 `localStorage['jarchive_view']`에 저장됩니다. 저장값이 없으면 접속 기기 폭(`innerWidth <= 768`)이나
모바일 UA로 자동 선택합니다.

- **모바일**: 단일 컬럼, 44px 터치 타깃, 히어로 소개·시간축 접기, 하단 고정 바(검색·퀴즈·제보·맨 위).
- **PC**: 최대 1200px, 3열 카드 그리드, 시간축 전체 펼침. PC에서 `📱 모바일`을 누르면 가운데 430px 프레임 미리보기,
  모바일에서 `💻 PC`를 누르면 1060px 데스크톱 레이아웃을 가로 스크롤로 봅니다.

자산 버전 쿼리(`?v=…`)는 배포할 때마다 올려 캐시를 갱신합니다.

## 카테고리

- 🎙️ 작업실·프로덕션 (14)
- 👕 패션·타투 (13)
- 🔮 사주·건강·루틴 (22)
- 💬 어록·가사 배경 (18)
- 📺 원문 영상·인터뷰 (27)

> 마이크·DAW 등 구체 장비 모델명은 공개된 적이 없어 **넣지 않았습니다**(‘장비 목록’이 아니라 ‘작업실·프로덕션’).

## 제보 게시판

Supabase `archive_submissions` 테이블에 익명 INSERT. 로그인 없이 등록되고, 등록 즉시 목록이 갱신됩니다.
수정·삭제 요청은 게시판이나 이슈로 알려 주시면 바로 반영합니다.

## 출처

본 아카이브는 유튜브(JUSTHIS 아카이브 등) 공개 라이브 방송·인터뷰·팟캐스트 출처를 정리한 팬 아카이브입니다.
원 출처 링크를 함께 표기하며, 수정·삭제 요청 시 즉시 반영합니다.

made by osw
