// ── 님비레일 공지사항 데이터 ──
// 새 공지는 배열 맨 아래에 추가하세요 (화면엔 최신순으로 자동 정렬됩니다)
//
// 각 공지는 cat(카테고리)을 지정합니다. 사용 가능한 값:
//   update    📱 앱 업데이트   - 새 기능, UI 개선, 버그 수정 등
//   timetable 🕐 시간표 개정   - 열차 시간표 변경/조정
//   route     🗺️ 노선 정보     - 노선도 추가/수정
//   service   ⚠️ 운행 안내     - 운행 중단/재개, 임시 변경 등
//
// body는 HTML을 그대로 사용할 수 있습니다. 아래 클래스를 활용하세요:
//   <br>                         줄바꿈
//   <strong>텍스트</strong>      굵게
//   <span class="n-highlight">텍스트</span>   파란 강조 박스
//   <span class="n-warn">텍스트</span>        빨간 경고 박스
//   <div class="n-box">텍스트</div>           회색 박스(인용/안내문)
//   <hr>                         구분선
//   <ul><li>...</li></ul>        목록
//   <table><tr><th>..</th></tr><tr><td>..</td></tr></table>   표

const NOTICES = [
  {
    date:'2026-06-20',
    cat:'update',
    title:'공지사항 탭이 새로 생겼습니다',
    body:`이제 시간표 변경, 노선 추가, 앱 업데이트 소식을 <strong>공지사항 탭</strong>에서 한눈에 확인하실 수 있습니다.<br><br>
<div class="n-box">
공지는 아래 카테고리로 구분됩니다.<br><br>
📱 앱 업데이트 — 새 기능, UI 개선, 버그 수정<br>
🕐 시간표 개정 — 열차 시간표 변경/조정<br>
🗺️ 노선 정보 — 노선도 추가/수정<br>
⚠️ 운행 안내 — 운행 중단·재개 등
</div><br>
안 읽은 공지는 제목 옆에 <span class="n-highlight">파란 점</span>으로 표시되며, 탭 아이콘에도 알림 점이 함께 뜹니다.`
  },
  {
    date:'2026-06-20',
    cat:'route',
    title:'경전선 노선도가 추가되었습니다',
    body:`노선도 탭에서 <strong>경전선(부산~목포)</strong>을 확인하실 수 있습니다.<br><br>
<strong>■ 본선</strong><br>
부산 → 진주 → 순천 → 보성 → 목포<br><br>
<strong>■ 지선</strong><br>
조성 → 춘양 → 빛가람 → 광주<br>
춘양 → 다시 → 함평<br><br>
노선도 탭에서 <span class="n-highlight">확대/축소 기능</span>도 함께 추가되었습니다.`
  },
  {
    date:'2026-06-20',
    cat:'timetable',
    title:'KTX 시간표 미세조정 안내',
    body:`KTX 열차의 운행 시간표가 일부 조정되었습니다.<br>
<div class="n-box">모든 시간은 시발역 출발 시각 기준입니다.</div>

<strong>■ 서울 ↔ 부산 KTX</strong>
<table>
<tr><th>열차번호</th><th>기존</th><th>변경</th><th>비고</th></tr>
<tr><td>#5</td><td>5:40</td><td>5:44</td><td>4분 ↓</td></tr>
<tr><td>#10</td><td>6:20</td><td>6:22</td><td>2분 ↓</td></tr>
<tr><td>#11</td><td>6:40</td><td>6:44</td><td>4분 ↓</td></tr>
<tr><td>#17</td><td>7:40</td><td>7:48</td><td>8분 ↓</td></tr>
<tr><td>#23</td><td>8:40</td><td>8:41</td><td>1분 ↓</td></tr>
<tr><td>#35</td><td>10:40</td><td>10:43</td><td>3분 ↓</td></tr>
<tr><td>#47</td><td>12:40</td><td>12:43</td><td>3분 ↓</td></tr>
<tr><td>#59</td><td>14:40</td><td>14:43</td><td>3분 ↓</td></tr>
<tr><td>#71</td><td>16:40</td><td>16:43</td><td>3분 ↓</td></tr>
<tr><td>#91</td><td>20:40</td><td>20:43</td><td>3분 ↓</td></tr>
<tr><td>#100</td><td>22:20</td><td>22:21</td><td>1분 ↓</td></tr>
<tr><td>#101</td><td>22:40</td><td>22:43</td><td>3분 ↓</td></tr>
</table>

<strong>■ 한강로 ↔ 포항/창녕 KTX</strong>
<table>
<tr><th>열차번호</th><th>기존</th><th>변경</th><th>비고</th></tr>
<tr><td>#235</td><td>10:00</td><td>10:02</td><td>2분 ↓</td></tr>
<tr><td>#238</td><td>11:45</td><td>11:55</td><td>10분 ↓</td></tr>
<tr><td>#244</td><td>19:20</td><td>19:16</td><td><span class="n-highlight">4분 ↑</span></td></tr>
<tr><td>#246</td><td>21:20</td><td>21:16</td><td><span class="n-highlight">4분 ↑</span></td></tr>
<tr><td>#247</td><td>23:10</td><td>23:12</td><td>2분 ↓</td></tr>
<tr><td>#248</td><td>23:20</td><td>23:28</td><td>8분 ↓</td></tr>
<tr><td>#254</td><td>9:20</td><td>9:19</td><td><span class="n-highlight">1분 ↑</span></td></tr>
<tr><td>#258</td><td>18:20</td><td>18:19</td><td><span class="n-highlight">1분 ↑</span></td></tr>
</table>
<br>
변동된 시간표는 시간표 탭에서 바로 확인하실 수 있습니다.<br><br>
<a class="notice-timetable-attachment summary" href="assets/notices/20260620-ktx-adjustments.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260620-ktx-adjustments.svg" alt="KTX 운행시간 조정 대상열차 요약표" loading="lazy"><span>🖼️ KTX 운행조정 요약표 크게 보기</span></a>`
  },
  {
    date:'2026-06-21',
    cat:'update',
    title:'알람·즐겨찾기·공지사항 기능이 개선되었습니다',
    body:`이번 업데이트에서 달라진 점을 안내드립니다.<br><br>

<strong>🔔 승차/하차 알람 3단계 개편</strong><br>
이제 승차·하차 알람 모두 <span class="n-highlight">전역 출발 → 5분 전 → 출발·도착</span> 3단계로 알림이 발송됩니다. 알람 목록에는 대표 시각 하나만 깔끔하게 표시됩니다.<br><br>

<strong>⏰ 알람 그룹 (출근/퇴근 세트)</strong><br>
자주 쓰는 알람 조합을 그룹으로 저장해두면, 다음에 버튼 하나로 한 번에 다시 설정할 수 있습니다. 알람 탭에서 <span class="n-highlight">💾 현재 알람을 그룹으로 저장</span>을 눌러보세요.<br><br>

<strong>⭐ 즐겨찾기 카테고리</strong><br>
즐겨찾기 추가 시 <span class="n-highlight">출퇴근 · 여행 · 기타</span> 카테고리를 선택할 수 있습니다. 즐겨찾기 탭 상단 필터로 카테고리별로 모아볼 수 있습니다.<br><br>

<strong>📢 공지사항 카테고리 필터</strong><br>
공지사항도 카테고리별로 필터링해서 볼 수 있도록 상단에 필터 탭이 추가되었습니다.<br><br>

<div class="n-box">
그 외 역 시간표 필터 순서 정리, 출도착 탭 레이아웃 개선 등 자잘한 수정이 함께 포함되었습니다.
</div>`
  },
  {
    date:'2026-06-21',
    cat:'update',
    title:'승차권 탭이 새로 생겼습니다',
    body:`이제 가상으로 승차권을 예매하고 관리할 수 있는 <strong>승차권 탭</strong>이 추가되었습니다.<br><br>

<strong>🎫 예매하기</strong><br>
열차 상세에서는 전 구간을, 출도착 탭 검색 결과에서는 원하는 구간만 골라 예매할 수 있습니다. 탑승일은 <span class="n-highlight">오늘부터 최대 1개월 후</span>까지 선택 가능합니다.<br><br>

<strong>💺 좌석 등급 · 운임</strong><br>
열차 등급에 따라 일반실·특실 등 선택 가능한 좌석 등급이 다르며, 구간 거리에 따라 운임이 자동 계산됩니다. 좌석은 호차·열까지 자동으로 배정됩니다.<br><br>

<strong>🚆 탑승 중 위치 위젯</strong><br>
오늘 탑승 시간에 맞는 승차권이 있으면, 승차권 탭 맨 위에 <span class="n-highlight">직전역 · 현재역 · 다음역</span> 타임라인과 진행률이 실시간으로 표시됩니다.<br><br>

<strong>🔔 승하차 알람 자동 설정</strong><br>
예매가 완료되면 승차역·하차역 알람이 자동으로 설정됩니다. 알람 권한이 꺼져 있다면 별도로 설정해주세요.<br><br>

<div class="n-box">
같은 날짜에 시간이 겹치는 승차권은 중복으로 예매할 수 없습니다. 승차권 탭에서 예매/탑승완료/취소 내역을 한눈에 확인하고 관리할 수 있습니다.
</div>`
  },
  {
    date:'2026-06-23',
    cat:'update',
    title:'마이페이지 · 열차 예매 탭 신설',
    body:`님비레일 시간표에 <strong>마이페이지</strong>와 <strong>열차 예매</strong> 기능이 새로 추가되었습니다.<br><br>

<strong>☰ 마이페이지 (우측 상단 버튼)</strong><br>
기존에 탭으로 존재하던 <span class="n-highlight">승차권 조회 · 정기권 예매 · 승하차 알람 · 즐겨찾기</span> 기능이 마이페이지 안으로 통합되었습니다. 우측 상단 햄버거 메뉴(≡)를 눌러 접근할 수 있습니다.<br><br>

<strong>🎫 열차 예매 탭</strong><br>
출발역·도착역을 선택하고 날짜·인원을 고른 후 열차를 조회할 수 있는 전용 예매 탭이 마이페이지 안에 새로 생겼습니다. 직통 열차가 없는 경우 <span class="n-highlight">1회 환승 경로</span>도 자동으로 탐색합니다. 편도/왕복 선택도 가능합니다.<br><br>

<strong>🎟️ 정기권 예매 개편</strong><br>
정기권 예매 방식이 바뀌었습니다. 구간을 등록한 후 예매 탭에서 열차를 선택하고, <span class="n-highlight">매주 반복할 요일</span>을 선택하면 앞으로 4주간 해당 요일의 승차권이 한 번에 생성됩니다.<br><br>

<div class="n-box">
탭 구성이 일부 변경되었습니다. 기존 알람·즐겨찾기 탭은 마이페이지에서 접근하고, 통계·공지 탭은 기존과 동일하게 상단 탭바에 유지됩니다.
</div>`
  },
  
  {
    date:'2026-06-27',
    cat:'timetable',
    title:'경부선·보은선 ITX새마을 및 한강로-강릉 무궁화호 시간표 개정',
    body:`이번 개정에서 추가·변경된 열차 계통을 안내드립니다.<br><br>

<strong>■ 서울 ↔ 보은 ITX새마을 (1891~1898)</strong><br>
기존 서청주·상당 구간에서 <span class="n-highlight">상당~보은 구간이 연장</span>되었습니다.<br><br>
<div class="n-box">
추가 정차역: 상당(통과) · 회인(통과) · 수한(통과) · 보은<br><br>
<table>
<tr><th>열차</th><th>방향</th><th>보은 착발</th></tr>
<tr><td>#1891</td><td>서울→보은</td><td>8:22 도착</td></tr>
<tr><td>#1892</td><td>보은→서울</td><td>5:25 출발</td></tr>
<tr><td>#1893</td><td>서울→보은</td><td>13:12 도착</td></tr>
<tr><td>#1894</td><td>보은→서울</td><td>8:50 출발</td></tr>
<tr><td>#1895</td><td>서울→보은</td><td>17:22 도착</td></tr>
<tr><td>#1896</td><td>보은→서울</td><td>15:20 출발</td></tr>
<tr><td>#1897</td><td>서울→보은</td><td>22:12 도착</td></tr>
<tr><td>#1898</td><td>보은→서울</td><td>18:50 출발</td></tr>
</table>
</div><br>

<strong>■ 한강로 ↔ 강릉 무궁화호 신설 (1761~1772)</strong><br>
한강로에서 강릉까지 운행하는 무궁화호 열차가 새로 신설되었습니다.<br><br>
<div class="n-box">
경유: 한강로 → 수원 → 오산 → 죽산 → 일죽 → 가남 → 여주 → 지정 → 원주 → 남횡성 → 방림 → 평창 → 진부 → 대관령 → 강릉<br><br>
<table>
<tr><th>열차</th><th>방향</th><th>한강로 출발</th><th>강릉 도착</th></tr>
<tr><td>#1761</td><td>한강로→강릉</td><td>6:20</td><td>9:11</td></tr>
<tr><td>#1762</td><td>강릉→한강로</td><td>6:20</td><td>9:11</td></tr>
<tr><td>#1763</td><td>한강로→강릉</td><td>8:10</td><td>11:02</td></tr>
<tr><td>#1764</td><td>강릉→한강로</td><td>8:10</td><td>11:02</td></tr>
<tr><td>#1765</td><td>한강로→강릉</td><td>10:10</td><td>13:02</td></tr>
<tr><td>#1766</td><td>강릉→한강로</td><td>10:10</td><td>13:02</td></tr>
<tr><td>#1767</td><td>한강로→강릉</td><td>12:20</td><td>15:12</td></tr>
<tr><td>#1768</td><td>강릉→한강로</td><td>12:10</td><td>15:02</td></tr>
<tr><td>#1769</td><td>한강로→강릉</td><td>14:30</td><td>17:22</td></tr>
<tr><td>#1770</td><td>강릉→한강로</td><td>14:30</td><td>17:22</td></tr>
<tr><td>#1771</td><td>한강로→강릉</td><td>17:30</td><td>20:22</td></tr>
<tr><td>#1772</td><td>강릉→한강로</td><td>17:00</td><td>19:52</td></tr>
</table>
</div><br>
<span class="n-warn">한강로-강릉 무궁화호는 신설 계통으로, 일부 시간대 좌석이 빠르게 마감될 수 있습니다.</span><br><br>
<div class="notice-timetable-gallery notice-timetable-pair">
<a class="notice-timetable-attachment summary" href="assets/notices/20260627-regional-changes.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260627-regional-changes.svg" alt="경부선 보은선 및 한강로 강릉 운행계획 요약표" loading="lazy"><span>한눈에 보는 운행계획</span></a>
<a class="notice-timetable-attachment" href="assets/notices/20260627-regional-changes-full.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260627-regional-changes-full.svg" alt="서울 보은 및 한강로 강릉 전체 시간표" loading="lazy"><span>역별 전체 시간표</span></a>
</div>`
  },
  {
    date:'2026-06-27',
    cat:'timetable',
    title:'충주행 ITX-마음이 개통되었습니다',
    body:`중부내륙선을 경유하는 <strong>한강로 ↔ 충주 ITX-마음</strong>이 새로 개통되었습니다.<br><br>
<div class="n-box">
경유: 한강로 → 남안양 → 수원 → 오산 → 죽산 → 일죽 → 장호원 → 돈산 → 충주<br><br>
<table>
<tr><th>열차</th><th>방향</th><th>출발</th><th>도착</th></tr>
<tr><td>#1882</td><td>충주→한강로</td><td>충주 5:30</td><td>한강로 6:38</td></tr>
<tr><td>#1884</td><td>충주→한강로</td><td>충주 7:00</td><td>한강로 8:08</td></tr>
<tr><td>#1881</td><td>한강로→충주</td><td>한강로 21:20</td><td>충주 22:28</td></tr>
<tr><td>#1883</td><td>한강로→충주</td><td>한강로 22:10</td><td>충주 23:18</td></tr>
</table>
</div><br>
편도 소요시간은 약 <strong>1시간 8분</strong>입니다. 예매 탭에서 좌석을 예약하실 수 있습니다.<br><br>
<div class="notice-timetable-gallery notice-timetable-pair">
<a class="notice-timetable-attachment summary" href="assets/notices/20260627-chungju-itx.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260627-chungju-itx.svg" alt="충주행 ITX 마음 운행계획 요약표" loading="lazy"><span>한눈에 보는 운행계획</span></a>
<a class="notice-timetable-attachment" href="assets/notices/20260627-chungju-itx-full.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260627-chungju-itx-full.svg" alt="한강로 충주 ITX 마음 전체 시간표" loading="lazy"><span>역별 전체 시간표</span></a>
</div>`
  },
  {
    date:'2026-07-02',
    cat:'update',
    title:'역 정보·지연 예측 기능이 개선되었습니다',
    body:`<strong>역 정보</strong>와 <strong>지연 예측</strong> 기능이 업데이트되었습니다.<br><br>
<div class="n-box">
🚉 역 정보 — 각 역의 경유 노선과 플랫폼 정보를 더 정확하게 확인할 수 있습니다.<br>
📊 지연 예측 — 실제 운행 기록을 기반으로 시간대·노선별 지연 확률과 예상 지연 시간을 안내합니다.
</div><br>
<span class="n-highlight">자정을 넘겨 운행하는 열차의 소요시간이 올바르게 계산되도록 함께 개선되었습니다.</span>`
  },
  {
    date:'2026-07-03',
    cat:'timetable',
    title:'개활선 무단 추월(역전) 구간 시간표 조정',
    body:`느린 열차가 정차역이 아닌 <strong>역과 역 사이(개활선)</strong>에서 빠른 열차에 추월당하던 구간을 바로잡았습니다.<br><br>
<div class="n-box">
느린 열차를 직전 정차역에서 잠시 대피(정차)시켜 <strong>빠른 열차가 역에서 안전하게 추월</strong>하도록 조정했습니다. 각 열차의 종착 직전 구간만 소폭(3~4분) 늦춰지며, 그 외 시각은 변동이 없습니다.
</div><br>
<strong>■ 조정된 열차 (대피역에서 대피 · 종착 도착 3~4분 지연)</strong>
<table>
<tr><th>열차</th><th>대피역</th><th>구간</th><th>추월 열차</th><th>조정</th></tr>
<tr><td>무궁화 1530</td><td>운암</td><td>운암~전주</td><td>KTX-산천 564</td><td>+4분</td></tr>
<tr><td>무궁화 1544</td><td>운암</td><td>운암~전주</td><td>KTX-산천 582</td><td>+4분</td></tr>
<tr><td>무궁화 1558</td><td>남안양</td><td>남안양~서울</td><td>ITX-새마을 1156</td><td>+4분</td></tr>
<tr><td>무궁화 1562</td><td>남안양</td><td>남안양~서울</td><td>ITX-새마을 1160</td><td>+4분</td></tr>
<tr><td>무궁화 1923</td><td>강진</td><td>강진~완도</td><td>KTX 903</td><td>+3분</td></tr>
<tr><td>무궁화 1931</td><td>강진</td><td>강진~완도</td><td>KTX 915</td><td>+3분</td></tr>
</table><br>
<strong>■ 7/9 추가 조정 — 개활선 추월·동시 출발 해소</strong>
<table>
<tr><th>열차</th><th>내용</th><th>조정</th></tr>
<tr><td>ITX-새마을 1276</td><td>순천 대피 — KTX 911이 역에서 추월 (순천~보성 개활선 추월 해소)</td><td>순천 발 14:20→14:28 · 목포 착 +9분</td></tr>
<tr><td>무궁화 1539</td><td>전주 발차 순서 조정(KTX-산천 573 먼저) + 북순천 대피(ITX 1163 추월)</td><td>전주 발 18:50→18:55 · 여수 착 20:32</td></tr>
<tr><td>KTX 104</td><td>SRT 372와 영동~세종 개활선 교차 해소 — 372 후행으로 재배열</td><td>대전 이북 시각 조정 · 서울 착 1:04</td></tr>
<tr><td>SRT 312</td><td>KTX 18과 부산 동시 출발 해소</td><td>부산 발 7:40→7:43</td></tr>
<tr><td>ITX-새마을 1891</td><td>ITX-새마을 1153과 서울 동시 출발 해소</td><td>서울 발 7:00→7:10</td></tr>
<tr><td>ITX-새마을 1097</td><td>ITX-새마을 1085와 청량리 동시 출발 해소 · 단양 이후 무궁화 1663 후행</td><td>청량리 발 18:52→18:55 · 남대구 착 21:40</td></tr>
</table><br><br>
<a class="notice-timetable-attachment summary" href="assets/notices/20260703-overtake-corrections.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260703-overtake-corrections.svg" alt="개활선 무단 추월 해소 운행조정 요약표" loading="lazy"><span>🖼️ 추월·충돌 해소 조정표 크게 보기</span></a>`
  },
  {
    date:'2026-07-03',
    cat:'timetable',
    title:'한강로~순천 무궁화호 신설 (1491~1496)',
    body:`<strong>한강로~순천</strong>을 잇는 장거리 무궁화호 <strong>1491~1496</strong>(왕복 3편)이 신설되었습니다.<br><br>
<div class="n-box">
경부선 <strong>한강로~회덕</strong> · 호남선 <strong>회덕~광주</strong> · 경전선 <strong>광주~순천</strong>을 잇습니다.<br>
한강로 ─ 남안양 ─ 천안 ─ 회덕 ─ 서대전 ─ 전주 ─ 정읍 ─ 장성 ─ 광주 ─ 빛가람 ─ 순천
</div><br>
<strong>■ 운행 시각</strong>
<table>
<tr><th>열차</th><th>방면</th><th>출발</th><th>도착</th></tr>
<tr><td>무궁화 1491</td><td>순천행</td><td>한강로 06:02</td><td>순천 11:15</td></tr>
<tr><td>무궁화 1492</td><td>한강로행</td><td>순천 05:56</td><td>한강로 11:08</td></tr>
<tr><td>무궁화 1493</td><td>순천행</td><td>한강로 13:18</td><td>순천 18:31</td></tr>
<tr><td>무궁화 1494</td><td>한강로행</td><td>순천 11:33</td><td>한강로 16:45</td></tr>
<tr><td>무궁화 1495</td><td>순천행</td><td>한강로 17:51</td><td>순천 23:04</td></tr>
<tr><td>무궁화 1496</td><td>한강로행</td><td>순천 18:26</td><td>한강로 23:38</td></tr>
</table><br>
<span class="n-highlight">이른 아침부터 심야까지 하루 3왕복으로 운행합니다. 통과·추월 검증을 거쳐 개활선 무단 추월 없이 동시 출발 간격도 확보했습니다.</span><br><br>
<div class="notice-timetable-gallery notice-timetable-pair">
<a class="notice-timetable-attachment summary" href="assets/notices/20260703-suncheon-mugunghwa.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260703-suncheon-mugunghwa.svg" alt="한강로 순천 무궁화호 운행계획 요약표" loading="lazy"><span>한눈에 보는 운행계획</span></a>
<a class="notice-timetable-attachment" href="assets/notices/20260703-suncheon-mugunghwa-full.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260703-suncheon-mugunghwa-full.svg" alt="한강로 순천 무궁화호 전체 시간표" loading="lazy"><span>역별 전체 시간표</span></a>
</div>`
  },
  {
    date:'2026-07-03',
    cat:'timetable',
    title:'호남고속선 KTX 신설 (401~460)',
    body:`<strong>서울~목포</strong>를 잇는 <strong>호남고속선 KTX</strong> 60편(왕복 30회)이 신설되었습니다.<br><br>
<div class="n-box">
경부고속선 <strong>서울~천안</strong> · 호남고속선 <strong>천안~광주</strong> · 호남선 <strong>광주~목포</strong>를 이용합니다.
</div><br>
<strong>■ 계통 (정차역 차등)</strong>
<table>
<tr><th>계통</th><th>성격</th><th>주요 정차</th><th>편성</th></tr>
<tr><td>/1</td><td>급행</td><td>서울·수영·천안·전주·광주</td><td>22편</td></tr>
<tr><td>/2</td><td>일반</td><td>+공주·함평·무안</td><td>28편</td></tr>
<tr><td>/3</td><td>완행</td><td>+병목안·정안·정읍</td><td>10편</td></tr>
</table><br>
<strong>■ 운행 시각</strong>
<table>
<tr><th>방면</th><th>첫차</th><th>막차(종착 도착)</th><th>배차</th></tr>
<tr><td>목포행(하행)</td><td>서울 05:40</td><td>서울 23:24 → 목포 00:51</td><td>약 30~40분</td></tr>
<tr><td>서울행(상행)</td><td>목포 05:48</td><td>목포 23:25 → 서울 00:52</td><td>약 30~40분</td></tr>
</table><br>
<span class="n-highlight" style="display:block;margin-bottom:8px">심야 막차는 급행(/1)으로 편성해 종착 도착이 0시~1시대에 들어오도록 연장했습니다. 서울~목포 상·하행 소요시간을 게임 노선 파일 기준으로 대칭화했습니다(급행 87분·일반 94분·완행 95분).</span>
<span class="n-warn" style="display:block">각 계통의 통과역(병목안·정안·공주·정읍 및 광주~목포 기존선 나산·도림 등)과 통과 시각을 표기했습니다. 전철 전용역(월전·계림·북목포 등)은 제외했습니다. <strong>통과 시각은 역간 거리 비례로 산정한 임시값</strong>으로, 정확한 값은 추후 반영 예정입니다.</span>
<span class="n-highlight">일반 &gt; 급행 &gt; 완행 순으로 세 계통을 통합 약 30~40분 간격으로 배치했습니다. 통과·추월 검증(경부고속·호남고속·호남선 구간)을 거쳐 개활선 무단 추월 0건, 같은 승강장 3분 미만 근접 0건으로 조정했습니다.</span><br><br>
<div class="notice-timetable-gallery notice-timetable-pair">
<a class="notice-timetable-attachment summary" href="assets/notices/20260703-honam-ktx.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260703-honam-ktx.svg" alt="호남고속선 KTX 신설 운행계획 요약표" loading="lazy"><span>한눈에 보는 운행계획</span></a>
<a class="notice-timetable-attachment" href="assets/notices/20260703-honam-ktx-full.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260703-honam-ktx-full.svg" alt="호남고속선 KTX 전체 시간표" loading="lazy"><span>역별 전체 시간표</span></a>
</div>`
  },
  {
    date:'2026-07-10',
    cat:'update',
    title:'전철 모드가 새로 생겼습니다',
    body:`이제 기차뿐 아니라 <strong>수도권·지방 전철</strong>도 님비레일 시간표에서 확인하실 수 있습니다.<br><br>
<div class="n-box">
마이페이지(우상단 ☰) 상단의 <strong>🚆 기차 / 🚇 전철</strong> 토글로 모드를 전환합니다.<br>
전철 모드에서는 <strong>노선 · 노선도 · 역 정보</strong> 탭만 표시됩니다.
</div><br>
<strong>■ 노선 탭</strong><br>
권역별로 전철 노선을 골라 <span class="n-highlight">첫차·막차 시각, 출퇴근/평시 배차간격, 운행 계통</span>을 확인하고, 전 역을 타임라인으로 훑어볼 수 있습니다.<br><br>
<strong>■ 전철 노선도</strong><br>
노선도 탭에서 전철 노선을 선택하면 실제 좌표 기반 노선도가 표시됩니다. <strong>지선이 있는 노선</strong>(경부선 조치원지선, 동남선 울주지선 등)은 본선과 지선이 구분되어 그려집니다.<br><br>
<strong>■ 역 정보</strong><br>
전철 모드에서는 가까운 역 탐색과 역 상세 정보가 <span class="n-highlight">전철역 기준</span>으로 동작합니다.`
  },
  {
    date:'2026-07-10',
    cat:'update',
    title:'관제 모드 · 열차 추적 뷰가 새로 생겼습니다',
    body:`노선도 탭이 크게 확장되었습니다.<br><br>
<strong>■ 🛰️ 관제 모드</strong><br>
노선 탭 맨 앞의 <span class="n-highlight">🛰️ 관제</span>를 누르면 <strong>전국 모든 노선을 한 화면</strong>에 띄우고, 운행 중인 열차 전체의 실시간 위치를 조망할 수 있습니다. 주요 역(종점·환승역)만 이름을 표시해 넓은 화면에서도 읽기 쉽게 구성했습니다.<br><br>
<strong>■ 열차 추적 전용 뷰</strong><br>
열차를 추적하면 해당 열차가 <strong>실제로 달리는 전 구간</strong>이 노선도에 나타나고, 노선 색이 <span class="n-highlight">열차 등급 색</span>으로 통일됩니다. 정차하지 않는 통과역은 옅게 표시되며, 반대편에서 스쳐 지나가는 <strong>교행 열차</strong>도 작게 함께 표시됩니다.<br><br>
<strong>■ 확대/축소 개편</strong><br>
핀치(두 손가락)와 ＋/－ 버튼으로 부드럽게 확대·축소할 수 있고, 확대 상태에서도 스와이프 이동이 자연스럽습니다. 화면 위 줌 버튼은 <span class="n-highlight">✕ 버튼으로 접어서 숨길 수</span> 있습니다.`
  },
  {
    date:'2026-07-10',
    cat:'update',
    title:'터미널 뷰 · 당일치기 · 루트 퍼즐 · 열차 비교가 새로 생겼습니다',
    body:`마이페이지에 즐길 거리와 조회 도구 4종이 추가되었습니다.<br><br>
<strong>■ 🖥️ 터미널 뷰</strong><br>
역을 검색하면 그 역의 <strong>출발/도착 전광판</strong>이 실제 역사 전광판처럼 표시됩니다. 두 역을 나란히 띄워 비교할 수도 있습니다.<br><br>
<strong>■ 🌄 당일치기 추천</strong><br>
출발역을 고르면 <strong>아침에 떠나 밤에 돌아오는 당일치기 여행지</strong>를 현지 체류 시간과 함께 추천해 드립니다.<br><br>
<strong>■ 🧩 루트 퍼즐</strong><br>
열차가 지나는 역을 <strong>운행 순서대로 맞추는 퍼즐</strong>입니다. 문제는 <span class="n-highlight">무제한</span>으로 출제되며, 🎲 다음 문제 버튼으로 계속 도전할 수 있습니다. 오늘 푼 문제 수도 기록됩니다.<br><br>
<strong>■ ⚖️ 열차 비교</strong><br>
열차 상세 화면의 ⚖️ 버튼으로 같은 노선의 두 열차를 비교하면, 역별 시각을 나란히 놓고 <strong>어느 역에서 대피하고 어디서 추월이 일어나는지</strong>를 짚어 드립니다.<br><br>
<div class="n-box">
새 기능의 역 검색은 기존 검색과 동일하게 <strong>초성 검색</strong>(예: ㅅㅇ → 서울)을 지원합니다.<br>
또한 화면 우상단 ☰ 왼쪽에 <strong>🔄 새로고침 버튼</strong>이 생겨, 어느 탭에서든 현재 화면을 바로 갱신할 수 있습니다.
</div>`
  },
  {
    date:'2026-07-10',
    cat:'timetable',
    title:'시간표 대개정 — 호남고속선·장항선·전라선·충북선·순천 계통',
    body:`실제 운행 기록을 바탕으로 여러 계통의 시간표를 신설·정비했습니다. 모든 시각은 <strong>시발역 출발 기준</strong>입니다.<br><br>

<strong>■ 신설·대개편</strong>
<table>
<tr><th>계통</th><th>열차</th><th>구간</th><th>편수</th><th>내용</th></tr>
<tr><td>호남고속선 KTX</td><td>401~460</td><td>마포 ↔ 목포</td><td>60</td><td>마포 착발로 재편</td></tr>
<tr><td>충북선 막차</td><td>1429·1430</td><td>대전 ↔ 영주</td><td>2</td><td>22시대 막차 신설</td></tr>
</table>
<span class="n-highlight" style="display:block;margin:8px 0">호남고속선 KTX는 급행(99분)·일반(103분)·완행(111분) 세 계통, 마포~목포 하루 60편(왕복 30회)입니다. 하행 첫차 401 마포 05:35 / 막차 459 마포 23:18, 상행 첫차 402 목포 05:48 / 막차 460 목포 23:25.</span>

<strong>■ 인게임 실측 시각 반영 (정비)</strong>
<table>
<tr><th>계통</th><th>열차</th><th>구간</th><th>편수</th><th>비고</th></tr>
<tr><td>장항선(통합)</td><td>1461~1466 · 1471~1490</td><td>한강로 ↔ 서대전/전주</td><td>26</td><td>한 계통으로 통합 표기·정차 시각 정비</td></tr>
<tr><td>전라선 KTX</td><td>551~582</td><td>서울 ↔ 여수</td><td>32</td><td>통과역 이동시각 정렬</td></tr>
<tr><td>충북선</td><td>1401~1430</td><td>대전 ↔ 영주</td><td>30</td><td>인게임 실측 반영·전 역 정차 60초 통일(소요 약 121분)</td></tr>
<tr><td>순천 계통</td><td>1491~1496</td><td>한강로 ↔ 순천</td><td>6</td><td>35정차 대장정, 시각 정비</td></tr>
</table>
<span class="n-highlight" style="display:block;margin:8px 0">충북선(영주↔대전 무궁화 30편)은 인게임 실측 시각표에 맞춰 전 구간을 재정비하고 <strong>역별 정차 시간을 60초로 통일</strong>했습니다. 상·하행 소요 약 121분이며, 전 열차 통과·추월·교행 및 편성 회차(최소 15분)를 재검증했습니다.</span>

<strong>■ 운용상 개별 조정</strong>
<table>
<tr><th>열차</th><th>변경 전</th><th>변경 후</th><th>비고</th></tr>
<tr><td>무궁화 1463</td><td>한강로 14:27</td><td>한강로 14:07</td><td>20분 앞당김</td></tr>
<tr><td>무궁화 1487</td><td>한강로 17:58</td><td>한강로 17:50</td><td>8분 앞당김(운용)</td></tr>
</table>
<span class="n-warn" style="display:block;margin-top:8px">모든 변경 시각은 통과·추월 재검증(개활선 무단추월 0건)과 기존 열차와의 시격 점검을 거쳤습니다. 세부 시각은 각 열차 조회에서 확인하실 수 있습니다.</span><br><br>
<div class="notice-timetable-gallery notice-timetable-pair">
<a class="notice-timetable-attachment summary" href="assets/notices/20260710-major-revision-summary.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260710-major-revision-summary.svg" alt="7월 10일 시간표 대개정 요약표" loading="lazy"><span>한눈에 보는 개정 내용</span></a>
<a class="notice-timetable-attachment" href="assets/notices/20260710-major-revision.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260710-major-revision.svg" alt="7월 10일 시간표 대개정 전체 운행계획 이미지" loading="lazy"><span>역별 전체 시간표</span></a>
</div>`
  },
  {
    date:'2026-07-10',
    cat:'timetable',
    title:'신설·개정 열차 전체 시각표 (참조용 페이지)',
    body:`이번 시간표 대개정으로 <strong>신설·정비된 154편</strong>의 전 정차 시각을 계통별 표로 정리한 안내 이미지를 공개합니다. 충북선 막차 #1429·#1430은 충북선 30편에 포함해 중복 없이 집계했습니다.<br><br>
<div class="n-box">
계통별(호남고속선 KTX·장항선·전라선 KTX·충북선·순천 계통)로 <strong>하행/상행 시각표</strong>가 정리되어 있으며,<br>
· 행 = 역명(운행 순서), 열 = 열차번호<br>
· 통과역 시각은 흐리게 표시<br>
· 역명·열차번호는 스크롤해도 고정
</div><br>
<a class="notice-timetable-attachment" href="assets/notices/20260710-major-revision.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260710-major-revision.svg" alt="7월 10일 시간표 대개정 전체 운행계획 이미지" loading="lazy"><span>🖼️ 전체 시간표 이미지 크게 보기</span></a><br><br>
<span class="n-highlight">모든 시각은 통과·추월 재검증을 거친 값이며, 세부 역별 시각은 각 열차 조회에서도 확인하실 수 있습니다.</span>`
  },
  {
    date:'2026-07-12',
    cat:'timetable',
    title:'남부내륙선 개통 — 약목~거제 9개 계통 운행 개시',
    body:`경부선 <strong>약목</strong>에서 분기해 성주·고령·합천·진주·통영을 거쳐 <strong>거제(고현)</strong>까지 잇는 <strong>남부내륙선</strong> 여객 운행을 시작합니다. KTX·ITX-새마을·무궁화호·남도해양(S-Train)까지 <strong>총 9개 계통·148편</strong>이 투입되어, 수도권·대구·대전·호남에서 거제를 직결합니다. 모든 시각은 <strong>시발역 출발 기준</strong>입니다.<br><br>

<strong>■ 고속·특급 (KTX·ITX-새마을)</strong>
<table>
<tr><th>계통</th><th>등급</th><th>편수</th><th>첫차(하행/상행)</th></tr>
<tr><td>마포 ↔ 장유</td><td>KTX-산천</td><td>14</td><td>마포 04:43 / 장유 05:46</td></tr>
<tr><td>한강로 ↔ 고현</td><td>KTX-산천</td><td>20</td><td>한강로 05:48 / 고현 06:25</td></tr>
<tr><td>대전 ↔ 고현</td><td>ITX-새마을</td><td>20</td><td>대전 04:44 / 고현 05:49</td></tr>
<tr><td>한강로 ↔ 고현</td><td>ITX-새마을</td><td>12</td><td>한강로 05:13 / 고현 06:30</td></tr>
</table>

<strong>■ 일반·관광 (무궁화호·남도해양)</strong>
<table>
<tr><th>계통</th><th>등급</th><th>편수</th><th>첫차(하행/상행)</th></tr>
<tr><td>남대구 ↔ 순천</td><td>무궁화호</td><td>28</td><td>남대구 05:00 / 순천 05:56</td></tr>
<tr><td>남대구 ↔ 고현</td><td>무궁화호</td><td>14</td><td>남대구 05:30 / 고현 07:46</td></tr>
<tr><td>진주 ↔ 고현</td><td>무궁화호</td><td>14</td><td>진주 05:23 / 고현 07:05</td></tr>
<tr><td>순천 ↔ 고현</td><td>무궁화호</td><td>12</td><td>순천 06:53 / 고현 05:30</td></tr>
<tr><td>목포 ↔ 고현</td><td>남도해양</td><td>14</td><td>목포 05:47 / 고현 08:59</td></tr>
</table>
<span class="n-highlight" style="display:block;margin:8px 0">목포 ↔ 고현 <strong>남도해양(S-Train)</strong>은 경전선·남부내륙선을 잇는 관광전용 열차입니다. 남해안의 경관을 따라 목포에서 거제까지 하루 왕복 7회 운행합니다.</span>

<strong>■ 전 계통 시각표 (참조 페이지)</strong><br>
9개 계통 148편의 하행·상행 전 정차/통과 시각을 계통별 표로 정리했습니다.<br><br>
<div class="notice-timetable-gallery notice-timetable-pair">
<a class="notice-timetable-attachment summary" href="assets/notices/20260712-southern-inland-summary.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260712-southern-inland-summary.svg" alt="남부내륙선 신설 계통 요약표" loading="lazy"><span>한눈에 보는 신설 계통</span></a>
<a class="notice-timetable-attachment" href="assets/notices/20260712-southern-inland.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260712-southern-inland.svg" alt="남부내륙선 전체 운행계획 이미지" loading="lazy"><span>역별 전체 시간표</span></a>
</div><br><br>
<span class="n-warn" style="display:block">행=역(운행 순서)·열=열차번호이며, 통과역 시각은 흐리게 표시됩니다. 세부 착·발 시각은 앱의 각 열차 조회에서 확인하실 수 있습니다.</span>`
  },
  {
    date:'2026-07-15',
    cat:'update',
    title:'계정 기능이 추가되었습니다',
    body:`이제 <strong>마이페이지</strong>에서 나만의 계정을 만들어 승차권·즐겨찾기·알람을 계정별로 관리할 수 있습니다.<br><br>
<div class="n-box">
계정마다 아래 개인기록이 <strong>따로</strong> 보관됩니다.<br><br>
🎫 승차권 · 정기권<br>
⭐ 즐겨찾기(그룹 포함)<br>
🔔 열차 알람 · 좌석 감시<br>
🕐 이용 기록 · 예매 경로<br>
🧩 퍼즐 진행 상황
</div><br>
<strong>■ 여러 계정 전환</strong><br>
가족이 한 기기를 함께 쓰거나 용도별로 기록을 나누고 싶을 때, 계정을 여러 개 만들고 <span class="n-highlight">탭 한 번으로 전환</span>할 수 있습니다. 계정마다 이름과 아바타 이모지를 지정할 수 있어요.<br><br>
<strong>■ 다른 기기로 연동</strong><br>
새 휴대폰·태블릿으로 기록을 그대로 옮기려면 <strong>동기화 코드</strong>를 쓰세요. 기존 기기에서 <strong>📤 동기화 코드 내보내기</strong>로 코드를 만든 뒤, 새 기기에서 <strong>📥 코드로 가져오기</strong>에 입력하면 승차권부터 즐겨찾기까지 한 번에 이동합니다.<br><br>
<span class="n-warn" style="display:block">별도의 회원가입·비밀번호는 없습니다. 모든 기록은 기기 안에 저장되며, 연동할 때만 동기화 코드로 오갑니다.</span>`
  },
  {
    date:'2026-07-17',
    cat:'timetable',
    title:'시간표 개정 — 수도권·강원·호남 8개 계통 신설·확충',
    body:`실제 운행 다이어에 맞춰 <strong>8개 계통·114편</strong>을 신설·확충했습니다. 수도권과 부산·목포·전주를 잇는 KTX부터 강원권 ITX-새마을, 소백선 무궁화호까지 포함됩니다. 모든 시각은 <strong>시발역 출발 기준</strong>입니다.<br><br>

<strong>■ 고속열차 (KTX·KTX-이음·KTX-산천)</strong>
<table>
<tr><th>계통</th><th>등급</th><th>편수</th><th>하행 첫차</th></tr>
<tr><td>서인천 ↔ 부산</td><td>KTX</td><td>16</td><td>서인천 06:05</td></tr>
<tr><td>서인천 ↔ 목포</td><td>KTX</td><td>12</td><td>서인천 05:20</td></tr>
<tr><td>마포 ↔ 전주 <span style="font-size:11px;color:var(--text2)">(호남선)</span></td><td>KTX</td><td>16</td><td>마포 05:15</td></tr>
<tr><td>마포 ↔ 전주 <span style="font-size:11px;color:var(--text2)">(장항선)</span></td><td>KTX-이음</td><td>16</td><td>마포 05:30</td></tr>
<tr><td>한강로 ↔ 태안</td><td>KTX-산천</td><td>10</td><td>한강로 06:21</td></tr>
</table>

<strong>■ 특급·일반 (ITX-새마을·무궁화호)</strong>
<table>
<tr><th>계통</th><th>등급</th><th>편수</th><th>하행 첫차</th></tr>
<tr><td>강릉 ↔ 부산</td><td>ITX-새마을</td><td>16</td><td>강릉 06:04</td></tr>
<tr><td>강릉 ↔ 영주</td><td>ITX-새마을</td><td>16</td><td>강릉 05:30</td></tr>
<tr><td>영동 ↔ 광주</td><td>무궁화호</td><td>12</td><td>영동 06:00</td></tr>
</table>
<span class="n-highlight" style="display:block;margin:8px 0">강릉 ↔ 영주 ITX-새마을(영동선·태백선)은 강릉·동해·삼척·도계·<strong>태백황지·황지·춘양</strong>·봉화·영주에 정차합니다. 태백·봉화 산간 구간을 잇는 계통입니다.</span>

<strong>■ 전 계통 시각표 (참조 페이지)</strong><br>
8개 계통 114편의 하행·상행 전 정차/통과 시각을 계통별 표로 정리했습니다.<br><br>
<div class="notice-timetable-gallery notice-timetable-pair">
<a class="notice-timetable-attachment summary" href="assets/notices/20260717-regional-expansion-summary.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260717-regional-expansion-summary.svg" alt="수도권 강원 호남 신설 계통 요약표" loading="lazy"><span>한눈에 보는 신설 계통</span></a>
<a class="notice-timetable-attachment" href="assets/notices/20260717-regional-expansion.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260717-regional-expansion.svg" alt="7월 17일 수도권 강원 호남 개정 전체 시간표 이미지" loading="lazy"><span>역별 전체 시간표</span></a>
</div><br><br>
<span class="n-warn" style="display:block">모든 시각은 통과·추월 재검증을 거친 값입니다. 세부 착·발 시각은 앱의 각 열차 조회에서 확인하실 수 있습니다.</span>`
  },
  {
    date:'2026-07-17',
    cat:'update',
    title:'운용 탭과 권역 전체 노선도가 추가되었습니다',
    body:`열차가 하루 동안 어떻게 움직이는지 깊이 들여다볼 수 있는 <strong>운용 탭</strong>과, 권역별 전철 노선을 한눈에 보는 <strong>권역 전체 노선도</strong>가 새로 생겼습니다.<br><br>

<strong>■ 운용 탭 (상단 🔁 운용)</strong><br>
두 가지 보기를 제공합니다.<br><br>
<div class="n-box">
<strong>📈 운행 다이어그램</strong><br>
가로축은 시각(04~28시), 세로축은 노선의 역(거리순)입니다. 열차 한 편이 대각선 한 줄로 그려져, 선의 <span class="n-highlight">기울기로 속도</span>를, 선이 <span class="n-highlight">교차하는 지점으로 교행·추월</span>을 한눈에 볼 수 있습니다. 노선과 등급을 골라 볼 수 있고, 선을 누르면 그 열차 상세로 이동합니다.<br><br>
<strong>🔁 편성 운용 흐름도</strong><br>
편성(차량) 한 대가 하루에 어떤 열차로 이어 운행하는지를 가로 타임라인으로 보여줍니다. 블록 하나가 열차 한 편이며, 블록 사이 빈 구간은 회차·주박입니다. <span class="n-highlight">소속(기점)역별</span>로 편성을 묶어 보며, 블록을 누르면 열차 상세로 이동합니다.
</div><br>

<strong>■ 권역 전체 노선도 (전철 모드 · 노선도)</strong><br>
노선도 상단에서 <span class="n-highlight">🗺️ 권역 전체</span>를 누르면 해당 권역(수도권·영남·충청·호남)의 모든 전철 노선을 한 화면에 겹쳐 볼 수 있습니다. 화면이 복잡해지지 않도록 <strong>역 이름은 시·종착역에만</strong> 표시되며, 개별 노선은 기존처럼 칩에서 선택할 수 있습니다.<br><br>
<span class="n-warn" style="display:block">운용 탭은 기차 모드 상단, 권역 전체 노선도는 전철 모드 노선도에서 이용하실 수 있습니다.</span>`
  },
  {
    date:'2026-07-17',
    cat:'update',
    title:'노선도 겹쳐보기 추가 · 권역 전체 확대/축소 개선',
    body:`전철 노선도에 두 가지 개선이 적용되었습니다.<br><br>

<strong>■ 노선 겹쳐보기</strong><br>
노선도 상단의 <span class="n-highlight">🔀 겹쳐보기</span>를 누른 뒤 원하는 노선 칩들을 골라, <strong>특정 노선 몇 개만</strong> 한 화면에 겹쳐 볼 수 있습니다. 권역에 상관없이 자유롭게 조합할 수 있고, 고른 노선끼리의 <span class="n-highlight">환승역과 시·종착역</span>이 표시되어 노선 간 관계를 비교하기 좋습니다. <strong>✕ 전체 해제</strong>로 선택을 초기화할 수 있습니다.<br><br>

<strong>■ 권역 전체 노선도 확대/축소 수정</strong><br>
권역 전체 노선도에서 <span class="n-highlight">확대/축소(＋ －)</span>가 적용되지 않던 문제를 바로잡았습니다. 이제 겹쳐보기와 권역 전체 노선도에서도 원하는 만큼 확대해 세부 구간을 살펴볼 수 있습니다.`
  },
  {
    date:'2026-07-18',
    cat:'route',
    title:'제주선이 노선도에 추가되었습니다',
    body:`기차 노선도에 <strong>제주선</strong>이 새로 추가되었습니다.<br><br>

<strong>■ 운행 구간</strong><br>
<div class="n-box">장흥 — 강진 — 완도 — 노화 — 추자 — <strong>제주</strong></div>
<span class="n-highlight">작천 — 강진</span> 지선도 함께 표기됩니다.<br><br>

해당 구간을 운행하는 <strong>부산–제주 KTX</strong>와 <strong>목포–완도 무궁화호</strong>의 소속 노선에 제주선이 반영되어, 열차 조회·노선도 추적에서 제주선 구간을 확인하실 수 있습니다.<br><br>
<span style="color:var(--text2)">기차 모드 · 노선도 탭 상단에서 제주선을 선택해 보세요.</span>`
  },
  {
    date:'2026-07-18',
    cat:'update',
    title:'운행 다이어그램·심야 열차 상태 표시 개선',
    body:`세 가지 사용성 개선이 적용되었습니다.<br><br>

<strong>■ 운행 다이어그램 역명 고정</strong><br>
운용 탭의 <strong>운행 다이어그램</strong>을 좌우로 넘길 때 세로축 <span class="n-highlight">역 이름은 고정</span>되고 그래프만 움직이도록 바꿨습니다. 먼 시간대를 봐도 어느 역인지 바로 참조할 수 있습니다.<br><br>

<strong>■ 자정 넘겨 운행하는 열차 상태</strong><br>
익일 새벽까지 운행하는 열차가 종착 직후부터 다음 날 출발 전까지 계속 <strong>운행 종료</strong>로 표시되던 문제를 바로잡았습니다.<br>
<div class="n-box">운행 종료 후 <strong>03:59까지 '운행 종료'</strong> · <strong>04:00부터 '운행 준비중'</strong>으로 전환됩니다. (운행일 경계 04시 기준)</div><br>

<strong>■ 운행 준비중 열차 출발 안내</strong><br>
운행 준비중인 열차에도 운행 중 열차처럼 <span class="n-highlight">"약 N분 후 출발 예정"</span> 문구가 함께 표시됩니다.`
  },
  {
    date:'2026-07-18',
    cat:'update',
    title:'탑승 여정·역 전광판·다이어그램 등 4가지 기능 추가',
    body:`실제 열차를 타는 듯한 경험을 위해 기존 기능을 확장한 <strong>네 가지</strong>가 추가되었습니다.<br><br>

<strong>■ 🚆 탑승 여정 (실시간 승차 화면)</strong><br>
열차 상세 오른쪽 위 <span class="n-highlight">🚆</span> 버튼을 누르면, 그 열차의 <strong>현재 위치·진행률·다음 정차역까지 남은 시간</strong>과 전 정차역 타임라인(승강장·통과역 표시, 지나온 역은 흐리게, 현재역은 강조)이 한 화면에 뜹니다. 약 5초마다 자동 갱신됩니다.<br><br>

<strong>■ 🚉 역 실시간 전광판 (도착 추가)</strong><br>
역 정보의 <strong>출발 안내 전광판</strong>에 <span class="n-highlight">도착(ARRIVALS)</span> 탭이 생겼습니다. 출발/도착을 전환하며 승강장·행선지(또는 출발지)·안내 상태를 실제 역 전광판처럼 볼 수 있습니다.<br><br>

<strong>■ 📈 운행 다이어그램 상호작용</strong><br>
다이어그램에서 <strong>열차 선을 누르면 그 열차만 강조</strong>되고 나머지는 흐려집니다. 동시에 그 열차의 <span style="color:#ef4444;font-weight:700">교행</span>·<span style="color:#f0883e;font-weight:700">추월</span> 지점이 표시되고, 어느 역에서 몇 시에 어떤 열차와 만나는지 목록으로 정리됩니다.<br><br>

<strong>■ 🔍 출도착 "지금 출발" 안내</strong><br>
출도착 검색 결과에 현재 시각 기준 <span class="n-highlight">"N분 후 출발"</span> 배지가 표시됩니다. <strong>⏱ 지금</strong> 버튼과 함께 지금 탈 수 있는 열차를 바로 확인하세요.<br><br>

<span class="n-warn" style="display:block">더불어 열차 탭의 노선 선택 목록이 노선도의 전체 노선과 일치하도록 개선되어, 그동안 목록에서 빠져 있던 호남고속선·장항선·태안선·소백선·경북선·태백선·정선선·영동선·충북선·남부내륙선도 선택할 수 있습니다.</span>`
  },
  {
    date:'2026-07-18',
    cat:'update',
    title:'지연 예보를 열차 화면에서 바로 확인',
    body:`지금까지 <strong>지연 예측</strong> 탭에서만 볼 수 있던 노선·등급별 지연 정보를, 이제 열차를 보는 화면에서 바로 확인할 수 있습니다.<br><br>

<strong>■ 열차 상세 · 탑승 여정</strong><br>
각 열차에 <span class="n-highlight">지연 예보</span> 칩이 표시됩니다. 그 열차가 지나는 노선과 등급을 바탕으로 <strong>지연 위험(낮음/보통/높음)·확률·예상 지연(+분)</strong>을 안내합니다.<br><br>

<strong>■ 역 전광판</strong><br>
출발·도착 전광판의 각 열차 옆에 <span style="color:#3fb950;font-weight:700">초록</span>·<span style="color:#f97316;font-weight:700">주황</span>·<span style="color:#f85149;font-weight:700">빨강</span> 점으로 지연 위험을 표시합니다.<br><br>

<div class="n-box">지연 예보는 Mysterious Enterprise 운행 경향을 바탕으로 한 <strong>예측값</strong>이며, 실제 지연과 다를 수 있습니다. 지방 단선·고속열차는 지연이 적은 편입니다.</div>`
  },
  {
    date:'2026-07-18',
    cat:'update',
    title:'지연 시뮬레이션 (실험적)',
    body:`지연 예보를 <strong>실제 운행에 반영</strong>하는 시뮬레이션 기능이 추가되었습니다.<br><br>

<strong>■ 켜는 법</strong><br>
<span class="n-highlight">지연 예측 탭</span> 상단의 <strong>🔴 지연 시뮬레이션</strong> 스위치를 켜면 적용됩니다. (기본 꺼짐)<br><br>

<strong>■ 무엇이 달라지나</strong><br>
켜면 각 열차에 <strong>오늘의 실제 지연</strong>이 부여되어 다음 화면에 반영됩니다.<br>
<div class="n-box">
🗺️ <strong>노선도</strong> — 열차가 지연된 실제 위치에 표시<br>
🚆 <strong>탑승 여정</strong> — "약 N분 지연 운행 중" · 도착 지연 예상<br>
🚉 <strong>전광판</strong> — 정시 대신 "N분 지연" 표시<br>
🎫 <strong>예매·승차권</strong> — 구입 화면에 "현재 약 N분 지연 운행 중"<br>
📋 <strong>지연 예측 탭</strong> — 지금 지연 운행 중인 열차 목록(누르면 여정)
</div><br>

<strong>■ 지연은 이렇게 정해집니다</strong><br>
지연 확률·크기는 <strong>인게임 지연 예측(노선·등급별)</strong>을 그대로 기반으로 합니다. 여기에 <span class="n-highlight">열차가 몰리는 혼잡 구간</span>과 <span class="n-highlight">전철과 병행하는 구간</span>을 <strong>참고</strong>해 "어느 노선에서 주로 지연되는지" 확률을 가감합니다. (별개 선로인 경부선 남안양~천안은 전철 병행에서 제외) 그래서 수도권·간선 혼잡 노선일수록 지연이 잦고, 한산한 지방 단선은 거의 정시로 운행합니다.<br><br>
<span class="n-highlight">승차 혼잡</span>은 <strong>실제 승객 통계상 이용객이 많은 역</strong>에서만 발생하고, 이용객이 적은 시골역·종착역에서는 거의 나타나지 않습니다. 또 <strong>승차 혼잡·전철 병행 구간 지연은 대개 2분 이내</strong>로 금방 해소되며, 크게 늘어나는 지연은 악천후·단선 교행·회차 연쇄 등에서만 생깁니다.<br><br>
지연은 운행 중 문제 구간에서 서서히 누적됐다가 여유 구간에서 <strong>조금씩만 회복</strong>됩니다(한 번에 크게 줄지 않음). 그래서 지연 예상 열차가 예상보다 일찍·정시에 도착하기도 하고, 반대로 예상에 없던 소폭 지연이 생기기도 합니다. <strong>단거리 열차는 장거리 열차보다 지연 확률·지연량이 적습니다.</strong> 같은 열차는 그날 하루 같은 패턴을 유지합니다(매일 조금씩 달라짐).<br><br>

<strong>■ 더 현실적으로 (관제 시뮬레이션)</strong><br>
<div class="n-box">
🕘 <strong>시간대</strong> — 출퇴근(07~09·18~20시)엔 승객 집중으로 지연↑<br>
🌦️ <strong>요일·날씨</strong> — 날마다 날씨가 달라져 <span class="n-highlight">비·폭설</span> 날은 지연이 늘고, 드문 <span class="n-warn">태풍·기상특보</span> 날에만 30분 이상 대규모 지연이 나타납니다<br>
🔁 <strong>회차 연쇄</strong> — 앞 편성이 크게 늦고 회차 시간이 짧으면, 다음 열차가 그 지연을 이어받습니다<br>
📋 <strong>원인·지연 기록</strong> — 탑승 여정에서 지연 <strong>원인</strong>과 역·시각별 <strong>지연 기록</strong>을 확인할 수 있습니다<br>
🚉 <strong>단선 교행</strong> — 인게임 유일 단선 구간(영동선 영주~소천)에서만 교행 대기 지연이 발생합니다
</div><br>

<strong>■ 30분 이상 지연 시 전액 환불</strong><br>
승차권을 <strong>30분 이상 지연</strong>한 열차는 <span class="n-highlight">전액 환불 대상</span>으로 승차권 조회에 표시됩니다. 다만 예매 시점에 <strong>이미 10분 이상 지연 중이었거나, 장시간 지연 예보(상시 지연 '높음')가 있던 열차</strong>는 제외됩니다.<br><br>
<span class="n-warn" style="display:block"><strong>시간표 조회 화면은 언제나 정시 그대로</strong>입니다. 시뮬레이션은 라이브 화면에만 적용되며, 실제 운행과 무관한 예측 기반 연출입니다.</span>`
  },
  {
    date:'2026-07-18',
    cat:'timetable',
    title:'청량리~태백황지 무궁화호 시간표 개정',
    body:`태백황지역 <strong>회차 시간 부족</strong>(1분)을 해소하기 위해 상행 무궁화호 5편의 출발 시각을 조정합니다.<br><br>
<table><tr><th>열차</th><th>태백황지 출발</th><th>청량리 도착</th></tr>
<tr><td>#1692</td><td>7:54 → <strong>7:57</strong></td><td>10:15</td></tr>
<tr><td>#1694</td><td>10:49 → <strong>10:52</strong></td><td>13:10</td></tr>
<tr><td>#1696</td><td>13:49 → <strong>13:52</strong></td><td>16:10</td></tr>
<tr><td>#1698</td><td>16:54 → <strong>16:57</strong></td><td>19:16</td></tr>
<tr><td>#1700</td><td>20:09 출발</td><td>22:29</td></tr></table><br>
전 정차역 시각이 3분씩 늦춰지며, 태백황지 회차 여유가 <span class="n-highlight">4분</span>으로 확보됩니다.<br><br>
<div class="n-box">개정에 따른 통과·추월 검증 결과, 후속 KTX-이음·ITX와의 간섭을 피하기 위해 #1698(도농 대피 1분 연장)·#1700(중랑 대피 2분 연장) 및 KTX-이음 #704(원주 도착 +1분)·ITX-새마을 #1086(도농 이후 +1분)이 소폭 조정되었습니다.</div><br>
<a class="notice-timetable-attachment summary" href="assets/notices/20260718-taebaek-adjustments.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260718-taebaek-adjustments.svg" alt="청량리 태백황지 운행시간 조정 요약표" loading="lazy"><span>🖼️ 태백황지 운행조정 요약표 크게 보기</span></a>`
  },
  {
    date:'2026-07-18',
    cat:'update',
    title:'국악와인열차 운행 개시 · 열차 운용표 대량 등재',
    body:`<strong>■ 국악와인열차</strong><br>
대전~남대구 간 무궁화호 14편(#1381~#1400 중 2개 편성 운용분)이 관광열차 <span class="n-highlight">국악와인열차</span>로 전환되었습니다.<br><br>
남도해양(S-Train)과 같은 관광열차 계열로, <strong>등급·좌석·운임은 무궁화호와 동일</strong>하게 취급됩니다. 시간표·예매 화면에서 전용 등급 색상으로 표시됩니다.<br><br>
<strong>■ 열차 운용표 등재 (31개 편성)</strong><br>
실제 편성 운용표가 앱에 등재되어, 열차 정보의 <span class="n-highlight">🔁 편성 운용</span>에서 확정 운용을 볼 수 있습니다.<br>
<div class="n-box">
🚉 <strong>행신 소속</strong> (서울역 착발) — 15개 편성 · 전주/대전(서대전) 출도착분은 각각 전주·대전 주박<br>
🚉 <strong>보은 주박</strong> — 2개 편성<br>
🚉 <strong>영주 소속</strong> — 3개 편성 (태백황지 왕복·부산 직통 포함)<br>
🚉 <strong>대전 소속</strong> — 3개 편성 (1·2편성 국악와인열차)<br>
🚉 <strong>전주 소속</strong> — 8개 편성 · 목포/여수 출도착분은 각각 목포·여수 주박
</div>`
  },
  {
    date:'2026-07-18',
    cat:'update',
    title:'지연 시뮬레이션 대개편 — 관제 운영 시뮬레이터',
    body:`지연 시뮬레이션이 단순 확률 모델에서 <strong>상태 기반 관제 운영 시뮬레이터</strong>로 개편되었습니다. 인게임 운행 기록 기반 예측은 그대로 유지하면서, 실제 철도 관제와 같은 운영 요소가 추가됐습니다.<br><br>
<strong>■ 등급별 회복 운전</strong><br>
열차는 역간 여유 시분을 사용해 지연을 회복합니다. 등급별 회복률이 달라, 같은 지연이라도 회복 속도가 다릅니다.<br>
<div class="n-box">🚄 KTX·SRT 50~70% (선로 우선권) · 🚈 ITX 30~50% · 🚂 새마을 20~40% · 🚃 무궁화·관광열차 10~30%</div><br>
지연이 클수록 회복 운전이 <strong>더 적극적</strong>이 됩니다. <span class="n-highlight">2분 이상 정차하는 역에서는 정차를 1분으로 단축</span>(정차 단축 회복)하기도 하며, 지연 기록에 '정차 단축·회복 운전'으로 표시됩니다. 다만 현실성을 위해 <strong>한 역당 회복은 1분 안팎까지만</strong> 가능합니다.<br><br>
우선순위가 낮은 새마을·무궁화는 실제 선행 우선열차가 지연되어 운행 간격이나 승강장 사용 시각이 겹친 경우에만 <span class="n-highlight">선행 열차 연쇄 지연</span>의 영향을 받습니다. 대피·추월·KTX 통과 대기가 독립적인 확률 이벤트로 발생하지는 않습니다.<br><br>
<strong>■ 기상 7종</strong><br>
영업일(04:00~03:59)마다 날씨가 정해집니다: ☀️맑음 · 🌫️안개 · 💨강풍 · 🌡️폭염 · 🌧️비 · ❄️폭설 · 🌀태풍. 악천후일수록 서행이 잦고 회복이 더뎌 지연이 누적됩니다.<br><br>
<strong>■ 오늘의 운행 전망 (사전 예측)</strong><br>
지연 예측 탭 상단에서 <span class="n-highlight">오늘 지연이 예상되는 열차 목록과 예상 범위</span>를 미리 안내합니다. 예측은 확정이 아니며 기상 호전에 따라 정상 운행될 수 있습니다.<br><br>
<strong>■ 지연 기록 라이프사이클</strong><br>
탑승 여정의 '지연 기록 보기'에서 <strong>최초 원인 → 전파 원인 → 회복 여부 → 종착 지연 → 영향 열차(다음 회차)</strong>와 구간별 기록을 모두 확인할 수 있습니다. 드물게 <span class="n-warn">차량 고장</span> 같은 특수 상황도 발생합니다.<br><br>
<strong>■ 지연 시각 3단계 색</strong><br>
여정 타임라인의 지연 시각이 <span style="color:#eac54f;font-weight:700">~2분 노랑</span> · <span style="color:#f97316;font-weight:700">3~10분 주황</span> · <span style="color:#ff6b6b;font-weight:700">10분 초과 빨강</span>으로 구분됩니다.<br><br>
<div class="n-box">대부분의 열차는 정시~2분, 3~10분은 비교적 흔하게, 10~20분은 가끔, <strong>30분 이상은 태풍·차량 고장 등 특수 상황에서만</strong> 발생합니다. 승객 혼잡만으로 10분 이상 지연되지 않습니다.</div>`
  },
  {
    date:'2026-07-18',
    cat:'timetable',
    title:'무궁화호 #1360 신설 · 운용표 보완',
    body:`<strong>■ #1360 신설</strong><br>
대전 → 서울 무궁화호 <span class="n-highlight">#1360</span>이 신설되었습니다. 기존 #1358(12:51발)과 #1362(15:50발) 사이 공백 시간대를 메웁니다.<br><br>
<table><tr><th>구간</th><th>시각</th></tr>
<tr><td>대전 출발</td><td><strong>16:40</strong></td></tr>
<tr><td>서울 도착</td><td><strong>18:37</strong></td></tr></table><br>
경부선 완행 계통(회덕·신탄진·청주 시내·천안·수원 경유)으로 전 역 정차 패턴은 #1362와 동일합니다.<br><br>
<strong>■ 운용표 보완</strong><br>
<div class="n-box">
🔁 <strong>대전 4</strong> 편성 신설 — #1389 > #1392 > #1395 > #1398 (대전~남대구 왕복 2회)<br>
🔁 <strong>보은 2</strong> 편성 신설 — #1895 > #1898 (서울~보은 당일 왕복)<br>
🔁 행신 3에 #1360, 행신 5에 #1377, 행신 9에 #1568, 전주 1에 #1595 편입<br>
🔁 중복 기재 정정 — 행신 8 첫 열차 #1556, 전주 6 셋째 열차 #1532
</div>
모든 편성의 착발역 연결·회차 여유가 재검증되었습니다.<br><br>
<a class="notice-timetable-attachment summary" href="assets/notices/20260718-mugunghwa-1360.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260718-mugunghwa-1360.svg" alt="무궁화호 1360 신설 운행계획 요약표" loading="lazy"><span>🖼️ 무궁화호 #1360 운행계획 크게 보기</span></a>`
  },
  {
    date:'2026-07-20',
    cat:'update',
    title:'홈·설정·지연 안내가 새로워졌습니다',
    body:`자주 찾는 정보를 더 빨리 확인하고, 내 이용 방식에 맞게 앱을 사용할 수 있도록 <strong>홈 화면·설정·지연 안내</strong>를 함께 개선했습니다.<br><br>

<strong>■ 🏠 새로워진 홈 화면</strong><br>
앱을 열면 현재 필요한 정보를 한곳에서 확인할 수 있습니다.<br>
<div class="n-box">
🎫 <strong>다음 승차권</strong> — 다음 탑승까지 남은 시간과 이용 열차 안내<br>
🔍 <strong>빠른 출도착 검색</strong> — 출발역·도착역을 바로 입력하고 추천 구간으로 빠르게 조회<br>
🚆 <strong>현재 운행</strong> — 운행 중·지연 운행·운행 예정·운행 종료 열차 현황<br>
⚠️ <strong>이상 운행 알림</strong> — 현재 지연 중인 주요 열차와 지연 정보 바로가기<br>
💡 <strong>오늘의 발견</strong> — 오늘의 역·열차와 운행 패턴 추천
</div><br>
역 검색은 초성 입력을 지원하며, 추천 구간에는 <span class="n-highlight">내가 저장한 즐겨찾기</span>가 우선 표시됩니다.<br><br>

<strong>■ ⚙️ 내 이용 방식에 맞춘 설정</strong><br>
마이페이지의 <strong>설정</strong>에서 자주 사용하는 선택값을 미리 저장할 수 있습니다.<br>
<div class="n-box">
🖥️ 환경 모드 — PC·모바일·워치 화면 선택<br>
🔴 지연 시뮬레이션 — 오늘의 지연 정보 표시 여부<br>
💺 좌석 선택 선호 — 창가·통로 등 원하는 좌석 조건<br>
🕐 시간표 검색 필터 — 노선·방향·등급 등 기본 검색값<br>
🔍 출도착 검색 필터 — 시간대·정렬 등 자주 쓰는 조회 조건
</div><br>
좌석 선택과 검색 화면을 열면 저장한 값이 먼저 적용되며, 필요할 때 해당 화면에서 다시 바꿀 수 있습니다. 검색 필터 설정은 접고 펼칠 수 있어 화면도 간결하게 유지됩니다.<br><br>

<strong>■ 🚆 지연 정보를 필요한 화면에서 바로 확인</strong><br>
시간표에서 지연 중인 열차에는 <span class="n-highlight">지연 운행 중인 열차입니다</span> 카드가 나타납니다. 카드를 누르면 탑승 여정이 열려 현재 지연과 역별 예상 시각을 확인할 수 있습니다.<br><br>
승차권에는 운행 전 <strong>지연 예상</strong>, 탑승·하차 후에는 출발역과 도착역의 <strong>실제 지연</strong>이 각각 표시됩니다. 역 전광판에서는 원래 시각과 지연을 반영한 예상 시각이 번갈아 표시됩니다.<br><br>

<strong>■ 정차시간을 줄여 지연 회복</strong><br>
지연 중인 열차가 예정상 <strong>2분 이상 정차하는 역</strong>에 도착하면, 승하차에 필요한 최소 시간을 남기고 정차시간을 약 1분 줄여 운행할 수 있습니다. 현재 지연이 크지 않더라도 가능한 역에서는 적극적으로 지연을 만회합니다.<br><br>

<strong>■ 도착·출발 지연을 나누어 표시</strong><br>
정차시간 단축이 적용된 역은 탑승 여정에서 아래처럼 확인할 수 있습니다.<br>
<div class="n-box">
예정 시각　07:04–07:06<br>
도착 시점　07:10 <strong>(+6분)</strong><br>
출발 시점　07:11 <span class="n-highlight">(+6 → +5분)</span>
</div><br>
역에는 6분 늦게 도착했지만 정차시간을 1분 줄여, 다음 구간은 5분 지연으로 출발한다는 뜻입니다.<br><br>

<strong>■ 승객이 확인할 수 있는 화면</strong><br>
시간표에서 <span class="n-highlight">지연 정보 보기</span>를 누르거나 승차권의 열차 정보를 열면, 탑승 여정 타임라인과 <strong>지연 기록 보기</strong>에서 회복 과정을 확인할 수 있습니다. 회복된 지연은 이후 역의 예상 도착 시각에도 순서대로 반영됩니다.<br><br>

<strong>■ 실제 기상 예보를 반영한 운행 전망</strong><br>
오늘의 운행 전망은 이제 실제 시간대별 기상 예보를 확인합니다. 비·폭우·폭설·강풍·폭염·안개가 예상되면 <span class="n-highlight">가장 영향이 큰 지역과 시간</span>을 안내하고, 해당 시각에 그 지역을 지나는 열차의 지연 가능성을 더 높게 반영합니다. 예보를 불러오지 못한 경우에는 기존 시뮬레이션 날씨가 자동으로 사용됩니다.<br><br>

<span class="n-warn" style="display:block">지연 예상은 확정 시각이 아닙니다. 정차시간 단축은 승하차 상황과 운행 여건에 따라 적용되지 않을 수 있으며, 운행 전·운행 중에도 지연 정보와 도착 예상 시각이 달라질 수 있으니 탑승 전 최신 정보를 확인해 주세요.</span>`
  },
  {
    date:'2026-07-23',
    cat:'timetable',
    title:'열차 시간표 조정 안내 (충돌·무단추월 해소)',
    body:`열차 간 <strong>승강장 동시 점유</strong>와 <strong>무단추월</strong>을 해소하기 위해 일부 열차의 시간표가 조정되었습니다.<br>
<div class="n-box">시각은 시발역 출발 기준이며, 별도 표기가 없으면 전 구간이 동일하게 이동합니다.</div>

<strong>■ 서울 ↔ 부산/진주 새마을·청춘 미세조정</strong><br>
같은 승강장·같은 시각에 겹치던 열차들을 분리했습니다.
<table>
<tr><th>열차</th><th>구간</th><th>조정</th></tr>
<tr><td>ITX-청춘 2013</td><td>서울→부산</td><td>−4분 (12:20→12:16)</td></tr>
<tr><td>ITX-새마을 1010</td><td>부산→한강로</td><td>−3분 (12:00→11:57)</td></tr>
<tr><td>ITX-청춘 2008</td><td>부산→서울</td><td>+4분 (9:05→9:09)</td></tr>
<tr><td>ITX-청춘 2023</td><td>서울→부산</td><td>+2분 (16:55→16:57)</td></tr>
<tr><td>ITX-청춘 2018</td><td>부산→서울</td><td>+2분 (13:45→13:47)</td></tr>
<tr><td>ITX-청춘 2024</td><td>부산→서울</td><td>−1분 (16:40→16:39)</td></tr>
</table>

<strong>■ 무단추월·승강장 겹침 해소</strong>
<table>
<tr><th>열차</th><th>구간</th><th>조정</th><th>사유</th></tr>
<tr><td>KTX 917</td><td>부산→제주</td><td>+6분 (18:15→18:21)</td><td>군북 개활 추월 해소</td></tr>
<tr><td>ITX-청춘 2031</td><td>서울→부산</td><td>+5분 (21:15→21:20)</td><td>승강장 겹침·동래 추월 해소</td></tr>
</table>

<strong>■ 통과 → 정차 전환</strong><br>
아래 역에 새로 정차합니다(기존 통과 시각에 정차, 출발은 1분 뒤).
<div class="n-box">
🚉 <strong>수영</strong> — KTX 402·406·410·414·418·422·426·430·434·438·442·446·450·454 (마포행 14편)<br>
🚉 <strong>추풍령</strong> — 무궁화 1301·1303·1305 (부산행 3편)<br>
🚉 <strong>여산·회덕</strong> — 무궁화 1552~1574 (전주→서울 12편)
</div><br>

<strong>■ 누락 정차역 추가</strong><br>
제주 → 부산 상행 KTX(902·904·906·908·910·912·914·916·918·920, 10편)에 <strong>추자·노화</strong> 정차가 추가되었습니다.<br><br>

<strong>■ 기타</strong><br>
무궁화 1481(한강로→전주)이 <strong>시발역부터 −1분</strong> 조정되었습니다. (한강로 출발 13:11→13:10, 천안 통과 시각이 앞차와 겹치지 않도록 전 구간 이동)<br><br>

<span class="n-warn" style="display:block">조정 후 전 열차를 대상으로 동일 승강장 겹침과 무단추월을 재검증했습니다. 남은 추월은 모두 정차역에서 이뤄지는 정상 추월이거나 별개 선로(고속선)입니다.</span><br><br>
<a class="notice-timetable-attachment summary" href="assets/notices/20260723-conflict-corrections.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260723-conflict-corrections.svg" alt="충돌 무단추월 해소 운행조정 요약표" loading="lazy"><span>🖼️ 충돌·무단추월 해소 조정표 크게 보기</span></a>`
  },
  {
    date:'2026-07-27',
    cat:'timetable',
    title:'경부선 급행 시간표가 수도권 중심으로 개정됩니다',
    body:`경부선 급행을 더 많은 승객이 이용하는 구간에 집중하기 위해 <strong>운행 계통과 시간표</strong>를 개정했습니다.<br><br>

<strong>■ 청량리–수원은 모든 급행이 운행합니다</strong><br>
개정 후 모든 경부선 급행이 <span class="n-highlight">청량리–서울–구로–수원</span> 구간을 지나갑니다. 경기 북부·서울·경기 남부를 오가는 장거리 이용이 편리하도록, 공통 구간에는 하루 종일 약 24분 간격으로 급행을 배치했습니다.<br><br>

<strong>■ 합덕행을 줄이고 평택·신창행을 늘렸습니다</strong><br>
이용 수요가 비교적 적었던 합덕 구간의 급행을 방향별 45회에서 <strong>6회</strong>로 줄이고, 줄어든 운행 횟수는 평택·신창 방면에 집중 배치했습니다.<br>
<div class="n-box">
🚇 양주 ↔ 수원　각 6회<br>
🚇 의정부 ↔ 수원　각 5회<br>
🚇 의정부 ↔ 평택　각 17회<br>
🚇 청량리 ↔ 신창　각 11회<br>
🚇 청량리 ↔ 합덕　각 6회
</div><br>
전체 급행 운행량은 기존과 같은 <strong>방향별 45회</strong>입니다.<br><br>

<strong>■ 급행 정차역은 그대로입니다</strong><br>
운행 구간 안의 기존 급행 정차역은 바뀌지 않습니다. 양주는 해당 계통의 출발역 또는 도착역으로 이용하며, 기존 남평택 착발 계통은 <strong>평택 착발</strong>로 단축했습니다.<br><br>

<strong>■ 주요 첫차 안내</strong><br>
<div class="n-box">
양주→수원　05:54<br>
의정부→평택　05:10<br>
청량리→신창　05:47<br>
청량리→합덕　06:59<br>
평택→의정부　05:41<br>
신창→청량리　05:58<br>
합덕→청량리　05:24
</div><br>
막차 시간대에는 일반열차와 행선 흐름을 맞추기 위해 <strong>신창 23:33 출발 급행을 구로 종착</strong>으로 운행합니다.<br><br>

<strong>■ 경부선 급행은 자정 이후 새 운행을 시작하지 않습니다</strong><br>
경부선 급행 가운데 <strong>00:00~03:59에 시발역을 출발하는 운행</strong>이 없도록 조정했습니다. 다른 전철 노선의 시간표는 변경하지 않았으며, 자정 전에 출발한 경부선 급행은 날짜가 바뀌어도 기존 시간표대로 끝까지 운행합니다.<br><br>

각 열차의 정확한 출발·도착 시각은 <strong>전철 → 노선 → 전체 시간표</strong> 또는 역별 시간표에서 확인할 수 있습니다.<br><br>

<span class="n-warn" style="display:block">막차 일부는 자정을 넘어 운행합니다. 날짜가 바뀐 뒤 이용할 때에는 출발역과 운행 방향을 함께 확인해 주세요.</span>`
  },
  {
    date:'2026-07-29',
    cat:'timetable',
    title:'무궁화호 4개 운행 계통이 신설됩니다',
    body:`지역 간 이동 선택지를 넓히기 위해 <strong>무궁화호 4개 운행 계통</strong>을 새로 편성했습니다.<br><br>

<strong>■ 새로 운행하는 열차</strong><br>
<div class="n-box">
🚆 서울 ↔ 남대구(조치원·세종 경유)　하루 9회 왕복<br>
🚆 영동 ↔ 밀양 ↔ 부산　하루 10회 왕복<br>
🚆 목포 ↔ 남대구　하루 2회 왕복<br>
🚆 목포 ↔ 부산　하루 2회 왕복
</div><br>

서울–남대구 열차는 천안에서 조치원·세종 방면으로 운행하며, 목포–남대구·부산 열차는 기존 영동–광주 무궁화호와 함께 소백선 지역을 연결합니다.<br><br>

<strong>■ 목포–남대구·부산 열차를 통합 배차합니다</strong><br>
목포–남대구와 목포–부산 열차를 하나의 운행 계통처럼 이용할 수 있도록, 두 행선지가 약 5시간 간격으로 번갈아 출발하도록 재편했습니다.<br><br>
<div class="n-box">
<strong>목포 출발</strong><br>
05:05 부산행 #1501<br>
10:10 남대구행 #1451<br>
15:21 부산행 #1503<br>
20:20 남대구행 #1453<br><br>
<strong>목포 방면 출발</strong><br>
05:34 남대구 출발 #1452<br>
10:13 부산 출발 #1502<br>
15:30 남대구 출발 #1454<br>
20:10 부산 출발 #1504
</div><br>

<strong>■ 기존 열차와의 운행 간격을 다시 검증했습니다</strong><br>
새 열차가 기존 열차와 같은 시각에 겹쳐 운행하지 않도록 시간표를 재조정했습니다. 같은 선로에서 나란히 운행하는 열차는 <strong>기본 3분 이상의 간격</strong>을 확보하고, 열차의 운행 순서가 바뀌는 경우에는 대피 가능한 역에서만 이뤄지도록 다시 검사했습니다.<br><br>
광주–무주 구간에서는 오후 열차가 한꺼번에 몰리지 않도록 <strong>#1438 광주 출발 시각을 14:28</strong>로 앞당겼습니다. #1436·#1438·#1503이 약 1시간 30분 간격으로 이어져 이용할 수 있습니다.<br><br>
#1861은 기존 시간표인 남대구 05:30 출발을 유지합니다. 같은 남대구–하빈 구간을 이용하는 #1452의 출발 시각을 <strong>05:34</strong>로 조정해, 실제 선로 진행 방향을 기준으로 최소 3분 이상의 운행 간격을 확보했습니다.<br><br>
<div class="n-box">
남안양~평택 구간은 ITX와 무궁화호가 서로 다른 선로를 이용하는 운행 조건을 반영했습니다.
</div><br>

<strong>■ 밀양선·세종세천선 노선도를 추가했습니다</strong><br>
신규 열차가 이용하는 <strong>밀양선</strong>과 <strong>세종세천선</strong>을 기차 노선도에서 확인할 수 있습니다. 열차별 실제 승강장 정보도 인게임 운행 자료를 기준으로 반영했습니다.<br><br>

<strong>■ 동명이역 표기를 구분했습니다</strong><br>
소백선의 장수역은 <strong>장수(전북)</strong>, 정선선의 북평역은 <strong>북평(정선)</strong>으로 표시해 경북선 장수역·동해선 북평역과 쉽게 구분할 수 있습니다.<br><br>

각 열차의 정확한 시각과 정차역은 <strong>열차 → 전체 시간표</strong> 또는 역별 시간표에서 확인해 주세요.<br><br>

<strong>■ 전 계통 시각표 (참조 페이지)</strong><br>
신설 4개 계통 46편의 하행·상행 전 정차/통과 시각을 계통별 표로 정리했습니다.<br><br>
<div class="notice-timetable-gallery notice-timetable-pair">
<a class="notice-timetable-attachment summary" href="assets/notices/20260729-mugunghwa-summary.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260729-mugunghwa-summary.svg" alt="7월 29일 무궁화호 신설 계통 요약표" loading="lazy"><span>한눈에 보는 신설 계통</span></a>
<a class="notice-timetable-attachment" href="assets/notices/20260729-mugunghwa.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260729-mugunghwa.svg" alt="7월 29일 무궁화호 신설 계통 전체 시간표 이미지" loading="lazy"><span>역별 전체 시간표</span></a>
</div><br><br>

<span class="n-warn" style="display:block">첫 운행은 오전 5시 이후 시작하며, 막차 일부는 자정을 넘어 다음 날 오전 1시 30분 이전까지 운행합니다.</span>`
  },
  {
    date:'2026-07-31',
    cat:'timetable',
    title:'지역·광역열차 시간표 전면 개정 및 신규 운행 안내',
    body:`지역 간 이동 선택지를 확대하고 열차 간 운행 간격을 안정적으로 확보하기 위해 <strong>SRT·ITX·무궁화호 시간표를 전면 개정</strong>했습니다.<br><br>

<div class="n-box">
이번 개정에는 신규 열차 운행, 기존 시간표 재작성, 통과·정차역 및 승강장 정보 보정이 함께 포함됩니다. 아래 시각은 각 방향의 <strong>첫 출발과 마지막 출발</strong>을 기준으로 안내합니다.
</div><br>

<strong>■ SRT 신규 운행 및 증편</strong>
<table>
<tr><th>운행 구간</th><th>열차번호</th><th>운행 횟수</th><th>첫 출발</th><th>마지막 출발</th></tr>
<tr><td>잠실 ↔ 목포</td><td>#801~822</td><td>11회 왕복</td><td>잠실 05:12<br>목포 06:45</td><td>잠실 21:12<br>목포 22:45</td></tr>
<tr><td>잠실 ↔ 간성</td><td>#681~690</td><td>5회 왕복</td><td>잠실 05:56<br>간성 07:23</td><td>잠실 19:30<br>간성 20:57</td></tr>
<tr><td>잠실 ↔ 봉화</td><td>#691~700</td><td>5회 왕복</td><td>잠실 07:33<br>봉화 09:17</td><td>잠실 21:09<br>봉화 22:42</td></tr>
</table><br>

잠실–목포 SRT는 기존 편성에서 증편되어 약 <span class="n-highlight">1시간 20분~2시간 간격</span>으로 운행합니다. 잠실–간성·봉화 SRT는 서로 번갈아 운행해 강원·경북 방면의 이용 시간대를 넓혔습니다.<br><br>

<div class="n-box">
🚄 간성행 주요 경유: 잠실 · 수진 · 경기광주 · 이천 · 여주 · 지정 · 원주 · 강릉 · 양양 · 속초 · 간성<br>
🚄 봉화행 주요 경유: 잠실 · 수진 · 경기광주 · 이천 · 여주 · 지정 · 원주 · 정선 · 황지 · 봉화<br>
🚄 목포행 주요 경유: 잠실 · 수진 · 동탄 · 천안 · 세종 · 대전 · 광주송정 · 나주 · 목포
</div><br>

여주–원주 사이 <strong>지정역 통과 시각</strong>을 전 열차에 반영했으며, 봉화행 SRT는 태백황지가 아닌 <strong>황지역</strong>에 정차합니다. 각 열차의 통과역도 실제 운행 순서에 맞춰 다시 정리했습니다.<br><br>

<strong>■ ITX-마음 신규 운행</strong>
<table>
<tr><th>운행 구간</th><th>열차번호</th><th>운행 횟수</th><th>운행 시간대</th></tr>
<tr><td>문의 ↔ 상주</td><td>#1241~1252</td><td>6회 왕복</td><td>양방향 06:00~21:00<br>3시간 간격</td></tr>
<tr><td>의정부 ↔ 대전</td><td>#1261~1270</td><td>5회 왕복</td><td>의정부 05:26~19:55<br>대전 05:54~22:08</td></tr>
</table><br>

문의–상주 열차는 보은선을 따라 회인·수한·보은·장안·속리산·화남·화령·낙서·서상주를 경유합니다. 의정부–대전 열차는 교외선·경의선·경부선을 경유하며, 인게임 운행 자료에 맞춰 정차역·통과역과 승강장 정보를 새로 작성했습니다.<br><br>

<strong>■ 강릉·영주·부산 방면 ITX-새마을 개정</strong>
<table>
<tr><th>운행 구간</th><th>열차번호</th><th>운행 횟수</th><th>첫 출발</th><th>마지막 출발</th></tr>
<tr><td>강릉 ↔ 부산</td><td>#1201~1216</td><td>8회 왕복</td><td>강릉 06:23<br>부산 06:42</td><td>강릉 20:01<br>부산 19:32</td></tr>
<tr><td>강릉 ↔ 영주</td><td>#1221~1236</td><td>8회 왕복</td><td>강릉 05:43<br>영주 05:29</td><td>강릉 20:33<br>영주 22:22</td></tr>
</table><br>

강릉–부산 열차는 무궁화호 운행 자료의 구간 소요시간을 바탕으로 <strong>ITX-새마을 등급을 유지한 새 시간표</strong>로 교체했습니다. <strong>불국사는 통과하고 입실에는 정차</strong>하며, 영동선·동해선의 실제 통과 가능 조건을 반영했습니다.<br><br>

강릉–영주 열차는 기존 정차역·소요시간·승강장은 유지하면서 열차끼리 역 사이에서 앞서는 일이 없도록 <strong>전 편 운행 시각을 재배치</strong>했습니다. 편도 소요시간은 기존과 같은 약 <strong>1시간 27분</strong>입니다.<br><br>

<strong>■ 교외선 순환 무궁화호 운행 개시</strong><br>
서울에서 출발해 의정부·장흥 방면 교외선을 순환한 뒤 다시 서울로 돌아오는 무궁화호 <strong>#4401~4428</strong>이 운행합니다.<br><br>
<div class="n-box">
🚆 하루 28회 운행 · 2개 편성 순환<br>
첫차　서울 05:00 / 05:18 출발<br>
막차　서울 22:20 / 22:38 출발<br>
마지막 서울 도착　23:22 / 23:40
</div><br>
서울 출발부터 서울 도착까지를 한 편의 열차로 조회할 수 있습니다. 종착 서울역 도착 시각을 별도로 반영해 <strong>교외선 각 역에서 서울까지 승차권을 예매</strong>할 수 있도록 수정했습니다.<br><br>

<strong>■ 무궁화호 시간표 개정</strong>
<table>
<tr><th>운행 구간</th><th>열차번호</th><th>운행 안내</th></tr>
<tr><td>영동 ↔ 부산</td><td>#1331~1350</td><td>10회 왕복 · 밀양 경유</td></tr>
<tr><td>목포 ↔ 남대구/부산</td><td>#1451~1454 · #1501~1504</td><td>통합 4회 왕복</td></tr>
</table><br>

목포–남대구·부산 열차는 인게임 자료의 구간 소요시간·정차시간·승강장을 기준으로 다시 작성했습니다. 두 행선지가 번갈아 출발하도록 배치해 목포에서는 <strong>05:05 부산행 → 10:10 남대구행 → 15:21 부산행 → 20:20 남대구행</strong> 순으로 이용할 수 있습니다.<br><br>

영동–부산 무궁화호도 전 열차의 정차역과 승강장 정보를 다시 반영했습니다. <strong>추풍령역은 통과하지 않고 정차</strong>하며, 영동·김천·구미·남대구·밀양·부산 방면을 하루 동안 고르게 연결합니다.<br><br>

<strong>■ 개별 열차 시각 조정</strong>
<table>
<tr><th>열차</th><th>변경 내용</th><th>이용 안내</th></tr>
<tr><td>무궁화호 #1934</td><td>전 구간 +3분</td><td>완도 출발 및 이후 전 역 시각 변경</td></tr>
<tr><td>SRT #691</td><td>전 구간 +1분</td><td>남횡성·방림 구간 정상 추월 시각 확보</td></tr>
<tr><td>ITX-청춘 #2075</td><td>전 구간 −4분</td><td>영덕 11:46 출발 · 부산 13:08 도착</td></tr>
</table><br>

#2075는 불국사·입실처럼 추월할 수 없는 역에서 다른 열차에 앞지르지 않도록 시각을 조정했습니다. 불국사 12:23, 입실 12:27 도착·12:28 출발 후 #1069보다 계속 앞서 운행합니다.<br><br>

<strong>■ 정차·통과 및 승강장 정보 보정</strong><br>
사진 자료에서 정차시간이 0초이거나 통과 시각으로 표시된 역은 앱에서도 <strong>통과역</strong>으로 구분했습니다. 방림·정안·나산 등 시간표상 웨이포인트로 표시됐던 역도 실제 역 순서에 맞춰 통과 시각을 반영했으며, 영업 정차역의 승강장 번호를 인게임 정보에 맞춰 보완했습니다.<br><br>

<strong>■ 전 계통 시각표 (참조 페이지)</strong><br>
개정·신설된 10개 계통 152편의 하행·상행 전 정차/통과 시각을 계통별 표로 정리했습니다. 목포–남대구/부산 계통은 <strong>한 표에 방향별 4편</strong>을 출발 순서대로 함께 표시합니다.<br><br>
<div class="notice-timetable-gallery notice-timetable-pair">
<a class="notice-timetable-attachment summary" href="assets/notices/20260731-regional-revision-summary.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260731-regional-revision-summary.svg" alt="7월 31일 지역 광역열차 신설 개정 요약표" loading="lazy"><span>한눈에 보는 개정 내용</span></a>
<a class="notice-timetable-attachment" href="assets/notices/20260731-regional-revision.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260731-regional-revision.svg" alt="7월 31일 지역 광역열차 개정 전체 시간표 이미지" loading="lazy"><span>역별 전체 시간표</span></a>
</div><br><br>

<span class="n-warn" style="display:block">열차번호와 출발 시각이 크게 달라진 계통이 있습니다. 기존에 저장한 즐겨찾기·알람·승차권이 있다면 탑승 전에 열차 상세 시간표를 다시 확인해 주세요. 자정을 넘겨 도착하는 열차는 출발일 기준으로 조회됩니다.</span>`
  },
  {
    date:'2026-07-31',
    cat:'update',
    title:'🧳 마이페이지에 \'내 여행\' 기능이 추가되었습니다',
    body:`1박 2일, 3박 4일처럼 <strong>여러 날의 열차 일정을 하나의 여행으로 묶어</strong> 관리하고, 한 번에 예매할 수 있는 <strong>내 여행</strong> 기능이 추가되었습니다.<br>
<div class="n-box">마이페이지(☰) → <strong>🧳 내 여행</strong>에서 이용하실 수 있습니다.</div>

<strong>■ 여행 만들기 · 일정 담기</strong>
<ul>
<li>여행 이름 · 시작일 · <strong>여행 일수</strong>를 정하면 <strong>1일차·2일차…</strong> 날짜별로 나뉩니다.</li>
<li>각 일차의 <strong>＋ 일정</strong>에서 구간을 조회하고, <strong>열차 카드를 눌러</strong> 그 날에 담습니다(담기만 하고 예매는 나중에).</li>
<li>이미 담은 일정과 시간이 겹치는 열차는 <span class="n-highlight">시간 겹침</span>으로 표시되고, 지난 열차는 조회되지 않습니다.</li>
</ul>

<strong>■ 한 번에 일괄 예매</strong><br>
여행에 담은 모든 일정을 <strong>🎫 일괄 예매</strong> 한 번으로 예매합니다. 매진·시간 겹침 등은 자동 확인 후 결과를 안내합니다.<br><br>

<strong>■ 일정 카드 밀어서 편집</strong>
<ul>
<li><strong>미예매</strong> 일정 — 구간 변경(같은 열차에서 승·하차역만 변경) · 예매 변경(같은 구간의 다른 열차·좌석 등급으로 교체) · 삭제</li>
<li><strong>예매완료</strong> 일정 — 시간표(탑승 여정 보기) · 예매 취소(승차권은 취소 기록으로 보관되고 일정은 미예매로 복귀)</li>
</ul>

<strong>■ 여행 경로 · 링크 공유</strong><br>
일차별 이동 경로를 한눈에 보고, <strong>🔗 링크 공유</strong>로 일정을 전달하면 상대방의 내 여행에 그대로 추가됩니다.<br><br>

<div class="n-box">
⚙️ 설정 → <strong>내 여행 예매</strong>에서 아래 옵션을 켤 수 있습니다.<br><br>
🎟️ 매진 시 다른 좌석 자동 예매 — 선택 등급이 매진이면 예매 가능한 다른 등급으로 자동 예매<br>
🔎 예매 변경 시 인접역 포함 — 같은 구간뿐 아니라 인접역 발착 열차도 함께 조회
</div>`
  },
  {
    date:'2026-07-31',
    cat:'update',
    title:'🎫 입석＋좌석 결합 승차권이 추가되었습니다',
    body:`장거리 승객이 <strong>한 열차에서 매진 구간은 입석으로, 여석 있는 구간은 좌석으로 이어 타는</strong> <strong>입석＋좌석 결합 승차권</strong>이 추가되었습니다. 전 구간 좌석표가 없어도 열차를 이용할 수 있습니다.<br><br>

<strong>■ 이런 경우에 제안됩니다</strong><br>
<div class="n-box">
예) 서울→부산 열차에서 <strong>서울–영동은 매진</strong>, <strong>영동–부산은 좌석 여유</strong>가 있을 때<br>
→ 서울–영동 <span class="n-highlight">입석</span> + 영동–부산 <span class="n-highlight">좌석</span>으로 한 장에 예매
</div><br>

<strong>■ 이용 방법</strong>
<ul>
<li>예매 화면에서 좌석 등급이 <strong>전 구간 매진</strong>이어도, 결합권이 성립하면 해당 등급이 <span class="n-highlight">일반실 · 입석＋좌석 가능</span>으로 표시되어 선택할 수 있습니다.</li>
<li>여정을 훑어 <strong>여석이 있으면 좌석, 매진이면 입석</strong>으로 구간을 자동으로 나눕니다. 좌석은 구간별로 자동 배정됩니다.</li>
<li>운임은 좌석 구간·입석 구간을 <strong>합산</strong>해 계산되며, 예매 확인창에 구간별 내역이 표시됩니다.</li>
<li>승차권 카드에도 <strong>🪑 좌석 구간 / 🚉 입석 구간</strong>이 나뉘어 표시됩니다.</li>
</ul>

<span class="n-warn" style="display:block">입석 구간은 기존 입석과 동일하게 <strong>입석 예매가 열린(좌석이 거의 매진된) 구간</strong>에서만 성립합니다. 좌석도 입석도 불가능한 구간이 있으면 결합권은 제안되지 않습니다.</span>

<strong>■ 미리보기</strong><br>
예매 제안 화면과 완성된 결합 승차권 카드를 미리 볼 수 있습니다.<br><br>
<a href="https://claude.ai/code/artifact/f43f9173-9b1a-4b67-9c01-9a3e3e70ab34" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:10px 18px;border-radius:10px;background:var(--accent);color:#fff;font-weight:700;text-decoration:none">🔗 입석＋좌석 결합 승차권 미리보기 열기</a>`
  },
  {
    date:'2026-07-31',
    cat:'timetable',
    title:'경북순환 ITX-마음 신설 · 충주–남대구 ITX-마음 첫·막차 신설',
    body:`대구·경북 내륙을 한 바퀴 도는 <strong>경북순환 ITX-마음</strong>이 새로 운행을 시작하고, 충주–남대구 구간에는 <strong>이른 첫차·늦은 막차</strong>가 신설됩니다.<br><br>

<strong>■ 경북순환 ITX-마음 (#4451~#4458, 1일 8회)</strong><br>
<div class="n-box">
남대구 – 경산 – 하양 – 이화 – 의성 – 안동 – 장수 – 예천 – 용궁 – 남문경 – 상주 – 청리 – 김천 – 구미 – 남대구<br>
한 바퀴 <strong>약 2시간 47분</strong> · <strong>중앙선·경북선·중부내륙선·경부선</strong> 경유
</div><br>
<ul>
<li><strong>하행(홀수 · 남대구→의성 방면)</strong> 남대구 06:29 · 09:57 · 13:25 · 17:57 출발</li>
<li><strong>상행(짝수 · 남대구→상주 방면)</strong> 남대구 06:07 · 11:01 · 15:48 · 20:39 출발</li>
</ul>
그동안 여객열차가 서지 않던 <strong>장수·용궁·남문경·예천</strong> 등 경북선 연선 역에서 대구권으로 바로 갈 수 있게 됩니다.<br><br>

<strong>■ 충주–남대구 ITX-마음 (#1885~#1888, 1일 왕복 2회)</strong><br>
<table>
<tr><th>열차</th><th>출발</th><th>도착</th></tr>
<tr><td>#1885</td><td>충주 04:39</td><td>남대구 06:02</td></tr>
<tr><td>#1887</td><td>충주 04:52</td><td>남대구 06:15</td></tr>
<tr><td>#1886</td><td>남대구 23:20</td><td>충주 00:42</td></tr>
<tr><td>#1888</td><td>남대구 23:45</td><td>충주 01:07</td></tr>
</table>
중부내륙선의 <strong>느린 첫차·이른 막차</strong>를 보강하는 열차로, 북문경·문경·상주·김천·구미·호림에 정차합니다.<br><br>

<span class="n-highlight" style="display:block">두 계통은 <strong>같은 2개 편성</strong>이 번갈아 맡습니다. 아침에 충주에서 남대구로 내려온 뒤 하루 종일 경북순환을 돌고, 밤에 다시 충주로 올라갑니다. 열차 정보의 <strong>🔁 편성 운용</strong>에서 하루 흐름을 확인하실 수 있습니다.</span>

<strong>■ 전 계통 시각표 (참조 페이지)</strong><br>
경북순환·충주–남대구 12편의 전 정차/통과 시각을 방향별 표로 정리했습니다.<br><br>
<div class="notice-timetable-gallery notice-timetable-pair">
<a class="notice-timetable-attachment summary" href="assets/notices/20260731-gyeongbuk-loop-summary.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260731-gyeongbuk-loop-summary.svg" alt="경북순환 충주 남대구 신설 요약표" loading="lazy"><span>한눈에 보는 신설 내용</span></a>
<a class="notice-timetable-attachment" href="assets/notices/20260731-gyeongbuk-loop.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260731-gyeongbuk-loop.svg" alt="경북순환 충주 남대구 전체 시간표 이미지" loading="lazy"><span>역별 전체 시간표</span></a>
</div>`
  },
  {
    date:'2026-08-01',
    cat:'timetable',
    title:'교외선 순환 무궁화호 상·하행 정의 변경 및 시간표 개정',
    body:`교외선 순환 무궁화호(#4401~#4428)의 <strong>상·하행 정의가 바뀌고</strong> 시간표가 인게임 운행 기록대로 개정됩니다.<br><br>

<strong>■ 상·하행 정의 변경</strong><br>
<div class="n-box">
<strong>하행(홀수 #4401~#4427)</strong> — 서울 → 청량리 → <strong>의정부</strong> → 송추 → 고양 → 행신 → 서울 (반시계)<br>
<strong>상행(짝수 #4402~#4428)</strong> — 서울 → <strong>행신</strong> → 고양 → 송추 → 의정부 → 청량리 → 서울 (시계)
</div><br>
<span class="n-warn" style="display:block">기존과 <strong>홀수·짝수에 걸린 방향이 서로 바뀝니다.</strong> 예매하신 승차권의 열차번호와 실제 방향을 다시 확인해 주세요.</span>

<strong>■ 시간표 개정 (80분 간격 유지)</strong><br>
<table>
<tr><th>방향</th><th>서울 첫차</th><th>서울 막차</th><th>소요</th></tr>
<tr><td>하행(의정부 방면)</td><td>05:13</td><td>22:33</td><td>65분</td></tr>
<tr><td>상행(행신 방면)</td><td>05:10</td><td>22:30</td><td>61분</td></tr>
</table>
방향별 14회씩, <strong>정확히 80분 간격</strong>으로 운행합니다.<br><br>

<strong>■ 송추역 교행 정차</strong><br>
행신–청량리 구간이 <strong>단선</strong>이라, 하행 열차는 <span class="n-highlight">송추역에서 5분간 정차</span>하며 맞은편 상행 열차와 교행합니다. 하행은 2번, 상행은 1번 승강장을 사용합니다.<br><br>

<strong>■ 전 계통 시각표 (참조 페이지)</strong><br>
개정된 상·하행 28편의 전 정차 시각을 방향별 표로 정리했습니다.<br><br>
<a class="notice-timetable-attachment summary" href="assets/notices/20260801-gyooe-loop-summary.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260801-gyooe-loop-summary.svg" alt="교외선 순환 무궁화호 운행조정 요약표" loading="lazy"><span>🖼️ 상·하행 및 운행시각 조정표 크게 보기</span></a>`
  },
  {
    date:'2026-08-02',
    cat:'timetable',
    title:'태백선 ITX-새마을·KTX-이음 신설 및 남도해양 열차번호 변경',
    body:`강원 남부와 충북·호남을 잇는 <strong>태백선 장거리 열차 2개 계통</strong>이 새로 운행합니다. 이에 따라 기존 남도해양열차의 열차번호도 함께 변경됩니다.<br><br>

<strong>■ 강릉 ↔ 대전 ITX-새마을 신설</strong><br>
<table>
<tr><th>열차번호</th><th>운행 횟수</th><th>첫 출발</th><th>마지막 출발</th></tr>
<tr><td>#1901~#1918</td><td>하루 9회 왕복</td><td>강릉 05:19<br>대전 06:24</td><td>강릉 20:37<br>대전 21:37</td></tr>
</table><br>
<div class="n-box">
주요 경유역: 강릉 · 동강릉 · 정동진 · 옥계 · 묵호 · 동해 · 삼척 · 미로 · 고사리 · 황지 · 태백황지 · 고한 · 사북 · 영월 · 어상천 · 제천 · 충주 · 괴산 · 증평 · 서청주 · 대전<br>
편도 소요시간 <strong>약 2시간 53분</strong>
</div><br>
강릉에서 대전으로 가는 열차가 <strong>하행(홀수)</strong>, 대전에서 강릉으로 가는 열차가 <strong>상행(짝수)</strong>입니다. 동해선·태백선·충북선을 연결하며, 막차는 각각 대전 23:30과 강릉 00:30에 도착합니다.<br><br>

<strong>■ 강릉 ↔ 광주 KTX-이음 신설</strong><br>
<table>
<tr><th>열차번호</th><th>운행 횟수</th><th>첫 출발</th><th>마지막 출발</th></tr>
<tr><td>#621~#632</td><td>하루 6회 왕복</td><td>강릉 05:03<br>광주 05:30</td><td>강릉 20:40<br>광주 21:05</td></tr>
</table><br>
<div class="n-box">
주요 경유역: 강릉 · 묵호 · 동해 · 도계 · 태백황지 · 고한 · 사북 · 신동 · 영월 · 제천 · 충주 · 증평 · 서청주 · 서대전 · 전주 · 장성 · 광주<br>
편도 소요시간 <strong>약 2시간 51분~2시간 54분</strong>
</div><br>
강원 영동·태백권에서 충북과 호남으로 환승 없이 이동할 수 있습니다. 태백선의 통과 제한과 각 역의 승강장 조건을 반영해 운행 시각을 배치했으며, <strong>신동역에도 정차</strong>합니다. 마지막 열차는 광주 23:31, 강릉 23:59에 도착합니다.<br><br>

<strong>■ 남도해양열차 열차번호 변경</strong><br>
<table>
<tr><th>운행 구간</th><th>기존 번호</th><th>변경 번호</th><th>운행 횟수</th></tr>
<tr><td>목포 ↔ 여수</td><td>#1901~#1914</td><td><strong>#2501~#2514</strong></td><td>하루 7회 왕복</td></tr>
<tr><td>목포 ↔ 고현</td><td>#1981~#1994</td><td><strong>#2521~#2534</strong></td><td>하루 7회 왕복</td></tr>
</table><br>
남도해양열차는 <strong>운행 시각과 정차역은 그대로 유지</strong>되며 열차번호만 바뀝니다.<br><br>

<span class="n-warn" style="display:block">남도해양열차의 기존 번호로 저장한 즐겨찾기·알람·승차권은 새 번호를 다시 확인해 주세요. 자정을 넘겨 도착하는 #1918 열차는 출발일 기준으로 조회됩니다.</span>

<strong>■ 전 계통 시각표 (참조 페이지)</strong><br>
태백선 2개 계통과 번호가 바뀐 남도해양열차의 전 정차/통과 시각을 계통별 표로 정리했습니다.<br><br>
<div class="notice-timetable-gallery notice-timetable-pair">
<a class="notice-timetable-attachment summary" href="assets/notices/20260802-taebaek-summary.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260802-taebaek-summary.svg" alt="태백선 신설 및 남도해양 번호 변경 요약표" loading="lazy"><span>한눈에 보는 신설·변경 내용</span></a>
<a class="notice-timetable-attachment" href="assets/notices/20260802-taebaek.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260802-taebaek.svg" alt="태백선 남도해양 전체 시간표 이미지" loading="lazy"><span>역별 전체 시간표</span></a>
</div>`
  },
  {
    date:'2026-08-02',
    cat:'timetable',
    title:'열차 개정 전체 시간표를 이미지로 제공합니다',
    body:`외부 참조 페이지의 이용 기간이 끝나도 시간표를 계속 확인하실 수 있도록, 그동안 공지한 <strong>열차 개정 전체 시간표를 님비레일 자체 안내 이미지</strong>로 다시 만들었습니다.<br><br>

<div class="n-box">
각 이미지는 현재 앱의 <strong>ALL_TRAINS 시간표 데이터</strong>에서 직접 생성했습니다.<br>
역별 도착·출발·통과 시각과 상·하행 열차번호를 함께 확인할 수 있으며, 이미지를 누르면 원본 크기로 확대됩니다.
</div><br>

<div class="notice-timetable-gallery">
<a class="notice-timetable-attachment compact" href="assets/notices/20260710-major-revision.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260710-major-revision.svg" alt="7월 10일 시간표 대개정 전체 시간표" loading="lazy"><span>7월 10일 시간표 대개정</span></a>
<a class="notice-timetable-attachment compact" href="assets/notices/20260712-southern-inland.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260712-southern-inland.svg" alt="남부내륙선 전체 시간표" loading="lazy"><span>7월 12일 남부내륙선</span></a>
<a class="notice-timetable-attachment compact" href="assets/notices/20260717-regional-expansion.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260717-regional-expansion.svg" alt="수도권 강원 호남 개정 전체 시간표" loading="lazy"><span>7월 17일 수도권·강원·호남</span></a>
<a class="notice-timetable-attachment compact" href="assets/notices/20260729-mugunghwa.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260729-mugunghwa.svg" alt="무궁화호 신설 전체 시간표" loading="lazy"><span>7월 29일 무궁화호 신설</span></a>
<a class="notice-timetable-attachment compact" href="assets/notices/20260731-regional-revision.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260731-regional-revision.svg" alt="지역 광역열차 개정 전체 시간표" loading="lazy"><span>7월 31일 지역·광역열차 개정</span></a>
<a class="notice-timetable-attachment compact" href="assets/notices/20260731-gyeongbuk-loop.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260731-gyeongbuk-loop.svg" alt="경북순환 충주 남대구 전체 시간표" loading="lazy"><span>7월 31일 경북순환·충주</span></a>
<a class="notice-timetable-attachment compact" href="assets/notices/20260801-gyooe-loop.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260801-gyooe-loop.svg" alt="교외선 순환 전체 시간표" loading="lazy"><span>8월 1일 교외선 순환</span></a>
<a class="notice-timetable-attachment compact" href="assets/notices/20260802-taebaek.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260802-taebaek.svg" alt="태백선 남도해양 전체 시간표" loading="lazy"><span>8월 2일 태백선·남도해양</span></a>
</div><br>

<span class="n-highlight" style="display:block">앞으로 새로 만들어지는 시간표 개정 공지도 외부 서비스가 아닌 앱 내부 이미지로 제공하겠습니다.</span>`
  },
  {
    date:'2026-08-03',
    cat:'timetable',
    title:'잠실–목포 SRT가 14회 왕복으로 증편됩니다',
    body:`잠실과 호남권을 오가는 선택지를 넓히기 위해 잠실–목포 SRT를 <strong>하루 11회 왕복에서 14회 왕복으로 증편</strong>합니다.<br><br>

<div class="n-box">
기존 약 1시간 20분~2시간이던 운행 간격이 <strong>약 1시간 19분~1시간 25분</strong>으로 고르게 줄어듭니다. 새 열차는 기존과 같은 정차역·승강장 및 편도 약 1시간 28분의 운행시간을 따릅니다.
</div><br>

<strong>■ 증편 운행계획</strong>
<table>
<tr><th>구분</th><th>열차번호</th><th>운행 횟수</th><th>첫 출발</th><th>마지막 출발</th></tr>
<tr><td>잠실 → 목포</td><td>홀수 #801~827</td><td>하루 14회</td><td>05:13</td><td>22:58</td></tr>
<tr><td>목포 → 잠실</td><td>짝수 #802~828</td><td>하루 14회</td><td>05:45</td><td>23:31</td></tr>
</table><br>

<strong>■ 늦은 시간에도 이용할 수 있습니다</strong><br>
잠실 막차는 다음 날 <strong>00:26 목포 도착</strong>, 목포 막차는 다음 날 <strong>00:59 잠실 도착</strong> 예정입니다. 자정을 넘기는 열차는 출발한 날짜를 기준으로 조회해 주세요.<br><br>

<strong>■ 안전한 운행 간격을 확인했습니다</strong><br>
경부고속선·호남고속선·호남선에서 함께 운행하는 기존 열차와 비교해 <strong>동일 승강장 3분 이상 간격</strong>을 확보했고, 역과 역 사이에서 열차 순서가 뒤바뀌는 무단 추월이 없도록 시각을 조정했습니다.<br><br>

<a class="notice-timetable-attachment summary" href="assets/notices/20260803-jamsil-mokpo-srt-expansion.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260803-jamsil-mokpo-srt-expansion.svg" alt="잠실 목포 SRT 증편 운행 요약표" loading="lazy"><span>한눈에 보는 증편 운행계획</span></a><br><br>

<span class="n-warn" style="display:block">막차는 자정을 넘어 도착합니다. 승차권의 운행일과 탑승 날짜를 함께 확인해 주세요.</span>`
  },
  {
    date:'2026-09-03',
    cat:'update',
    title:'님비레일 화면이 철도 정보 중심으로 새로워졌습니다',
    body:`님비레일의 화면 구성을 전면 개편했습니다. 기존 시간표와 열차 운행 기능은 그대로 유지하면서, 역·열차·노선 정보를 더 빠르게 찾고 비교할 수 있도록 정보 구조를 새롭게 정리했습니다.<br><br>

<strong>■ 데스크톱 탐색 구조 개편</strong><br>
상단에 나뉘어 있던 주요 메뉴를 왼쪽 사이드바로 모으고, 어느 화면에서든 역·열차번호·노선을 찾을 수 있는 통합 검색을 배치했습니다. 시간표와 운행 정보는 넓은 화면을 활용하는 표·목록 중심으로 표시됩니다.<br><br>

<strong>■ 모바일 전용 화면 구성</strong><br>
모바일에서는 하단 내비게이션과 아래에서 올라오는 상세 창을 사용합니다. 데스크톱 화면을 단순히 줄이지 않고, 작은 화면에서도 검색·지도·열차 시간표를 쉽게 확인할 수 있도록 재배치했습니다.<br><br>

<strong>■ 열차와 역 정보 개선</strong><br>
열차 상세는 현재 위치와 정차·통과역을 읽기 쉬운 세로 타임라인으로 제공합니다. 역 목록, 출발 안내, 승강장 정보도 고밀도 목록으로 정리했으며 지도에서는 선택한 역과 열차의 상세 정보를 바로 확인할 수 있습니다.<br><br>

<strong>■ 지도와 노선도 개편</strong><br>
노선과 역의 관계가 먼저 보이도록 지도 조작부와 열차 표식을 간결하게 다듬었습니다. 노선별 역 목록과 실시간 열차 위치, 역·열차 우선 표시도 새로운 화면 구조에 맞춰 제공합니다.<br><br>

<strong>■ 라이트·다크·시스템 테마</strong><br>
라이트 모드를 새로 지원하며, 기존 다크 모드의 색상 정체성은 유지했습니다. 설정한 테마는 저장되어 다음 접속에도 적용됩니다.<br><br>

<div class="n-box">열차 조회, 시간표, 출도착, 운용, 노선도, 통계, 공지, 역 정보, 지연, 승차권, 즐겨찾기와 알림 등 기존 기능은 새 화면에서도 계속 이용할 수 있습니다.</div><br>

새 화면에서 표시가 어긋나거나 이용하기 불편한 부분이 있다면 알려주세요. 실제 이용 흐름을 기준으로 계속 보완하겠습니다.`
  },
  {
    date:'2026-09-11',
    cat:'route',
    title:'북한 지역 철도 정식 운행 시간표 개편',
    body:`북한 지역 철도 개편에 따라 <strong>정식 운행 시간표</strong>를 적용합니다. 새 인게임 노선의 신설·이설역과 실제 역 순서를 다시 반영하고, 첨부 운행자료의 역간 운전시분을 기준으로 전 편을 재작성했습니다.<br><br>

<strong>■ 정식 운행 시간표 적용 계통</strong><br>
<ul>
<li>ITX-새마을: 원산–청량리(직통·양구 경유), 신의주–서울·부산·원산, 평양–원산·해주 경유 서울, 샘물동–서울</li>
<li>ITX-마음: 샘물동·녕원–평양, 혜산·무산·경흥–원산, 평양–룡연, 녕원–서울</li>
<li>KTX-산천: 서울–블라디보스토크, 신의주–서울·부산, 경흥–남대구·목포</li>
<li>KTX-이음: 원산–부산</li>
</ul>

<div class="n-box">ITX-마음과 ITX-새마을은 전 역에 정차합니다. KTX 통과역은 실제 노선 순서대로 표시하며, 통과 불가역은 정차로 반영했습니다. 기존 열차와 승강장 점유가 겹치는 편은 원본 운전시분을 유지한 채 전 구간을 최대 10분 이내 평행 조정했습니다.</div><br>

신의주–부산·서울–블라디보스토크·경흥–남대구/목포 종단 KTX와 신의주–부산 ITX-새마을은 별도 심야 도착 기준을 적용합니다. 이용 전 앱의 최신 열차 상세 시간표를 확인해 주세요.<br><br>

<div class="notice-timetable-gallery notice-timetable-pair">
<a class="notice-timetable-attachment summary" href="assets/notices/20260911-north-formal-summary.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260911-north-formal-summary.svg" alt="북한 지역 철도 정식 운행 요약표" loading="lazy"><span>한눈에 보는 정식 운행계획</span></a>
<a class="notice-timetable-attachment" href="assets/notices/20260911-north-formal.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260911-north-formal.svg" alt="북한 지역 철도 정식 운행 전체 시간표" loading="lazy"><span>역별 전체 시간표</span></a>
</div>`
  },
  {
    date:'2026-09-24',
    cat:'timetable',
    title:'강서선·은평선 전 구간과 시간표가 개편됩니다',
    body:`새 인게임 파일을 기준으로 <strong>강서선과 은평선의 노선 구간·배선·전철 시간표</strong>를 전면 갱신했습니다.<br><br>

<strong>■ 강서선</strong><br>
기존 강화–남안양에서 <span class="n-highlight">강화–잠실</span>로 운행 구간이 변경됩니다. 월곶·상도와 강남 도심 구간(이수–잠실)이 새로 반영되며, 일반 186편과 <strong>급행 75편</strong>을 시간표에 적용했습니다.<br><br>

<strong>■ 은평선</strong><br>
기존 진관사–한강로에서 <span class="n-highlight">진관사–남안양</span>으로 연장됩니다. 이촌·동작·이수·사당·과천권 구간이 새로 반영되며, 인게임 운행 편성 168개를 시간표에 적용했습니다. 상행이 신도에서 끊기는 기록은 진관사–신도 하행 운전시분을 역산해 진관사 종착으로 보완했습니다.<br><br>

<strong>■ 시간 보정 및 안산안양선</strong><br>
모든 인게임 UTC 시각을 한국 표준시(UTC+9)로 변환한 뒤 실제 첫차 기준으로 계통별 시간축을 재조정했습니다. 기준 시각은 강서선 강화발 일반 05:00, 김포공항발 급행 05:00, 은평선 응암발 진관사행 04:20, 안산안양선 최초 시발 04:36입니다. 안산안양선은 원시 도착 뒤 입고하는 편은 원시 종착으로 유지하고, 새솔에서 후속 영업운행을 계속하는 편만 원시–새솔 구간을 연결했습니다.<br><br>

<div class="n-box">노선색은 가독성을 위해 기존 승객용 색상인 강서선 초록색(#6ccc6c), 은평선 짙은 회색(#545454)으로 원상복구했습니다. 인게임 원본의 ARGB 값은 노선 구간과 시간표 판독에만 사용했습니다.</div><br>

<a class="notice-timetable-attachment summary" href="assets/notices/20260924-gangseo-eunpyeong-revision.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20260924-gangseo-eunpyeong-revision.svg" alt="강서선 은평선 개편 전후 비교표" loading="lazy"><span>노선 개편 전후 비교 크게 보기</span></a>`
  },
  {
    date:'2026-10-08',
    cat:'route',
    title:'전철 일부 역명이 변경됩니다',
    body:`인게임 역명 변경과 동명이역 정리에 따라 일부 전철역의 표시 이름을 다음과 같이 변경했습니다.<br><br>

<table>
<tr><th>노선</th><th>기존 역명</th><th>변경 역명</th></tr>
<tr><td>광주2호선</td><td>일곡</td><td><strong>월곡</strong></td></tr>
<tr><td>광명성남선</td><td>비산</td><td><strong>안양천</strong></td></tr>
<tr><td>강서선</td><td>서초</td><td><strong>대법원</strong></td></tr>
</table><br>

<strong>■ 동명이역 부가 표기 정리</strong><br>
역명 중복이 해소됨에 따라 광주1호선의 <strong>일곡</strong>과 안산안양선의 <strong>비산</strong>은 노선·지역 괄호 없이 표시됩니다. 교하선·춘천선의 <strong>서초</strong>는 기존 역명을 그대로 사용합니다.<br><br>

<div class="n-box">역명 변경은 노선도, 전철 시간표, 역 검색, 실제 역 좌표 및 승강장 안내에 모두 반영되었습니다. 운행 구간과 운행 시각은 변경되지 않습니다.</div>`
  },
  {
    date:'2026-10-08',
    cat:'timetable',
    title:'고남 경유 한강로–전주·순천 ITX-마음 신설',
    body:`서해안의 태안·고남과 전북·전남을 잇는 <strong>한강로–전주·순천 ITX-마음</strong>이 새로 운행합니다. 두 계통을 하나의 통합 운행계통으로 편성해 하루 9회 왕복 운행합니다.<br><br>

<strong>■ 신설 운행계획</strong><br>
<table>
<tr><th>운행 계통</th><th>열차번호</th><th>운행 횟수</th><th>첫 출발</th><th>마지막 출발</th></tr>
<tr><td>한강로 ↔ 전주</td><td>#1981~#1990</td><td>하루 5회 왕복</td><td>한강로 05:00<br>전주 05:05</td><td>한강로 20:35<br>전주 20:40</td></tr>
<tr><td>한강로 ↔ 순천</td><td>#1991~#1998</td><td>하루 4회 왕복</td><td>한강로 06:51<br>순천 07:04</td><td>한강로 18:34<br>순천 18:30</td></tr>
</table><br>

<div class="n-box">
공통 경유역: 한강로 · 수원 · 오산 · 천안 · 아산 · 합덕 · 당진 · 서산 · 태안 · 안면도 · 고남 · 보령 · 서천 · 군산 · 익산 · 삼례 · 전주<br>
순천행은 전주에서 임실 · 오수 · 남원 · 구례를 거쳐 순천까지 운행합니다.
</div><br>

<strong>■ 통합 약 2시간 간격</strong><br>
전주행과 순천행을 합쳐 약 <strong>110~125분 간격</strong>으로 운행합니다. 편도 소요시간은 전주행 약 2시간 55분, 순천행 약 3시간 59분입니다. 막차는 양방향 모두 23시대에 종착합니다.<br><br>

<strong>■ 통과역 및 승강장 안내</strong><br>
인게임 운행자료에서 정차시간이 0초인 승산·남면·창기와 군산–익산 사이 대야는 통과역으로 표시합니다. 순천 계통의 운암·황전·북순천도 통과하며, 통과역에는 승강장을 표시하지 않습니다. 정차역 승강장은 첨부 운행자료의 숫자 승강장을 반영했습니다.<br><br>

<strong>■ 운행 안전 검증</strong><br>
태안선 단선 구간에서 양방향 열차가 같은 승강장을 동시에 점유하지 않도록 상행과 하행의 출발 시각을 분리했습니다. 기존 열차와 겹친 일부 편은 구간 운전시분을 유지한 채 전 구간 시각을 소폭 이동했으며, 동일 승강장 중복 점유와 금지된 무단 추월이 없도록 검증했습니다.<br><br>

<div class="notice-timetable-gallery notice-timetable-pair">
<a class="notice-timetable-attachment summary" href="assets/notices/20261008-gonam-itx-summary.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20261008-gonam-itx-summary.svg" alt="고남 경유 ITX-마음 신설 운행 요약표" loading="lazy"><span>한눈에 보는 신설 운행계획</span></a>
<a class="notice-timetable-attachment" href="assets/notices/20261008-gonam-itx.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20261008-gonam-itx.svg" alt="고남 경유 ITX-마음 역별 전체 시간표" loading="lazy"><span>역별 전체 시간표</span></a>
</div>`
  },
  {
    date:'2026-10-23',
    cat:'timetable',
    title:'경의중앙선 통합 및 전철 5개 노선 개편',
    body:`새 인게임 파일에 맞춰 <strong>경의선·중앙선을 경의중앙선 하나로 통합</strong>하고, 교하선·남북선·성남화성선·GTX-A의 노선과 시간표를 갱신했습니다.<br><br>

<strong>■ 경의중앙선</strong><br>
임진강–문산–서울–청량리–원주–판부를 잇는 <span class="n-highlight">38개 역, 112편의 통합 계통</span>을 반영했습니다. 운정·탄현·풍산과 녹사평·한강진이 포함되며 기존 경의선·중앙선의 별도 전철 시간표는 통합 계통으로 대체됩니다.<br><br>

<strong>■ 다른 노선의 변경 사항</strong><br>
<table>
<tr><th>노선</th><th>변경 내용</th><th>반영 편수</th></tr>
<tr><td>성남화성선</td><td>잠실–양감, 개정 통합 스케줄 20편성만 반영. 편성 간격 6분 18초. 잠실–수진은 종원선과 선로 공유</td><td>202편</td></tr>
<tr><td>교하선</td><td>이태원–서빙고 사이 녹사평 추가</td><td>141편</td></tr>
<tr><td>남북선</td><td>서빙고–한남 사이 한강진 추가</td><td>118편</td></tr>
<tr><td>GTX-A</td><td>문산–평택시청 구간 역 순서·시간표 갱신</td><td>76편</td></tr>
</table><br>

<div class="n-box">역 위치는 인게임 역 좌표를 사용했고, 시간표는 인게임 UTC 시각을 한국 표준시로 변환한 뒤 기존 사이트의 검증된 시간 보정축을 유지했습니다. 성남화성선의 6분 18초 간격은 인게임 편성 배치 기준이며, 사이트의 분 단위 시간표에서는 6분·7분 간격으로 번갈아 표시될 수 있습니다. 한 역에만 머무는 주박 기록은 여객 시간표에서 제외했습니다.</div><br>

<a class="notice-timetable-attachment summary" href="assets/notices/20261023-metro-revision.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20261023-metro-revision.svg" alt="경의중앙선 통합과 전철 노선 개편 요약표" loading="lazy"><span>전철 개편 전후 비교 크게 보기</span></a>`
  },
  {
    date:'2026-10-27',
    cat:'timetable',
    title:'10월 27일 열차 운행·노선 안내',
    body:`오늘 적용한 열차 시간표와 노선도 변경 사항을 안내드립니다. 이용하실 열차의 <strong>역별 출발 시각과 승강장</strong>은 앱의 최신 시간표에서 확인해 주세요.<br><br>

<strong>■ 마포 ↔ 부산 KTX-이음, 충주 경유 운행</strong><br>
기존 마포–남대구(충주 경유) 계통을 <span class="n-highlight">부산까지 연장</span>했습니다. #501~#526이 하루 <strong>13회 왕복</strong>하며, 마포발 첫차는 05:21, 부산발 첫차는 05:31입니다. 마지막 열차는 부산에 23:48, 마포에 23:40 도착합니다. 편도 소요시간은 부산행 2시간 9분, 마포행 2시간 11분입니다.<br><br>
서울·수영·충주·문경·상주·구미·남대구·밀양 등을 거칩니다. <strong>삼랑진–부산은 직통</strong>이며 물금·북부산·동래는 경유하지 않습니다. 이 구간의 잘못된 통과역 표기만 제거한 것으로 <strong>삼랑진–부산 경로 정정 자체로 바뀐 도착 시각은 없습니다.</strong><br><br>
기존 열차와 같은 승강장에서 시각이 겹치지 않도록 일부 편의 출발 시각을 조정했습니다. 부산발 마포행 #520은 17:30, #524는 20:42 출발합니다.<br><br>

<strong>■ 무궁화호 일부 시각 조정</strong><br>
태백황지발 청량리행 #1692·#1694·#1696·#1698·#1700의 <strong>중랑역 정차시간은 4분에서 2분</strong>으로 바뀌었습니다. 중랑 출발과 청량리 도착 시각은 그대로입니다.<br>
장항선 무궁화호 <strong>#1484는 전 역 시각이 11분 늦춰졌습니다.</strong> 같은 구간을 운행하는 #1464의 시각은 바뀌지 않습니다.<br><br>

<strong>■ 전철 노선도 표시 정정</strong><br>
교하선의 덕양·내곡, 서산선의 성내·내곡 위치와 연결 순서를 바로잡았습니다. 광주1호선 일곡은 예향 다음 역으로 표시하고, 평동–광주–공항 본선 순서는 유지합니다. <strong>이번 노선도 정정으로 전철 운행 시각은 바뀌지 않습니다.</strong><br><br>

<a class="notice-timetable-attachment summary" href="assets/notices/20261027-service-update.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20261027-service-update.svg" alt="10월 27일 열차 운행·노선 변경 요약표" loading="lazy"><span>오늘의 운행·노선 변경 한눈에 보기</span></a>`
  },
  {
    date:'2026-10-29',
    cat:'timetable',
    title:'전 열차 추월 검증 및 시간표 조정 안내',
    body:`10월 28일 안내한 개별 6편 조정과 10월 29일 전 열차 검증 결과를 하나로 통합해 안내합니다.<br><br>

<strong>■ 10월 28일 개별 조정 6편의 최종 출발 시각</strong><br>
아래 시각은 각 열차의 <strong>첫 역 출발 기준</strong>입니다. #1214와 #1642는 전수 검증 과정에서 한 차례 더 조정되어 최종 시각을 반영했습니다.<br><br>
<table>
<tr><th>열차</th><th>운행 구간</th><th>기존 출발</th><th>최종 출발</th></tr>
<tr><td>#1804 무궁화호</td><td>부산 → 남대구</td><td>6:20</td><td>6:19</td></tr>
<tr><td>#2078 ITX-청춘</td><td>부산 → 영덕</td><td>13:20</td><td>13:15</td></tr>
<tr><td>#1214 ITX-새마을</td><td>부산 → 강릉</td><td>17:48</td><td>17:52</td></tr>
<tr><td>#1642 무궁화호</td><td>부산 → 태백황지</td><td>13:50</td><td>13:55</td></tr>
<tr><td>#438 KTX</td><td>목포 → 마포</td><td>16:35</td><td>16:30</td></tr>
<tr><td>#1008 ITX-새마을</td><td>부산 → 한강로</td><td>10:37</td><td>10:36</td></tr>
</table><br>

<strong>■ 전 열차 추월 검증 및 시간표 조정</strong><br>
전체 열차 시간표를 대조해 <strong>457편의 전 구간 시각</strong>을 조정했습니다. 시발역 출발뿐 아니라 해당 열차의 모든 역 도착·출발 시각이 동일한 분수만큼 이동했습니다.<br><br>
후속 배차 보정에서는 직전 배포본과 비교해 <strong>61편의 출발 시각</strong>이 바뀌었습니다. 부산→서울 정규 KTX #30·#66·#78은 각각 9:40·15:40·17:40 출발로 복원했습니다. 정규편 간격은 원칙적으로 15~25분이며, 10~30분인 다섯 곳에는 경부고속선 경유 추가편이나 다른 KTX 계통이 사이에 있습니다. <a href="reports/2026-10-29-ktx-cadence-followup.md" target="_blank" rel="noopener noreferrer">61편의 직전·최종 출발 시각과 배차 예외 보기</a><br><br>
산내에 정차하는 상행 KTX 7편의 원본 병목안→서울 운전시분도 하행 패턴과 대조해 17~19분에서 <strong>7분</strong>으로 바로잡았습니다. 이 정정은 열차 전 구간 평행 이동과 별개이며, #66 서울 도착은 17:30→17:20, #78은 19:30→19:20입니다.<br><br>
검사 가능한 구간에서 발견된 무단 추월·금지 역 추월·단선 교행 충돌 547건을 해소했습니다. <strong>통과 시각이 기록되지 않은 구간은 검증 대상에서 제외</strong>했으며, 무단 추월이 없는 일부 3분 미만 간격은 유지했습니다.<br><br>
<a href="reports/2026-10-29-overtake-retimings.md" target="_blank" rel="noopener noreferrer">열차번호별 기존·변경 출발 시각 전체 목록 보기</a><br><br>
수영–병목안 구간의 원본 시각 오류 11편도 별도로 정정했습니다. 이용 전 각 열차의 최신 역별 시간표를 확인해 주세요.<br><br>
<a class="notice-timetable-attachment summary" href="assets/notices/20261029-overtake-audit.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20261029-overtake-audit.svg" alt="10월 28일과 29일 시간표 개정 요약" loading="lazy"><span>통합 개정 결과 한눈에 보기</span></a>
<a class="notice-timetable-attachment" href="assets/notices/20261029-overtake-retimings-full.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20261029-overtake-retimings-full.svg" alt="457편 전체 열차 시간표 변경 내역" loading="lazy"><span>계통별 전체 변경 열차 보기</span></a>`
  },
  {
    date:'2026-10-30',
    cat:'timetable',
    title:'신의주–평양 일반열차 증편 및 녕원·산내 경유 시간표 정정',
    body:`첨부 인게임 운행자료를 다시 판독해 북한 지역 일반열차와 산내 경유 KTX 시간표를 정정했습니다.<br><br>

<strong>■ 신의주 ↔ 평양 무궁화호 신설</strong><br>
#5401~#5428 하루 <strong>14회 왕복</strong>을 첨부 사진의 왕복 운전시분·정차시간·승강장에 맞춰 전면 재작성했습니다. 특정 편의 특정 역만 늘렸던 대피 정차는 모두 없애고, 전 편이 같은 사진 원형을 유지하도록 열차 전체를 평행 이동했습니다. 양방향 첫차는 06:24·06:23, 막차는 모두 23:58 도착이며, 최소 6편성이 당일 운행 후 최초 출발지로 돌아옵니다.<br><br>

<div class="n-box">다른 일반열차와의 통합 간격보다 사진 원형과 무단추월 0건을 우선했습니다. 신설 무궁화호끼리는 방향별 최소 45분 이상 떨어지며, 충돌을 피하기 어려운 일부 통합 간격은 최대 64분입니다.</div><br>

<strong>■ 녕원 계통 정차시간 복원</strong><br>
녕원–평양 #5181~#5200과 녕원–서울 #5281~#5292의 1분 미만 정차 문제를 바로잡았습니다. 사진 속 도착·출발 초를 각각 버린 분 단위 시각을 사용했고, 사진에서 끊긴 녕원 종착 한 역은 반대 방향 운전시분으로 역산했습니다.<br><br>

<strong>■ KTX 표시·운전시분 정정</strong><br>
신의주–서울 KTX-산천 #9001~#9018의 문산·룡천은 기존 시각을 유지한 채 통과역으로 바꿨습니다. 산내 정차 서울–부산 KTX 14편은 1시간 50분을 임의로 강제하지 않고 첨부 사진의 양방향 역별 시각으로 교체했으며, 빠진 통과역은 같은 계통 운전시분으로 보완했습니다.<br><br>

<div class="n-box">전체 1,907편의 시각이 있는 35,943개 구간을 재검사한 결과 구간 내 무단추월과 시간 역전은 0건입니다. 통과 시각이 없는 구간은 판정에서 제외했습니다.</div><br>

기존 열차 중 시발역 출발 시각이 바뀐 23편과 재배치한 무궁화호 28편의 기존·변경 출발 시각은 <a href="reports/2026-10-30-north-timetable-revision.md" target="_blank" rel="noopener noreferrer">전체 변경 보고서</a>에서 확인할 수 있습니다.<br><br>
<a class="notice-timetable-attachment summary" href="assets/notices/20261030-north-timetable-revision.svg" target="_blank" rel="noopener noreferrer"><img src="assets/notices/20261030-north-timetable-revision.svg" alt="10월 30일 북한 지역 일반열차 신설 및 시간표 정정 요약" loading="lazy"><span>신설·정정 내용 한눈에 보기</span></a>`
  },
  {
    date:'2027-01-01',
    cat:'route',
    title:'전철 노선 대개편 1차 반영 안내 (청주선·인천종단선)',
    body:`2027년 1월 1일 전철 노선 대개편에 따라 정확한 게임 시간표와 실제 선로가 함께 검증된 노선부터 순차 반영합니다.<br><br>
<div class="n-box"><strong>이번 반영: 청주선·인천종단선</strong><br>1월 1일 제공된 최신 인게임 시간표에서 7일간 운행 시각을 검증했습니다. 나머지 노선은 선형 및 기존 운행 경로와의 일치 확인 후 추가 반영합니다.</div><br>
<strong>■ 청주선</strong><ul><li>조치원–주성에서 조치원–구성으로 연장(15개 역)</li><li>구성역 신규 시간표, 승강장 및 위치 반영</li><li>8개 편성에서 추출한 일일 134개 실제 편성 운행기록(왕복·부분운행 포함) 반영</li></ul>
<strong>■ 인천종단선</strong><ul><li>부평시장역을 포함한 26개 역의 실제 정차 순서 반영</li><li>20개 편성에서 추출한 일일 200개 실제 편성 운행기록(왕복·부분운행 포함) 반영</li></ul>
<strong>■ 나머지 개편 검증 중</strong><ul><li>충청선 와동·구성 신설 및 시간표 개정</li><li>교하선 반포–서강남–서초 선형 개량</li><li>동부선 고속터미널역 신설, 노원선 언주·역삼중앙역 정차</li><li>서산선 암사·천호공원 경유, 남북선 구의–광나루–생태공원–하남풍산–미사공원 연장</li><li>강남선 남광명–퇴계원 개편 및 기존 춘천선 분리</li></ul>
<div class="n-warn">경춘선 청량리–사농 노선은 최신 자료에 있으나 배정 열차·운행편이 확인되지 않아 아직 반영하지 않습니다. 하남풍산역은 남북선에서 확인되며 동부선 정차는 확인되지 않았습니다.</div><br>
이번에 반영되지 않은 노선의 기존 시간표와 운행 정보는 그대로 유지합니다.`
  },
  {
    date:'2027-01-01',
    cat:'route',
    title:'전철 노선 대개편 2차 반영 안내 (7개 노선군)',
    body:`1월 1일 최신 인게임 시간표와 동일 시점의 역 위치 자료를 대조해 1차 반영된 청주선·인천종단선에 이어 나머지 7개 운행 노선군의 시간표와 정차역·승강장 정보를 개정했습니다.<br><br>
<div class="n-box"><strong>9개 노선군 전체 일일 1,273개 편성 운행기록</strong><br>7개 영업일의 시간표 원본을 검증해 반영했습니다. 왕복·부분운행을 포함한 기록 수로, 역 출발 횟수와는 다릅니다.</div><br>
<strong>■ 이번 시간표·노선 개정</strong><ul>
<li>충청선: 북청주–옥천, 증평–계룡, 계룡–추풍령 계통 개정 및 와동(대전)·구성역 반영</li>
<li>교하선: 서초–서강남–반포 구간 개정</li>
<li>동부선: 서반포–반포–논현–청담, 상일동–덕풍 개정 및 고속터미널역 반영</li>
<li>노원선: 압구정–논현–역삼중앙–역삼–도곡 개정 및 언주역 반영</li>
<li>서산선: 암사·천호공원 경유 개정, 단축 운행 계통을 포함</li>
<li>남북선: 구의–광나루–천호–강동–길동–생태공원–남상일–하남풍산–미사공원 개정</li>
<li>강남선: 기존 춘천선 운행을 남광명–퇴계원(27개 역) 계통으로 개정, 남부터미널·아시아선수촌·생태공원 등 정차역 반영</li></ul>
<div class="n-warn"><strong>실제 선형 검증 중인 구간 안내</strong><br>시간표와 실제 선형은 서로 구분됩니다. 운행 노선도에는 확인된 모든 정차역과 역간 연결을 정상적으로 표시하며, 열차 위치도 시간표 기준으로 노선도를 따라 표시합니다. 기존에 원본 선로 연결을 확인하지 못한 18개 노선별 역간 구간의 양방향 실제 선형을 모두 추가 확인하여 반영했습니다. 이번 개편의 운행 노선에 남은 지리 선형 미확인 구간은 없습니다. 추정한 직선으로 실제 열차 위치를 표시하지 않습니다.</div><br>
경춘선 청량리–사농은 최신 자료에 노선이 존재하나 배정 열차와 운행편이 없어 운행 노선으로 반영하지 않습니다. 별도의 미운행 노선 표시로 안내합니다. 하남풍산역은 남북선에서 확인되며 동부선 정차는 확인되지 않았습니다.<br><br>
1차에 반영된 청주선 및 인천종단선의 최신 운행 정보는 그대로 유지합니다.`
  },
  {
    date:'2027-01-01',
    cat:'route',
    title:'충청선 시간표 추가 개정 및 경춘선 미운행 노선 안내',
    body:`최신 인게임 시간표 추가 개정 자료에 따라 충청선 증평–계룡 계통의 일일 편성 운행기록을 42개에서 46개로 개정했습니다. 북청주–옥천 54개와 계룡–추풍령 8개는 기존과 같으며, 충청선은 총 일일 <strong>108개 편성 운행기록</strong>(왕복·부분운행 포함)으로 반영합니다. 다른 8개 개편 노선의 시간표는 변경하지 않았으며, 9개 노선군 전체는 일일 1,277개 편성 운행기록입니다.<br><br>
<div class="n-box"><strong>경춘선 청량리–사농 (미운행)</strong><br>확인된 19개 역을 운행 노선도와 지리 지도에 별도 미운행 표시로 안내합니다. 배정 열차가 없으며 시간표·첫막차·열차 위치 및 여객 경로 검색에는 포함하지 않습니다. 실제 선로는 위치 안내용으로만 표시합니다.</div><br>
또한 충청선 구성–서청주 양방향의 실제 선형까지 확인하여 이번 개편에 남아 있던 운행 노선의 지리 선형 미확인 구간을 모두 해소했습니다.`
  }
];
