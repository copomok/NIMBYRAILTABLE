import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';

// Reproducible, dated operational overlay. The full timetable stays untouched.
const report=JSON.parse(execFileSync(process.execPath,[new URL('./incident_rain_shadow.mjs',import.meta.url).pathname],
  {encoding:'utf8',maxBuffer:16*1024*1024}));
if(report.publishable||report.from!=='2026-12-05T18:20:00+09:00'||report.counts.timetableInstances!==3814)
  throw new Error('Unexpected rain scenario or publication state');
const dates={};
const platforms={};vm.createContext(platforms);
vm.runInContext(`${fs.readFileSync(new URL('../data/nimbi_platform_db.js',import.meta.url),'utf8')};${fs.readFileSync(new URL('../data/nimbi_realplat.js',import.meta.url),'utf8')};globalThis.byNo=REAL_PLAT;globalThis.byStation=PLATFORM_DB`,platforms);
const trainContext={};vm.createContext(trainContext);
for(const name of [
  'nimbi_rail_data','nimbi_north_ingame_routes','nimbi_station_data',
  'nimbi_north_station_revision','nimbi_north_rail_revision','nimbi_gonam_itx_revision',
  'nimbi_pass_stations_revision','nimbi_20261027_revision','nimbi_realplat','nimbi_homonyms',
  'nimbi_regional_platforms','nimbi_gyeongui_20261027_revision',
  'nimbi_nyongwon_20261027_stations','nimbi_global_schedule_revision','nimbi_20261030_revision'
])vm.runInContext(fs.readFileSync(new URL(`../data/${name}.js`,import.meta.url),'utf8'),trainContext);
vm.runInContext('globalThis.byNo=new Map(ALL_TRAINS.map(train=>[String(train.no),train]))',trainContext);
const serviceMinute=value=>{const [hour,minute]=String(value).split(':').map(Number);return hour*60+minute};
function terminalPlatform(no,station,role){
  const train=trainContext.byNo.get(no),stop=train?.stops?.find(row=>row.s===station);
  const actual=Number(platforms.byNo[no]?.[station]||stop?.p);
  if(Number.isInteger(actual)&&actual>0)return actual;
  // The Seoul–Daejeon Mugunghwa line uses 32/33 at Hoedeok in the in-game
  // station platform table. Train-specific pass records omit that platform.
  const expected=role==='arrival'?32:33;
  const entry=platforms.byStation?.['회덕']?.[expected];
  if(station==='회덕'&&train?.grade==='무궁화호'&&
    entry?.l?.some(line=>line.includes('서울-대전 무궁화호'))&&
    [train.stops[0]?.s,train.stops.at(-1)?.s].sort().join('-')==='대전-서울')return expected;
  return null;
}
for(const segment of report.segments){
  const prefix=new Map(segment.partialCandidates.map(row=>[row.no,row]));
  const suffix=new Map(segment.farSideCandidates.map(row=>[row.no,row]));
  const selectedPairs=segment.rotationCompatiblePartialPairs.filter(pair=>{
    const station=pair.first.to;
    if(!['회덕','서청주'].includes(station)||pair.second.from!==station||
      !Object.values(pair.verified).every(Boolean))return false;
    if(!terminalPlatform(pair.first.no,station,'arrival')||
      !terminalPlatform(pair.second.no,station,'departure'))return false;
    return serviceMinute(pair.second.departure)-serviceMinute(pair.first.arrival)>=5;
  });
  for(let i=0;i<selectedPairs.length;i++)for(let j=i+1;j<selectedPairs.length;j++){
    const first=selectedPairs[i],second=selectedPairs[j];
    if(first.first.to!==second.first.to)continue;
    const station=first.first.to;
    for(const a of [{no:first.first.no,at:first.first.arrival,role:'arrival'},
      {no:first.second.no,at:first.second.departure,role:'departure'}])
      for(const b of [{no:second.first.no,at:second.first.arrival,role:'arrival'},
        {no:second.second.no,at:second.second.departure,role:'departure'}])
        if(terminalPlatform(a.no,station,a.role)===terminalPlatform(b.no,station,b.role)&&
          Math.abs(serviceMinute(a.at)-serviceMinute(b.at))<5)
          throw new Error(`Overlapping turnback berth ${segment.serviceDay}:${station}`);
  }
  const active=segment.serviceDay==='2026-12-05'?
    new Set(segment.approachingTrainKeys.map(key=>key.split(':')[1]).filter(no=>prefix.has(no))):new Set();
  const partial=selectedPairs.flatMap(pair=>{
    const first=prefix.get(pair.first.no),second=suffix.get(pair.second.no);
    if(!first||!second)throw new Error('Missing paired shortening data');
    active.add(first.no);active.add(second.no);
    return [[first.no,{from:first.from,to:first.to,stops:first.retainedStops,kind:'prefix'}],
      [second.no,{from:second.from,to:second.to,stops:second.retainedStops,kind:'suffix'}]];
  });
  for(const no of active)if(!partial.some(([key])=>key===no)){
    const first=prefix.get(no);
    if(!first)throw new Error(`No safe pre-blocked stop for ${no}`);
    partial.push([no,{from:first.from,to:first.to,stops:first.retainedStops,kind:'prefix'}]);
  }
  const activePartial=Object.fromEntries(partial);
  const treatments=Object.fromEntries(segment.treatments.filter(row=>!['normal','completed'].includes(row.disposition))
    .map(row=>{
      const no=row.trainKey.split(':')[1],operated=activePartial[no];
      return [no,operated?`shortened_${operated.kind}`:
        row.disposition==='held_location_review'?'held_at_safe_limit':
        row.disposition==='normal_pending_vehicle_link'?'cancelled_vehicle_link':'cancelled'];
    }));
  if(Object.keys(treatments).length!==segment.treatments.length-(segment.treatmentCounts.normal||0)-(segment.treatmentCounts.completed||0))
    throw new Error('Duplicate or missing train dispositions');
  const counts=Object.fromEntries([...new Set(Object.values(treatments))].map(status=>
    [status,Object.values(treatments).filter(value=>value===status).length]));
  dates[segment.serviceDay]={treatments,partial:activePartial,counts,auditCounts:segment.treatmentCounts,
    approvedPairs:selectedPairs.map(pair=>[pair.first.no,pair.second.no])};
}
const payload={id:report.id,line:report.line,between:report.between,from:report.from,to:report.to,
  status:'operational',source:'tools/incident_rain_shadow.mjs',counts:report.counts,dates};
const script=`/* Reusable active-incident slot. Normal timetable source remains unchanged. */\nif(Date.now()<Date.parse('2026-12-07T04:00:00+09:00'))window.NIMBI_RAIN_PLAN=Object.freeze(${JSON.stringify(payload)});\n`;
const q=value=>`"${String(value??'').replace(/"/g,'""')}"`;
const rows=[['운행일','열차번호','검토 상태','후보 출발역','후보 도착역','비고']];
for(const segment of report.segments)for(const row of segment.treatments){
  const no=row.trainKey.split(':')[1],partial=dates[segment.serviceDay].partial[no];
  rows.push([segment.serviceDay,no,dates[segment.serviceDay].treatments[no]||row.disposition,partial?.from||'',partial?.to||'',
    partial?`실운행 단축: ${partial.from}→${partial.to}`:'']);
}
const csv='\ufeff'+rows.map(row=>row.map(q).join(',')).join('\n')+'\n';
const outputs=[[new URL('../data/nimbi_active_incident_plan.js',import.meta.url),script],
  [new URL('../assets/notices/20261205-06-rain-shadow-audit.csv',import.meta.url),csv]];
for(const [path,contents] of outputs){
  if(process.argv.includes('--check')){
    if(fs.readFileSync(path,'utf8')!==contents)throw new Error(`Stale generated file: ${path.pathname}`);
  }else fs.writeFileSync(path,contents);
}
console.log(`${process.argv.includes('--check')?'Verified':'Built'} ${report.counts.timetableInstances} dated train audits`);
