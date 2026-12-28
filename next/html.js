/* index.html에서 바꿀 자리. src/index.html은 그대로 두고 preview43에만 */
'use strict';
const cut = (h, a, b, n) => { const i = h.indexOf(a), j = h.indexOf(b, i); if (i < 0 || j < 0 || h.indexOf(a, i + 1) >= 0) { throw new Error('index.html에서 못 찾음: ' + a.slice(0, 60)); } return h.slice(0, i) + n + h.slice(j); };
const go = '<svg class="mr" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>', X = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const IC = { /* 선 두께와 크기가 같은 우리 그림 */
  mGoal: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>', mAssets: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M16 14.5h1.5"/>', mDays: '<path d="M6 21V4M6 5h11l-2.5 4L17 13H6"/>', mOrder: '<path d="M8 5v14M8 19l-3.500-3.500M8 19l3.500-3.500M16 19V5M16 5l-3.500 3.500M16 5l3.500 3.500"/>',
  mYear: '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>', mMemos: '<path d="M6 3h8l4 4v14H6zM9 11h6M9 15h6"/>', mHist: '<path d="M4 12a8 8 0 1 0 2.600-5.900M4 4.500V9h4.500M12 8v4.500l3 1.800"/>', mLock: '<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', mSet: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>' };
const ico = id => IC[id] ? `<svg class="mic" viewBox="0 0 24 24" aria-hidden="true">${IC[id]}</svg>` : '';
const row = (id, t) => `      <button type="button" class="mi" id="${id}">${ico(id)}<span class="mt">${t}</span><span class="miV"></span>${go}</button>\n`;
const sw = (id, t, on, c) => `      <button type="button" class="mi ${c}" id="${id}" role="switch" aria-checked="${on}"><span class="mt">${t}</span><span class="sw" aria-hidden="true"></span></button>\n`;
const grp = (p, id, t, body) => `    <div class="mgrp ${p}" role="group"${t ? ` aria-labelledby="${id}"><p class="mgh" id="${id}">${t}</p>` : ' aria-label="앱">'}<div class="mg1${/class="mic"/.test(body) ? ' ic' : ''}">\n${body}    </div></div>\n`;
/* 메뉴 = 하려는 일 순서. 설정 = 한 번 정하면 그만인 것. 나가기·지우기 = 되돌리기 어려운 것만 따로 */
const menu = grp('onM', 'mhW', '내 자산', row('mGoal', '목표 금액') + row('mAssets', '자산과 매달 넣는 돈') + row('mDays', '만기·기념일 표시') + row('mOrder', '순서와 아이콘'))
  + grp('onM', 'mhR', '지난 기록', row('mYear', '한 해 돌아보기') + row('mMemos', '적어 둔 메모') + row('mHist', '고친 기록'))
  + grp('onM', 'mhX', '', '      <button type="button" class="mi" id="mLock">' + ico('mLock') + '<span class="mt">지금 잠그기</span></button>\n' + row('mSet', '설정'))
  + grp('onS', 'mhA', '입력할 때', sw('mSkip', '금액이 그대로인 자산 건너뛰기', 'true', 'wide'))
  + grp('onS', 'mhL', '잠금', sw('mOff', '앱 잠금', 'true', 'on') + sw('mKeep', '앱 잠금', 'false', 'wide') + sw('mBio', '지문으로 열기', 'false', 'wide'))
  + grp('onS', 'mhP', '화면과 진동', '      <div class="thm" id="mTheme" role="group" aria-label="화면 밝기"><span class="mt">화면 밝기</span><button type="button" data-m="auto" aria-pressed="true">자동</button><button type="button" data-m="light" aria-pressed="false">밝게</button><button type="button" data-m="dark" aria-pressed="false">어둡게</button></div>\n' + sw('mBuzz', '진동', 'true', ''))
  + grp('onS', 'mhU', '백업과 업데이트', '      <div class="mi bkR hide" id="mBk"><span class="mt">마지막 드라이브 백업</span><span class="bkV"></span></div>\n      <button type="button" class="mi" id="updBtn">업데이트 확인</button>\n')
  + grp('onS', 'mhN', '미리보기: 가짜 자산 수와 그래프 색', '      <div class="thm" id="pvN" role="group" aria-label="가짜 자산 수"><button type="button" data-n="7">7개</button><button type="button" data-n="10">10개</button><button type="button" data-n="12">12개</button><button type="button" data-n="14">14개</button></div>\n      <div class="thm" id="pvC" role="group" aria-label="그래프 색"><button type="button" data-n="1">초록·황금</button><button type="button" data-n="2">먹색·살구</button><button type="button" data-n="3">밤색·올리브</button></div>\n')
  + grp('onS far', 'mhZ', '', row('mAway', '로그아웃·지우기')).replace('aria-label="앱"', 'aria-label="나가기"')
  + grp('onO', 'mhO', '로그아웃', '      <button type="button" class="mi" id="mOut">이 폰에서 로그아웃</button>\n      <button type="button" class="mi danger" id="mOutAll">모든 기기에서 로그아웃</button>\n')
  + grp('onO far', 'mhD', '지우기', '      <button type="button" class="mi danger wide hide" id="mWipe">이 폰에서 지우기</button>\n');
module.exports = h => {
  const s0 = h.indexOf('  <div class="seg" id="seg"'), s1 = h.indexOf('  </div>\n', s0) + 9, seg = h.slice(s0, s1).replace('구성</button>\n', '구성</button>\n    <button type="button" role="tab" data-v="cmp" aria-selected="false" tabindex="-1">분석</button>\n');
  if (s0 < 0 || !seg.includes('data-v="cmp"')) { throw new Error('탭을 못 찾음'); }
  h = h.slice(0, s0) + h.slice(s1); h = cut(h, '  <nav class="plc"', '</nav>\n', seg + '@@').replace('@@</nav>\n', '');
  return cut(h, '    <div class="mgrp onM"', '    <p class="msg" id="menuMsg"', menu);
};
