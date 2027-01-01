// Generate only from the authorized actual timetable export, not inferred times.
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
const [exportPath,outputPath='data/nimbi_metro_20270101_update.js',selection]=process.argv.slice(2);
if(!exportPath)throw Error('usage: node scripts/generate_metro_20270101.mjs <Timetable Export.json> [output.js] [comma-separated families]');
const bytes=fs.readFileSync(exportPath),records=JSON.parse(bytes),meta=records.find(r=>r.class==='ExportMeta');
const digest=crypto.createHash('sha256').update(bytes).digest('hex');
const stationById=new Map(records.filter(r=>r.class==='Station').map(r=>[r.id,r]));
const lineById=new Map(records.filter(r=>r.class==='Line').map(r=>[r.id,r]));
const trainIds=new Set(records.filter(r=>r.class==='Train').map(r=>r.id));
const schedules=records.filter(r=>r.class==='Schedule');
const context=vm.createContext({console,setInterval:()=>{}});context.window=context;
for(const m of fs.readFileSync('index.html','utf8').matchAll(/<script[^>]+src="(data\/[\w.-]+\.js)/g)){
  if(m[1]===outputPath||m[1]==='data/nimbi_current_geo_map.js')continue;
  vm.runInContext(fs.readFileSync(m[1],'utf8'),context,{filename:m[1]});
  if(m[1]==='data/nimbi_incident_plan.js')break;
}
const base=vm.runInContext('({lines:METRO_LINES,sched:METRO_SCHED,geo:METRO_GEO,stations:STATION_DB})',context);
const familyIds={
  교하선:['0x4000000140001'],
  충청선:['0x40000001b0001','0x40000001c0001','0x4000000750001'],
  청주선:['0x4000000f10001'],
  노원선:['0x40000002d0001'],
  동부선:['0x4000000310001'],
  서산선:['0x40000003e0001','0x40000012d0001'],
  강남선:['0x4000000410001'],
  남북선:['0x4000000570001'],
  인천종단선:['0x4000001370001'],
};
const expectedRaw={교하선:[141],충청선:[54,42,8],청주선:[134],노원선:[101],동부선:[162],서산선:[52,40],강남선:[171],남북선:[168],인천종단선:[200]};
const selected=selection?new Set(selection.split(',')):new Set(Object.keys(familyIds));
const familyById=new Map(Object.entries(familyIds).flatMap(([name,ids])=>ids.map(id=>[id,name])));
const selectedIds=new Set([...selected].flatMap(n=>familyIds[n]||[]));
const oldLineByName=new Map(base.lines.map(l=>[l.name,l]));
const idDec=id=>BigInt(id).toString();
const baseName=n=>n.replace(/역$/,'').replace(/\([^()]+\)$/,'');
const coords=id=>{const c=stationById.get(id)?.lonlat;if(!Array.isArray(c)||c.length!==2||!c.every(Number.isFinite))throw Error(`missing coords: ${id}`);return c.map(v=>+v.toFixed(6));};
const stationDisplay=new Map();
for(const [name,ids] of Object.entries(familyIds)){
  const old=oldLineByName.get(name==='강남선'?'춘천선':name);
  for(const lid of ids){const line=lineById.get(lid);if(!line)throw Error('missing line '+lid);
    for(const stop of line.stops){const id=stop.station_id;if(id==='0x0')continue;const station=stationById.get(id);if(!station)throw Error('missing station '+id);
      let n=station.name.replace(/역$/,'');if(n==='회덕역 / 대전차량기지')n='회덕';
      if(n==='흥덕'&&name==='청주선')n='흥덕(청주)';
      if(id==='0x2000005600002')n='와동(대전)';
      if(id==='0x2000005730001')n='강동(서울)';
      const aliases=(old?.stations||[]).filter(k=>baseName(k)===n||k===n);
      if(!aliases.includes(n)&&aliases.length===1)n=aliases[0];
      const oldN=stationDisplay.get(id);if(oldN&&oldN!==n)throw Error(`station alias conflict ${id} ${oldN} vs ${n}`);stationDisplay.set(id,n);
    }
  }
}
const nameOf=id=>stationDisplay.get(id);
const firstRoute=line=>{const seen=new Set(),ids=[];for(const s of line.stops){const id=s.station_id;if(id==='0x0')continue;if(ids.at(-1)===id)continue;if(seen.has(id))break;seen.add(id);ids.push(id);}return ids;};
const unique=values=>[...new Set(values)];
const week=604800,day=86400,offset=28800,boundary=14400;
const minute=s=>((Math.round((s+offset)/60)%1440)+1440)%1440;
function unwrap(raw){let wraps=0;const out=[];for(const t of raw){if(!Number.isInteger(t)||t<0||t>=week)throw Error('invalid source time value '+t);let v=t+wraps*week;if(out.length&&v<out.at(-1)){if(out.at(-1)-v<week-day)throw Error('non-weekly rewind');wraps++;v+=week;}out.push(v);}return out;}
const platNums=group=>unique((group||[]).map(a=>Number(String(a.platform_name||'').match(/^\d+/)?.[0])).filter(Number.isFinite)).sort((a,b)=>a-b);
const stats={};
const grouped={};
for(const id of selectedIds){grouped[id]=Array.from({length:7},()=>new Map());stats[id]={line:lineById.get(id).name,assignedTrains:new Set(),rawMulti:0,excludedSingle:0,excludedEmpty:0,weeklyWraps:0,terminalClosures:0,terminalUnresolved:0};}
for(const sch of schedules){
  const assigned=new Map();for(const [train,shiftIds] of Object.entries(sch.trains||{})){if(!trainIds.has(train))continue;for(const id of shiftIds)(assigned.get(id)||assigned.set(id,[]).get(id)).push(train);}
  for(const shift of sch.shifts||[]){if(!assigned.has(shift.id))continue;const runs=shift.runs||[];
    for(let ri=0;ri<runs.length;ri++){
      const run=runs[ri],id=run.line_id;if(!selectedIds.has(id))continue;
      if(sch.tz_delta_s!==offset)throw Error('clock calibration mismatch '+sch.id);
      const line=lineById.get(id),st=stats[id];for(const train of assigned.get(shift.id))st.assignedTrains.add(train);
      const a=run.enter_stop_idx,b=run.exit_stop_idx,raw=run.arrival_departure;
      if(Array.isArray(raw)&&raw.length===0){st.excludedEmpty++;continue;}
      if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<a||b>=line.stops.length||!Array.isArray(raw)||raw.length!==(b-a+1)*2)throw Error('malformed run '+id);
      if(a===b){st.excludedSingle++;continue;}st.rawMulti++;
      const times=unwrap(raw);if(times.at(-1)>=week)st.weeklyWraps++;
      const trip=[];for(let i=a;i<=b;i++){
        const sid=line.stops[i].station_id;if(sid==='0x0'){if(i!==0||line.stops[i].areas.some(g=>g.some(p=>p.platform_name)))throw Error('unexpected passenger waypoint');continue;}
        if(!nameOf(sid))throw Error('unmapped station '+sid);
        const arrival=times[(i-a)*2],departure=times[(i-a)*2+1];
        if(trip.at(-1)?.id===sid)trip.at(-1).d=departure;else trip.push({id:sid,a:arrival,d:departure});
      }
      if(trip.length<2)throw Error('short passenger trip');
      const origin=line.stops[0].station_id,actualOrigin=firstRoute(line)[0];
      // A repeated line omits its final origin stop. Use only source successor's
      // own arrival/departure. No estimated segment or terminal time.
      if(b===line.stops.length-1&&trip.at(-1).id!==actualOrigin&&origin!=='0x0'){
        const next=runs[ri+1]||runs[0];
        if(next&&next.line_id===id&&next.enter_stop_idx===0&&next.arrival_departure?.length>=2){
          const nt=unwrap(next.arrival_departure);let aa=nt[0],dd=nt[1];while(aa<trip.at(-1).d){aa+=week;dd+=week;}
          // Normal adjacent run cannot be a week later; reject stale/wrong successor.
          if(aa-trip.at(-1).d<=3600){trip.push({id:origin,a:aa,d:dd});st.terminalClosures++;}else {st.terminalUnresolved++;continue;}
        }else {st.terminalUnresolved++;continue;}
      }
      const dayIndex=((Math.floor((trip[0].d+offset-boundary)/day)%7)+7)%7;
      const value=trip.map(t=>[t.id,minute(t.a),minute(t.d)]);
      const key=JSON.stringify(value);grouped[id][dayIndex].set(key,value);
    }
  }
}
const globalXY=new Map();for(const l of base.lines)for(const route of l.routes||[])for(let i=0;i<route.stations.length;i++){const n=route.stations[i],xy=route.xy?.[i];if(xy?.every(Number.isFinite)&&!globalXY.has(n))globalXY.set(n,xy);}
function projectedXY(ids,old){
  const prior=new Map((old?.routes||[]).flatMap(route=>route.stations.map((n,i)=>[n,route.xy?.[i]])));
  const points=ids.map(coords),arr=ids.map(id=>prior.get(nameOf(id))||globalXY.get(nameOf(id))||null);
  const anchors=arr.map((p,i)=>p?i:-1).filter(i=>i>=0);if(anchors.length<2)throw Error('cannot project route diagram');
  const slope=axis=>{const a=anchors.map(i=>[points[i][axis],arr[i][axis]]),mx=a.reduce((s,p)=>s+p[0],0)/a.length,my=a.reduce((s,p)=>s+p[1],0)/a.length;return a.reduce((s,p)=>s+(p[0]-mx)*(p[1]-my),0)/a.reduce((s,p)=>s+(p[0]-mx)**2,0);};
  const slopes=[slope(0),slope(1)];if(!slopes.every(Number.isFinite))throw Error('unresolved geographic projection');
  const dist=(a,b)=>Math.hypot((a[0]-b[0])*88,(a[1]-b[1])*111);
  for(let i=0;i<arr.length;i++)if(!arr[i]){
    // Preserve established diagram station coordinates and project new station
    // offsets from the nearest known geographic anchor. Endpoint extensions
    // must not collapse onto the previous terminus.
    const near=anchors.slice().sort((a,b)=>dist(points[a],points[i])-dist(points[b],points[i]))[0];
    arr[i]=arr[near].map((v,k)=>+(v+(points[i][k]-points[near][k])*slopes[k]).toFixed(2));
    globalXY.set(nameOf(ids[i]),arr[i]);
  }
  for(let i=1;i<arr.length;i++)if(arr[i][0]===arr[i-1][0]&&arr[i][1]===arr[i-1][1])throw Error('collapsed adjacent schematic stations '+nameOf(ids[i-1])+' '+nameOf(ids[i]));
  return arr;
}
const payload={source:{sha256:digest,company:meta.company_name,modelVersion:meta.model_version,clockEpoch:meta.clock_epoch_s,clockOffsetSeconds:offset,clockValidatedAgainstUnchangedPairs:75},lines:{},stations:{},retired:selected.has('강남선')?['춘천선']:[],held:['경춘선'],};
for(const name of selected){
  const ids=familyIds[name],sourceLines=ids.map(id=>lineById.get(id)),old=oldLineByName.get(name==='강남선'?'춘천선':name);
  const routes=sourceLines.map((line,i)=>({lineId:idDec(line.id),stations:firstRoute(line).map(nameOf),stationIds:firstRoute(line).map(idDec),xy:projectedXY(firstRoute(line),old),...(i?{dash:true}:{})}));
  // 서산선/1 is the same corridor's short-turn; avoid duplicate geometry display.
  const routeDisplay=name==='서산선'?routes.slice(0,1):routes;
  const allNames=unique(routes.flatMap(r=>r.stations)),index=new Map(allNames.map((n,i)=>[n,i]));
  const days=ids.map((id,j)=>{
    const bucket=grouped[id],counts=bucket.map(m=>m.size),expected=expectedRaw[name][j];
    const completeDays=counts.map((v,i)=>v===expected?i:-1).filter(i=>i>=0);
    if(!completeDays.length)throw Error(`${name} ${id} no exact expected count ${expected}: ${counts}`);
    const dayIndex=completeDays.includes(3)?3:completeDays[0],selected=bucket[dayIndex];
    const missingPerDay=bucket.map(m=>[...selected.keys()].filter(k=>!m.has(k)).length),extraPerDay=bucket.map(m=>[...m.keys()].filter(k=>!selected.has(k)).length);
    // All days are intended daily service. Require other complete days equal;
    // one partial week-boundary day may lack an exact terminal closure.
    if(completeDays.some(i=>missingPerDay[i]||extraPerDay[i]))throw Error(`${name}: distinct timetable across complete days ${missingPerDay}/${extraPerDay}`);
    const s=stats[id];return {lineId:idDec(id),...s,assignedTrains:s.assignedTrains.size,dayIndex,counts,missingPerDay,extraPerDay,completeTrips:[...selected.values()]};
  });
  const trips=days.flatMap(d=>d.completeTrips.map(t=>t.flatMap(([id,a,z])=>[a,z,index.get(nameOf(id))])));
  if(trips.some(t=>t.some(v=>!Number.isInteger(v))))throw Error('invalid flattened trips');
  trips.sort((a,b)=>((a[1]+1200)%1440)-((b[1]+1200)%1440)||a.length-b.length||a.join(',').localeCompare(b.join(',')));
  const platformDirections={route:[],platforms:{}};
  for(const line of sourceLines){
    if(platformDirections.route.length)platformDirections.route.push('');
    const start=platformDirections.route.length;
    line.stops.forEach((stop,i)=>{
      const sid=stop.station_id,n=nameOf(sid)||'';platformDirections.route.push(n);if(!n)return;
      const [p,...aux]=(stop.areas||[]).map(platNums),a=unique(aux.flat()).filter(v=>!p?.includes(v));
      const successor=line.stops[i+1]?.station_id||(i===line.stops.length-1&&line.stops[0].station_id!=='0x0'?line.stops[0].station_id:null);
      const nextName=successor&&successor!==sid?nameOf(successor)||null:null;
      if(p?.length||a.length)(platformDirections.platforms[n]||=[]).push({i:start+i,p:p||[],a,next:nextName,sourceLineId:idDec(line.id)});
      const record=payload.stations[n]||={gameId:idDec(sid),coords:coords(sid),lines:[],platformLines:{}};
      if(record.gameId!==idDec(sid))throw Error('name collision '+n);
      for(const tag of unique([name,line.name]))if(!record.lines.includes(tag))record.lines.push(tag);
      for(const pnum of unique([...(p||[]),...a])){const pLines=record.platformLines[pnum]||=[];for(const tag of unique([name,line.name]))if(!pLines.includes(tag))pLines.push(tag);}
    });
  }
  const geo={m:firstRoute(sourceLines[0]).map(coords)};
  if(name==='충청선')geo.b=sourceLines.slice(1).map(l=>({lbl:l.name.replace(/^충청선 \(|\)$/g,''),s:firstRoute(l).map(nameOf),c:firstRoute(l).map(coords)}));
  const oldMain=old?.routes?.[0]?.stations||[],depots=(base.geo[old?.name]?.d||[]).filter(d=>d.n!=='구의주박선').map(d=>({...d,j:routes[0].stations.indexOf(oldMain[d.j])})).filter(d=>d.j>=0);
  if(depots.length)geo.d=depots;
  const dep=trips.map(t=>t[1]).sort((a,b)=>(a+1200)%1440-(b+1200)%1440),clock=m=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
  payload.lines[name]={id:old.id,region:old.region,color:name==='강남선'?`#${sourceLines[0].color.slice(-6)}`:old.color,stations:allNames,routes:routeDisplay,sourceRoutes:routes.map(({lineId,stationIds,stations})=>({lineId,stationIds,stations})),geo,trips,platformDirections,first:clock(dep[0]),last:clock(dep.at(-1)),patterns:name==='충청선'?sourceLines.map(l=>l.name.replace(/^충청선 \(|\)$/g,'')):name==='서산선'?['1']:[],summary:days.map(({completeTrips,...stats})=>stats)};
  console.log(name,allNames.length,trips.length,days.map(d=>({line:d.line,counts:d.counts,trains:d.assignedTrains,missing:d.missingPerDay,extra:d.extraPerDay,unresolved:d.terminalUnresolved})));
}
const runtime=`// Generated from exact 2027-01-01 authorized game timetable export. Do not edit trips by hand.\n(()=>{\nif(typeof METRO_LINES==='undefined'||typeof METRO_SCHED==='undefined'||typeof METRO_GEO==='undefined'||typeof STATION_DB==='undefined'||typeof PLATFORM_DB==='undefined'||!globalThis.METRO_PLATFORM_DIRECTIONS?.lines)return;\nconst data=${JSON.stringify(payload)};\nconst names=Object.keys(data.lines), touched=new Set([...names,...data.retired,...names.flatMap(n=>[n+'/1',...(n==='충청선'?['충청선 (북청주-옥천)','충청선 (증평-계룡)','충청선 (게룡-추풍령)']:[])])]);\nfor(const key of touched)if(!names.includes(key)){ delete globalThis.METRO_PLATFORM_DIRECTIONS.lines[key]; }\nfor(const name of data.retired){const i=METRO_LINES.findIndex(l=>l.name===name);if(i>=0)METRO_LINES.splice(i,1);delete METRO_SCHED[name];delete METRO_GEO[name];delete globalThis.METRO_PLATFORM_DIRECTIONS.lines[name];}\nfor(const [name,r] of Object.entries(data.lines)){\n let l=METRO_LINES.find(x=>x.name===name);if(!l){l={id:r.id,name,region:r.region,loop:false,night:false};METRO_LINES.push(l);}\n Object.assign(l,{name,color:r.color,from:r.routes[0].stations[0],to:r.routes[0].stations.at(-1),n:r.stations.length,stations:r.stations,routes:r.routes.map(({stations,xy,dash})=>({stations,xy,...(dash?{dash:true}:{})})),patterns:r.patterns,first:r.first,last:r.last});\n METRO_SCHED[name]={s:r.stations,t:r.trips,c:r.trips.map(()=>0)}; METRO_GEO[name]=r.geo;globalThis.METRO_PLATFORM_DIRECTIONS.lines[name]=r.platformDirections;\n}\nfor(const station of Object.values(STATION_DB))station.lines=(station.lines||[]).filter(n=>!touched.has(n));\nfor(const record of Object.values(PLATFORM_DB))for(const info of Object.values(record))info.l=(info.l||[]).filter(n=>!touched.has(n));\nfor(const [name,record] of Object.entries(data.stations)){\n const key=name+'역', previous=STATION_DB[key]||{};const target=PLATFORM_DB[key]||={};\n for(const [platform,lines] of Object.entries(record.platformLines)){const info=target[platform]||={g:[],l:[]};info.l=[...new Set([...(info.l||[]),...lines])];}\n const livePlatforms=Object.entries(target).filter(([,info])=>(info.l||[]).length||(info.g||[]).length).map(([p])=>+p).filter(Number.isFinite);\n STATION_DB[key]={...previous,lon:record.coords[0],lat:record.coords[1],gameId:record.gameId,lines:[...new Set([...(previous.lines||[]),...record.lines])],platforms:[...new Set(livePlatforms)].sort((a,b)=>a-b)};\n}\n// Shared stations keep one exact coordinate across geometry arrays. Only aligned\n// existing route arrays are patched, never a mismatched list by index.\nfor(const l of METRO_LINES){if(names.includes(l.name))continue;const g=METRO_GEO[l.name];if(!g)continue;const main=l.routes?.[0]?.stations||[];if(g.m?.length===main.length)main.forEach((n,i)=>{if(data.stations[n])g.m[i]=data.stations[n].coords;});for(const b of g.b||[])if(b.s?.length===b.c?.length)b.s.forEach((n,i)=>{if(data.stations[n])b.c[i]=data.stations[n].coords;});}\nglobalThis.NIMBI_METRO_JANUARY_REVISION={source:data.source,retired:data.retired,held:data.held,stationIds:Object.fromEntries(Object.entries(data.stations).map(([n,r])=>[n,r.gameId])),lineRouteIds:Object.fromEntries(Object.entries(data.lines).map(([n,r])=>[n,r.sourceRoutes])),lines:Object.fromEntries(Object.entries(data.lines).map(([n,r])=>[n,{stations:r.stations.length,trips:r.trips.length,summary:r.summary}]))};\n})();\n`;
fs.writeFileSync(outputPath,runtime);
