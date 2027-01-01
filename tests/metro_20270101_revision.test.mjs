import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
const html=fs.readFileSync('index.html','utf8');
function load(revision){
  const c=vm.createContext({console,setInterval:()=>{}});c.window=c;
  for(const [,file] of html.matchAll(/<script[^>]+src="(data\/[\w.-]+\.js)/g)){
    if(file==='data/nimbi_metro_20270101_update.js'&&!revision)continue;
    vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file});
    if(file==='data/nimbi_incident_plan.js')break;
  }
  return {c,...vm.runInContext('({lines:METRO_LINES,sched:METRO_SCHED,geo:METRO_GEO,stations:STATION_DB,platforms:PLATFORM_DB,dirs:METRO_PLATFORM_DIRECTIONS.lines,revision:globalThis.NIMBI_METRO_JANUARY_REVISION})',c)};
}
const baseline=load(false),data=load(true),r=data.revision;
const expected={교하선:[26,141],충청선:[23,104],청주선:[15,134],노원선:[34,101],동부선:[24,162],서산선:[35,92],강남선:[27,171],남북선:[26,168],인천종단선:[26,200]};
const names=Object.keys(r.lines);
const val=v=>JSON.parse(JSON.stringify(v));
const line=name=>data.lines.find(l=>l.name===name);
const arrEqual=(a,b)=>assert.deepEqual(val(a),val(b));
const clockWrap=x=>((x%1440)+1440)%1440;

test('active exact exports have seven identical service days, no estimated terminals',()=>{
  assert.equal(r.source.clockOffsetSeconds,28800);
  assert.equal(r.source.clockValidatedAgainstUnchangedPairs,75);
  assert.equal(r.source.modelVersion,246);
  assert.ok(names.length);
  for(const name of names){
    const [n,t]=expected[name],revision=r.lines[name],sched=data.sched[name];
    assert.equal(revision.stations,n,name);assert.equal(revision.trips,t,name);assert.equal(sched.t.length,t,name);
    assert.equal(sched.c.length,t,name);assert.equal(new Set(sched.s).size,n,name);
    for(const s of revision.summary){assert.equal(s.terminalUnresolved,0,name);assert.ok(s.counts.every(v=>v===s.counts[0]),name);assert.ok(s.missingPerDay.every(v=>v===0)&&s.extraPerDay.every(v=>v===0),name);}
  }
  assert.equal(data.sched.경춘선,undefined,'unassigned draft must not have departures');
  assert.ok(!data.lines.some(l=>l.name==='경춘선'));
  if(names.includes('강남선')){assert.equal(data.sched.춘천선,undefined);assert.equal(line('강남선').to,'퇴계원');}
});
test('all new scheduled stop pairs lie on the same source line ordered route',()=>{
  for(const name of names){
    const s=data.sched[name],routes=r.lineRouteIds[name];
    const edges=new Set(routes.flatMap(route=>route.stations.slice(1).flatMap((a,i)=>[`${route.stations[i]}|${a}`,`${a}|${route.stations[i]}`])));
    for(const trip of s.t){
      assert.ok(trip.length>=6&&trip.length%3===0,name);
      for(let i=0;i<trip.length;i+=3){const [a,d,k]=trip.slice(i,i+3);assert.ok(Number.isInteger(k)&&k>=0&&k<s.s.length,name);assert.ok(Number.isInteger(a)&&a>=0&&a<1440&&Number.isInteger(d)&&d>=0&&d<1440,name);if(clockWrap(d-a)>=180){assert.equal(name,'서산선');assert.equal(s.s[k],'서산');assert.equal(clockWrap(d-a),205);if(i+3<trip.length)assert.equal(s.s[trip[i-1]],s.s[trip[i+5]],'long layover must be exact turnback');else assert.equal(s.s[trip[i+2]],'서산','long layover at source-recorded terminal');}
        if(i){const prev=s.s[trip[i-1]],n=s.s[k];assert.ok(edges.has(prev+'|'+n),`${name} ${prev}→${n}`);assert.ok(clockWrap(a-trip[i-2])<180,`${name} ${prev}→${n} temporal discontinuity`);}
      }
    }
  }
});
test('all source station identities, actual coordinates and route arrays agree',()=>{
  const source=data.c.NIMBI_CURRENT_GEO_MAP;
  const sById=new Map(source.stations.map(s=>[String(s.id),s]));
  for(const name of names){
    for(const sourceRoute of r.lineRouteIds[name])assert.equal(sourceRoute.stations.length,sourceRoute.stationIds.length);
    for(const route of line(name).routes){assert.equal(route.stations.length,route.xy.length,name);assert.ok(route.xy.every(p=>p?.length===2&&p.every(Number.isFinite)),name);}
    const main=line(name).routes[0].stations;assert.equal(main.length,data.geo[name].m.length,name);
    for(const route of r.lineRouteIds[name])for(let i=0;i<route.stations.length;i++){
      const n=route.stations[i],id=route.stationIds[i],st=data.stations[n+'역'];assert.equal(st.gameId,id,`${name}/${n}`);assert.equal(r.stationIds[n],id);
      assert.ok(st.lines.includes(name),`${name}/${n}`);assert.ok(st.platforms.length,`${name}/${n} lacks verified platform`);
      assert.ok(sById.has(id),`${name}/${n} missing map station identity`);
    }
    main.forEach((n,i)=>arrEqual(data.geo[name].m[i],[data.stations[n+'역'].lon,data.stations[n+'역'].lat]));
  }
});
test('source station specifics and branch endpoints are accurately represented',()=>{
  if(names.includes('충청선')){assert.ok(r.lineRouteIds.충청선[0].stations.includes('와동(대전)'));assert.ok(!r.lineRouteIds.충청선[0].stations.includes('구성'));assert.ok(r.lineRouteIds.충청선[1].stations.includes('구성'));assert.equal(r.lineRouteIds.충청선[2].stations.at(-1),'추풍령');}
  if(names.includes('청주선'))assert.equal(line('청주선').to,'구성');
  if(names.includes('동부선')){assert.ok(line('동부선').stations.includes('고속터미널'));assert.ok(!line('동부선').stations.includes('하남풍산'));}
  if(names.includes('노원선'))assert.ok(line('노원선').stations.includes('언주')&&line('노원선').stations.includes('역삼중앙'));
  if(names.includes('서산선'))assert.ok(line('서산선').stations.includes('천호공원')&&line('서산선').stations.includes('암사'));
  if(names.includes('남북선'))assert.equal(line('남북선').to,'미사공원');
  if(names.includes('인천종단선'))assert.ok(line('인천종단선').stations.includes('부평시장')&&!line('인천종단선').stations.includes('센트럴뷰1차 아파트'));
});
test('direction/platform guidance uses the exact next stop and never crosses variants',()=>{
  const js=fs.readFileSync('js/nimbi_rail.js','utf8');
  const start=js.indexOf('function _metroPlatformOccurrence('),end=js.indexOf('\nfunction _metroPlatformUses',start);
  vm.runInContext(js.slice(start,end)+'\nglobalThis.pickPlatformOccurrence=_metroPlatformOccurrence;',data.c);
  for(const name of names){
    const raw=data.dirs[name],s=data.sched[name];
    for(const [n,rows] of Object.entries(raw.platforms))for(const row of rows){assert.equal(raw.route[row.i],n,`${name}/${n}`);assert.ok(Object.hasOwn(row,'next'));for(const p of [...row.p,...row.a])assert.ok(data.platforms[n+'역'][p].l.includes(name));}
    for(const trip of s.t)for(let i=0;i+3<trip.length;i+=3){const a=s.s[trip[i+2]],b=s.s[trip[i+5]],row=data.c.pickPlatformOccurrence(name,a,b);assert.ok(row,`${name} ${a}→${b} no verified platform successor`);assert.equal(row.next,b);}
  }
});
test('unaffected operational timetables are unchanged',()=>{
  const skip=new Set([...names,...r.retired]);
  for(const [name,s] of Object.entries(baseline.sched))if(!skip.has(name))arrEqual(data.sched[name],s);
});

test('new source-backed schematic segments and train motion use the same trace',()=>{
  const js=fs.readFileSync('js/nimbi_rail.js','utf8');
  const start=js.indexOf('function _metroMapSegmentKey('),end=js.indexOf('\nfunction _updateMetroMapTrains(',start);
  vm.runInContext(js.slice(start,end)+'\nglobalThis.drawSegment=_metroMapProjectedSegment;globalThis.tracePoint=_metroMapPointAlong;globalThis.toPath=_metroMapSegmentPath;',data.c);
  const required=[['청주선','주성','구성'],['인천종단선','갈산','부평시장'],['인천종단선','부평시장','부평']].filter(([n])=>names.includes(n));
  const proof=data.c.NIMBI_CURRENT_METRO_GEOMETRY;
  for(const [n,a,b] of required){
    const actual=proof.segments.find(s=>s.family===n&&s.a===r.stationIds[a]&&s.b===r.stationIds[b]);
    assert.ok(actual&&actual.points.length>2);
    const from={x:10,y:20},to={x:120,y:80};
    const projected=data.c.drawSegment(n,a,b,from,to);assert.equal(projected.length,actual.points.length);
    arrEqual(projected[0],from);arrEqual(projected.at(-1),to);
    for(const fraction of [0,.25,.5,.75,1]){
      const p=data.c.tracePoint(projected,fraction);assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.angle));
      const minDist=Math.min(...projected.slice(1).map((b,i)=>{const a=projected[i],dx=b.x-a.x,dy=b.y-a.y;const f=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-dx*f,p.y-a.y-dy*f);}));
      assert.ok(minDist<1e-7,`${n} ${a}→${b}`);
    }
    assert.ok(data.c.toPath(projected).split(' L').length>2);
  }
  const ch=line('청주선');if(names.includes('청주선'))assert.notDeepEqual(val(ch.routes[0].xy.at(-1)),val(ch.routes[0].xy.at(-2)),'new terminus must not collapse into previous stop');
  assert.match(js,/_metroMapPointAlong\(segment,frac\)/);
  assert.match(js,/_metroMapSegmentPath\(points\)/);
  assert.match(js,/_metroMapRevisedLine\(metroLine.name\)&&!points/);
});

test('embedded mainline-only RailLink can safely skip the metro overlay',()=>{
  const isolated=vm.createContext({});
  assert.doesNotThrow(()=>vm.runInContext(fs.readFileSync('data/nimbi_metro_20270101_update.js','utf8'),isolated));
  assert.equal(isolated.NIMBI_METRO_JANUARY_REVISION,undefined);
  const boot=fs.readFileSync('raillink/boot.js','utf8'),shell=fs.readFileSync('raillink/index.html','utf8'),sw=fs.readFileSync('raillink/sw.js','utf8');
  const excluded=JSON.parse(boot.match(/const excluded=new Set\((\[[^\n]+\])\);/)[1]);
  assert.ok(excluded.includes('data/nimbi_metro_20270101_update.js'));
  assert.ok(excluded.includes('data/nimbi_current_geo_map.js'));
  assert.match(shell,/boot\.js\?v=2027010102/);assert.match(sw,/boot\.js\?v=2027010102/);
  assert.match(sw,/CACHE='raillink-2027010102'/);
});
