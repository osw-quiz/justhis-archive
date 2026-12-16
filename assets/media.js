/* 커리어 타임라인 미디어 맵 — 유튜브 영상 · 앨범 커버 · 수상 엠블럼
   키: 기록 id가 있으면 그 id, 없으면 'aw:연도'
   kind: yt(유튜브 영상) · album(음반 커버) · photo(실사 사진) · plate(글자만 있는 비상용)
   유튜브 제목·채널은 oEmbed로 확인한 실제 값, 썸네일은 i.ytimg.com/vi/{id}/hqdefault.jpg
   앨범 커버는 Apple Music(mzstatic) 아트워크. 트레이가 열리는 모든 항목에 실제 이미지 1개 이상. */
window.MEDIA = {
  /* 1991 — 출생 */
  'B01': { items: [
    { kind: 'photo', kick: 'PORTRAIT · 1991', img: 'assets/justhis-profile.jpg',
      alt: '저스디스 프로필 — 코발트블루와 오렌지 조명 아래 정면을 바라보는 상반신',
      title: '서울 노원구 상계동 출생 — 본명 허승',
      cap: '서울 노원구 상계동 출생 — 본명 허승', src: '프로필 사진', href: 'https://namu.wiki/w/JUSTHIS' },
    { kind: 'yt', vid: 'DcR70hom3pc', ch: 'THISISJUSTHIS',
      title: '저스디스(JUSTHIS) - VIVID (feat. 인순이) (Official Video)',
      cap: '저스디스(JUSTHIS) - VIVID (feat. 인순이) · Official Video' }
  ] },

  /* 2010 — 첫 피처링 */
  'B02': { items: [
    { kind: 'yt', vid: '9LLMW_L3SUM', t: 0, ch: '시로스카이',
      title: '시로스카이(Shirosky) - The Orbit (2010, Official Audio)',
      cap: '첫 피처링 — 시로스카이 《The Orbit》 ‘Peacemaker’', src: '시로스카이' }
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
    { kind: 'yt', vid: 'BPUFCT9DJZE', t: 0, ch: 'df 디에프',
      title: '[DF Live] 스윙스(Swings) - 어차피 (feat.저스디스(JUSTHIS))',
      cap: '인디고뮤직 영입 발표곡 — ‘어차피’ [DF Live]', src: 'df 디에프' }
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

  /* 2018 — VMC 디스전 */
  'E01': { items: [
    { kind: 'yt', vid: 'ghUEZJA5EUQ', t: 0, ch: '빅쇼트(BigShort)',
      title: '저스디스 (JUSTHIS) - THISISJUSTHIS (9분 공식 디스곡)',
      cap: 'VMC 디스전 대표곡 — ‘THISISJUSTHIS’', src: '빅쇼트(BigShort)' },
    { kind: 'yt', vid: 'zAwqizmEstg', t: 0, ch: '올티 Olltii',
      title: '[7INDAYS] E31 : JUSTHIS (with DJ KENDRICKX)',
      cap: 'VMC 디스전 — 7INDAYS E31 프리스타일', src: '올티 Olltii' }
  ] },

  /* 2018 — 더블 싱글 《Re: Tired.》 */
  'E02': { items: [
    { kind: 'album', kick: 'SINGLE · 2018',
      img: 'https://is1-ssl.mzstatic.com/image/thumb/Music118/v4/a4/b8/00/a4b80071-aaa8-aef1-23f1-3a7f57156cf3/cover-_JUSTHIS_DS_NEW.jpg/600x600bb.jpg',
      title: 'Re: Tired. — JUSTHIS', cap: '더블 싱글 《Re: Tired.》 — ‘Gone’ · ‘Omen’',
      src: 'Apple Music', href: 'https://music.apple.com/kr/album/re-tired-single/1446253703' },
    { kind: 'yt', vid: '2B7GHO7sws4', t: 0, ch: '1theK (원더케이)',
      title: '[MV] JUSTHIS(저스디스) _ Gone',
      cap: '‘Gone’ Official M/V — 2018.12.10', src: '1theK' }
  ] },

  /* 2022 — 《Do Not Go Gentle Into That Good Night II》 */
  'E03': { items: [
    { kind: 'album', kick: 'EP · 2022',
      img: 'https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/ac/59/6d/ac596d81-6392-fbba-a1ca-d3a1b74de8cd/cover_KM0015864_1.jpg/600x600bb.jpg',
      title: 'Do Not Go Gentle Into That Good Night II — JUSTHIS',
      cap: 'EP 《Do Not Go Gentle Into That Good Night II》',
      src: 'Apple Music', href: 'https://music.apple.com/kr/album/do-not-go-gentle-into-that-good-night-ii-ep/1635947285' },
    { kind: 'yt', vid: 'wTrUy-9kUys', t: 0, ch: 'df 디에프',
      title: '[ENG] 저스디스(JUSTHIS) - Do Not Go Gentle Into That Good Night II | [DF LIVE] JUSTHIS, 콰이, 던말릭, 공공구',
      cap: '‘Do Not Go Gentle Into That Good Night II’ 전곡 라이브 (Red Pill · Noble Game · Fax · DNG · 2022 Fr33styl3)', src: 'df 디에프' },
    { kind: 'yt', vid: 'dTegotJ5iIk', t: 0, ch: 'THISISJUSTHIS',
      title: '[ENG SUB] 저스디스(JUSTHIS) - Red Pill (Born from the Blue Pt. II) (Prod. CODE KUNST) (Official Audio)',
      cap: '‘Red Pill (Born from the Blue Pt. II)’ Official Audio', src: 'THISISJUSTHIS' }
  ] },

  /* 수상 — 시상식 결과·수상 무대 */
  'aw:2014': { items: [
    { kind: 'yt', vid: '7plMlnN9D1k', t: 0, ch: 'THISISJUSTHIS',
      title: 'JUSTHIS(저스디스) - LOVE',
      cap: '힙합플레이야 어워즈 올해의 믹스테입 《MVLD》 — ‘LOVE’', src: 'THISISJUSTHIS' }
  ] },
  'aw:2017': { items: [
    { kind: 'yt', vid: 'sywft3BVVM0', t: 0, ch: '엘이맥 / LEmag',
      title: '2017 KHA - ROOKIE OF THE YEAR : [ JUSTHIS ]',
      cap: '제1회 KHA 올해의 신인 아티스트 — 수상 영상', src: '엘이맥 / LEmag' }
  ] },
  'aw:2019': { items: [
    { kind: 'yt', vid: 'jd2DxTR0znU', t: 0, ch: '1theK (원더케이)',
      title: '[MV] JUSTHIS(저스디스), Kid Milli, NO:EL, Young B(영비) _ IndiGO',
      cap: 'KHA 2019 수상곡 ‘IndiGO’ Official M/V', src: '1theK' }
  ] },
  'aw:2021': { items: [
    { kind: 'yt', vid: 'mZInUHwmzN8', t: 0, ch: 'Mnet TV',
      title: "[ENG] [SMTM9] 'VVS' (Feat. JUSTHIS) (Prod. GroovyRoom) MV - 머쉬베놈, 미란이, 쿤디판다, 먼치맨 EP.6 201120",
      cap: 'KHA 2021 수상곡 ‘VVS (Feat. 저스디스)’ MV', src: 'Mnet TV' }
  ] },
  'aw:2023': { items: [
    { kind: 'yt', vid: 'wTrUy-9kUys', t: 658, ch: 'df 디에프',
      title: '[DF LIVE] 저스디스 - Do Not Go Gentle Into That Good Night (Feat. KWAII, DON MALIK, GongGongGoo009)',
      cap: 'KHA 2023 후보 — ‘Do Not Go Gentle Into That Good Night’', src: 'df 디에프' }
  ] },
  'aw:2026': { items: [
    { kind: 'yt', vid: 'iT1GdCKbJzs', t: 0, ch: 'THISISJUSTHIS',
      title: 'LIT',
      cap: 'KHA 2026 후보 《LIT》 — ‘LIT’ Official Video', src: 'THISISJUSTHIS' }
  ] }
};
