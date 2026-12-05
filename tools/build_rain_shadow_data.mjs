import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';

// Reproducible, dated operational overlay. The full timetable stays untouched.
const report=JSON.parse(execFileSync(process.execPath,[new URL('./incident_rain_shadow.mjs',import.meta.url).pathname],
  {encoding:'utf8',maxBuffer:16*1024*1024}));
if(report.publishable||report.from!=='2026-12-05T18:20:00+09:00'||report.counts.timetableInstances!==3814)
  throw new Error('Unexpected rain scenario or publication state');
const dates={};
// Only these same-consist Hoedeok turnbacks pass the available platform and
// occupancy checks. The Seocheongju turnback is not confirmed; the two 12/5
// Chungbuk returns overlap on platform 32, so only the earlier one operates.
const approvedPairs={
  '2026-12-05':[['1422','1427']],
  '2026-12-06':[['1402','1405'],['1404','1409']],
};
const platforms={};vm.createContext(platforms);
vm.runInContext(`${fs.readFileSync(new URL('../data/nimbi_realplat.js',import.meta.url),'utf8')};globalThis.byNo=REAL_PLAT`,platforms);
const serviceMinute=value=>{const [hour,minute]=String(value).split(':').map(Number);return hour*60+minute};
for(const segment of report.segments){
  const prefix=new Map(segment.partialCandidates.map(row=>[row.no,row]));
  const suffix=new Map(segment.farSideCandidates.map(row=>[row.no,row]));
  const selectedPairs=(approvedPairs[segment.serviceDay]||[]).map(([first,second])=>{
    const pair=segment.rotationCompatiblePartialPairs.find(row=>row.first.no===first&&row.second.no===second);
    if(!pair||!Object.values(pair.verified).every(Boolean)||pair.first.to!=='회덕'||pair.second.from!=='회덕')
      throw new Error(`Unverified Hoedeok turnback ${segment.serviceDay}:${first}/${second}`);
    if(!Number.isInteger(platforms.byNo[first]?.회덕)||!Number.isInteger(platforms.byNo[second]?.회덕))
      throw new Error(`Missing in-game Hoedeok platform ${segment.serviceDay}:${first}/${second}`);
    if(serviceMinute(pair.second.departure)-serviceMinute(pair.first.arrival)<5)
      throw new Error(`Insufficient turnback time ${segment.serviceDay}:${first}/${second}`);
    return pair;
  });
  for(let i=0;i<selectedPairs.length;i++)for(let j=i+1;j<selectedPairs.length;j++){
    const first=selectedPairs[i],second=selectedPairs[j];
    const samePlatform=platforms.byNo[first.first.no].회덕===platforms.byNo[second.first.no].회덕;
    const overlaps=serviceMinute(first.first.arrival)<serviceMinute(second.second.departure)&&
      serviceMinute(second.first.arrival)<serviceMinute(first.second.departure);
    if(samePlatform&&overlaps)throw new Error(`Overlapping Hoedeok turnbacks ${segment.serviceDay}`);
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
    approvedPairs:approvedPairs[segment.serviceDay]||[]};
}
const payload={id:report.id,line:report.line,between:report.between,from:report.from,to:report.to,
  status:'operational',source:'tools/incident_rain_shadow.mjs',counts:report.counts,dates};
const script=`/* Reusable active-incident slot. Normal timetable source remains unchanged. */\nif(Date.now()<Date.parse('2026-12-07T04:00:00+09:00'))window.NIMBI_RAIN_PLAN=Object.freeze(${JSON.stringify(payload)});\n`;
const q=value=>`"${String(value??'').replace(/"/g,'""')}"`;
const rows=[['운행일','열차번호','검토 상태','후보 출발역','후보 도착역','비고']];
for(const segment of report.segments)for(const row of segment.treatments){
  const no=row.trainKey.split(':')[1],partial=dates[segment.serviceDay].partial[no];
  rows.push([segment.serviceDay,no,row.disposition,partial?.from||'',partial?.to||'',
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
