import fs from 'node:fs';
import {execFileSync} from 'node:child_process';

// Reproducible data handoff. This is a shadow audit, not a published service plan.
const report=JSON.parse(execFileSync(process.execPath,[new URL('./incident_rain_shadow.mjs',import.meta.url).pathname],
  {encoding:'utf8',maxBuffer:16*1024*1024}));
if(report.publishable||report.from!=='2026-12-05T18:20:00+09:00'||report.counts.timetableInstances!==3814)
  throw new Error('Unexpected rain scenario or publication state');
const dates={};
for(const segment of report.segments){
  const treatments=Object.fromEntries(segment.treatments.filter(row=>!['normal','completed'].includes(row.disposition))
    .map(row=>[row.trainKey.split(':')[1],row.disposition]));
  const prefix=new Map(segment.partialCandidates.map(row=>[row.no,row]));
  const suffix=new Map(segment.farSideCandidates.map(row=>[row.no,row]));
  const partial=segment.rotationCompatiblePartialPairs.flatMap(pair=>{
    const first=prefix.get(pair.first.no),second=suffix.get(pair.second.no);
    if(!first||!second)throw new Error('Missing paired shortening data');
    return [[first.no,{from:first.from,to:first.to,stops:first.retainedStops,kind:'prefix'}],
      [second.no,{from:second.from,to:second.to,stops:second.retainedStops,kind:'suffix'}]];
  });
  if(Object.keys(treatments).length!==segment.treatments.length-(segment.treatmentCounts.normal||0)-(segment.treatmentCounts.completed||0))
    throw new Error('Duplicate or missing train dispositions');
  dates[segment.serviceDay]={treatments,partial:Object.fromEntries(partial),counts:segment.treatmentCounts};
}
const payload={id:report.id,line:report.line,between:report.between,from:report.from,to:report.to,
  status:'shadow',source:'tools/incident_rain_shadow.mjs',counts:report.counts,dates};
const script=`/* Generated dated audit. The runtime conservatively holds unresolved trips; no partial trip is authorized. */\nwindow.NIMBI_RAIN_PLAN=Object.freeze(${JSON.stringify(payload)});\n`;
const q=value=>`"${String(value??'').replace(/"/g,'""')}"`;
const rows=[['운행일','열차번호','검토 상태','후보 출발역','후보 도착역','비고']];
for(const segment of report.segments)for(const row of segment.treatments){
  const no=row.trainKey.split(':')[1],partial=dates[segment.serviceDay].partial[no];
  rows.push([segment.serviceDay,no,row.disposition,partial?.from||'',partial?.to||'',
    partial?'편성 연결 적합 후보·회차/복수 영업일 미확정':'']);
}
const csv='\ufeff'+rows.map(row=>row.map(q).join(',')).join('\n')+'\n';
const outputs=[[new URL('../data/nimbi_rain_plan.js',import.meta.url),script],
  [new URL('../assets/notices/20261205-06-rain-shadow-audit.csv',import.meta.url),csv]];
for(const [path,contents] of outputs){
  if(process.argv.includes('--check')){
    if(fs.readFileSync(path,'utf8')!==contents)throw new Error(`Stale generated file: ${path.pathname}`);
  }else fs.writeFileSync(path,contents);
}
console.log(`${process.argv.includes('--check')?'Verified':'Built'} ${report.counts.timetableInstances} dated train audits`);
