import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {optimizeIncidentRotation} from '../js/shared/nimbi_incident_rotation.mjs';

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
const serviceMinute=value=>{const match=String(value||'').match(/^(\d{1,2}):(\d{2})$/);
  if(!match||Number(match[2])>59)return NaN;
  const n=Number(match[1])*60+Number(match[2]);return n<240?n+1440:n};
const inferredStock=[];
const reconstructedStock=[];
function terminalPlatform(no,station,role){
  const train=trainContext.byNo.get(no),stop=train?.stops?.find(row=>row.s===station);
  const actual=Number(platforms.byNo[no]?.[station]||stop?.p);
  if(Number.isInteger(actual)&&actual>0)return actual;
  // The in-game Hoedeok table explicitly assigns both Seoul–Daejeon and
  // Seoul–Busan Mugunghwa services to 32/33. Their pass records omit p.
  const expected=role==='arrival'?32:33;
  const entry=platforms.byStation?.['회덕']?.[expected];
  const endpoints=[train?.stops?.[0]?.s,train?.stops?.at(-1)?.s];
  const route=endpoints.sort().join('-');
  if(station==='회덕'&&train?.grade==='무궁화호'&&
    ['대전-서울','부산-서울'].includes(route)&&
    entry?.l?.some(line=>line.includes(`${endpoints.reverse().join('-')} 무궁화호`)))return expected;
  return null;
}
function priorDayLocation(set){
  const prior=dates['2026-12-05'];
  if(!prior)return null;
  if(prior.vehicleJourneys&&Object.hasOwn(prior.vehicleJourneys,set.id))
    return prior.vehicleJourneys[set.id];
  const origin=trainContext.byNo.get(set.normalSequence[0])?.stops?.[0]?.s;
  let station=origin,at=-Infinity,operated=0;
  for(const no of set.normalSequence){
    const status=prior.treatments[no];
    if(status==='held_at_safe_limit')return null;
    if(status&&!status.startsWith('shortened_'))continue;
    const train=trainContext.byNo.get(no),part=prior.partial[no];
    const stops=part?(part.kind==='prefix'?train.stops.slice(0,part.stops.length):
      train.stops.slice(-part.stops.length)):train.stops;
    const first=stops[0],last=stops.at(-1),depart=serviceMinute(first.dep||first.arr),
      arrive=serviceMinute(last.arr||last.dep);
    if(station!==first.s||!Number.isFinite(depart)||!Number.isFinite(arrive)||
      arrive<depart||depart-at<5)return null;
    station=last.s;at=arrive;operated++;
  }
  return {station,originalOrigin:origin,operated};
}
for(const segment of report.segments){
  const prefix=new Map(segment.partialCandidates.map(row=>[row.no,row]));
  const suffix=new Map(segment.farSideCandidates.map(row=>[row.no,row]));
  const turnbacks=new Set(Object.values(segment.turnbackCandidates).flat().map(row=>row.stationId));
  // An approaching train may have a safe last stop that is not a verified
  // turnback. Retire it at the nearest earlier verified berth instead.
  if(segment.serviceDay==='2026-12-05')for(const key of segment.approachingTrainKeys){
    const no=key.split(':')[1],candidate=prefix.get(no);
    if(!candidate||turnbacks.has(candidate.to)&&terminalPlatform(no,candidate.to,'arrival'))continue;
    const train=trainContext.byNo.get(no),limit=candidate.retainedStops.length;
    for(let i=limit-1;i>0;i--){
      const stop=train?.stops?.[i],arrival=stop?.arr||stop?.dep;
      if(!stop||!turnbacks.has(stop.s)||!terminalPlatform(no,stop.s,'arrival')||
        !Number.isFinite(serviceMinute(arrival)))continue;
      prefix.set(no,{...candidate,to:stop.s,arrival,
        retainedStops:train.stops.slice(0,i+1).map(item=>item.s)});
      break;
    }
  }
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
  const raw=new Map(segment.treatments.map(row=>[row.trainKey.split(':')[1],row.disposition]));
  const cutByNo=new Map([...prefix.values(),...suffix.values()].map(row=>[row.no,row]));
  const optimizedConsists=[];
  const berthConflicts=()=>{
    const berths=[];
    for(const [no,part] of Object.entries(activePartial)){
      const candidate=part.kind==='prefix'?prefix.get(no):suffix.get(no);
      const station=part.kind==='prefix'?part.to:part.from;
      const role=part.kind==='prefix'?'arrival':'departure';
      const platform=terminalPlatform(no,station,role),at=serviceMinute(role==='arrival'?candidate?.arrival:candidate?.departure);
      if(!platform||!Number.isFinite(at))throw new Error(`Unverified partial terminal ${no}:${station}`);
      berths.push({no,station,platform,at});
    }
    const conflicts=[];
    for(let i=0;i<berths.length;i++)for(let j=i+1;j<berths.length;j++){
      const a=berths[i],b=berths[j];
      if(a.station===b.station&&a.platform===b.platform&&Math.abs(a.at-b.at)<5)
        conflicts.push(`${a.station}:${[a.no,b.no].sort().join('/')}`);
    }
    return conflicts;
  };
  const baselineBerthConflicts=new Set(berthConflicts());
  const proposals=[];
  for(const set of segment.affectedConsists){
    const prior=segment.serviceDay==='2026-12-06'?priorDayLocation(set):null;
    if(segment.serviceDay==='2026-12-06'&&!prior){
      for(const no of set.normalSequence){
        treatments[no]='cancelled_vehicle_link';delete activePartial[no];
      }
      continue;
    }
    const trips=set.normalSequence.map(no=>{
      const train=trainContext.byNo.get(no),first=train?.stops?.[0],last=train?.stops?.at(-1);
      if(!first||!last)throw new Error(`Missing consist train ${set.id}:${no}`);
      const original={from:first.s,to:last.s,depart:first.dep||first.arr,arrive:last.arr||last.dep};
      const disposition=raw.get(no),restricted=['shortened_prefix_candidate','shortened_suffix_candidate',
        'cancelled_candidate','held_location_review'].includes(disposition);
      const mustOperate=segment.serviceDay==='2026-12-05'&&
        serviceMinute(original.depart)<serviceMinute('18:20');
      const options=[];
      if(!restricted)options.push({status:'normal',operated:true,...original});
      for(const [kind,candidate,role] of [['prefix',prefix.get(no),'arrival'],['suffix',suffix.get(no),'departure']]){
        if(!restricted||!candidate?.safePath)continue;
        const station=kind==='prefix'?candidate.to:candidate.from;
        if(!turnbacks.has(station)||!terminalPlatform(no,station,role))continue;
        options.push({status:`shortened_${kind}`,operated:true,
          from:candidate.from,to:candidate.to,
          depart:kind==='prefix'?original.depart:candidate.departure,
          arrive:kind==='prefix'?candidate.arrival:original.arrive});
      }
      if(!mustOperate&&disposition!=='completed')options.push({status:'cancelled',operated:false});
      return {no,normal:original,options,mustOperate};
    });
    const plan=optimizeIncidentRotation({id:set.id,trips,startingStation:prior?.station});
    if(!plan){
      if(prior&&prior.station!==trips[0].normal.from)for(const no of set.normalSequence){
        treatments[no]='cancelled_vehicle_link';delete activePartial[no];
      }
      continue;
    }
    const baseline=prior&&prior.station!==trips[0].normal.from?0:
      set.normalSequence.filter(no=>!treatments[no]||treatments[no].startsWith('shortened_')).length;
    if(plan.operated<baseline)continue;
    proposals.push({set,plan,prior,gain:plan.operated-baseline});
  }
  proposals.sort((a,b)=>b.gain-a.gain||b.plan.operated-a.plan.operated);
  for(const {set,plan,prior} of proposals){
    const before=set.normalSequence.map(no=>[no,treatments[no],activePartial[no]]);
    for(const action of plan.actions){
      const no=action.no,disposition=raw.get(no),status=action.status;
      if(status==='normal'){delete treatments[no];delete activePartial[no];continue;}
      if(status.startsWith('shortened_')){
        const candidate=status==='shortened_prefix'?prefix.get(no):suffix.get(no);
        if(!candidate||!cutByNo.has(no))throw new Error(`Missing verified cut ${no}`);
        treatments[no]=status;
        activePartial[no]={from:candidate.from,to:candidate.to,stops:candidate.retainedStops,
          kind:status.slice('shortened_'.length)};
      }else{
        treatments[no]=disposition==='normal_pending_vehicle_link'||disposition==='normal'?
          'cancelled_vehicle_link':disposition==='held_location_review'?'held_at_safe_limit':'cancelled';
        delete activePartial[no];
      }
    }
    if(berthConflicts().some(key=>!baselineBerthConflicts.has(key))){
      for(const [no,status,partial] of before){
        if(status)treatments[no]=status;else delete treatments[no];
        if(partial)activePartial[no]=partial;else delete activePartial[no];
      }
      if(prior&&prior.station!==trainContext.byNo.get(set.normalSequence[0]).stops[0].s)
        for(const no of set.normalSequence){treatments[no]='cancelled_vehicle_link';delete activePartial[no]}
      continue;
    }
    optimizedConsists.push({id:set.id,origin:plan.origin,finalStation:plan.finalStation,
      operated:plan.operated,actions:plan.actions});
  }
  // Shadow-only compatible-stock reassignment: an already running train on
  // the south side supplies one real vehicle. Pair its shortened arrival at
  // Daejeon with one later shortened departure returning to its origin.
  // Carry that same vehicle to the next service day; never seed extra stock.
  const confirmed=new Set(segment.affectedConsists.flatMap(set=>set.normalSequence));
  const inferredTurnbacks=[];
  const suffixes=segment.farSideCandidates.filter(row=>row.safePath&&row.from==='대전'&&
    !confirmed.has(row.no)&&raw.get(row.no)==='cancelled_candidate'&&
    terminalPlatform(row.no,'대전','departure'));
  const usedSuffix=new Set(),usedPrefix=new Set();
  function applyInferred(first,second,vehicle){
    const no1=first.no,no2=second.no;
    if(no1===no2||usedPrefix.has(no1)||usedSuffix.has(no2)||
      serviceMinute(second.departure)-serviceMinute(first.arrival)<5)return false;
    const oldFirst=[treatments[no1],activePartial[no1]],oldSecond=[treatments[no2],activePartial[no2]];
    treatments[no1]='shortened_prefix';activePartial[no1]={from:first.from,to:first.to,
      stops:first.retainedStops,kind:'prefix'};
    treatments[no2]='shortened_suffix';activePartial[no2]={from:second.from,to:second.to,
      stops:second.retainedStops,kind:'suffix'};
    if(berthConflicts().some(key=>!baselineBerthConflicts.has(key))){
      if(oldFirst[0])treatments[no1]=oldFirst[0];else delete treatments[no1];
      if(oldFirst[1])activePartial[no1]=oldFirst[1];else delete activePartial[no1];
      if(oldSecond[0])treatments[no2]=oldSecond[0];else delete treatments[no2];
      if(oldSecond[1])activePartial[no2]=oldSecond[1];else delete activePartial[no2];
      return false;
    }
    usedPrefix.add(no1);usedSuffix.add(no2);
    inferredTurnbacks.push({vehicle,first:no1,second:no2,origin:first.from,
      turnback:'대전',arrival:first.arrival,departure:second.departure});
    return true;
  }
  if(segment.serviceDay==='2026-12-05'){
    const known=new Set(segment.approachingTrainKeys.map(key=>key.split(':')[1]));
    const firsts=segment.partialCandidates.filter(row=>row.safePath&&row.to==='대전'&&
      known.has(row.no)&&activePartial[row.no]?.kind==='prefix'&&
      !confirmed.has(row.no)&&terminalPlatform(row.no,'대전','arrival'))
      .sort((a,b)=>serviceMinute(a.arrival)-serviceMinute(b.arrival));
    for(const first of firsts){
      const grade=trainContext.byNo.get(first.no).grade;
      const candidates=suffixes.filter(second=>!usedSuffix.has(second.no)&&second.to===first.from&&
        trainContext.byNo.get(second.no).grade===grade&&
        serviceMinute(second.departure)-serviceMinute(first.arrival)>=5&&
        serviceMinute(trainContext.byNo.get(second.no).stops.at(-1).arr)<24*60+4*60)
        .sort((a,b)=>serviceMinute(a.departure)-serviceMinute(b.departure));
      for(const second of candidates)if(applyInferred(first,second,`in_progress:${first.no}`)){
        inferredStock.push({vehicle:`in_progress:${first.no}`,grade,station:first.from});break;
      }
    }
  }else{
    // Interval scheduling over only the vehicles proven to have returned on
    // 12/5. A vehicle can perform another short round trip after five minutes.
    const candidates=[];
    for(const first of segment.partialCandidates.filter(row=>row.safePath&&row.to==='대전'&&
      !confirmed.has(row.no)&&terminalPlatform(row.no,'대전','arrival'))){
      const grade=trainContext.byNo.get(first.no).grade;
      for(const second of suffixes)if(second.to===first.from&&
        trainContext.byNo.get(second.no).grade===grade&&
        serviceMinute(second.departure)-serviceMinute(first.arrival)>=5){
        const final=trainContext.byNo.get(second.no).stops.at(-1);
        candidates.push({first,second,grade,finish:serviceMinute(final.arr||final.dep)});
      }
    }
    candidates.sort((a,b)=>a.finish-b.finish||serviceMinute(a.first.arrival)-serviceMinute(b.first.arrival));
    for(const item of candidates){
      const stock=inferredStock.find(vehicle=>vehicle.grade===item.grade&&vehicle.station===item.first.from&&
        (vehicle.availableMinute===undefined||
          serviceMinute(trainContext.byNo.get(item.first.no).stops[0].dep)-vehicle.availableMinute>=5));
      if(!stock||usedPrefix.has(item.first.no)||usedSuffix.has(item.second.no))continue;
      if(applyInferred(item.first,item.second,stock.vehicle))stock.availableMinute=item.finish;
    }
  }
  // A cancelled train number need not keep its original consist. Reuse an
  // idle, verified consist in the same place and of the same grade, but only
  // for a complete out-and-back pair which fits between that consist's other
  // trips. This also lets a train after the line reopens return a vehicle that
  // was shortened to the safe side of the closure earlier that morning.
  const crossReassignments=[];
  const eligible=no=>treatments[no]&&!treatments[no].startsWith('shortened_')&&
    treatments[no]!=='held_at_safe_limit';
  const crossFirsts=[];
  for(const row of segment.partialCandidates.filter(row=>row.safePath&&eligible(row.no))){
    const train=trainContext.byNo.get(row.no);
    for(const [index,stop] of train.stops.slice(0,row.retainedStops.length).entries()){
      if(index===0||!turnbacks.has(stop.s)||!terminalPlatform(row.no,stop.s,'arrival'))continue;
      const arrival=stop.arr||stop.dep;
      if(Number.isFinite(serviceMinute(arrival)))crossFirsts.push({...row,to:stop.s,arrival,
        retainedStops:train.stops.slice(0,index+1).map(item=>item.s)});
    }
  }
  const crossSeconds=[];
  for(const row of segment.farSideCandidates.filter(row=>row.safePath&&eligible(row.no))){
    const train=trainContext.byNo.get(row.no),start=train.stops.length-row.retainedStops.length;
    for(let index=start;index<train.stops.length-1;index++){
      const stop=train.stops[index];
      if(!turnbacks.has(stop.s)||!terminalPlatform(row.no,stop.s,'departure'))continue;
      const departure=stop.dep||stop.arr;
      if(Number.isFinite(serviceMinute(departure)))crossSeconds.push({...row,from:stop.s,departure,
        retainedStops:train.stops.slice(index).map(item=>item.s)});
    }
  }
  for(const row of segment.affectedTrainKeys){
    const no=row.split(':')[1],train=trainContext.byNo.get(no);
    if(raw.get(no)!=='normal_pending_vehicle_link'||!eligible(no)||!train?.stops?.length)continue;
    for(const station of turnbacks){
      const index=train.stops.findIndex(stop=>stop.s===station);
      if(index<=0||index>=train.stops.length-1||!terminalPlatform(no,station,'departure'))continue;
      const departure=train.stops[index].dep||train.stops[index].arr;
      if(!Number.isFinite(serviceMinute(departure))||
        serviceMinute(departure)<serviceMinute('11:00'))continue;
      const candidate={no,from:station,to:train.stops.at(-1).s,departure,
        retainedStops:train.stops.slice(index).map(stop=>stop.s),safePath:true};
      crossSeconds.push(candidate);
    }
  }
  const fleets=[];
  for(const set of segment.affectedConsists){
    const prior=segment.serviceDay==='2026-12-06'?priorDayLocation(set):null;
    const origin=segment.serviceDay==='2026-12-06'?prior?.station:
      trainContext.byNo.get(set.normalSequence[0])?.stops?.[0]?.s;
    if(!origin)continue;
    const grade=trainContext.byNo.get(set.normalSequence[0])?.grade;
    if(!set.normalSequence.every(no=>trainContext.byNo.get(no)?.grade===grade))continue;
    const trips=[];
    for(const no of set.normalSequence){
      if(treatments[no]&&!treatments[no].startsWith('shortened_'))continue;
      const train=trainContext.byNo.get(no),part=activePartial[no],stops=part?
        (part.kind==='prefix'?train.stops.slice(0,part.stops.length):
          train.stops.slice(-part.stops.length)):train.stops;
      trips.push({no,from:stops[0].s,to:stops.at(-1).s,
        depart:serviceMinute(stops[0].dep||stops[0].arr),
        arrive:serviceMinute(stops.at(-1).arr||stops.at(-1).dep)});
    }
    trips.sort((a,b)=>a.depart-b.depart);
    let station=origin,available=-Infinity,valid=true;
    for(const trip of trips){
      if(trip.from!==station||trip.depart-available<5||trip.arrive<trip.depart){valid=false;break}
      station=trip.to;available=trip.arrive;
    }
    if(valid)fleets.push({id:set.id,grade,origin,trips});
  }
  const pairOptions=[];
  for(const first of crossFirsts)for(const second of crossSeconds){
    if(first.no===second.no||first.to!==second.from||first.from!==second.to||
      !turnbacks.has(first.to)||
      trainContext.byNo.get(first.no)?.grade!==trainContext.byNo.get(second.no)?.grade)continue;
    const a=trainContext.byNo.get(first.no),b=trainContext.byNo.get(second.no);
    const depart=serviceMinute(a.stops[0].dep||a.stops[0].arr),
      arrive=serviceMinute(first.arrival),leave=serviceMinute(second.departure),
      finish=serviceMinute(b.stops.at(-1).arr||b.stops.at(-1).dep);
    if(![depart,arrive,leave,finish].every(Number.isFinite)||depart>=arrive||
      leave-arrive<5||finish<=leave||
      (segment.serviceDay==='2026-12-05'&&depart<serviceMinute('18:20')))continue;
    const sameService=a.stops[0].s===b.stops.at(-1).s&&
      a.stops.at(-1).s===b.stops[0].s;
    // Preserve passenger running time, rather than counting closely spaced
    // stations. This favors the longer intact side when both are operable.
    pairOptions.push({first,second,depart,arrive,leave,finish,
      grade:a.grade,weight:(arrive-depart)+(finish-leave)+(sameService?5:0),sameService});
  }
  pairOptions.sort((a,b)=>b.weight-a.weight||Number(b.sameService)-Number(a.sameService)||
    a.finish-b.finish||a.depart-b.depart);
  if(segment.serviceDay==='2026-12-05'){
    // Where a formal consist is absent, two completed, non-overlapping
    // opposite trips of the same service establish one vehicle at its home
    // terminal. Never count one completed trip as two different vehicles.
    const completed=segment.treatments.filter(row=>row.disposition==='completed')
      .map(row=>trainContext.byNo.get(row.trainKey.split(':')[1]))
      .filter(train=>train&&!confirmed.has(String(train.no)));
    const usedCompleted=new Set(),usedRoutes=new Set();
    for(const pair of pairOptions){
      const first=trainContext.byNo.get(pair.first.no),origin=pair.first.from,
        destination=first.stops.at(-1).s;
      const key=`${pair.grade}|${origin}|${destination}`;
      if(usedRoutes.has(key))continue;
      usedRoutes.add(key);
      const outward=completed.filter(train=>train.grade===pair.grade&&
        train.stops[0].s===origin&&train.stops.at(-1).s===destination&&
        !usedCompleted.has(String(train.no)));
      const homeward=completed.filter(train=>train.grade===pair.grade&&
        train.stops[0].s===destination&&train.stops.at(-1).s===origin&&
        !usedCompleted.has(String(train.no)))
        .sort((a,b)=>serviceMinute(b.stops.at(-1).arr)-serviceMinute(a.stops.at(-1).arr));
      let source=null;
      for(const back of homeward){
        const backDepart=serviceMinute(back.stops[0].dep),
          backArrive=serviceMinute(back.stops.at(-1).arr);
        if(backArrive+5>pair.depart||backArrive>=serviceMinute('18:20'))continue;
        for(const out of outward){
          const outArrive=serviceMinute(out.stops.at(-1).arr);
          if(outArrive+5>backDepart)continue;
          const departedAgain=[...trainContext.byNo.values()].some(train=>
            train.grade===pair.grade&&train.stops[0].s===origin&&
            train.stops.at(-1).s===destination&&
            ![String(out.no),String(pair.first.no)].includes(String(train.no))&&
            serviceMinute(train.stops[0].dep)>backArrive&&
            serviceMinute(train.stops[0].dep)<serviceMinute('18:20'));
          if(departedAgain)continue;
          source=[out,back];break;
        }
        if(source)break;
      }
      if(!source)continue;
      const [out,back]=source;
      usedCompleted.add(String(out.no));usedCompleted.add(String(back.no));
      fleets.push({id:`reconstructed:${out.no}/${back.no}`,grade:pair.grade,origin,
        reconstructed:true,trips:[out,back].map(train=>({no:String(train.no),
          from:train.stops[0].s,to:train.stops.at(-1).s,
          depart:serviceMinute(train.stops[0].dep),
          arrive:serviceMinute(train.stops.at(-1).arr)}))});
    }
  }else for(const stock of reconstructedStock)
    fleets.push({id:stock.id,grade:stock.grade,origin:stock.station,
      reconstructed:true,trips:[]});
  const crossUsed=new Set();
  for(const pair of pairOptions){
    const {first,second,depart,arrive,leave,finish}=pair;
    if(crossUsed.has(first.no)||crossUsed.has(second.no)||!eligible(first.no)||!eligible(second.no))continue;
    for(const fleet of fleets){
      if(fleet.grade!==pair.grade)continue;
      const ordered=[...fleet.trips].sort((a,b)=>a.depart-b.depart);
      let at=fleet.origin,available=-Infinity,nextDeparture=Infinity,slot=false;
      for(const trip of [...ordered,{from:null,depart:Infinity}]){
        nextDeparture=trip.depart;
        if(at===first.from&&depart-available>=5&&nextDeparture-finish>=5){slot=true;break}
        if(trip.from===null)break;
        at=trip.to;available=trip.arrive;
      }
      if(!slot)continue;
      const before=[treatments[first.no],activePartial[first.no],
        treatments[second.no],activePartial[second.no]];
      const oldPrefix=prefix.get(first.no),oldSuffix=suffix.get(second.no);
      prefix.set(first.no,first);suffix.set(second.no,second);
      treatments[first.no]='shortened_prefix';activePartial[first.no]={from:first.from,to:first.to,
        stops:first.retainedStops,kind:'prefix'};
      treatments[second.no]='shortened_suffix';activePartial[second.no]={from:second.from,to:second.to,
        stops:second.retainedStops,kind:'suffix'};
      const addedConflicts=berthConflicts().filter(key=>!baselineBerthConflicts.has(key));
      if(addedConflicts.length){
        treatments[first.no]=before[0];treatments[second.no]=before[2];
        if(before[1])activePartial[first.no]=before[1];else delete activePartial[first.no];
        if(before[3])activePartial[second.no]=before[3];else delete activePartial[second.no];
        if(oldPrefix)prefix.set(first.no,oldPrefix);else prefix.delete(first.no);
        if(oldSuffix)suffix.set(second.no,oldSuffix);else suffix.delete(second.no);
        continue;
      }
      fleet.trips.push({no:first.no,from:first.from,to:first.to,depart,arrive},
        {no:second.no,from:second.from,to:second.to,depart:leave,arrive:finish});
      crossUsed.add(first.no);crossUsed.add(second.no);
      crossReassignments.push({vehicle:fleet.id,first:first.no,second:second.no,
        origin:first.from,turnback:first.to,arrival:first.arrival,departure:second.departure});
      break;
    }
  }
  // Augment two already valid round trips with one more. The original
  // consist boundaries are not sacred: swapping the return train numbers can
  // let three vehicles each make a legal round trip where two fixed pairs
  // left an outbound and inbound train cancelled.
  const activePairs=[];
  for(const plan of optimizedConsists){
    const operated=plan.actions.filter(row=>row.status!=='cancelled');
    const first=operated.find(row=>row.status==='shortened_prefix');
    const second=operated.find(row=>row.status==='shortened_suffix');
    if(operated.length===2&&first&&second)
      activePairs.push({vehicle:plan.id,first:first.no,second:second.no,kind:'confirmed'});
  }
  for(const row of crossReassignments)
    activePairs.push({vehicle:row.vehicle,first:row.first,second:row.second,kind:'cross'});
  const pairVehicle=id=>fleets.find(fleet=>fleet.id===id);
  const pairShape=row=>{
    const first=prefix.get(row.first),second=suffix.get(row.second);
    return first&&second?{origin:first.from,terminal:first.to,
      grade:trainContext.byNo.get(row.first)?.grade}:null;
  };
  const fitPair=(fleet,part)=>{
    if(fleet.grade!==part.grade)return false;
    let station=fleet.origin,available=-Infinity;
    for(const trip of [...fleet.trips].sort((a,b)=>a.depart-b.depart)
      .concat([{from:null,depart:Infinity}])){
      if(station===part.first.from&&part.depart-available>=5&&trip.depart-part.finish>=5){
        fleet.trips.push({no:part.first.no,from:part.first.from,to:part.first.to,
          depart:part.depart,arrive:part.arrive},
        {no:part.second.no,from:part.second.from,to:part.second.to,
          depart:part.leave,arrive:part.finish});
        return true;
      }
      if(trip.from===null)break;
      station=trip.to;available=trip.arrive;
    }
    return false;
  };
  const paired=(first,second)=>{
    if(first.to!==second.from||first.from!==second.to||first.no===second.no)return null;
    const a=trainContext.byNo.get(first.no),b=trainContext.byNo.get(second.no);
    if(a?.grade!==b?.grade)return null;
    const depart=serviceMinute(a.stops[0].dep||a.stops[0].arr),
      arrive=serviceMinute(first.arrival),leave=serviceMinute(second.departure),
      finish=serviceMinute(b.stops.at(-1).arr||b.stops.at(-1).dep);
    return [depart,arrive,leave,finish].every(Number.isFinite)&&
      depart<arrive&&leave-arrive>=5&&finish>leave?
      {first,second,depart,arrive,leave,finish,grade:a.grade}:null;
  };
  augment:for(let ai=0;ai<activePairs.length;ai++)for(let bi=ai+1;bi<activePairs.length;bi++){
    const a=activePairs[ai],b=activePairs[bi],shape=pairShape(a),other=pairShape(b);
    if(!shape||!other||shape.origin!==other.origin||shape.terminal!==other.terminal||
      shape.grade!==other.grade||!pairVehicle(a.vehicle)||!pairVehicle(b.vehicle))continue;
    for(const extraFirst of crossFirsts.filter(row=>eligible(row.no)&&row.from===shape.origin&&
      row.to===shape.terminal&&trainContext.byNo.get(row.no)?.grade===shape.grade))
      for(const extraSecond of crossSeconds.filter(row=>eligible(row.no)&&
        row.from===shape.terminal&&row.to===shape.origin&&
        trainContext.byNo.get(row.no)?.grade===shape.grade)){
        const firsts=[prefix.get(a.first),prefix.get(b.first),extraFirst],
          seconds=[suffix.get(a.second),suffix.get(b.second),extraSecond];
        if(firsts.some(row=>!row)||seconds.some(row=>!row))continue;
        const oldNos=new Set([a.first,a.second,b.first,b.second]);
        for(const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){
          const pairs=firsts.map((first,index)=>paired(first,seconds[order[index]]));
          if(pairs.some(row=>!row))continue;
          const copies=fleets.map(fleet=>({...fleet,
            trips:fleet.trips.filter(trip=>!oldNos.has(trip.no))}));
          const assigned=[];
          const assign=index=>{
            if(index===pairs.length)return true;
            for(const fleet of copies){
              const oldLength=fleet.trips.length;
              if(!fitPair(fleet,pairs[index]))continue;
              assigned[index]=fleet.id;
              if(assign(index+1))return true;
              fleet.trips.length=oldLength;
            }
            return false;
          };
          if(!assign(0))continue;
          const changed=new Set([...oldNos,extraFirst.no,extraSecond.no]);
          const saved=[...changed].map(no=>[no,treatments[no],activePartial[no],
            prefix.get(no),suffix.get(no)]);
          for(const no of oldNos){
            treatments[no]='cancelled';delete activePartial[no];
          }
          for(const pair of pairs){
            treatments[pair.first.no]='shortened_prefix';
            activePartial[pair.first.no]={from:pair.first.from,to:pair.first.to,
              stops:pair.first.retainedStops,kind:'prefix'};prefix.set(pair.first.no,pair.first);
            treatments[pair.second.no]='shortened_suffix';
            activePartial[pair.second.no]={from:pair.second.from,to:pair.second.to,
              stops:pair.second.retainedStops,kind:'suffix'};suffix.set(pair.second.no,pair.second);
          }
          if(berthConflicts().some(key=>!baselineBerthConflicts.has(key))){
            for(const [no,status,part,p,s] of saved){
              if(status)treatments[no]=status;else delete treatments[no];
              if(part)activePartial[no]=part;else delete activePartial[no];
              if(p)prefix.set(no,p);else prefix.delete(no);
              if(s)suffix.set(no,s);else suffix.delete(no);
            }
            continue;
          }
          for(let index=0;index<fleets.length;index++)fleets[index].trips=copies[index].trips;
          for(const old of [a,b]){
            if(old.kind==='confirmed'){
              const index=optimizedConsists.findIndex(row=>row.id===old.vehicle);
              if(index>=0)optimizedConsists.splice(index,1);
            }else{
              const index=crossReassignments.findIndex(row=>row.vehicle===old.vehicle&&
                row.first===old.first&&row.second===old.second);
              if(index>=0)crossReassignments.splice(index,1);
            }
          }
          for(const [index,pair] of pairs.entries())crossReassignments.push({
            vehicle:assigned[index],first:pair.first.no,second:pair.second.no,
            origin:pair.first.from,turnback:pair.first.to,
            arrival:pair.first.arrival,departure:pair.second.departure});
          break augment;
        }
      }
  }
  const vehicleJourneys=Object.fromEntries(fleets.map(fleet=>{
    const ordered=[...fleet.trips].sort((a,b)=>a.depart-b.depart);
    return [fleet.id,{station:ordered.at(-1)?.to||fleet.origin,
      originalOrigin:fleet.reconstructed?fleet.origin:trainContext.byNo.get(
        segment.affectedConsists.find(set=>set.id===fleet.id).normalSequence[0]).stops[0].s,
      operated:ordered.length}];
  }));
  const vehicleTimelines=Object.fromEntries(fleets.map(fleet=>[fleet.id,{
    origin:fleet.origin,grade:fleet.grade,reconstructed:!!fleet.reconstructed,
    trips:[...fleet.trips].sort((a,b)=>a.depart-b.depart)}]));
  if(segment.serviceDay==='2026-12-05')for(const fleet of fleets.filter(row=>row.reconstructed&&
    crossReassignments.some(pair=>pair.vehicle===row.id)))
    reconstructedStock.push({id:fleet.id,grade:fleet.grade,
      station:vehicleJourneys[fleet.id].station});
  if(segment.serviceDay==='2026-12-05'){
    // The Seoul–Jinju 1024/1027 round trip cleared the blocked edge before
    // 18:20 and returned to Jinju at 18:46. It is an inferred (not numbered)
    // consist available for a following-day Jinju-origin round trip.
    const outward=trainContext.byNo.get('1024'),homeward=trainContext.byNo.get('1027');
    const completed=new Set(segment.treatments.filter(row=>row.disposition==='completed')
      .map(row=>row.trainKey.split(':')[1]));
    const from=outward?.stops?.[0]?.s,to=outward?.stops?.at(-1)?.s;
    const turnaround=serviceMinute(homeward?.stops?.[0]?.dep)-
      serviceMinute(outward?.stops?.at(-1)?.arr);
    if(completed.has('1024')&&completed.has('1027')&&
      outward.grade===homeward.grade&&from==='진주'&&to==='서울'&&
      homeward.stops[0].s===to&&homeward.stops.at(-1).s===from&&
      turnaround>=5&&
      !fleets.some(fleet=>fleet.trips.some(trip=>['1024','1027'].includes(trip.no))))
      reconstructedStock.push({id:'reconstructed:1024/1027',grade:outward.grade,station:from});
  }
  const finalBerthConflict=berthConflicts().find(key=>!baselineBerthConflicts.has(key));
  if(finalBerthConflict)throw new Error(`Overlapping turnback berth ${segment.serviceDay}:${finalBerthConflict}`);
  for(const row of segment.treatments){
    const no=row.trainKey.split(':')[1];
    if(['shortened_prefix_candidate','shortened_suffix_candidate','cancelled_candidate',
      'held_location_review'].includes(row.disposition)&&!treatments[no])
      throw new Error(`Unrestricted blocked train ${segment.serviceDay}:${no}`);
  }
  const counts=Object.fromEntries([...new Set(Object.values(treatments))].map(status=>
    [status,Object.values(treatments).filter(value=>value===status).length]));
  dates[segment.serviceDay]={treatments,partial:activePartial,counts,auditCounts:segment.treatmentCounts,
    approvedPairs:selectedPairs.filter(pair=>activePartial[pair.first.no]&&activePartial[pair.second.no]&&
      !crossReassignments.some(row=>row.first===pair.first.no||row.second===pair.second.no))
      .map(pair=>[pair.first.no,pair.second.no]),optimizedConsists,
    inferredTurnbacks,
    crossReassignments,vehicleJourneys,vehicleTimelines,
    preexistingBerthConflicts:[...baselineBerthConflicts]};
  if(segment.serviceDay==='2026-12-05')dates[segment.serviceDay].dayEndDefects=
    segment.affectedConsists.flatMap(set=>{
      const end=priorDayLocation(set);
      return end&&end.station===end.originalOrigin&&end.operated%2===0?[]:
        [{id:set.id,origin:end?.originalOrigin||null,end:end?.station||null,
          operated:end?.operated??null,reason:!end?'location_unverified':'not_returned_or_odd'}];
    });
}
const payload={id:report.id,line:report.line,between:report.between,from:report.from,to:report.to,
  status:'operational',source:'tools/incident_rain_shadow.mjs',counts:report.counts,dates};
const script=`/* Reusable active-incident slot. Normal timetable source remains unchanged. */\nif(Date.now()<Date.parse('2026-12-07T04:00:00+09:00'))window.NIMBI_RAIN_PLAN=Object.freeze(${JSON.stringify(payload)});\n`;
const q=value=>`"${String(value??'').replace(/"/g,'""')}"`;
const rows=[['운행일','열차번호','검토 상태','후보 출발역','후보 도착역','비고']];
for(const segment of report.segments)for(const row of segment.treatments){
  const no=row.trainKey.split(':')[1],partial=dates[segment.serviceDay].partial[no];
  rows.push([segment.serviceDay,no,dates[segment.serviceDay].treatments[no]||
    (row.disposition==='normal_pending_vehicle_link'?'normal_verified_vehicle_link':row.disposition),partial?.from||'',partial?.to||'',
    partial?`실운행 단축: ${partial.from}→${partial.to}`:'']);
}
const csv='\ufeff'+rows.map(row=>row.map(q).join(',')).join('\n')+'\n';
const statusLabel={shortened_prefix:'구간 단축·종착',shortened_suffix:'구간 단축·출발',
  cancelled:'전 구간 운휴',cancelled_vehicle_link:'운휴·차량 연결',held_at_safe_limit:'현장 대기'};
const clock=value=>{const match=String(value||'').match(/^(\d{1,2}):(\d{2})$/);
  return match?`${Number(match[1])}:${match[2]}`:''};
const point=(stop,role)=>`${stop?.s||''} ${clock(role==='departure'?(stop?.dep||stop?.arr):(stop?.arr||stop?.dep))}`.trim();
const adjusted=[...Object.entries(dates).flatMap(([day,plan])=>Object.entries(plan.treatments).map(([no,status])=>{
  const train=trainContext.byNo.get(no);
  if(!train?.stops?.length)throw new Error(`Missing original train ${day}:${no}`);
  const partial=plan.partial[no];
  const cut=partial?(partial.kind==='prefix'?train.stops.slice(0,partial.stops.length):
    train.stops.slice(-partial.stops.length)):[];
  if(partial&&cut.map(stop=>stop.s).join('|')!==partial.stops.join('|'))
    throw new Error(`Invalid notice route ${day}:${no}`);
  return {day,no,grade:train.grade||'',status,originalFrom:point(train.stops[0],'departure'),
    originalTo:point(train.stops.at(-1),'arrival'),changedFrom:partial?point(cut[0],'departure'):'',
    changedTo:partial?point(cut.at(-1),'arrival'):'',reason:statusLabel[status]};
}))].sort((a,b)=>a.day.localeCompare(b.day)||Number(a.no)-Number(b.no));
if(adjusted.length!==Object.values(dates).reduce((n,row)=>n+Object.keys(row.treatments).length,0)||
  adjusted.some(row=>!row.reason))throw new Error('Notice and operational plan diverged');
const noticeRows=[['운행일','열차번호','등급','기존 출발','기존 도착','변경 출발','변경 도착','조정 유형','운행 중단 구간','비고'],
  ...adjusted.map(row=>[row.day,row.no,row.grade,row.originalFrom,row.originalTo,
    row.changedFrom,row.changedTo,row.reason,report.between.join('–'),
    row.status==='cancelled_vehicle_link'?'복구 후 차량 연결 미확인':
      row.status==='held_at_safe_limit'?'사고 당시 차량 위치·안전한 종착역 미확인':''])];
const noticeCsv='\ufeff'+noticeRows.map(row=>row.map(q).join(',')).join('\n')+'\n';
const esc=value=>String(value??'').replace(/&/g,'&amp;').replace(/</g,'&lt;')
  .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const svgPages=[];
for(const day of Object.keys(dates)){
  const dayRows=adjusted.filter(row=>row.day===day),pages=Math.ceil(dayRows.length/32);
  for(let page=0;page<pages;page++){
    const chunk=dayRows.slice(page*32,(page+1)*32),height=252+chunk.length*36;
    const text=(x,y,value,klass)=>`<text x="${x}" y="${y}" class="${klass}">${esc(value)}</text>`;
    const headers=['열차번호','등급','기존 출발','기존 도착','변경 출발','변경 도착','조정 유형'];
    const xs=[48,135,265,425,585,745,905];
    const head=headers.map((label,index)=>text(xs[index],203,label,'head')).join('');
    const body=chunk.map((row,index)=>{
      const y=218+index*36,values=[row.no,row.grade,row.originalFrom,row.originalTo,
        row.changedFrom||'—',row.changedTo||'—',row.reason];
      return `<rect x="28" y="${y}" width="1064" height="36" fill="${index%2?'#fff':'#faf9f6'}"/>`+
        `<path d="M28 ${y+36}H1092" stroke="#ddd9d1"/>`+
        values.map((value,column)=>text(xs[column],y+24,value,column===0?'mono':
          column===6?(row.status.startsWith('shortened_')?'short':'warn'):'cell')).join('');
    }).join('');
    const svg=`<?xml version="1.0" encoding="UTF-8"?>\n`+
      `<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="${height}" viewBox="0 0 1120 ${height}" role="img" aria-labelledby="title desc">\n`+
      `<title id="title">${day} 경부선 폭우 비상운행 조정 열차 ${page+1}/${pages}</title>`+
      `<desc id="desc">이 페이지의 조정 열차 ${chunk.length}편. 전체 ${dayRows.length}편의 기존 및 변경 착발역·시각과 조정 유형.</desc>`+
      `<style>.brand{font:700 14px Arial,sans-serif;letter-spacing:2px;fill:#2456a6}.title{font:800 28px 'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif;fill:#151515}.sub{font:500 16px 'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif;fill:#53565a}.head{font:700 14px 'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif;fill:white}.cell{font:600 14px 'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif;fill:#202124}.mono{font:700 14px 'JetBrains Mono','SFMono-Regular',monospace;fill:#202124}.warn{font:600 14px 'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif;fill:#b42318}.short{font:600 14px 'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif;fill:#2456a6}.foot{font:500 13px 'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif;fill:#666}</style>`+
      `<rect width="1120" height="${height}" fill="#f4f1e9"/><rect x="16" y="16" width="1088" height="${height-32}" rx="8" fill="#fff" stroke="#d3cec2" stroke-width="2"/>`+
      text(44,55,'NIMBYRAIL PASSENGER INFORMATION','brand')+
      text(44,101,'[붙임] 경부선 폭우 비상운행 조정 열차 전체 내역','title')+
      text(44,135,`${day} 운행일 · 회덕–대전 양방향 차단 · ${dayRows.length}편 · ${page+1}/${pages}쪽`,'sub')+
      `<rect x="28" y="174" width="1064" height="44" fill="#30343b"/>${head}${body}`+
      text(44,height-20,'※ 실제 사고가 아닌 시뮬레이션입니다. 상세 사유와 전체 운행일별 내역은 CSV를 참조하세요.','foot')+
      `</svg>\n`;
    const file=`20261205-06-rain-adjustments-${day.replaceAll('-','')}-${page+1}.svg`;
    svgPages.push([file,svg]);
  }
}
const outputs=[[new URL('../data/nimbi_active_incident_plan.js',import.meta.url),script],
  [new URL('../assets/notices/20261205-06-rain-shadow-audit.csv',import.meta.url),csv],
  [new URL('../assets/notices/20261205-06-rain-adjustments.csv',import.meta.url),noticeCsv],
  ...svgPages.map(([file,svg])=>[new URL(`../assets/notices/${file}`,import.meta.url),svg])];
for(const [path,contents] of outputs){
  if(process.argv.includes('--check')){
    if(fs.readFileSync(path,'utf8')!==contents)throw new Error(`Stale generated file: ${path.pathname}`);
  }else fs.writeFileSync(path,contents);
}
console.log(`${process.argv.includes('--check')?'Verified':'Built'} ${report.counts.timetableInstances} dated train audits`);
