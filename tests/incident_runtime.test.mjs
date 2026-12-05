import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

const source = fs.readFileSync(new URL('../data/nimbi_incident_plan.js', import.meta.url), 'utf8');
test('공통 사고 자료는 독립 예매 앱의 화면 없는 데이터 로더에서도 읽힌다', () => {
  const context = { setInterval() {} };
  context.window = context;
  vm.createContext(context);
  assert.doesNotThrow(() => vm.runInContext(source, context));
  assert.ok(context.NIMBI_INCIDENT);
});
function runtime(at) {
  const RealDate = Date;
  class FixedDate extends RealDate {
    constructor(...args) { super(...(args.length ? args : [at])); }
    static now() { return new RealDate(at).getTime(); }
  }
  const host = { innerHTML: '' };
  const context = { Date: FixedDate, NOTICES: [], setInterval() {}, document: { getElementById: id => id === 'incident-home-banner' ? host : null } };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(new URL('../data/nimbi_active_incident_plan.js',import.meta.url),'utf8'),context);
  vm.runInContext(source, context);
  return { api: context.NIMBI_INCIDENT, notices: context.NOTICES, host };
}

test('사고 전에는 정상·차단 중에는 운휴·재개 후에도 해당 운행일 운휴가 유지된다', () => {
  const before = runtime('2026-12-05T10:29:00+09:00');
  assert.equal(before.api.phase(), 'normal');
  assert.equal(before.api.isCancelled({ no: '1245' }, '2026-12-05'), false);
  assert.equal(before.notices.length, 0);
  const active = runtime('2026-12-05T10:30:00+09:00');
  assert.equal(active.api.phase(), 'restricted');
  assert.equal(active.api.isCancelled({ no: '1245' }, '2026-12-05'), true);
  assert.equal(active.api.disposition({ no: '1252' }, '2026-12-05'), 'indirect_cancelled');
  assert.deepEqual(Array.from(active.api.effectiveSequence(['1241', '1244', '1245', '1248', '1249', '1252'])), ['1241', '1244']);
  assert.match(active.host.innerHTML, /운행 중단/);
  assert.equal(active.notices.length, 1);
  const restored = runtime('2026-12-05T18:30:00+09:00');
  assert.equal(restored.api.phase(), 'recovered');
  assert.equal(restored.api.isCancelled({ no: '1252' }, '2026-12-05'), true);
  assert.equal(restored.api.isCancelled({ no: '1250' }, '2026-12-05'), false);
});

test('한국 시간대가 아닌 기기에서도 04:00 운행일을 동일하게 계산한다', () => {
  const sourceTime = new Date('2026-12-05T03:59:00+09:00');
  const active = runtime('2026-12-05T11:00:00+09:00');
  assert.equal(active.api.serviceDay(sourceTime), '2026-12-04');
  assert.equal(active.api.serviceDay(new Date('2026-12-05T04:00:00+09:00')), '2026-12-05');
});

test('04:00 운행일 경계와 공지의 시뮬레이션 표기를 유지한다', () => {
  const overnight = runtime('2026-12-06T03:59:00+09:00');
  assert.equal(overnight.api.serviceDay(), '2026-12-05');
  assert.equal(overnight.api.isCancelled({ no: '1245' }), true);
  const next = runtime('2026-12-06T04:00:00+09:00');
  assert.equal(next.api.phase(), 'closed');
  assert.equal(next.api.serviceDay(), '2026-12-06');
  assert.equal(next.api.isCancelled({ no: '1245' }), false);
  assert.match(next.notices[0].title, /시뮬레이션/);
  assert.match(next.notices[0].body, /<table>/);
  assert.match(next.notices[0].body, /1252/);
});

test('열차 위치·길찾기·단일/환승/여행 예매와 좌석 재고가 운휴 오버레이를 조회한다', () => {
  const app = fs.readFileSync(new URL('../js/nimbi_rail.js', import.meta.url), 'utf8');
  const inventory = fs.readFileSync(new URL('../js/features/nimbi_inventory.js', import.meta.url), 'utf8');
  const delay = fs.readFileSync(new URL('../js/features/nimbi_delay.js', import.meta.url), 'utf8');
  const operations = fs.readFileSync(new URL('../js/features/nimbi_operations_hub.js', import.meta.url), 'utf8');
  assert.match(app, /function getCurrentStatus\(t, atMin\)\{\s*if\(window\.NIMBI_INCIDENT\?\.isCancelled\(t\)\)/);
  assert.match(app, /id='incident-layer'/);
  assert.match(app, /const \[from,to\]=incidentOverlay\.between/);
  assert.doesNotMatch(app, /_mapStnPos\?\.\['회인'\]/);
  assert.match(app, /phase==='cancelled'/);
  assert.match(app, /function searchByRoute\(\)[\s\S]*?window\.NIMBI_INCIDENT\?\.isCancelled\(t\)/);
  assert.match(app, /const scanDirect=\(A,B\)=>\{[\s\S]*?isCancelled\(t,dateGo\)/);
  assert.match(app, /function openBookingPopup\([\s\S]*?isCancelled\(t,travelDate\|\|todayLocalStr\(\)\)/);
  assert.match(app, /function confirmXferBooking\([\s\S]*?isCancelled\(inventoryTrain,travelDate\)/);
  assert.match(app, /function _bookOneLegInto\([\s\S]*?isCancelled\(t,date\)/);
  assert.match(app, /function _mrEdgeAllowed\(edge\)\{\s*if\(edge\.type==='rail'&&typeof window!=='undefined'&&window\.NIMBI_INCIDENT\?\.isCancelled\(edge\.train\)\)/);
  assert.match(inventory, /const available=[^\n]*NIMBI_INCIDENT\?\.isCancelled/);
  assert.match(inventory, /incidentState=g\.NIMBI_INCIDENT\?\.disposition/);
  assert.match(delay, /function _simState\(t,travelDate\)\{\s*if\(window\.NIMBI_INCIDENT\?\.isCancelled/);
  assert.match(delay, /NIMBI_INCIDENT\?\.rainPhase\(\)/);
  assert.match(delay, /effectiveSequence\(r\.seq\)/);
  assert.match(app, /const incidentSequence=conf&&window\.NIMBI_INCIDENT\?\.effectiveSequence\(conf\.seq\)/);
  assert.match(operations, /\['incident','비상운행'\]/);
  assert.match(operations, /<h2>\$\{E\(event\.line\)\} \$\{E\(between\)\}<\/h2>/);
  assert.doesNotMatch(operations, /<h2>보은선 회인–수한<\/h2>/);
  assert.match(operations, /rainShadow/);
  assert.match(operations, /날짜별 운행 구간이 열차 조회·위치·예매에 반영됩니다/);
});

test('회덕–대전 폭우는 18:20부터 미확정 열차를 보수적으로 제한한다', () => {
  const api=runtime('2026-12-05T18:20:00+09:00').api;
  const report=JSON.parse(execFileSync(process.execPath,[new URL('../tools/incident_rain_shadow.mjs',import.meta.url).pathname],{encoding:'utf8'}));
  assert.equal(api.rainShadow.occurredAt,'2026-12-05T18:20:00+09:00');
  assert.equal(api.rainShadow.reopenedAt,'2026-12-06T11:00:00+09:00');
  assert.equal(api.rainShadow.mode,'emergency_operation');
  assert.equal(api.rainShadow.id,report.id);
  assert.equal(api.rainShadow.restrictedDuringClosure,report.counts.restrictedDuringClosure);
  assert.equal(api.rainShadow.partialCandidates,report.segments.reduce((sum,row)=>sum+row.partialCandidates.length,0));
  assert.equal(api.rainShadow.rotationCompatiblePairs,report.segments.reduce((sum,row)=>sum+row.rotationCompatiblePartialPairs.length,0));
  assert.equal(api.isCancelled({no:'120'},'2026-12-05'),false);
  assert.equal(api.isCancelled({no:'1424'},'2026-12-05'),false);
  assert.equal(api.isCancelled({no:'1422'},'2026-12-05'),false);
  assert.equal(api.isCancelled({no:'1402'},'2026-12-06'),true); // future trip not sold before its service day
  assert.equal(runtime('2026-12-06T07:00:00+09:00').api.isCancelled({no:'1402'},'2026-12-06'),false);
  assert.equal(api.isCancelled({no:'501'},'2026-12-05'),false);
  assert.equal(api.isCancelled({no:'1151'},'2026-12-05'),false);
  assert.equal(api.isCancelled({no:'4451'},'2026-12-05'),false);
  assert.equal(runtime('2026-12-05T18:19:59+09:00').api.isCancelled({no:'120'},'2026-12-05'),false);
  const during=runtime('2026-12-06T10:59:59+09:00');
  assert.equal(during.api.rainPhase(),'restricted');
  assert.match(during.host.innerHTML,/회덕–대전 구간 운행 중단/);
  const after=runtime('2026-12-06T11:00:00+09:00');
  assert.equal(after.api.rainPhase(),'closed');
  assert.equal(after.host.innerHTML,'');
  assert.ok(after.notices.some(item=>item.title.includes('회덕–대전')));
  assert.equal(api.isCancelled({no:'1'},'2026-12-05'),false);
  for(const [date,row] of Object.entries(api.rainPlan.dates)){
    for(const [no,status] of Object.entries(row.treatments))
      assert.equal(api.isCancelled({no},date),!status.startsWith('shortened_')||date>api.serviceDay(),
        `${date}:${no} operational status mismatch`);
  }
});

test('폭우 Shadow 전수 검토표는 날짜별 상태와 부분 운행 후보를 재현한다', () => {
  assert.match(execFileSync(process.execPath,[new URL('../tools/build_rain_shadow_data.mjs',import.meta.url).pathname,'--check'],
    {encoding:'utf8'}),/Verified 3814 dated train audits/);
  const context={setInterval(){}};context.window=context;vm.createContext(context);
  vm.runInContext(fs.readFileSync(new URL('../data/nimbi_active_incident_plan.js',import.meta.url),'utf8'),context);
  vm.runInContext(source,context);
  const plan=context.NIMBI_INCIDENT.rainPlan;
  assert.equal(plan.from,'2026-12-05T18:20:00+09:00');
  assert.equal(plan.status,'operational');
  assert.equal(Object.keys(plan.dates['2026-12-05'].partial).length,36);
  assert.equal(Object.keys(plan.dates['2026-12-06'].partial).length,30);
  assert.equal(plan.dates['2026-12-05'].approvedPairs.length,5);
  assert.equal(plan.dates['2026-12-06'].approvedPairs.length,3);
  assert.equal(Object.values(plan.dates).reduce((sum,row)=>sum+Object.keys(row.partial).length,0),66);
  assert.equal(Object.values(plan.dates).reduce((sum,row)=>sum+
    Object.values(row.treatments).filter(status=>!status.startsWith('shortened_')).length,0),114);
  assert.equal(plan.dates['2026-12-05'].partial['1029'].to,'북청주');
  assert.equal(plan.dates['2026-12-06'].partial['1022'].to,'대전');
  assert.equal(plan.dates['2026-12-06'].partial['1023'].from,'대전');
  assert.ok(plan.dates['2026-12-06'].crossReassignments.some(row=>
    row.vehicle==='reconstructed:1024/1027'&&row.first==='1022'&&row.second==='1023'));
  assert.equal(plan.dates['2026-12-05'].inferredTurnbacks.length,4);
  assert.equal(plan.dates['2026-12-06'].inferredTurnbacks.length,3);
  assert.ok(plan.dates['2026-12-05'].inferredTurnbacks.some(row=>
    row.first==='1016'&&row.second==='1017'&&row.origin==='부산'));
  assert.ok(plan.dates['2026-12-06'].inferredTurnbacks.some(row=>
    row.first==='1002'&&row.second==='1005'&&row.vehicle==='in_progress:1016'));
  assert.equal(plan.dates['2026-12-06'].counts.cancelled_vehicle_link,79);
  assert.equal(plan.dates['2026-12-05'].dayEndDefects.length,10);
  assert.equal(plan.dates['2026-12-06'].optimizedConsists.find(row=>row.id==='행신 3')?.operated,6);
  const priorEnd=plan.dates['2026-12-05'].dayEndDefects.find(row=>row.id==='행신 1')?.end;
  assert.equal(plan.dates['2026-12-06'].optimizedConsists.find(row=>row.id==='행신 1')?.origin,priorEnd);
  assert.ok(plan.dates['2026-12-05'].approvedPairs.some(([first,second])=>first==='1269'&&second==='1270'));
  assert.ok(plan.dates['2026-12-06'].approvedPairs.some(([first,second])=>first==='1353'&&second==='1356'));
  assert.equal(plan.dates['2026-12-05'].treatments['120'],'shortened_prefix');
  assert.equal(plan.dates['2026-12-05'].treatments['1424'],'shortened_prefix');
  assert.equal(plan.dates['2026-12-05'].treatments['1366'],'shortened_suffix');
  assert.equal(plan.dates['2026-12-06'].treatments['1351'],'shortened_prefix');
  assert.equal(plan.dates['2026-12-06'].treatments['1357'],undefined);
  assert.equal(plan.dates['2026-12-06'].treatments['1405'],'shortened_suffix');
  const page=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(page.indexOf('nimbi_active_incident_plan.js')<page.indexOf('nimbi_incident_plan.js'));
});

test('확정 단축 열차는 원본 시간표를 보존하면서 위치·조회용 정차역을 바꾼다', () => {
  const at='2026-12-05T19:00:00+09:00';
  class FixedDate extends Date {
    constructor(...args){super(...(args.length?args:[at]));}
    static now(){return new Date(at).getTime();}
  }
  const planContext={Date:FixedDate,setInterval(){}};planContext.window=planContext;
  vm.createContext(planContext);
  vm.runInContext(fs.readFileSync(new URL('../data/nimbi_active_incident_plan.js',import.meta.url),'utf8'),planContext);
  const partial=planContext.NIMBI_RAIN_PLAN.dates['2026-12-05'].partial['1422'];
  const original=[...partial.stops,'대전'].map((s,index)=>({s,arr:`${19+Math.floor(index/60)}:${String(index%60).padStart(2,'0')}`,dep:'19:01'}));
  const train={no:'1422',dest:'대전',stops:original};
  planContext.ALL_TRAINS=[train];
  vm.runInContext(source,planContext);
  assert.equal(train.stops.length,partial.stops.length);
  assert.equal(train.stops.at(-1).s,'회덕');
  assert.equal(train.stops.at(-1).dep,null);
  assert.equal(train.dest,'회덕');
  assert.equal(planContext.NIMBI_INCIDENT.isCancelled(train,'2026-12-05'),false);
  assert.equal(original.at(-1).s,'대전');
  assert.equal(planContext.NIMBI_INCIDENT.cleanupRain(new Date('2026-12-07T04:00:00+09:00')),true);
  assert.equal(planContext.NIMBI_INCIDENT.rainPlan,null);
  assert.equal(planContext.NIMBI_RAIN_PLAN,undefined);
  assert.equal(train.stops,original);
  assert.equal(train.dest,'대전');
});

test('원래 통과하던 역에서 단축 출발할 때도 출발 시각을 유지한다',()=>{
  const api=runtime('2026-12-06T00:30:00+09:00').api;
  const part=api.rainPlan.dates['2026-12-05'].partial['1198'];
  const stops=[{s:'대전',arr:'0:18',dep:'0:19'},
    ...part.stops.map((s,index)=>({s,arr:index===0?'0:41':'1:00',dep:null}))];
  const effective=api.effectiveStops({no:'1198',stops},'2026-12-05',
    new Date('2026-12-06T00:30:00+09:00'));
  assert.equal(effective[0].s,'북청주');
  assert.equal(effective[0].arr,null);
  assert.equal(effective[0].dep,'0:41');
  assert.equal(stops[1].dep,null);
});

test('사고 영업일 종료 뒤에는 임시 계획을 로드하지 않고 공지만 보존한다', () => {
  const at='2026-12-07T04:00:00+09:00';
  class FixedDate extends Date {
    constructor(...args){super(...(args.length?args:[at]));}
    static now(){return new Date(at).getTime();}
  }
  const context={Date:FixedDate,NOTICES:[],setInterval(){}};context.window=context;vm.createContext(context);
  vm.runInContext(fs.readFileSync(new URL('../data/nimbi_active_incident_plan.js',import.meta.url),'utf8'),context);
  assert.equal(context.NIMBI_RAIN_PLAN,undefined);
  vm.runInContext(source,context);
  assert.equal(context.NIMBI_INCIDENT.rainPlan,null);
  assert.ok(context.NOTICES.some(item=>item.title.includes('회덕–대전')));
});

test('두 운행일의 3,814편 중 차단 선로를 지나는 실운행 열차는 없다', () => {
  const dataFiles=[
    'nimbi_rail_data','nimbi_north_ingame_routes','nimbi_station_data',
    'nimbi_north_station_revision','nimbi_north_rail_revision','nimbi_gonam_itx_revision',
    'nimbi_pass_stations_revision','nimbi_20261027_revision','nimbi_realplat','nimbi_homonyms',
    'nimbi_regional_platforms','nimbi_gyeongui_20261027_revision',
    'nimbi_nyongwon_20261027_stations','nimbi_global_schedule_revision','nimbi_20261030_revision'
  ];
  for(const [date,at] of [['2026-12-05','2026-12-05T19:00:00+09:00'],
    ['2026-12-06','2026-12-06T07:00:00+09:00']]){
    class FixedDate extends Date {
      constructor(...args){super(...(args.length?args:[at]));}
      static now(){return new Date(at).getTime();}
    }
    const context={Date:FixedDate,setInterval(){}};context.window=context;vm.createContext(context);
    for(const file of dataFiles)vm.runInContext(fs.readFileSync(new URL(`../data/${file}.js`,import.meta.url),'utf8'),context);
    vm.runInContext('globalThis.__trains=ALL_TRAINS',context);
    const originals=new Map(context.__trains.map(train=>[String(train.no),train.stops]));
    vm.runInContext(fs.readFileSync(new URL('../data/nimbi_active_incident_plan.js',import.meta.url),'utf8'),context);
    vm.runInContext(source,context);
    const row=context.NIMBI_INCIDENT.rainPlan.dates[date];
    assert.equal(context.__trains.length,1907);
    for(const train of context.__trains){
      const status=row.treatments[String(train.no)],operated=row.partial[String(train.no)];
      if(status&&!operated)assert.equal(context.NIMBI_INCIDENT.isCancelled(train,date),true,`${date}:${train.no}`);
      if(!operated)continue;
      assert.equal(context.NIMBI_INCIDENT.isCancelled(train,date),false,`${date}:${train.no}`);
      assert.equal(train.stops[0].s,operated.from);
      assert.equal(train.stops.at(-1).s,operated.to);
      assert.equal(train.dest,operated.to);
      assert.deepEqual(Array.from(train.stops,stop=>stop.s),Array.from(operated.stops));
      assert.equal(train.stops.some((stop,index)=>index>0&&
        ['회덕|대전','대전|회덕'].includes(`${train.stops[index-1].s}|${stop.s}`)),false);
      assert.notEqual(train.stops,originals.get(String(train.no)));
    }
  }
});

test('앱 운휴 목록은 검증된 편성 초안과 일치한다', () => {
  const report = JSON.parse(execFileSync(process.execPath, [new URL('../tools/incident_dry_run.mjs', import.meta.url).pathname], { encoding: 'utf8' }));
  assert.equal(report.conservativeDraft.valid, true);
  assert.equal(report.publication.allowed, true);
  const runtimeNumbers = Array.from(runtime('2026-12-05T11:00:00+09:00').api.affectedNumbers).sort();
  const checkedNumbers = report.conservativeDraft.changedTrains.map(entry => entry.no).sort();
  assert.deepEqual(runtimeNumbers, checkedNumbers);
});

test('공지 첨부 SVG와 실제 운휴 목록의 열차번호가 일치한다', () => {
  const svg = fs.readFileSync(new URL('../assets/notices/20261205-boeun-incident-adjustments.svg', import.meta.url), 'utf8');
  const active = runtime('2026-12-05T11:00:00+09:00');
  assert.match(active.notices[0].body, /20261205-boeun-incident-adjustments\.svg/);
  const listed = [...svg.matchAll(/<text x="84" y="\d+" class="mono">(\d+)<\/text>/g)].map(match => match[1]).sort();
  assert.deepEqual(listed, Array.from(active.api.affectedNumbers).sort());
});

test('상세 CSV 첨부는 검증된 전체 계획과 일치한다', () => {
  const check=execFileSync(process.execPath,[new URL('../tools/build_incident_attachment.mjs',import.meta.url).pathname,'--check'],{encoding:'utf8'});
  assert.match(check,/Verified 10 adjusted trains/);
  const active=runtime('2026-12-05T11:00:00+09:00');
  assert.match(active.notices[0].body,/20261205-boeun-incident-adjustments\.csv/);
});

test('경부선 폭우 공지는 조정 열차 전편을 이미지와 CSV로 첨부한다', () => {
  assert.match(execFileSync(process.execPath,[new URL('../tools/build_rain_shadow_data.mjs',import.meta.url).pathname,'--check'],
    {encoding:'utf8'}),/Verified 3814 dated train audits/);
  const active=runtime('2026-12-05T18:20:00+09:00');
  const notice=active.notices.find(item=>item.title.includes('회덕–대전'));
  assert.ok(notice);
  assert.match(notice.body,/20261205-06-rain-adjustments\.csv/);
  const plan=active.api.rainPlan;
  const csv=fs.readFileSync(new URL('../assets/notices/20261205-06-rain-adjustments.csv',import.meta.url),'utf8');
  const listed=[...csv.matchAll(/^"(2026-12-0[56])","(\d+)"/gm)].map(match=>`${match[1]}:${match[2]}`).sort();
  const expected=Object.entries(plan.dates).flatMap(([day,row])=>
    Object.keys(row.treatments).map(no=>`${day}:${no}`)).sort();
  assert.equal(listed.length,180);
  assert.deepEqual(listed,expected);
  const imageRows=[];
  for(const [day,pages] of [['20261205',2],['20261206',4]])for(let page=1;page<=pages;page++){
    const file=`20261205-06-rain-adjustments-${day}-${page}.svg`;
    assert.ok(notice.body.includes(file),`공지 첨부 누락: ${file}`);
    const svg=fs.readFileSync(new URL(`../assets/notices/${file}`,import.meta.url),'utf8');
    assert.match(svg,/NIMBYRAIL PASSENGER INFORMATION/);
    imageRows.push(...[...svg.matchAll(/<text x="48" y="\d+" class="mono">(\d+)<\/text>/g)]
      .map(match=>`${day.slice(0,4)}-${day.slice(4,6)}-${day.slice(6)}:${match[1]}`));
  }
  assert.deepEqual(imageRows.sort(),expected);
});

test('장거리 남측 단축 왕복은 실제 차량 한 편성씩 이어서 다음 날 재사용한다',()=>{
  const plan=runtime('2026-12-05T18:20:00+09:00').api.rainPlan;
  const firstDay=plan.dates['2026-12-05'],nextDay=plan.dates['2026-12-06'];
  const vehicles=new Set(firstDay.inferredTurnbacks.map(row=>row.vehicle));
  assert.equal(vehicles.size,4);
  for(const [day,rows] of [['2026-12-05',firstDay.inferredTurnbacks],
    ['2026-12-06',nextDay.inferredTurnbacks]]){
    const used=new Set();
    for(const row of rows){
      assert.ok(vehicles.has(row.vehicle),`${day}: 새 차량을 생성하지 않아야 함`);
      assert.ok(!used.has(row.vehicle),`${day}: 같은 차량 동시 중복 운행`);
      used.add(row.vehicle);
      assert.equal(plan.dates[day].partial[row.first].to,'대전');
      assert.equal(plan.dates[day].partial[row.second].from,'대전');
      assert.equal(plan.dates[day].partial[row.first].from,row.origin);
      assert.equal(plan.dates[day].partial[row.second].to,row.origin);
      const [ah,am]=row.arrival.split(':').map(Number),[dh,dm]=row.departure.split(':').map(Number);
      assert.ok((dh*60+dm+(dh<4?1440:0))-(ah*60+am+(ah<4?1440:0))>=5);
    }
  }
});

test('편성 재배정은 회차역·시각·차량 위치를 이어서 무궁화·새마을 운행을 보존한다',()=>{
  const plan=runtime('2026-12-05T18:20:00+09:00').api.rainPlan;
  const fifth=plan.dates['2026-12-05'],sixth=plan.dates['2026-12-06'];
  for(const [day,row] of Object.entries(plan.dates)){
    const used=new Set();
    for(const [vehicle,timeline] of Object.entries(row.vehicleTimelines)){
      let station=timeline.origin,available=-Infinity;
      for(const trip of timeline.trips){
        assert.equal(trip.from,station,`${day}:${vehicle}:${trip.no} 차량 위치`);
        assert.ok(trip.depart-available>=5,`${day}:${vehicle}:${trip.no} 회차시간`);
        assert.ok(trip.arrive>=trip.depart,`${day}:${vehicle}:${trip.no} 시각`);
        assert.ok(!used.has(trip.no),`${day}:${trip.no} 중복 배정`);
        used.add(trip.no);station=trip.to;available=trip.arrive;
      }
      if(timeline.reconstructed){
        assert.equal(station,timeline.origin,`${day}:${vehicle} 기점 복귀`);
        assert.equal(timeline.trips.length%2,0,`${day}:${vehicle} 여객 운행 짝수`);
      }
    }
    for(const pair of row.crossReassignments){
      assert.equal(row.partial[pair.first].from,pair.origin);
      assert.equal(row.partial[pair.first].to,pair.turnback);
      assert.equal(row.partial[pair.second].from,pair.turnback);
      assert.equal(row.partial[pair.second].to,pair.origin);
      assert.ok(row.vehicleTimelines[pair.vehicle].trips.some(trip=>trip.no===pair.first));
      assert.ok(row.vehicleTimelines[pair.vehicle].trips.some(trip=>trip.no===pair.second));
    }
  }
  assert.ok(fifth.crossReassignments.some(row=>row.first==='1195'&&row.second==='1198'&&
    row.turnback==='북청주'));
  assert.equal(fifth.partial['1195'].from,'한강로');
  assert.equal(fifth.partial['1195'].to,'북청주');
  assert.equal(fifth.partial['1197'].from,'대전');
  assert.equal(fifth.partial['1197'].to,'영덕');
  assert.ok(fifth.crossReassignments.some(row=>row.first==='1305'&&row.second==='1366'&&
    row.turnback==='회덕'));
  assert.ok(fifth.crossReassignments.some(row=>row.first==='1363'&&row.second==='1306'&&
    row.turnback==='회덕'));
  assert.ok(sixth.crossReassignments.some(row=>row.first==='1301'&&row.second==='1304'&&
    row.turnback==='회덕'));
  assert.ok(sixth.crossReassignments.some(row=>row.first==='1302'&&row.second==='1303'&&
    row.turnback==='영동'));
});
