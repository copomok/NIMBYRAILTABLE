import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { buildCorridorIndex, blockedLineNames, classifyIncidentWindow, classifyTrain, edgeId, findTurnbackCandidates, generateConservativePlan, physicalEdgeEvidence, proposeShortenedPrefix, resolveLeg, validateConsists, validateEmergencyPlan, validateIncident } from '../js/shared/nimbi_incident_engine.mjs';

test('인게임 선로 출처가 있는 정확 구간만 물리 선로 근거로 인정한다', () => {
  const incident = { line: '시험선', blockedEdges: [edgeId('가', '나')] };
  const route = { id: 'route', line: '시험선', stations: [{ name: '가' }, { name: '나' }],
    segments: [[[0, 0], [1, 1]]], segmentSources: [[123]], representativeKinds: ['exact'], unverifiedSegments: [] };
  assert.equal(physicalEdgeEvidence(incident, { routes: [route] })[0].verified, true);
  assert.equal(physicalEdgeEvidence(incident, { routes: [route] })[0].matches[0].evidenceLevel, 'physical_topology');
  assert.equal(physicalEdgeEvidence(incident, { routes: [{ ...route, representativeKinds: ['representative'] }] })[0].verified, false);
  assert.equal(physicalEdgeEvidence(incident, { routes: [{ ...route, representativeKinds: ['route-confirmed'], routeSegments: [[[0, 0], [1, 1]]] }] })[0].matches[0].evidenceLevel, 'confirmed_service_shape');
  assert.equal(physicalEdgeEvidence(incident, { routes: [{ ...route, representativeKinds: ['route-confirmed'], routeSegments: [[[0, 0], [1, 1]]] }] })[0].verified, false);
  assert.equal(physicalEdgeEvidence(incident, { routes: [{ ...route, segmentSources: [[]] }] })[0].verified, false);
  assert.equal(physicalEdgeEvidence(incident, { routes: [{ ...route, unverifiedSegments: [0] }] })[0].verified, false);
});

test('직접 확인된 표시 선형은 해당 구간에만 선로 근거로 인정하고 출처를 구분한다', () => {
  const edge=edgeId('회덕','대전');
  const route={id:'gyeongbu:0',line:'경부선',stations:[{name:'회덕'},{name:'대전'}],
    representativeKinds:['representative'],segments:[null],segmentSources:[[]],
    displaySegments:[[[127.421396,36.367217],[127.434288,36.331926]]]};
  const incident={id:'rain',type:'폭우',line:'경부선',blockedEdges:[edge],
    occurredAt:'2026-12-05T18:20:00+09:00',reopenAt:'2026-12-06T11:00:00+09:00',
    confirmedDisplayEdges:[edge],displayConfirmation:{by:'user',at:'2026-12-05'}};
  const evidence=physicalEdgeEvidence(incident,{routes:[route]})[0];
  assert.equal(evidence.verified,true);
  assert.equal(evidence.matches[0].evidenceLevel,'user_confirmed_display');
  assert.deepEqual(evidence.matches[0].sourceTrackIds,[]);
  assert.equal(physicalEdgeEvidence({...incident,confirmedDisplayEdges:[]},{routes:[route]})[0].verified,false);
  assert.deepEqual(validateIncident(incident),[]);
  assert.ok(validateIncident({...incident,displayConfirmation:undefined}).includes('invalid_display_confirmation'));
});

const map = buildCorridorIndex({ branch: { name: '시험선', routes: [{ stations: [{ n: '가' }, { n: '나' }, { n: '다' }] }] } });
const train = (no, stops) => ({ no, line: '시험선', grade: '무궁화', stops });
const stop = (s, arr, dep) => ({ s, arr, dep });

test('노선 경로의 중간 역간 폐쇄를 직접 경유로 판정한다', () => {
  const blocked = new Set([edgeId('나', '다')]);
  assert.deepEqual([...blockedLineNames(blocked, map)], ['시험선']);
  assert.equal(resolveLeg('가', '다', ['시험선'], map).state, 'resolved');
  assert.equal(classifyTrain(train('1', [stop('가', null, '5:00'), stop('다', '6:00', null)]), blocked, map).status, 'affected');
  assert.equal(classifyTrain(train('2', [stop('가', null, '5:00'), stop('나', '5:30', null)]), blocked, map).status, 'unaffected');
  assert.equal(classifyTrain({ ...train('3', [stop('가', null, '5:00'), stop('미상', '6:00', null)]), line: '시험선' }, blocked, map).status, 'review_required');
});

test('분기 경로가 모호하면 한 갈래가 차단되어도 열차를 임의로 운휴시키지 않는다', () => {
  const branches = buildCorridorIndex({ branch: { name: '시험선', routes: [
    { stations: ['가', '나', '다'] }, { stations: ['가', '라', '다'] },
  ] } });
  const decision = classifyTrain(train('1', [stop('가', null, '9:00'), stop('다', '10:00', null)]), new Set([edgeId('나', '다')]), branches);
  assert.equal(decision.status, 'review_required');
  assert.equal(decision.firstBlockedLeg, -1);
});

test('모든 분기 대안이 차단 구간 밖이면 불필요한 운행 보류를 하지 않는다', () => {
  const branches = buildCorridorIndex({ branch: { name: '시험선', routes: [
    { stations: ['가', '나', '다', '라'] }, { stations: ['가', '마', '다'] },
  ] } });
  const decision = classifyTrain(train('2', [stop('가', null, '9:00'), stop('다', '10:00', null)]),
    new Set([edgeId('다', '라')]), branches);
  assert.equal(decision.status, 'unaffected');
  assert.equal(decision.unresolvedLegs[0].reason, 'ambiguous');
  assert.equal(decision.unresolvedLegs[0].possibleBlocked, false);
});

test('경북순환의 장수역은 전북 역으로 합쳐지지 않는다', () => {
  const context={};vm.createContext(context);
  for(const file of ['nimbi_rail_data.js','nimbi_homonyms.js'])
    vm.runInContext(fs.readFileSync(new URL(`../data/${file}`,import.meta.url),'utf8'),context);
  const station=vm.runInContext("ALL_TRAINS.find(t=>t.no==='4451').stops.find(s=>s.s.includes('장수')).s",context);
  assert.equal(station,'장수');
});

test('통과역의 숫자 도착 시각과 인접 정차 시각으로 폐쇄 전후를 구분한다', () => {
  const incident={occurredAt:'2026-12-05T18:20:00+09:00',reopenAt:'2026-12-06T11:00:00+09:00'};
  const decision={status:'affected',firstBlockedLeg:1,blockedLegs:[1]};
  const before={stops:[{s:'서울',dep:'10:00'},{s:'대전',arr:'11:47',dep:'11:48'},
    {s:'회덕',arr:'통과',dep:null},{s:'서청주',arr:'12:07'}]};
  const during={stops:[{s:'서울',dep:'19:45'},{s:'회덕',arr:'21:05',dep:'통과'},
    {s:'대전',arr:'21:08',dep:'21:09'}]};
  assert.equal(classifyIncidentWindow(before,decision,incident),'already_clear');
  assert.equal(classifyIncidentWindow(during,decision,incident),'restricted');
});

test('회차 후보는 노선 순서를 따르며 물리 회차 확정으로 오인하지 않는다', () => {
  const trains = [train('1', [stop('가', null, '8:00'), stop('다', '9:00', null)])];
  const incident = { line: '시험선', blockedEdges: [edgeId('나', '다')] };
  const candidates = findTurnbackCandidates({ trains, incident, byLine: map, designated: ['나'] });
  assert.deepEqual(candidates.before.map(item => item.stationId), ['나', '가']);
  assert.deepEqual(candidates.after.map(item => item.stationId), ['다']);
  assert.equal(candidates.before[0].evidence, 'designated_only');
  assert.ok(candidates.before.every(item => item.physicalTurnConfirmed === false));
});

test('편성 검증은 원 기점·짝수 횟수·역 연속성·5분 회차를 강제한다', () => {
  const trains = [
    train('1', [stop('가', null, '5:00'), stop('다', '6:00', null)]),
    train('2', [stop('다', null, '6:05'), stop('가', '7:00', null)]),
  ];
  const sets = [{ id: 'A', seq: ['1', '2'] }];
  assert.equal(validateConsists(trains, sets).valid, true);
  const changed = new Map([['2', train('2', [stop('나', null, '6:04'), stop('가', '7:00', null)])]]);
  assert.deepEqual(validateConsists(trains, sets, changed).defects.map(x => x.code).sort(), ['short_turn', 'vehicle_teleport']);
});

test('복구는 4~24시간 사이에서만 허용한다', () => {
  const incident = { id: 'x', type: '장애', occurredAt: '2026-12-05T10:00:00+09:00', reopenAt: '2026-12-05T18:00:00+09:00', blockedEdges: [edgeId('가', '나')] };
  assert.deepEqual(validateIncident(incident), []);
  assert.deepEqual(validateIncident({ ...incident, reopenAt: '2026-12-05T12:00:00+09:00' }), ['recovery_out_of_range']);
});

test('사고 전 통과·차단 중 통과·복구 후 통과를 구분한다', () => {
  const incident = { occurredAt: '2026-12-05T10:00:00+09:00', reopenAt: '2026-12-05T18:00:00+09:00' };
  const decision = { status: 'affected', firstBlockedLeg: 0 };
  const trip = (from, to) => train('1', [stop('가', null, from), stop('나', to, null)]);
  assert.equal(classifyIncidentWindow(trip('9:30', '9:50'), decision, incident), 'already_clear');
  assert.equal(classifyIncidentWindow(trip('17:50', '18:05'), decision, incident), 'restricted');
  assert.equal(classifyIncidentWindow(trip('18:00', '18:20'), decision, incident), 'after_reopen');
});

test('구간 단축 후보는 차단 선로 전 원래 정차역에서만 끝난다', () => {
  const incident={occurredAt:'2026-12-05T10:00:00+09:00',reopenAt:'2026-12-05T18:00:00+09:00'};
  const decision={status:'affected',firstBlockedLeg:1,blockedLegs:[1]};
  const original=train('3',[stop('가',null,'10:30'),stop('나','10:45','10:46'),stop('다','11:00',null)]);
  const candidate=proposeShortenedPrefix(original,decision,incident);
  assert.equal(candidate.to,'나');
  assert.deepEqual(candidate.retainedStops,original.stops.slice(0,2));
  assert.equal(candidate.requiresTurnbackVerification,true);
  assert.equal(proposeShortenedPrefix(train('4',[stop('나',null,'10:30'),stop('다','11:00',null)]),
    {status:'affected',firstBlockedLeg:0,blockedLegs:[0]},incident),null);
});

test('04:00 운행일과 자정 이후 통과를 실제 날짜로 판정한다', () => {
  const incident = { occurredAt: '2026-12-05T23:00:00+09:00', reopenAt: '2026-12-06T05:00:00+09:00' };
  const decision = { status: 'affected', firstBlockedLeg: 0, blockedLegs: [0] };
  const trip = (from, to) => train('1', [stop('가', null, from), stop('나', to, null)]);
  assert.equal(classifyIncidentWindow(trip('23:40', '0:20'), decision, incident), 'restricted');
  assert.equal(classifyIncidentWindow(trip('0:30', '1:00'), decision, incident), 'restricted');
  assert.equal(classifyIncidentWindow(trip('29:00', '29:20'), decision, incident), 'after_reopen');
  assert.equal(classifyIncidentWindow(trip('22:00', '22:30'), decision, incident), 'already_clear');
});

test('확정 편성 내 조정 열차는 차량 위치를 유지하는 최소 운휴 조합을 찾는다', () => {
  const trains = [
    train('1', [stop('가', null, '8:00'), stop('다', '9:00', null)]),
    train('2', [stop('다', null, '9:10'), stop('가', '10:00', null)]),
    train('3', [stop('가', null, '11:00'), stop('나', '11:20', '11:21'), stop('다', '11:40', null)]),
    train('4', [stop('다', null, '17:00'), stop('가', '18:00', null)]),
  ];
  const incident = { id: 'test', type: '선로 장애', occurredAt: '2026-12-05T10:30:00+09:00', reopenAt: '2026-12-05T16:30:00+09:00', blockedEdges: [edgeId('나', '다')] };
  const result = generateConservativePlan({ trains, incident, byLine: map, rotationSets: [{ id: '편성', seq: ['1', '2', '3', '4'] }] });
  assert.equal(result.valid, true);
  assert.deepEqual(result.entries.map(entry => entry.disposition), ['completed', 'completed', 'cancelled', 'cancelled']);
  assert.deepEqual(result.entries.filter(entry => entry.reason).map(entry => entry.reason), ['blocked_track', 'vehicle_link']);
});

test('운행 계획은 누락·사고 구간 침범·편성 결함이 있으면 확정할 수 없다', () => {
  const incident = { id: 'x', type: '장애', occurredAt: '2026-12-05T10:00:00+09:00', reopenAt: '2026-12-05T18:00:00+09:00', blockedEdges: [edgeId('나', '다')] };
  const trains = [train('1', [stop('가', null, '11:00'), stop('나', '11:10', '11:11'), stop('다', '11:20', null)]), train('2', [stop('다', null, '11:30'), stop('가', '12:00', null)])];
  const base = { trains, incident, byLine: map, rotationSets: [{ id: '편성', seq: ['1', '2'] }] };
  const missing = validateEmergencyPlan({ ...base, entries: [{ no: '1', disposition: 'normal' }] });
  assert.ok(missing.defects.some(x => x.code === 'missing_disposition'));
  assert.ok(missing.defects.some(x => x.code === 'blocked_normal_service'));
  const adjusted = validateEmergencyPlan({ ...base, entries: [
    { no: '1', disposition: 'shortened', stops: trains[0].stops.slice(0, 2) },
    { no: '2', disposition: 'cancelled' },
  ] });
  assert.equal(adjusted.valid, false);
  assert.ok(adjusted.defects.some(x => x.code === 'odd_passenger_trips'));
});

test('물리 선로 근거를 제공한 계획은 표시용 선형만 있는 차단 구간을 확정하지 않는다', () => {
  const incident = { id: 'x', type: '장애', line: '시험선', occurredAt: '2026-12-05T10:00:00+09:00',
    reopenAt: '2026-12-05T18:00:00+09:00', blockedEdges: [edgeId('나', '다')] };
  const trains = [train('1', [stop('가', null, '8:00'), stop('다', '9:00', null)])];
  const routes = [{ id: 'display', line: '시험선', stations: [{ name: '나' }, { name: '다' }],
    representativeKinds: ['representative'], segmentSources: [[]], segments: [null] }];
  const result = validateEmergencyPlan({ trains, incident, byLine: map, rotationSets: [],
    entries: [{ no: '1', disposition: 'completed' }], mainlineMap: { routes } });
  assert.equal(result.valid, false);
  assert.ok(result.defects.some(defect => defect.code === 'unverified_physical_edge'));
});

test('가짜 단축 경로와 사고 전 완료 운행의 소급 취소는 거부한다', () => {
  const incident = { id: 'x', type: '장애', line: '시험선', occurredAt: '2026-12-05T10:00:00+09:00', reopenAt: '2026-12-05T18:00:00+09:00', blockedEdges: [edgeId('나', '다')] };
  const trains = [train('1', [stop('가', null, '8:00'), stop('나', '8:30', '8:31'), stop('다', '9:00', null)])];
  const result = validateEmergencyPlan({ trains, incident, byLine: map, rotationSets: [], entries: [
    { no: '1', disposition: 'shortened', stops: [stop('가', null, '8:00'), stop('다', '9:00', null)] },
  ] });
  assert.ok(result.defects.some(item => item.code === 'past_trip_changed'));
  assert.ok(result.defects.some(item => item.code === 'invented_or_reordered_route'));
});

test('실제 시간표 2026-12-05 회인~수한 사고의 전 열차 분류는 누락이 없다', () => {
  const report = JSON.parse(execFileSync(process.execPath, [new URL('../tools/incident_dry_run.mjs', import.meta.url).pathname], { encoding: 'utf8' }));
  assert.equal(report.totals.trains, report.totals.affected + report.totals.uncertain + report.totals.unaffected);
  assert.equal(report.trainDecisions.length, report.totals.trains);
  assert.equal(report.uncertain.length, report.totals.uncertain);
  assert.equal(new Set(report.trainDecisions.map(row => row.no)).size, report.totals.trains);
  assert.equal(report.totals.affected, 20);
  assert.equal(report.totals.restrictedDuringClosure, 8);
  for(const no of ['1893','1895','1896'])assert.equal(report.affected.find(row=>row.no===no)?.incidentWindow,'restricted');
  assert.ok(report.conservativeDraft.changedTrains.some(row=>row.no==='1898'&&row.reason==='vehicle_link'));
  assert.ok(report.affected.every(row => row.status === 'affected'));
  assert.equal(report.rotation.valid, true);
  assert.equal(report.conservativeDraft.valid, true);
  assert.equal(report.physicalEvidence.length, 1);
  assert.equal(report.physicalEvidence[0].verified, true);
  assert.equal(report.physicalEvidence[0].sourceVersion, '9ef9cd8bec9a773e43830e11d07ea7a2f3b1206f4faa7b374e5e08adbbf61530');
  assert.deepEqual(report.physicalEvidence[0].matches[0].sourceTrackIds, [10157, 10159, 10160]);
  assert.equal(report.publication.allowed, true);
  assert.ok(Object.values(report.publication.checks).every(Boolean));
});

test('보은선 선로를 공유하는 서울–보은 열차도 노선 표기와 관계없이 운휴한다', () => {
  const report=JSON.parse(execFileSync(process.execPath,[new URL('../tools/incident_dry_run.mjs',import.meta.url).pathname],{encoding:'utf8'}));
  const directlyRestricted=new Set(report.affected.filter(row=>row.incidentWindow==='restricted').map(row=>row.no));
  const cancelled=new Set(report.conservativeDraft.changedTrains.map(row=>row.no));
  for(const no of ['1893','1895','1896']){
    assert.ok(directlyRestricted.has(no));
    assert.ok(cancelled.has(no));
  }
  for(const no of directlyRestricted)assert.ok(cancelled.has(no),`차단 중 운행 ${no} 누락`);
});

test('회덕–대전 18:20 폭우 Shadow는 두 영업일과 구간 단축 후보를 분리한다', () => {
  const report=JSON.parse(execFileSync(process.execPath,[new URL('../tools/incident_rain_shadow.mjs',import.meta.url).pathname],{encoding:'utf8'}));
  assert.equal(report.durationMinutes,1000);
  assert.deepEqual(report.between,['회덕','대전']);
  assert.equal(report.from,'2026-12-05T18:20:00+09:00');
  assert.equal(report.counts.timetableInstances,3814);
  assert.equal(report.counts.directlyAffected,344);
  assert.equal(report.counts.restrictedDuringClosure,98);
  assert.ok(report.segments.every(row=>row.physicalVerified));
  assert.ok(report.segments.every(row=>row.directStopPairAudit.missed.length===0));
  assert.equal(report.segments[0].closureEntryCounts.approaching_blocked_leg,12);
  assert.equal(report.segments[0].approachingTrainKeys.length,12);
  assert.equal(report.segments[0].partialCandidates.length,42);
  assert.equal(report.segments[1].partialCandidates.length,34);
  assert.equal(report.segments[0].rotationCompatiblePartialPairs.length,6);
  assert.equal(report.segments[1].rotationCompatiblePartialPairs.length,6);
  for(const segment of report.segments)for(const pair of segment.rotationCompatiblePartialPairs){
    assert.equal(pair.first.to,pair.second.from);
    assert.equal(pair.verified.continuousConsist,true);
    assert.equal(pair.verified.noBlockedEdge,true);
    assert.equal(pair.requiresTurnbackVerification,true);
  }
  for(const segment of report.segments){
    assert.equal(segment.treatments.length,1907);
    const treatments=new Map(segment.treatments.map(row=>[row.trainKey,row.disposition]));
    assert.equal(treatments.size,1907);
    for(const key of segment.restrictedTrainKeys)assert.notEqual(treatments.get(key),'normal');
    assert.equal(segment.treatmentCounts.route_review||0,0);
    assert.equal(segment.treatmentCounts.time_review||0,0);
  }
  const decisions=JSON.parse(execFileSync(process.execPath,[new URL('../tools/incident_dry_run.mjs',import.meta.url).pathname,
    '--line=경부선','--between=회덕,대전','--confirm-display-edge=user',
    '--start=2026-12-05T18:20:00+09:00','--reopen=2026-12-06T04:00:00+09:00'],{encoding:'utf8'}));
  assert.equal(decisions.uncertain.length,0);
  assert.equal(decisions.trainDecisions.find(row=>row.no==='501').status,'unaffected');
  assert.equal(decisions.trainDecisions.find(row=>row.no==='1151').status,'unaffected');
  assert.equal(decisions.trainDecisions.find(row=>row.no==='4451').status,'unaffected');
  assert.equal(decisions.trainDecisions.find(row=>row.no==='4451').gameEvidence?.safe,true);
  assert.equal(decisions.trainDecisions.filter(row=>row.status==='review_required').length,0);
  for(const segment of report.segments)for(const candidate of segment.partialCandidates){
    assert.notEqual(candidate.to,candidate.originalTo);
    assert.equal(candidate.retainedStops.at(-1),candidate.to);
    assert.equal(candidate.requiresTurnbackVerification,true);
  }
  assert.equal(report.segments[0].publishable,false);
  assert.equal(report.segments[1].publishable,false);
  assert.equal(report.publishable,false);
  assert.ok(report.segments[0].unresolvedRestrictedTrainKeys.length>0);
  const keys=report.segments.flatMap(row=>row.affectedTrainKeys);
  assert.equal(new Set(keys).size,keys.length);
});

test('병천역 사고 Dry Run은 선로·편성 근거가 없으면 확정하지 않는다', () => {
  const report = JSON.parse(execFileSync(process.execPath, [new URL('../tools/incident_dry_run.mjs', import.meta.url).pathname,
    '--line=경부선', '--between=병천,북청주'], { encoding: 'utf8' }));
  assert.equal(report.totals.trains, report.totals.affected + report.totals.uncertain + report.totals.unaffected);
  assert.ok(report.totals.affected > 0);
  assert.equal(report.publication.checks.routesClassified,true);
  assert.equal(report.uncertain.length, report.totals.uncertain);
  assert.ok(report.conservativeDraft.defects.length > 100);
  assert.ok(report.conservativeDraft.defects.some(defect => defect.code === 'unverified_physical_edge'));
  assert.ok(report.totals.noConfirmedRotationAffected > 0);
  assert.equal(report.conservativeDraft.valid, false);
  assert.ok(report.conservativeDraft.defects.length);
  assert.equal(report.physicalEvidence[0].verified, false);
  assert.equal(report.physicalEvidence[0].matches[0].kind, 'representative');
  assert.equal(report.publication.checks.physicalEdgesVerified, false);
  assert.equal(report.publication.allowed, false);
});

test('보은선 인접 검증 구간은 통과하고 운행 중 차량 위치가 불명확한 다른 노선은 확정하지 않는다', () => {
  const run=(line,between)=>JSON.parse(execFileSync(process.execPath,
    [new URL('../tools/incident_dry_run.mjs',import.meta.url).pathname,`--line=${line}`,`--between=${between}`],{encoding:'utf8'}));
  const neighbor=run('보은선','문의,회인');
  assert.equal(neighbor.physicalEvidence[0].verified,true);
  assert.equal(neighbor.publication.allowed,true);
  const unrelated=run('소백선','장수(전북),남산서');
  assert.equal(unrelated.physicalEvidence[0].verified,true);
  assert.equal(unrelated.publication.allowed,false);
  assert.ok(unrelated.conservativeDraft.defects.some(defect=>defect.code==='in_progress_vehicle_location_unknown'));
});
