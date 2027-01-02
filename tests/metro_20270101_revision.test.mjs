import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
const html=fs.readFileSync('index.html','utf8');
function load(revision,followup=true){
  const c=vm.createContext({console,setInterval:()=>{}});c.window=c;
  for(const [,file] of html.matchAll(/<script[^>]+src="(data\/[\w.-]+\.js)/g)){
    if(['data/nimbi_metro_20270101_update.js','data/nimbi_metro_20270101_followup.js'].includes(file)&&!revision)continue;
    if(file==='data/nimbi_metro_20270101_followup.js'&&!followup)continue;
    vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file});
    if(file==='data/nimbi_incident_plan.js')break;
  }
  return {c,...vm.runInContext('({lines:METRO_LINES,sched:METRO_SCHED,geo:METRO_GEO,stations:STATION_DB,platforms:PLATFORM_DB,dirs:METRO_PLATFORM_DIRECTIONS.lines,revision:globalThis.NIMBI_METRO_JANUARY_REVISION})',c)};
}
const baseline=load(false),data=load(true),r=data.revision;
const expected={교하선:[26,141],충청선:[23,108],청주선:[15,134],노원선:[34,101],동부선:[24,162],서산선:[35,92],강남선:[27,171],남북선:[26,168],인천종단선:[26,200]};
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
  assert.ok(excluded.includes('data/nimbi_metro_20270101_followup.js'));
  assert.doesNotThrow(()=>vm.runInContext(fs.readFileSync('data/nimbi_metro_20270101_followup.js','utf8'),isolated));
  assert.ok(excluded.includes('data/nimbi_current_geo_map.js'));
  assert.match(shell,/boot\.js\?v=2027010106/);assert.match(sw,/boot\.js\?v=2027010106/);
  assert.match(sw,/CACHE='raillink-2027010106'/);
});

test('scheduled schematic continuity is independent of geographic proof',()=>{
  const js=fs.readFileSync('js/nimbi_rail.js','utf8');
  const start=js.indexOf('function _metroMapSegmentKey('),end=js.indexOf('\nfunction _updateMetroMapTrains(',start);
  vm.runInContext(js.slice(start,end)+'\nglobalThis.drawSegment=_metroMapProjectedSegment;globalThis.tracePoint=_metroMapPointAlong;globalThis.toPath=_metroMapSegmentPath;',data.c);
  const manifest=data.c.NIMBI_CURRENT_METRO_GEOMETRY;
  assert.equal(manifest.strictFamilies.length,7);
  const from={x:1,y:2},to={x:100,y:70},pendingPairs=new Set();let pendingDirections=0;
  assert.equal(manifest.segments.length,148);assert.equal(manifest.pending.length,0);
  for(const name of manifest.strictFamilies){
    const sched=data.sched[name],seen=new Set();
    for(const trip of sched.t)for(let i=0;i+3<trip.length;i+=3){
      const a=sched.s[trip[i+2]],b=sched.s[trip[i+5]],key=a+'|'+b;if(seen.has(key))continue;seen.add(key);
      const has=(x,y)=>manifest.segments.some(p=>p.family===name&&p.a===r.stationIds[x]&&p.b===r.stationIds[y]);
      const pending=(x,y)=>manifest.pending.some(p=>p.family===name&&p.a===r.stationIds[x]&&p.b===r.stationIds[y])||(name==='강남선'&&!has(x,y));
      if(pending(a,b)){pendingDirections++;pendingPairs.add(name+'|'+[a,b].sort().join('|'));}
      const projected=data.c.drawSegment(name,a,b,from,to);
      if(has(a,b)||has(b,a)){assert.ok(projected?.length>=2,name+' '+key);arrEqual(projected[0],from);arrEqual(projected.at(-1),to);}
      else arrEqual(projected,[from,to]);
      assert.match(data.c.toPath(projected),/^M.+ L.+/);
      const mid=data.c.tracePoint(projected,.5);assert.ok(Number.isFinite(mid.x)&&Number.isFinite(mid.y),name+' '+key);
    }
  }
  assert.equal(pendingDirections,0);assert.equal(pendingPairs.size,0);
  assert.match(html,/운행 노선도\(위치 개략 표시\)/);
  assert.doesNotMatch(js,/map-pending-geometry|_metroMapDirectionPending|위치 미표시/);
  assert.match(js,/isBranch&&!verified\?'stroke-dasharray=/);
  assert.match(js,/_metroMapPointAlong\(segment,frac\)/);
  assert.match(html,/실제 지리 위치와 다를 수 있습니다/);
});

test('all nine revised diagram routes cover every directed scheduled adjacency, including branches',()=>{
  const js=fs.readFileSync('js/nimbi_rail.js','utf8');
  const start=js.indexOf('function _metroMapSegmentKey('),end=js.indexOf('\nfunction _updateMetroMapTrains(',start);
  vm.runInContext(js.slice(start,end)+'\nglobalThis.drawSegment=_metroMapProjectedSegment;globalThis.tracePoint=_metroMapPointAlong;',data.c);
  for(const name of names){
    const l=line(name),segments=new Map(),positions=new Map();
    for(const route of l.routes)route.stations.forEach((n,i)=>{if(!positions.has(n)){const [x,y]=route.xy[i];positions.set(n,{x,y});}});
    for(const route of l.routes)for(let i=1;i<route.stations.length;i++){
      const a=route.stations[i-1],b=route.stations[i],from=positions.get(a),to=positions.get(b);
      const points=data.c.drawSegment(name,a,b,from,to);
      assert.ok(points.length>=2,name+' '+a+'–'+b);
      arrEqual(points[0],from);arrEqual(points.at(-1),to);
      segments.set(a+'|'+b,points);segments.set(b+'|'+a,points.slice().reverse());
    }
    const sched=data.sched[name],checked=new Set();
    for(const trip of sched.t)for(let i=0;i+3<trip.length;i+=3){
      const a=sched.s[trip[i+2]],b=sched.s[trip[i+5]],key=a+'|'+b;
      if(checked.has(key))continue;checked.add(key);
      const segment=segments.get(key);assert.ok(segment,name+' missing drawable '+key);
      for(const f of [0,.5,1]){const p=data.c.tracePoint(segment,f);assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y),name+' '+key);}
    }
  }
});

test('충청선 schematic uses actual main and branch stop sequences for movement',()=>{
  const js=fs.readFileSync('js/nimbi_rail.js','utf8');
  const start=js.indexOf('function _metroSchCanvasLegacy('),end=js.indexOf('\n}',start)+2;
  const line=data.lines.find(l=>l.name==='충청선'),main=line.routes[0].stations,branch=data.geo.충청선.b[0].s;
  const index=branch.findIndex((n,i)=>i<branch.length-1&&!main.includes(n));assert.ok(index>=0);
  data.c.SX={NAMEW:50,TOP:30,ROW:62,G:20,BW:12,PO:3};
  data.c._sxY=coords=>coords.map((_,i)=>30+i*62);
  data.c._sxRoute=(names,_,axis)=>({plats:'',tracks:'',up:axis-10,dn:axis+10,maxX:axis+20,minX:axis-20});
  data.c._opsEsc=x=>String(x);
  data.c._sxMetroServiceStops=()=>branch;
  data.c._metroLineLiveTrains=()=>[{fromStn:branch[index],toStn:branch[index+1],frac:.5,svcIdx:0,dest:branch.at(-1)}];
  vm.runInContext(js.slice(start,end)+'\nglobalThis.legacySchematic=_metroSchCanvasLegacy;',data.c);
  const result=data.c.legacySchematic(line);assert.equal(result.cnt,1);
  assert.ok(!/top:NaNpx|top:undefinedpx/.test(result.html));
  assert.match(result.html,/tsx-arw/);
});

test('recovered multi-feature traces cover all source spans with exact reciprocal-cell joins and separate route variants',()=>{
  const manifest=data.c.NIMBI_CURRENT_METRO_GEOMETRY,source=data.c.NIMBI_CURRENT_GEO_MAP;
  const recovered=manifest.segments.filter(s=>Array.isArray(s.sourceSpans));
  assert.equal(recovered.length,30);
  const cell=p=>p.map(n=>Math.round(n*1e6));
  const dist=(p,a,b)=>{
    const k=Math.cos(p[1]*Math.PI/180),dx=(b[0]-a[0])*k,dy=b[1]-a[1],px=(p[0]-a[0])*k,py=p[1]-a[1];
    const f=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy||1)));
    return Math.hypot(px-f*dx,py-f*dy)*111320;
  };
  const length=(a,b)=>Math.hypot((b[0]-a[0])*Math.cos(a[1]*Math.PI/180),b[1]-a[1])*111320;
  for(const proof of recovered){
    const label=proof.family+' '+proof.from+'–'+proof.to;
    assert.equal(proof.geometrySourceSha256,manifest.source.geoSha256,label);
    assert.equal(proof.priorRawSourceSha256,manifest.source.oldRawPlatformSourceSha256,label);
    assert.equal(proof.platformSourceVerified,false,label);
    assert.equal(proof.verification,'prior-raw-reciprocal-track-id-chain-and-current-source-quantization-cell-spans');
    arrEqual(proof.sourceSpans.map(s=>s.sourcePathId),proof.sourcePathIds);
    assert.equal(proof.sourceSpans[0].start,0,label);
    assert.equal(proof.sourceSpans.at(-1).end,proof.points.length-1,label);
    assert.equal(proof.junctionProof.length,proof.sourceSpans.length-1,label);
    for(let i=0;i<proof.sourceSpans.length;i++){
      const span=proof.sourceSpans[i],track=source.tracks[span.sourcePathId];
      assert.ok(track?.length>=2&&span.end>span.start,label);
      arrEqual(cell(proof.points[span.start]),span.entryCell);
      arrEqual(cell(proof.points[span.end]),span.exitCell);
      if(i){
        const prev=proof.sourceSpans[i-1],j=proof.junctionProof[i-1];
        assert.equal(prev.end,span.start,label);
        arrEqual(prev.exitCell,span.entryCell);arrEqual(j.cell,span.entryCell);
        assert.equal(j.fromPathId,prev.sourcePathId,label);assert.equal(j.toPathId,span.sourcePathId,label);
        assert.equal(j.rawReciprocal,true,label);assert.ok(j.rawTrackIds.length>=2,label);
        assert.ok(j.projectionDiscrepancyMetres<=.1,label);assert.ok(j.rawEdgeDistanceMetres<=(proof.legacySource?20:5.1),label);assert.ok(j.turnAngleDeg<3.1,label);
      }
      // The published current map is simplified to about 1m. Check every 5m sample of
      // each raw-source span against that retained feature; no invented inter-feature bridges.
      for(let k=span.start+1;k<=span.end;k++){
        const a=proof.points[k-1],b=proof.points[k],n=Math.max(1,Math.ceil(length(a,b)/5));
        for(let j=0;j<=n;j++){
          const p=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n];
          let nearest=Infinity;
          for(let t=1;t<track.length;t++)nearest=Math.min(nearest,dist(p,track[t-1],track[t]));
          assert.ok(nearest<=1.2,label+' source span drift '+nearest);
        }
      }
    }
  }
  const variants=recovered.filter(s=>s.family==='충청선'&&s.routeVariant);
  assert.equal(variants.length,4);
  assert.equal(new Set(variants.map(s=>s.lineId)).size,2);
  assert.equal(new Set(variants.map(s=>s.routeVariant)).size,2);
  for(const id of new Set(variants.map(s=>s.lineId))){
    const pair=variants.filter(s=>s.lineId===id);assert.equal(pair.length,2);
    assert.equal(pair[0].a,pair[1].b);assert.equal(pair[0].b,pair[1].a);
  }
  assert.ok(variants[0].sourcePathIds.join(',')!==variants.find(s=>s.lineId!==variants[0].lineId).sourcePathIds.join(','));
});

test('충청-only followup preserves every unrelated active timetable, route, station and platform value',()=>{
  const prior=load(true,false),source=r.sourceOverrides['충청선'];
  assert.equal(source.sha256,'f6b3585fa1a8791633280cd29a04cf6b1663d53f33fab16c422fa67a1f2ca9e3');
  arrEqual(r.source,prior.revision.source);
  assert.equal(data.c.NIMBI_CURRENT_METRO_GEOMETRY.source.timetableOverrides['충청선'],source.sha256);
  assert.equal(data.sched.충청선.t.length,108);
  arrEqual(data.sched.충청선.s,prior.sched.충청선.s);
  arrEqual(r.lines.충청선.summary.map(s=>s.counts[0]),[54,46,8]);
  for(const [name,s]of Object.entries(prior.sched))if(name!=='충청선')arrEqual(data.sched[name],s);
  arrEqual(data.geo,prior.geo);arrEqual(data.stations,prior.stations);arrEqual(data.platforms,prior.platforms);arrEqual(data.dirs,prior.dirs);arrEqual(r.lineRouteIds,prior.revision.lineRouteIds);
  for(const l of prior.lines){
    const cur=data.lines.find(x=>x.id===l.id);
    if(l.name==='충청선'){const {first,last,...other}=l,{first:f,last:z,...current}=cur;arrEqual(current,other);}
    else arrEqual(cur,l);
  }
});

test('경춘 display-only draft has exact source identities and no passenger schedules or route service',()=>{
  const list=data.c.NIMBI_METRO_DRAFT_LINES;assert.equal(list.length,1);
  const draft=list[0],g=data.c.NIMBI_CURRENT_GEO_MAP,proof=data.c.NIMBI_METRO_DRAFT_GEOMETRY;
  assert.equal(draft.name,'경춘선');assert.equal(draft.active,false);assert.equal(draft.assignedTrains,0);assert.equal(draft.runs,0);assert.equal(draft.sourceLineId,'1125899930435585');
  assert.equal(draft.stations.length,19);assert.equal(draft.stationNames.length,19);
  assert.equal(draft.rawStationIds.length,35);
  const route=g.lines.find(x=>x.id===draft.sourceLineId);
  arrEqual(draft.rawStationIds,route.stations.map(s=>String(s.id)));
  arrEqual(draft.stationIds,route.stations.slice(0,19).map(s=>String(s.id)));
  draft.stationIds.forEach((id,i)=>{const p=g.stations.find(s=>String(s.id)===id);assert.ok(p);assert.ok(Math.abs(p.lon-draft.geo[i][0])<=1.5e-6&&Math.abs(p.lat-draft.geo[i][1])<=1.5e-6);assert.ok(draft.xy[i]?.every(Number.isFinite));});
  assert.equal(draft.stationNames[0],'청량리');assert.equal(draft.stationNames.at(-1),'사농');
  for(const n of ['청평','가평','신동'])assert.ok(draft.stations.includes(n+'(경춘)'));
  assert.equal(data.sched.경춘선,undefined);assert.ok(!data.lines.some(l=>l.name===draft.name));assert.equal(data.dirs.경춘선,undefined);
  assert.equal(proof.segments.length,18);assert.equal(proof.source.timetableSha256,draft.source.sha256);
  assert.equal(proof.source.stationJoinDiscrepancyMetres,0);
  arrEqual(proof.source.wholeSourceSpine,[3716,10387,3067,5087]);
  let previous=null;const used=new Set();
  const distance=(p,a,b)=>{const k=Math.cos(p[1]*Math.PI/180),dx=(b[0]-a[0])*k,dy=b[1]-a[1],px=(p[0]-a[0])*k,py=p[1]-a[1];const f=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-f*dx,py-f*dy)*111320;};
  for(let i=0;i<18;i++){
    const p=proof.segments.find(s=>s.a===draft.stationIds[i]&&s.b===draft.stationIds[i+1]);assert.ok(p);assert.equal(p.active,false);assert.ok(p.points.length>=2);assert.equal(p.lineId,draft.sourceLineId);
    if(previous)arrEqual(previous.points.at(-1),p.points[0]);previous=p;
    arrEqual(p.sourceSpans.map(s=>s.sourcePathId),p.sourcePathIds);assert.equal(p.sourceSpans[0].start,0);assert.equal(p.sourceSpans.at(-1).end,p.points.length-1);
    for(let k=0;k<p.sourceSpans.length;k++){
      const span=p.sourceSpans[k],track=g.tracks[span.sourcePathId];used.add(span.sourcePathId);assert.ok(track?.length>=2);
      if(k){const prev=p.sourceSpans[k-1];assert.equal(prev.end,span.start);arrEqual(prev.exitCell,span.entryCell);}
      for(let j=span.start+1;j<=span.end;j++){
        const a=p.points[j-1],b=p.points[j];
        // All source vertices and interpolated interior samples stay on the retained feature.
        for(const t of [0,.5,1]){
          const at=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];let d=Infinity;
          for(let m=1;m<track.length;m++)d=Math.min(d,distance(at,track[m-1],track[m]));
          assert.ok(d<=1.2,'경춘 draft source feature deviation '+d);
        }
      }
    }
  }
  arrEqual([...used],proof.source.wholeSourceSpine);
  const js=fs.readFileSync('js/nimbi_rail.js','utf8');
  const catalog=js.slice(js.indexOf('function _metroMapCatalog('),js.indexOf('function openDraftMapPopup('));
  const mapLine=js.slice(js.indexOf('function _metroAsMapLine('),js.indexOf('// 권역 전체 전철 노선도',js.indexOf('function _metroAsMapLine(')));
  vm.runInContext(catalog+'\n'+mapLine+'\nglobalThis.draftMapLine=_metroAsMapLine;globalThis.draftOnly=_metroDraftStationOnly;',data.c);
  const shape=data.c.draftMapLine(draft.id);assert.equal(shape.name,'경춘선 (미운행)');assert.equal(shape.routes.length,1);assert.equal(shape.routes[0].draft,true);assert.equal(shape.routes[0].dash,true);assert.equal(shape.routes[0].stations.length,19);
  assert.equal(data.c.draftOnly('별내'),true);assert.equal(data.c.draftOnly('청량리'),false);
  assert.match(js,/r.draft&&_metroDraftStationOnly/);
  assert.match(js,/배정 열차와 운행 시간표가 없습니다/);
});

test('three formerly interpolated legacy pairs retain independent current source records without changing timetable overlay',()=>{
 const manifest=data.c.NIMBI_CURRENT_METRO_GEOMETRY,legacy=manifest.segments.filter(s=>s.legacySource);
 assert.equal(legacy.length,8);
 const pairs=new Map();
 for(const p of legacy){
  assert.equal(p.timetableSourceSha256,manifest.source.legacyTimetableSha256);
  const route=manifest.legacyLineRouteIds[p.family].find(r=>r.lineId===p.lineId);
  assert.ok(route);assert.equal(p.toIndex,p.fromIndex+1);
  assert.equal(route.stationIds[p.fromIndex],p.a);assert.equal(route.stationIds[p.toIndex],p.b);
  assert.equal(route.stations[p.fromIndex],p.from);assert.equal(route.stations[p.toIndex],p.to);
  assert.ok(Math.abs(p.lengthMetres/p.expectedLegMetres-1)<.003);
  const key=p.family+' '+[p.from,p.to].sort().join('–');
  if(!pairs.has(key))pairs.set(key,new Set());pairs.get(key).add(p.from);
 }
 assert.deepEqual([...pairs.keys()].sort(),['안산안양선 국사봉–봉천','안산안양선 비산–서울대남부','경의중앙선 문산–임진강'].sort());
 assert.ok([...pairs.values()].every(v=>v.size===2));
});
