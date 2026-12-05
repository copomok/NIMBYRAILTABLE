// 2026-12-05 보은선 사고: 정규 시간표 원본을 변경하지 않는 날짜별 운행 오버레이.
// Shadow 검증 결과와 동일한 운용을 사용한다. 향후 사고는 별도 검증된 계획으로 추가한다.
(function(global){
  'use strict';
  const incident=Object.freeze({
    id:'2026-12-05-boeun-heoin-suhan', date:'2026-12-05',
    occurredAt:'2026-12-05T10:30:00+09:00', reopenedAt:'2026-12-05T18:30:00+09:00',
    line:'보은선', between:['회인','수한'], type:'선로 시설 장애',
    directlyCancelled:Object.freeze(['1245','1246','1247','1248','1249','1893','1895','1896']),
    indirectlyCancelled:Object.freeze(['1252','1898']),
    unaffectedAfterRecovery:Object.freeze(['1250','1251','1897']),
  });
  const cancelled=new Set([...incident.directlyCancelled,...incident.indirectlyCancelled]);
  const rainShadow=Object.freeze({
    id:'shadow-2026-12-05-06-heavy-rain-hoedeok-daejeon',
    type:'폭우로 인한 선로 시설 장애',line:'경부선',between:Object.freeze(['회덕','대전']),
    occurredAt:'2026-12-05T18:20:00+09:00',reopenedAt:'2026-12-06T11:00:00+09:00',
    mode:'safety_hold',restrictedDuringClosure:98,partialCandidates:76,rotationCompatiblePairs:9,
    report:'reports/2026-12-05-06-heavy-rain-shadow.md'
  });
  function serviceDay(now=new Date()){
    // 사고 시각과 운행일은 사용자 기기의 시간대와 무관하게 한국 표준시를 따른다.
    const date=new Date(now.getTime()+9*60*60000-(4*60*60000));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth()+1).padStart(2,'0')}-${String(date.getUTCDate()).padStart(2,'0')}`;
  }
  function phase(now=new Date()){
    if(now.getTime()<Date.parse(incident.occurredAt))return 'normal';
    if(serviceDay(now)!==incident.date)return 'closed';
    return now.getTime()<Date.parse(incident.reopenedAt)?'restricted':'recovered';
  }
  function disposition(train,date=serviceDay(),now=new Date()){
    if(!train)return null;
    const no=String(train.no||train);
    if(date===incident.date&&now.getTime()>=Date.parse(incident.occurredAt)&&cancelled.has(no))
      return incident.indirectlyCancelled.includes(no)?'indirect_cancelled':'cancelled';
    // A failed or uncertain emergency plan is never treated as permission to
    // traverse the closed segment. The dated audit is the sole restriction list.
    const row=global.NIMBI_RAIN_PLAN?.dates?.[date];
    if(row&&now.getTime()>=Date.parse(rainShadow.occurredAt)){
      const treatment=row.treatments[no];
      if(treatment)return `rain_${treatment}`;
    }
    return null;
  }
  function rainPhase(now=new Date()){
    const at=now.getTime();
    return at<Date.parse(rainShadow.occurredAt)?'normal':at<Date.parse(rainShadow.reopenedAt)?'restricted':'closed';
  }
  function renderHomeBanner(){
    if(typeof document==='undefined')return;
    const host=document.getElementById('incident-home-banner');if(!host)return;
    const current=phase();
    const rain=rainPhase();
    if(rain==='restricted'){
      const count=Object.values(global.NIMBI_RAIN_PLAN?.dates||{}).reduce((sum,row)=>
        sum+Object.keys(row.treatments||{}).length,0);
      host.innerHTML=`<section class="incident-banner" role="status"><div><small>사고 시뮬레이션 · 경부선</small>
        <strong>회덕–대전 구간 운행 중단</strong><p>안전 검토 대상 열차 운행 보류 ${count}편 · 12월 6일 11:00 재개 예정</p></div>
        <button type="button" onclick="switchTab('control')">비상운행 보기</button></section>`;
      return;
    }
    // A restored incident remains in the historical notice, not as a live alert.
    if(current!=='restricted'){host.innerHTML='';return;}
    host.innerHTML=`<section class="incident-banner" role="status">
      <div><small>사고 시뮬레이션 · 보은선</small><strong>${current==='restricted'?'회인–수한 구간 운행 중단':'회인–수한 구간 운행 재개'}</strong>
      <p>${current==='restricted'?`운휴 ${cancelled.size}편 · 18:30 재개 예정`:`18:30부터 구간 운행 재개 · 당일 운휴 ${cancelled.size}편 유지`}</p></div>
      <button type="button" onclick="switchTab('notice')">운행 조정 보기</button></section>`;
  }
  global.NIMBI_INCIDENT={incident,rainShadow,rainPlan:global.NIMBI_RAIN_PLAN||null,serviceDay,phase,rainPhase,disposition,
    isCancelled:(train,date,now)=>!!disposition(train,date,now),
    effectiveSequence:(numbers,date=serviceDay(),now=new Date())=>numbers.map(String).filter(no=>!disposition(no,date,now)),
    affectedNumbers:[...cancelled],renderHomeBanner};
  renderHomeBanner();
  const adjustedRows=[...cancelled].map(no=>{
    const train=typeof ALL_TRAINS!=='undefined'?ALL_TRAINS.find(item=>String(item.no)===no):null;
    if(!train)return `<tr><td>${no}</td><td colspan="5">원본 시간표 확인 필요</td></tr>`;
    const first=train.stops[0],last=train.stops[train.stops.length-1];
    return `<tr><td>${no}</td><td>${train.grade}</td><td>${first.s} ${first.dep||first.arr||'-'}</td><td>${last.s} ${last.arr||last.dep||'-'}</td><td>전 구간 운휴</td><td>${incident.indirectlyCancelled.includes(no)?'차량 운용 연결':'사고 구간 차단'}</td></tr>`;
  }).join('');
  const notice={
    date:incident.date,cat:'service',title:'[사고 시뮬레이션] 보은선 회인–수한 구간 운행 조정',
    body:`이 공지는 실제 철도 사고가 아닌 님비레일 사고 시뮬레이션입니다.<br><br>12월 5일 10:30 선로 시설 장애 시나리오에 따라 보은선 회인–수한 구간의 양방향 열차 운행이 중단됩니다.<br><br>
<div class="n-warn">운행 중단: 회인–수한 · 정상 운행 재개 예정: 18:30</div><br>
<strong>운휴 열차</strong><br>문의–상주 ITX-마음 1245·1246·1247·1248·1249호와 서울–보은 ITX-새마을 1893·1895·1896호가 사고 구간 차단으로 운휴합니다. 차량 연결상 1252·1898호도 운휴합니다.<br><br>
1241~1244호와 1891·1892·1894호는 차단 전 통과했고, 1250·1251·1897호는 구간 재개 뒤 정상 운행합니다. 사고 구간과 관련 없는 열차는 정상 운행합니다.<br><br>
조정 열차 총 ${cancelled.size}편(직접 ${incident.directlyCancelled.length}편·차량 운용 간접 ${incident.indirectlyCancelled.length}편). 마지막 갱신: 2026-12-05 10:30.<br><br>
<table><thead><tr><th>번호</th><th>등급</th><th>기존 출발</th><th>기존 도착</th><th>변경</th><th>사유</th></tr></thead><tbody>${adjustedRows}</tbody></table><br>
<a href="assets/notices/20261205-boeun-incident-adjustments.svg" target="_blank" rel="noopener noreferrer">전체 운행 조정 열차 목록 보기</a><br>
<a href="assets/notices/20261205-boeun-incident-adjustments.csv" download>전체 조정 내역 CSV 다운로드</a><br>
<a href="reports/2026-12-05-major-incident-shadow.md" target="_blank" rel="noopener noreferrer">전체 열차·편성 검증 내역 보기</a>`
  };
  const rainNotice={
    date:'2026-12-05',cat:'service',title:'[사고 시뮬레이션] 경부선 회덕–대전 폭우 운행 중단',
    body:`실제 사고가 아닌 님비레일 폭우 시뮬레이션입니다.<br><br>12월 5일 18:20부터 12월 6일 11:00까지 회덕–대전 구간의 양방향 운행을 중단합니다. 원본 시간표는 유지합니다.<br><br>
<div class="n-warn">운행 중단: 회덕–대전 · 재개: 12월 6일 11:00</div><br>
정차 경로로 차단 구간을 지나는 열차와 경로·차량 위치를 확정하지 못한 열차는 안전을 위해 해당 운행일에 운행 보류로 표시합니다. 검증된 회차 계획이 없는 부분 운행 후보도 임의로 운행시키지 않습니다. 경로 미확정 열차 중 실제로는 이 구간을 지나지 않는 열차가 포함될 수 있습니다.<br><br>
<a href="assets/notices/20261205-06-rain-shadow-audit.csv" download>날짜별 전체 열차 검토표 CSV</a><br>
<a href="reports/2026-12-05-06-heavy-rain-shadow.md" target="_blank" rel="noopener noreferrer">시뮬레이션 검증 보고서</a>`
  };
  function ensureNotice(){
    if(typeof NOTICES==='undefined')return;
    if(phase()!=='normal'&&!NOTICES.some(item=>item.title===notice.title))NOTICES.push(notice);
    if(rainPhase()!=='normal'&&!NOTICES.some(item=>item.title===rainNotice.title))NOTICES.push(rainNotice);
  }
  ensureNotice();
  setInterval(()=>{
    ensureNotice();renderHomeBanner();
    if(typeof document!=='undefined'&&document.getElementById('panel-home')?.classList.contains('active'))global.nimbiRefreshOverview?.();
  },60000);
})(window);
