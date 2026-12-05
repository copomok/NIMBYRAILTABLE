import { execFileSync } from 'node:child_process';

// A single 16h40m closure crosses the 04:00 service-day boundary. Run each
// timetable service day once; never reuse 12/5 train numbers for 12/6 trips.
const segments=[
  { serviceDay:'2026-12-05', from:'2026-12-05T18:20:00+09:00', to:'2026-12-06T04:00:00+09:00' },
  { serviceDay:'2026-12-06', from:'2026-12-06T04:00:00+09:00', to:'2026-12-06T11:00:00+09:00' },
];
const segmentReports=segments.map(({serviceDay,from,to})=>{
  const raw=execFileSync(process.execPath,[new URL('./incident_dry_run.mjs',import.meta.url).pathname,
    '--line=경부선','--between=회덕,대전','--confirm-display-edge=user',`--start=${from}`,`--reopen=${to}`,
    '--type=폭우로 인한 선로 시설 장애'],{encoding:'utf8'});
  const result=JSON.parse(raw);
  const restricted=result.affected.filter(row=>row.incidentWindow==='restricted');
  const changed=new Set(result.conservativeDraft.changedTrains.map(row=>row.no));
  const unsafe=new Set(result.conservativeDraft.defects.filter(defect=>
    ['in_progress_vehicle_location_unknown','already_running_cannot_cancel'].includes(defect.code)).map(defect=>defect.no));
  const uncovered=restricted.filter(row=>!changed.has(row.no)||unsafe.has(row.no));
  const closureEntryCounts=Object.fromEntries([...new Set(result.affected.map(row=>row.closureEntry.state))].map(state=>
    [state,result.affected.filter(row=>row.closureEntry.state===state).length]));
  const pairFirst=new Set(result.rotationCompatiblePartialPairs.map(pair=>pair.first.no));
  const pairSecond=new Set(result.rotationCompatiblePartialPairs.map(pair=>pair.second.no));
  const byAffected=new Map(result.affected.map(row=>[row.no,row]));
  const treatments=result.trainDecisions.map(decision=>{
    const no=decision.no,trainKey=`${serviceDay}:${no}`,affected=byAffected.get(no);
    let disposition='normal';
    if(decision.status==='review_required')disposition='route_review';
    else if(affected?.incidentWindow==='already_clear')disposition='completed';
    else if(affected?.incidentWindow==='restricted'){
      if(pairFirst.has(no))disposition='shortened_prefix_candidate';
      else if(pairSecond.has(no))disposition='shortened_suffix_candidate';
      else if(unsafe.has(no))disposition='held_location_review';
      else disposition='cancelled_candidate';
    }else if(affected?.incidentWindow==='review_required')disposition='time_review';
    else if(affected?.incidentWindow==='after_reopen')disposition='normal_pending_vehicle_link';
    return {trainKey,disposition};
  });
  const treatmentCounts=Object.fromEntries([...new Set(treatments.map(row=>row.disposition))].map(disposition=>
    [disposition,treatments.filter(row=>row.disposition===disposition).length]));
  return {serviceDay,from,to,physicalVerified:result.publication.checks.physicalEdgesVerified,
    directStopPairAudit:result.directStopPairAudit,
    totals:result.totals,closureEntryCounts,affectedTrainKeys:result.affected.map(row=>`${serviceDay}:${row.no}`),
    partialCandidates:result.partialCandidates.map(row=>({...row,trainKey:`${serviceDay}:${row.no}`})),
    farSideCandidates:result.farSideCandidates.map(row=>({...row,trainKey:`${serviceDay}:${row.no}`})),
    rotationCompatiblePartialPairs:result.rotationCompatiblePartialPairs,
    affectedConsists:result.affectedConsists,turnbackCandidates:result.turnbackCandidates,
    treatments,treatmentCounts,
    restrictedTrainKeys:restricted.map(row=>`${serviceDay}:${row.no}`),
    approachingTrainKeys:restricted.filter(row=>row.closureEntry.state==='approaching_blocked_leg').map(row=>`${serviceDay}:${row.no}`),
    proposedCancelledTrainKeys:result.conservativeDraft.changedTrains.map(row=>`${serviceDay}:${row.no}`),
    unresolvedRestrictedTrainKeys:uncovered.map(row=>`${serviceDay}:${row.no}`),
    defects:result.conservativeDraft.defects,
    publishable:result.publication.allowed};
});
const report={id:'shadow-2026-12-05-06-heavy-rain-hoedeok-daejeon',type:'폭우로 인한 선로 시설 장애',
  line:'경부선',between:['회덕','대전'],from:segments[0].from,to:segments.at(-1).to,
  durationMinutes:1000,mode:'shadow',
  counts:{timetableInstances:segmentReports.reduce((n,row)=>n+row.totals.trains,0),
    directlyAffected:segmentReports.reduce((n,row)=>n+row.totals.affected,0),
    restrictedDuringClosure:segmentReports.reduce((n,row)=>n+row.totals.restrictedDuringClosure,0)},
  segments:segmentReports,
  publishable:segmentReports.every(row=>row.publishable&&row.physicalVerified&&row.unresolvedRestrictedTrainKeys.length===0),
  note:'One physical closure, two service-day instances. An invalid consist or unknown in-progress vehicle position prevents live publication; no train is silently treated as safely operated.'};
console.log(JSON.stringify(report,null,2));
