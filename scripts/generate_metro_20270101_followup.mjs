// Authorized subsequent export: exact Chungcheong runs only, plus unassigned draft route metadata.
// Does not mutate unrelated timetable, stations, route data or platforms.
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
const [input,output='data/nimbi_metro_20270101_followup.js']=process.argv.slice(2);
if(!input)throw Error('provide exact source timetable export');
const bytes=fs.readFileSync(input),records=JSON.parse(bytes),meta=records.find(r=>r.class==='ExportMeta');
const sha256=crypto.createHash('sha256').update(bytes).digest('hex');
const c=vm.createContext({console,setInterval:()=>{}});c.window=c;
for(const [,f]of fs.readFileSync('index.html','utf8').matchAll(/<script[^>]+src="(data\/[\w.-]+\.js)/g)){
  if(f===output||f==='data/nimbi_metro_20270101_followup.js')continue;
  vm.runInContext(fs.readFileSync(f,'utf8'),c);if(f==='data/nimbi_incident_plan.js')break;
}
const base=vm.runInContext('({lines:METRO_LINES,sched:METRO_SCHED,stations:STATION_DB,revision:NIMBI_METRO_JANUARY_REVISION,geo:NIMBI_CURRENT_GEO_MAP})',c);
const stations=new Map(records.filter(r=>r.class==='Station').map(r=>[r.id,r])),lines=new Map(records.filter(r=>r.class==='Line').map(r=>[r.id,r]));
const trains=new Set(records.filter(r=>r.class==='Train').map(r=>r.id)),schedules=records.filter(r=>r.class==='Schedule');
const ids=['0x40000001b0001','0x40000001c0001','0x4000000750001'],draftId='0x4000001680001';
const dec=id=>BigInt(id).toString(),expected=[54,46,8],offset=28800,week=604800,day=86400,boundary=14400;
const stationName=new Map(Object.entries(base.revision.stationIds).map(([n,id])=>[id,n]));
const old=base.sched['충청선'],idx=new Map(old.s.map((n,i)=>[n,i]));
const firstRoute=l=>{const seen=new Set(),out=[];for(const stop of l.stops){const sid=stop.station_id;if(sid==='0x0'||out.at(-1)===sid)continue;if(seen.has(sid))break;seen.add(sid);out.push(sid);}return out;};
const rawRouteIds=ids.map(id=>({lineId:dec(id),stationIds:firstRoute(lines.get(id)).map(dec)}));
for(const route of rawRouteIds){const prior=base.revision.lineRouteIds['충청선'].find(r=>r.lineId===route.lineId);if(JSON.stringify(prior?.stationIds)!==JSON.stringify(route.stationIds))throw Error('unexpected changed route '+route.lineId);}
const source={sha256,modelVersion:meta.model_version,clockEpoch:meta.clock_epoch_s,clockOffsetSeconds:offset,clockValidatedAgainstUnchangedPairs:75};
const minute=t=>((Math.round((t+offset)/60)%1440)+1440)%1440;
const unwrap=raw=>{let wraps=0;const out=[];for(const t of raw){if(!Number.isInteger(t)||t<0||t>=week)throw Error('invalid source time');let v=t+wraps*week;if(out.length&&v<out.at(-1)){if(out.at(-1)-v<week-day)throw Error('invalid time rewind');v=t+(++wraps)*week;}out.push(v);}return out;};
const assignedById=new Map(ids.map(id=>[id,{lineId:dec(id),line:lines.get(id).name,assignedTrains:new Set(),rawMulti:0,excludedSingle:0,excludedEmpty:0,weeklyWraps:0,terminalClosures:0,terminalUnresolved:0,days:Array.from({length:7},()=>new Map())}]));
let draftRuns=0,draftAssigned=new Set();
for(const schedule of schedules){
  const byShift=new Map();for(const [train,shifts]of Object.entries(schedule.trains||{})){if(!trains.has(train))continue;for(const shift of shifts)(byShift.get(shift)||byShift.set(shift,[]).get(shift)).push(train);}
  for(const sh of schedule.shifts||[]){if(!byShift.has(sh.id))continue;const runs=sh.runs||[];
    for(let i=0;i<runs.length;i++){
      const run=runs[i],id=run.line_id;
      if(id===draftId){draftRuns++;for(const train of byShift.get(sh.id))draftAssigned.add(train);}
      const st=assignedById.get(id);if(!st)continue;if(schedule.tz_delta_s!==offset)throw Error('unexpected clock offset');
      for(const train of byShift.get(sh.id))st.assignedTrains.add(train);
      const line=lines.get(id),a=run.enter_stop_idx,b=run.exit_stop_idx,raw=run.arrival_departure;
      if(Array.isArray(raw)&&raw.length===0){st.excludedEmpty++;continue;}
      if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<a||b>=line.stops.length||!Array.isArray(raw)||raw.length!==(b-a+1)*2)throw Error('malformed source run');
      if(a===b){st.excludedSingle++;continue;}st.rawMulti++;
      const times=unwrap(raw);if(times.at(-1)>=week)st.weeklyWraps++;
      const trip=[];for(let j=a;j<=b;j++){const stop=line.stops[j],sid=stop.station_id;if(sid==='0x0'){if(j!==0||stop.areas.some(g=>g.some(p=>p.platform_name)))throw Error('unexpected passenger waypoint');continue;}
        const n=stationName.get(dec(sid));if(!idx.has(n))throw Error('unmapped station '+sid);
        const arrival=times[(j-a)*2],departure=times[(j-a)*2+1];if(trip.at(-1)?.id===sid)trip.at(-1).d=departure;else trip.push({id:sid,a:arrival,d:departure});}
      if(trip.length<2)throw Error('short trip');
      const origin=line.stops[0].station_id,actual=firstRoute(line)[0];
      if(b===line.stops.length-1&&trip.at(-1).id!==actual&&origin!=='0x0'){
        const next=runs[i+1]||runs[0];if(!next||next.line_id!==id||next.enter_stop_idx!==0||next.arrival_departure?.length<2)throw Error('unresolved terminal successor');
        const nt=unwrap(next.arrival_departure);let aa=nt[0],dd=nt[1];while(aa<trip.at(-1).d){aa+=week;dd+=week;}if(aa-trip.at(-1).d>3600)throw Error('invalid terminal successor');
        trip.push({id:origin,a:aa,d:dd});st.terminalClosures++;
      }
      const d=((Math.floor((trip[0].d+offset-boundary)/day)%7)+7)%7;
      const row=trip.flatMap(t=>[minute(t.a),minute(t.d),idx.get(stationName.get(dec(t.id)))]);
      st.days[d].set(JSON.stringify(row),row);
    }
  }
}
if(draftRuns||draftAssigned.size)throw Error('draft has assigned service');
const summary=[],trips=[];
for(const [i,id]of ids.entries()){
  const st=assignedById.get(id),counts=st.days.map(m=>m.size),chosen=st.days[3],missingPerDay=st.days.map(m=>[...chosen.keys()].filter(k=>!m.has(k)).length),extraPerDay=st.days.map(m=>[...m.keys()].filter(k=>!chosen.has(k)).length);
  if(counts.some(n=>n!==expected[i])||missingPerDay.some(Boolean)||extraPerDay.some(Boolean))throw Error('source daily pattern differs '+JSON.stringify({id,counts,missingPerDay,extraPerDay}));
  trips.push(...chosen.values());const {days,assignedTrains,...stats}=st;summary.push({...stats,assignedTrains:assignedTrains.size,dayIndex:3,counts,missingPerDay,extraPerDay});
}
trips.sort((a,b)=>((a[1]+1200)%1440)-((b[1]+1200)%1440)||a.length-b.length||a.join(',').localeCompare(b.join(',')));
const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const dep=trips.map(t=>t[1]).sort((a,b)=>(a+1200)%1440-(b+1200)%1440);
const draft=lines.get(draftId),draftIds=firstRoute(draft),names=draftIds.map(id=>stations.get(id).name.replace(/역$/,'')),alias=new Set(['청평','가평','신동']);
const draftNames=names.map(n=>alias.has(n)?n+'(경춘)':n),geo=draftIds.map(id=>stations.get(id).lonlat.map(n=>+n.toFixed(6)));
const sourceStations=new Map(base.geo.stations.map(s=>[String(s.id),s]));
for(let i=0;i<draftIds.length;i++){const p=sourceStations.get(dec(draftIds[i]));if(!p||Math.abs(p.lon-geo[i][0])>1.5e-6||Math.abs(p.lat-geo[i][1])>1.5e-6)throw Error('draft source geography mismatch');}
const xyMap=new Map();for(const l of base.lines)for(const rt of l.routes||[])rt.stations.forEach((n,i)=>{if(rt.xy[i]?.every(Number.isFinite)&&!xyMap.has(n))xyMap.set(n,rt.xy[i]);});
const xy=draftNames.map(n=>xyMap.get(n)||null),anchors=xy.map((p,i)=>p?i:-1).filter(i=>i>=0);
if(anchors.length<2)throw Error('draft projection anchors insufficient');
const slope=axis=>{const a=anchors.map(i=>[geo[i][axis],xy[i][axis]]),mx=a.reduce((s,p)=>s+p[0],0)/a.length,my=a.reduce((s,p)=>s+p[1],0)/a.length;return a.reduce((s,p)=>s+(p[0]-mx)*(p[1]-my),0)/a.reduce((s,p)=>s+(p[0]-mx)**2,0);};
const slopes=[slope(0),slope(1)],dist=(a,b)=>Math.hypot((a[0]-b[0])*88,(a[1]-b[1])*111);
for(let i=0;i<xy.length;i++)if(!xy[i]){const near=anchors.slice().sort((a,b)=>dist(geo[a],geo[i])-dist(geo[b],geo[i]))[0];xy[i]=xy[near].map((v,k)=>+(v+(geo[i][k]-geo[near][k])*slopes[k]).toFixed(2));}
const draftLine={id:'gyeongchun-draft',name:'경춘선',region:'수도권',color:'#'+draft.color.slice(-6),sourceLineId:dec(draftId),stations:draftNames,stationNames:names,stationIds:draftIds.map(dec),xy,geo,source,active:false,status:'미운행',rawStationIds:draft.stops.map(s=>dec(s.station_id)),assignedTrains:0,runs:0};
if(draftNames.length!==19||draftLine.rawStationIds.length!==35)throw Error('unexpected draft station order');
const payload={source,충청선:{trips,summary,first:clock(dep[0]),last:clock(dep.at(-1))},draft:draftLine};
const runtime=`// Exact authorized 충청-only follow-up export; 경춘 is display-only.
(()=>{if(typeof METRO_LINES==='undefined'||typeof METRO_SCHED==='undefined'||!globalThis.NIMBI_METRO_JANUARY_REVISION)return;
const x=${JSON.stringify(payload)};
const rev=globalThis.NIMBI_METRO_JANUARY_REVISION,line=METRO_LINES.find(l=>l.name==='충청선'),prev=METRO_SCHED['충청선'];
METRO_SCHED['충청선']={s:prev.s,t:x.충청선.trips,c:x.충청선.trips.map(()=>0)};
Object.assign(line,{first:x.충청선.first,last:x.충청선.last});
rev.lines['충청선']={...rev.lines['충청선'],trips:x.충청선.trips.length,summary:x.충청선.summary};
rev.sourceOverrides={...(rev.sourceOverrides||{}),'충청선':x.source};
globalThis.NIMBI_METRO_DRAFT_LINES=[x.draft];
})();
`;
fs.writeFileSync(output,runtime);console.log({sha256,trips:trips.length,summary,draft:draftNames,xy});
