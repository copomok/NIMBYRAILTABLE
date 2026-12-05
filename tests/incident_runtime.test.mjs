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
  vm.runInContext(fs.readFileSync(new URL('../data/nimbi_rain_plan.js',import.meta.url),'utf8'),context);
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
  assert.match(delay, /function _simState\(t,travelDate\)\{\s*if\(window\.NIMBI_INCIDENT\?\.isCancelled/);
  assert.match(delay, /effectiveSequence\(r\.seq\)/);
  assert.match(app, /const incidentSequence=conf&&window\.NIMBI_INCIDENT\?\.effectiveSequence\(conf\.seq\)/);
  assert.match(operations, /\['incident','비상운행'\]/);
  assert.match(operations, /<h2>\$\{E\(event\.line\)\} \$\{E\(between\)\}<\/h2>/);
  assert.doesNotMatch(operations, /<h2>보은선 회인–수한<\/h2>/);
  assert.match(operations, /rainShadow/);
  assert.match(operations, /운행 보류 및 예매 제한합니다/);
});

test('회덕–대전 폭우는 18:20부터 미확정 열차를 보수적으로 제한한다', () => {
  const api=runtime('2026-12-05T18:20:00+09:00').api;
  const report=JSON.parse(execFileSync(process.execPath,[new URL('../tools/incident_rain_shadow.mjs',import.meta.url).pathname],{encoding:'utf8'}));
  assert.equal(api.rainShadow.occurredAt,'2026-12-05T18:20:00+09:00');
  assert.equal(api.rainShadow.reopenedAt,'2026-12-06T11:00:00+09:00');
  assert.equal(api.rainShadow.mode,'safety_hold');
  assert.equal(api.rainShadow.id,report.id);
  assert.equal(api.rainShadow.restrictedDuringClosure,report.counts.restrictedDuringClosure);
  assert.equal(api.rainShadow.partialCandidates,report.segments.reduce((sum,row)=>sum+row.partialCandidates.length,0));
  assert.equal(api.rainShadow.rotationCompatiblePairs,report.segments.reduce((sum,row)=>sum+row.rotationCompatiblePartialPairs.length,0));
  assert.equal(api.isCancelled({no:'120'},'2026-12-05'),true);
  assert.equal(api.isCancelled({no:'1424'},'2026-12-05'),true);
  assert.equal(api.isCancelled({no:'1402'},'2026-12-06'),true);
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
    for(const no of Object.keys(row.treatments))
      assert.equal(api.isCancelled({no},date),true,`${date}:${no} must be held`);
  }
});

test('폭우 Shadow 전수 검토표는 날짜별 상태와 부분 운행 후보를 재현한다', () => {
  assert.match(execFileSync(process.execPath,[new URL('../tools/build_rain_shadow_data.mjs',import.meta.url).pathname,'--check'],
    {encoding:'utf8'}),/Verified 3814 dated train audits/);
  const context={setInterval(){}};context.window=context;vm.createContext(context);
  vm.runInContext(fs.readFileSync(new URL('../data/nimbi_rain_plan.js',import.meta.url),'utf8'),context);
  vm.runInContext(source,context);
  const plan=context.NIMBI_INCIDENT.rainPlan;
  assert.equal(plan.from,'2026-12-05T18:20:00+09:00');
  assert.equal(plan.status,'shadow');
  assert.equal(Object.keys(plan.dates['2026-12-05'].partial).length,8);
  assert.equal(Object.keys(plan.dates['2026-12-06'].partial).length,10);
  assert.equal(plan.dates['2026-12-05'].treatments['120'],'held_location_review');
  assert.equal(plan.dates['2026-12-05'].treatments['1424'],'shortened_prefix_candidate');
  assert.equal(plan.dates['2026-12-06'].treatments['1405'],'shortened_suffix_candidate');
  const page=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(page.indexOf('nimbi_rain_plan.js')<page.indexOf('nimbi_incident_plan.js'));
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
