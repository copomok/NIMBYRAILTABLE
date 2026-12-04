import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { buildCorridorIndex, blockedLineNames, classifyIncidentWindow, classifyTrain, edgeId, resolveLeg, validateConsists, validateEmergencyPlan, validateIncident } from '../js/shared/nimbi_incident_engine.mjs';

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

test('실제 시간표 2026-12-05 회인~수한 사고의 전 열차 분류는 누락이 없다', () => {
  const report = JSON.parse(execFileSync(process.execPath, [new URL('../tools/incident_dry_run.mjs', import.meta.url).pathname], { encoding: 'utf8' }));
  assert.equal(report.totals.trains, report.totals.affected + report.totals.uncertain + report.totals.unaffected);
  assert.equal(report.trainDecisions.length, report.totals.trains);
  assert.equal(new Set(report.trainDecisions.map(row => row.no)).size, report.totals.trains);
  assert.equal(report.totals.affected, 12);
  assert.equal(report.totals.restrictedDuringClosure, 5);
  assert.ok(report.affected.every(row => row.status === 'affected'));
  assert.equal(report.rotation.valid, true);
  assert.equal(report.conservativeDraft.valid, true);
  assert.equal(report.publication.allowed, false);
});

test('병천역 사고 Dry Run은 근거 없는 열차를 검토 대상으로 남기고 확정하지 않는다', () => {
  const report = JSON.parse(execFileSync(process.execPath, [new URL('../tools/incident_dry_run.mjs', import.meta.url).pathname,
    '--line=경부선', '--between=병천,북청주'], { encoding: 'utf8' }));
  assert.equal(report.totals.trains, report.totals.affected + report.totals.uncertain + report.totals.unaffected);
  assert.ok(report.totals.affected > 0);
  assert.ok(report.totals.uncertain > 0);
  assert.ok(report.totals.noConfirmedRotationAffected > 0);
  assert.equal(report.conservativeDraft, null);
  assert.equal(report.publication.allowed, false);
});
