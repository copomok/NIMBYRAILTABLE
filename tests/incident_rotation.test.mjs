import test from 'node:test';
import assert from 'node:assert/strict';
import {optimizeIncidentRotation} from '../js/shared/nimbi_incident_rotation.mjs';

const trip=(no,normal,options,mustOperate=false)=>({no,normal,mustOperate,
  options:[normal,...options,{status:'cancelled',operated:false}]});
const run=(status,from,to,depart,arrive)=>({status,operated:true,from,to,depart,arrive});

test('첫 왕복을 취소해도 뒤의 왕복은 같은 편성으로 정상 운행한다',()=>{
  const trips=[
    trip('1',run('normal','서울','대전','5:00','7:00'),[]),
    trip('2',run('normal','대전','서울','7:20','9:20'),[]),
    trip('3',run('normal','서울','대전','10:00','12:00'),[run('shortened_prefix','서울','회덕','10:00','11:50')]),
    trip('4',run('normal','대전','서울','12:20','14:20'),[run('shortened_suffix','회덕','서울','12:30','14:20')]),
    trip('5',run('normal','서울','대전','15:00','17:00'),[]),
    trip('6',run('normal','대전','서울','17:20','19:20'),[]),
  ];
  // First pair cannot run while the line is closed, but the next short pair
  // and post-recovery full pair can share the original vehicle.
  trips[0].options=trips[0].options.filter(x=>!x.operated);
  trips[1].options=trips[1].options.filter(x=>!x.operated);
  trips[2].options=trips[2].options.filter(x=>x.status!=='normal');
  trips[3].options=trips[3].options.filter(x=>x.status!=='normal');
  const plan=optimizeIncidentRotation({id:'서울-대전 3왕복',trips});
  assert.equal(plan.operated,4);
  assert.deepEqual(plan.actions.map(x=>x.status),['cancelled','cancelled',
    'shortened_prefix','shortened_suffix','normal','normal']);
  assert.equal(plan.finalStation,'서울');
});

test('남측 기점 열차는 대전 단축 왕복을 운행하고 차량을 부산으로 돌려보낸다',()=>{
  const trips=[trip('11',run('normal','부산','서울','5:00','10:00'),
    [run('shortened_prefix','부산','대전','5:00','7:00')]),
    trip('12',run('normal','서울','부산','10:30','15:00'),
      [run('shortened_suffix','대전','부산','7:20','9:20')])];
  for(const row of trips)row.options=row.options.filter(x=>x.status!=='normal');
  const plan=optimizeIncidentRotation({id:'부산기점 새마을',trips});
  assert.equal(plan.operated,2);
  assert.deepEqual(plan.actions.map(x=>x.status),['shortened_prefix','shortened_suffix']);
  assert.equal(plan.finalStation,'부산');
});

test('회차 5분 미만이거나 차량을 순간이동시키는 조합은 거부한다',()=>{
  const trips=[trip('21',run('normal','서울','대전','8:00','10:00'),
    [run('shortened_prefix','서울','회덕','8:00','9:50')]),
    trip('22',run('normal','대전','서울','10:10','12:10'),
      [run('shortened_suffix','회덕','서울','9:54','12:10')])];
  for(const row of trips)row.options=row.options.filter(x=>x.status!=='normal');
  const plan=optimizeIncidentRotation({id:'회차 부족',trips});
  assert.equal(plan.operated,0);
  assert.deepEqual(plan.actions.map(x=>x.status),['cancelled','cancelled']);
});

test('전날 서울이 아닌 대전에 남은 차량은 대전 출발 왕복만 선택한다',()=>{
  const trips=[trip('31',run('normal','서울','대전','5:00','7:00'),[]),
    trip('32',run('normal','대전','서울','7:20','9:20'),[]),
    trip('33',run('normal','대전','부산','11:00','13:00'),[]),
    trip('34',run('normal','부산','대전','13:20','15:20'),[])];
  const plan=optimizeIncidentRotation({id:'전날 대전 유치',trips,startingStation:'대전'});
  assert.equal(plan.origin,'대전');
  assert.equal(plan.operated,2);
  assert.deepEqual(plan.actions.map(x=>x.status),['cancelled','cancelled','normal','normal']);
});
