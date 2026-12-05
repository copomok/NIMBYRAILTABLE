import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {activeScheduledIncident,auditAutomaticIncident,scheduledMajorIncidents,
  splitIncidentServiceDays} from '../js/shared/nimbi_incident_auto.mjs';
import {edgeId} from '../js/shared/nimbi_incident_engine.mjs';

test('대형 사고 추첨은 사용자 접속과 무관하게 결정적이며 최소 180일 간격이다',()=>{
  const until='2066-12-31T23:59:59+09:00';
  const a=scheduledMajorIncidents(until),b=scheduledMajorIncidents(until);
  assert.deepEqual(a,b);
  assert.ok(a.length>30&&a.length<60,`unexpected 40-year count ${a.length}`);
  for(let i=0;i<a.length;i++){
    const from=Date.parse(a[i].occurredAt),to=Date.parse(a[i].reopenAt);
    assert.ok(to-from>=4*3600000&&to-from<=24*3600000);
    if(i)assert.ok(from-Date.parse(a[i-1].reopenAt)>=180*86400000);
    assert.deepEqual(activeScheduledIncident(new Date(from+60000)),a[i]);
  }
});

test('04시를 넘긴 사고는 영업일별로 같은 사건을 분할한다',()=>{
  const rows=splitIncidentServiceDays({occurredAt:'2028-01-03T23:00:00+09:00',
    reopenAt:'2028-01-04T07:00:00+09:00'});
  assert.deepEqual(rows.map(row=>row.serviceDay),['2028-01-03','2028-01-04']);
  assert.equal(rows[0].to,'2028-01-04T04:00:00+09:00');
  assert.equal(rows[1].from,rows[0].to);
});

test('자동 초안은 입증된 선로와 회차역에서만 접근 중 열차를 단축한다',()=>{
  const event={id:'test',type:'선로 시설 장애',line:'경부선',between:['B','C'],
    blockedEdges:[edgeId('B','C')],occurredAt:'2028-01-03T06:10:00+09:00',
    reopenAt:'2028-01-03T10:10:00+09:00'};
  const trains=[{no:1,grade:'무궁화호',line:'경부선',stops:[
    {s:'A',dep:'6:00',p:1},{s:'B',arr:'6:20',dep:'6:21',p:1},{s:'C',arr:'7:00',p:1}]},
  {no:2,grade:'무궁화호',line:'경부선',stops:[{s:'B',dep:'8:00',p:1},{s:'A',arr:'8:30',p:1}]}];
  const mapLines={main:{name:'경부선',routes:[{stations:['A','B','C']}]}};
  const mainlineMap={source:{sourceVersion:'test'},routes:[{id:'main',line:'경부선',
    stations:['A','B','C'],representativeKinds:['exact','exact'],
    segments:[[[0,0],[1,1]],[[1,1],[2,2]]],segmentSources:[[1],[2]]}]};
  const audit=auditAutomaticIncident({event,trains,mapLines,mainlineMap});
  assert.deepEqual(audit.issues,[]);
  assert.equal(audit.days[0].treatments['1'],'shortened_prefix');
  assert.equal(audit.days[0].partial['1'].to,'B');
  assert.equal(audit.operationallyApproved,false);
  const unknown=auditAutomaticIncident({event,trains,mapLines,mainlineMap:{routes:[]}});
  assert.ok(unknown.issues.includes('unverified_track'));
});

test('실제 첫 자동 사고도 전 열차·선로를 재현 가능하게 감사한다',()=>{
  const text=execFileSync(process.execPath,[new URL('../tools/auto_incident_shadow.mjs',import.meta.url).pathname,
    '--at=2027-08-22T06:00:00+09:00'],{encoding:'utf8',maxBuffer:8*1024*1024});
  const audit=JSON.parse(text);
  assert.equal(audit.event.line,'호남선');
  assert.equal(audit.auditCount,1907);
  assert.equal(audit.affectedCount,99);
  assert.deepEqual(audit.issues,[]);
  assert.equal(audit.operationallyApproved,false);
});
