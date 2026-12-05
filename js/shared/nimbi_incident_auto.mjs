import {
  assessIncidentEntry, blockedLineNames, buildCorridorIndex, classifyIncidentWindow,
  classifyTrain, edgeId, findTurnbackCandidates, physicalEdgeEvidence,
  proposeShortenedPrefix, validateIncident,
} from './nimbi_incident_engine.mjs';

// One network-wide deterministic clock, never a per-visitor random draw.
// This is a shadow planner: a vehicle rotation is not approved merely because
// its timetable and track route look plausible.
export const AUTO_INCIDENT_POLICY=Object.freeze({
  epoch:'2026-12-06T11:00:00+09:00',minimumQuietDays:180,
  averageAdditionalDays:185,minimumHours:4,maximumHours:24,
  seed:'NIMBIRAIL-major-incident-v1',
});

export const AUTO_INCIDENT_CORRIDORS=Object.freeze([
  ['경부선','천안','목천'],['경부선','북청주','서청주'],
  ['경부선','세천','옥천'],['호남선','회덕','서대전'],
  ['호남선','계룡','논산'],['중앙선','영주','문수'],
  ['장항선','홍성','광천'],['경전선','군북','진주'],
  ['경전선','진주','횡천'],['동해선','간성','속초'],
]);
const DAY=86400000,HOUR=3600000;
function hash(value){let h=2166136261;for(const char of String(value)){
  h^=char.charCodeAt(0);h=Math.imul(h,16777619);
}return h>>>0;}
function unit(key,seed=AUTO_INCIDENT_POLICY.seed){return (hash(`${seed}:${key}`)+0.5)/4294967296;}
function isoKst(ms){
  const d=new Date(ms+9*HOUR),date=d.toISOString().slice(0,19);
  return `${date}+09:00`;
}
function serviceDay(ms){return new Date(ms+5*HOUR).toISOString().slice(0,10);}
function nextServiceBoundary(ms){
  const day=serviceDay(ms),boundary=Date.parse(`${day}T04:00:00+09:00`)+DAY;
  return boundary;
}

export function scheduledMajorIncidents(until,{policy=AUTO_INCIDENT_POLICY,corridors=AUTO_INCIDENT_CORRIDORS}={}){
  const end=Number(new Date(until));if(!Number.isFinite(end))throw new Error('Invalid horizon');
  let priorEnd=Date.parse(policy.epoch);
  if(!Number.isFinite(priorEnd)||!corridors.length)throw new Error('Invalid policy');
  const events=[];
  for(let n=0;n<1000;n++){
    const additional=Math.floor(-Math.log(1-unit(`interval:${n}`,policy.seed))*policy.averageAdditionalDays);
    const start=priorEnd+(policy.minimumQuietDays+additional)*DAY+
      Math.floor(unit(`hour:${n}`,policy.seed)*24)*HOUR+
      Math.floor(unit(`minute:${n}`,policy.seed)*60)*60000;
    if(start>end)break;
    const hours=policy.minimumHours+Math.floor(unit(`duration:${n}`,policy.seed)*
      (policy.maximumHours-policy.minimumHours+1));
    const corridor=corridors[Math.floor(unit(`corridor:${n}`,policy.seed)*corridors.length)];
    const stop=start+hours*HOUR;
    events.push({id:`auto-${n}-${Math.floor(start/DAY)}`,type:['선로 시설 장애','폭우로 인한 선로 장애',
      '대규모 전력 장애','자연재해로 인한 선로 장애'][Math.floor(unit(`type:${n}`,policy.seed)*4)],
      line:corridor[0],between:corridor.slice(1),blockedEdges:[edgeId(corridor[1],corridor[2])],
      occurredAt:isoKst(start),reopenAt:isoKst(stop),mode:'shadow'});
    priorEnd=stop;
  }
  return events;
}

export function activeScheduledIncident(now,options){
  const at=Number(new Date(now));if(!Number.isFinite(at))throw new Error('Invalid time');
  return scheduledMajorIncidents(at,options).findLast(event=>
    Date.parse(event.occurredAt)<=at&&at<Date.parse(event.reopenAt))||null;
}

export function splitIncidentServiceDays(event){
  const from=Date.parse(event.occurredAt),to=Date.parse(event.reopenAt);
  if(!Number.isFinite(from)||!Number.isFinite(to)||to<=from)throw new Error('Invalid incident window');
  const segments=[];
  for(let at=from;at<to;){const stop=Math.min(to,nextServiceBoundary(at));
    segments.push({serviceDay:serviceDay(at),from:isoKst(at),to:isoKst(stop)});at=stop;
  }
  return segments;
}

export function auditAutomaticIncident({event,trains,mapLines,mainlineMap,ingameLines=[],platforms={}}){
  const issues=validateIncident({...event,blockedEdges:event.blockedEdges});
  const corridors=buildCorridorIndex(mapLines),blocked=new Set(event.blockedEdges);
  const relevant=blockedLineNames(blocked,corridors);
  const physical=physicalEdgeEvidence(event,mainlineMap);
  if(!relevant.has(event.line))issues.push('unmapped_corridor');
  if(physical.length!==event.blockedEdges.length||physical.some(row=>!row.verified))
    issues.push('unverified_track');
  const decisions=trains.map(train=>classifyTrain(train,blocked,corridors,relevant,ingameLines));
  const uncertain=decisions.filter(row=>row.status==='review_required').map(row=>row.no);
  if(uncertain.length)issues.push('uncertain_train_routes');
  const byNo=new Map(trains.map(train=>[String(train.no),train]));
  const turnbacks=new Set(Object.values(findTurnbackCandidates({trains,incident:event,byLine:corridors}))
    .flat().map(row=>row.stationId));
  const days=splitIncidentServiceDays(event).map(segment=>{
    const window={...event,occurredAt:segment.from,reopenAt:segment.to};
    const treatments={},partial={},reviews=[];
    for(const decision of decisions){
      if(decision.status!=='affected')continue;
      const train=byNo.get(decision.no),state=classifyIncidentWindow(train,decision,window);
      if(state==='already_clear'||state==='mixed_clear')continue;
      if(state==='after_reopen')continue;
      if(state==='review_required'){treatments[decision.no]='held_at_safe_limit';reviews.push(decision.no);continue;}
      const entry=assessIncidentEntry(train,decision,window);
      if(entry.state==='approaching_blocked_leg'){
        const proposal=proposeShortenedPrefix(train,decision,window);
        const stops=proposal?.retainedStops||[];
        for(let index=stops.length-1;index>0;index--){
          const stop=stops[index],platform=Number(platforms[String(train.no)]?.[stop.s]||stop.p),
            arrival=stop.arr||stop.dep;
          if(!turnbacks.has(stop.s)||!Number.isInteger(platform)||platform<1||!arrival)continue;
          const retained=stops.slice(0,index+1);
          if(classifyTrain({...train,stops:retained},blocked,corridors,relevant,ingameLines).status!=='unaffected')continue;
          partial[decision.no]={kind:'prefix',from:retained[0].s,to:stop.s,
            stops:retained.map(row=>row.s)};
          treatments[decision.no]='shortened_prefix';break;
        }
        if(!treatments[decision.no]){treatments[decision.no]='held_at_safe_limit';reviews.push(decision.no);}
      }else if(entry.state==='on_blocked_leg'||entry.state==='unknown_time'){
        treatments[decision.no]='held_at_safe_limit';reviews.push(decision.no);
      }else treatments[decision.no]='cancelled';
    }
    for(const decision of decisions)if(decision.status==='affected'&&
      classifyIncidentWindow(byNo.get(decision.no),decision,window)==='restricted'&&
      !treatments[decision.no])issues.push(`unrestricted:${segment.serviceDay}:${decision.no}`);
    return {...segment,treatments,partial,reviews};
  });
  return {event,physical,issues:[...new Set(issues)],uncertain,days,
    auditCount:decisions.length,affectedCount:decisions.filter(row=>row.status==='affected').length,
    // This is intentionally not an operational approval. The existing
    // vehicle optimizer and cross-day return check must approve the draft.
    operationallyApproved:false,
    outstandingChecks:['vehicle_rotation','cross_day_recovery','platform_occupancy',
      'notice_and_attachment_sync']};
}
