/* 커리어 타임라인 미디어 맵 — 유튜브 영상 · 앨범 커버 · 수상 엠블럼
   키: 기록 id가 있으면 그 id, 없으면 'aw:연도'
   kind: yt(유튜브 영상) · album(음반 커버) · plate(대체 엠블럼)
   유튜브 제목·채널은 oEmbed로 확인한 실제 값, 썸네일은 i.ytimg.com/vi/{id}/hqdefault.jpg
   앨범 커버는 Apple Music(mzstatic) 아트워크, plate는 링크 없이 글자로만 세운 대체 비주얼. */
window.MEDIA = {
  /* 1991 — 출생 */
  'B01': { items: [
    { kind: 'plate', mark: '1991', kick: 'BORN · SEOUL', title: '서울 노원구 상계동 출생 — 본명 허승',
      cap: '출생 — 서울 노원구 상계동', src: '나무위키', href: 'https://namu.wiki/w/JUSTHIS' }
  ] },

  /* 2010 — 첫 피처링 */
  'B02': { items: [
    { kind: 'plate', mark: '2010', kick: 'FIRST FEATURE', title: '랩네임 TiMe₩iNe — 시로스카이 ‘Peacemaker’',
      cap: '첫 피처링 — 시로스카이 ‘Peacemaker’', src: '나무위키', href: 'https://namu.wiki/w/JUSTHIS' }
  ] },

  /* 2014 — MVLD */
  'B03': { items: [
    { kind: 'yt', vid: '58bcuPun9mM', t: 0, ch: 'THISISJUSTHIS',
      title: 'JUSTHIS(저스디스) - Live In Seoul (JT2DE: MVLD. 10 YEAR ANNIVERSARY SHOW.)',
      cap: 'MVLD 10주년 단독 콘서트 라이브', src: 'THISISJUSTHIS' }
  ] },

  /* 2015 — 싱글 〈노원〉 */
  'B04': { items: [
    { kind: 'album', kick: 'SINGLE · 2015',
      img: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/21/8a/39/218a39e2-d4ec-dc40-2c2d-099c7b071002/26UMGIM82662.rgb.jpg/600x600bb.jpg',
      title: 'Nowon (No One) [feat. sunwoojunga]', cap: '싱글 《Nowon (No One)》 — 선우정아 피처링',
      src: 'Apple Music', href: 'https://namu.wiki/w/JUSTHIS' }
  ] },

  /* 2016 — 정규 1집 2MH41K + MIC SWAGGER */
  'Q01': { items: [
    { kind: 'yt', vid: 'KichfoLvMOY', t: 0, ch: 'THISISJUSTHIS',
      title: 'JUSTHIS - 2 MANY HOMES 4 1 KID with Tokki, B-Free, Paloalto, Suda, illinit (Live at JT2de, 2016)',
      cap: '2 Many Homes 4 1 Kid 단독 콘서트 라이브', src: 'THISISJUSTHIS' },
    { kind: 'yt', vid: 'vZHU-yqWJEc', t: 0, ch: 'STONE MUSIC',
      title: '[채널마디 X MIC SWAGGER II] Ep.08 저스디스',
      cap: 'MIC SWAGGER II Ep.08 — 저스디스', src: 'STONE MUSIC' }
  ] },

  /* 2017 — 인디고뮤직 합류 */
  'B05': { items: [
    { kind: 'plate', mark: '2017', kick: 'INDIGO MUSIC', title: '인디고뮤직 세 번째 아티스트로 합류',
      cap: '인디고뮤직 합류 — 세 번째 아티스트', src: '나무위키', href: 'https://namu.wiki/w/JUSTHIS' }
  ] },

  /* 2018 — 《4 the Youth》 */
  'Q06': { items: [
    { kind: 'album', kick: 'ALBUM · 2018',
      img: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/a2/9f/a9/a29fa9f2-f9a7-6e9c-8a96-0e0fd8774cad/cover_KM0020966_1.jpg/600x600bb.jpg',
      title: '4 the Youth — JUSTHIS & Paloalto', cap: '《4 the Youth》 — JUSTHIS & Paloalto',
      src: 'Apple Music', href: 'https://namu.wiki/w/JUSTHIS' },
    { kind: 'yt', vid: 'IDIqjvAFL7s', t: 0, ch: 'Hi-Lite Records',
      title: '저스디스 & 팔로알토 (JUSTHIS & Paloalto) - 4 the Youth Freestyle [Official Video]',
      cap: '4 the Youth Freestyle — Official Video', src: 'Hi-Lite Records' }
  ] },

  /* 2018 — 우울·공황 */
  'S16': { items: [
    { kind: 'yt', vid: 'AEDwYSa4oYo', t: 18, ch: '힙합보부상',
      title: '힙합보부상 저스디스 [LIT] 인터뷰',
      cap: '정신건강 — 공황·불안, 2018년 우울', src: '힙합보부상' }
  ] },

  /* 2020 — 쇼미더머니9 + 딩고 킬링벌스 */
  'B06': { items: [
    { kind: 'yt', vid: 'yRKrep_Imu8', t: 0, ch: 'Mnet TV',
      title: 'SMTM9 [2회/풀버전] TEAM 저스디스 X 그루비룸 @프로듀서 공연 Full ver.',
      cap: '쇼미더머니9 — TEAM 저스디스 X 그루비룸', src: 'Mnet TV' },
    { kind: 'yt', vid: 'iMTblJbmam4', t: 0, ch: 'df 디에프',
      title: 'JUSTHIS(저스디스)의 킬링벌스를 라이브로!',
      cap: '딩고 프리스타일 킬링벌스', src: 'df 디에프' }
  ] },

  /* 2022 — 쇼미더머니11 */
  'B08': { items: [
    { kind: 'yt', vid: 'qg0usP6gDew', t: 0, ch: 'Mnet TV',
      title: '[SMTM11/풀버전] Untitled + SUN GOES DOWN + DJ Mix for SMTM11 — Team 저스디스 X 알티',
      cap: '쇼미더머니11 — TEAM 저스디스 X 알티', src: 'Mnet TV' }
  ] },

  /* 2024 — 명상·불교 */
  'S17': { items: [
    { kind: 'yt', vid: '_tFa57j1rJQ', t: 153, ch: 'JUSTHIS Archive',
      title: '20241028 저스디스 라이브방송 (타투·카페인·종교·레코드플랜트)',
      cap: '명상에서 자비명상으로 — 불교·성경', src: 'JUSTHIS Archive' }
  ] },

  /* 2025 — 《LIT》 */
  'B09': { items: [
    { kind: 'yt', vid: 'mZ1IMxgzzPY', t: 0, ch: 'THISISJUSTHIS',
      title: 'JUSTHIS(저스디스) - LIT (LIT Live Performance)',
      cap: '《LIT》 라이브 퍼포먼스', src: 'THISISJUSTHIS' },
    { kind: 'album', kick: 'ALBUM · 2025',
      img: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/5a/a0/b1/5aa0b167-b213-0365-572f-f6356f04dc91/888272171372_Cover.jpg/600x600bb.jpg',
      title: 'LIT — JUSTHIS', cap: '정규 《LIT》 — ALL CAPS 1인 레이블',
      src: 'Apple Music', href: 'https://namu.wiki/w/JUSTHIS' }
  ] },

  /* 수상 — 시상식 엠블럼 */
  'aw:2014': { items: [
    { kind: 'plate', mark: '2014', kick: 'HIPHOPPLAYA AWARDS', title: '올해의 믹스테입 — 《MVLD》',
      cap: '힙합플레이야 어워즈 — 올해의 믹스테입', src: '수상 전적' }
  ] },
  'aw:2017': { items: [
    { kind: 'plate', mark: '2017', kick: 'KOREAN HIP-HOP AWARDS', title: '제1회 올해의 신인 아티스트',
      cap: '한국 힙합 어워즈 — 올해의 신인', src: '수상 전적' }
  ] },
  'aw:2019': { items: [
    { kind: 'plate', mark: '2019', kick: 'KOREAN HIP-HOP AWARDS', title: '올해의 힙합 트랙 · 콜라보레이션 — ‘IndiGO’',
      cap: '한국 힙합 어워즈 — IndiGO 2관왕', src: '수상 전적' }
  ] },
  'aw:2021': { items: [
    { kind: 'plate', mark: '2021', kick: 'KOREAN HIP-HOP AWARDS', title: '올해의 힙합 트랙 — ‘VVS (Feat. 저스디스)’',
      cap: '한국 힙합 어워즈 — 올해의 힙합 트랙', src: '수상 전적' }
  ] },
  'aw:2023': { items: [
    { kind: 'plate', mark: '2023', kick: 'KOREAN HIP-HOP AWARDS', title: '올해의 아티스트 · 콜라보레이션 후보',
      cap: '한국 힙합 어워즈 — 후보 2부문', src: '수상 전적' }
  ] },
  'aw:2026': { items: [
    { kind: 'plate', mark: '2026', kick: 'KOREAN HIP-HOP AWARDS', title: '올해의 아티스트 · 올해의 힙합 앨범 후보 — 《LIT》',
      cap: '한국 힙합 어워즈 — 《LIT》 후보', src: '수상 전적' }
  ] }
};
