(function(g){
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
  const random=s=>hash(s)/4294967296;
  const toMin=v=>{if(!/^\d{1,2}:\d{2}$/.test(v||''))return null;const[a,b]=v.split(':').map(Number);return a*60+b;};
  const stopCache=new WeakMap();
  const stops=t=>{
    if(!t)return[];
    const source=t.stops||[],cached=stopCache.get(t);
    if(cached?.source===source)return cached.result;
    if(cached)clearCache();
    const timed=source.filter(x=>toMin(x.arr)!==null||toMin(x.dep)!==null);
    // 승객 수요·예약 재고·혼잡도는 실제 영업 정차역에서만 변한다.
    // 기점·종점은 한쪽 시각만 있어도 정차역이며, 중간역은 도착·출발 시각이
    // 모두 있을 때만 정차로 본다. 한쪽 시각만 있거나 '통과' 표기인 역은
    // 열차 위치 표시에는 남지만 OD와 재고 구간의 경계에서는 제외한다.
    const result=timed.filter((x,i)=>{
      if(i===0||i===timed.length-1)return true;
      if(x.arr==='통과'||x.dep==='통과')return false;
      return toMin(x.arr)!==null&&toMin(x.dep)!==null;
    });
    stopCache.set(t,{source,result});
    return result;
  };
  const seenTrains=new Map(),rawCache=new Map(),rawODCache=new Map(),finalCache=new Map(),alternativeCache=new Map();
  const timingCache=new Map(),adjustmentCache=new Map(),transferSourceCache=new Map();
  const profileCache=new Map(),capacityCache=new WeakMap();
  let baseCache=new WeakMap(),routePassengerCache=new WeakMap();
  let routeIndex=null;

  function allTrains(){
    let list=[];
    try{if(typeof ALL_TRAINS!=='undefined'&&Array.isArray(ALL_TRAINS))list=ALL_TRAINS;}catch(e){}
    if(!list.length&&Array.isArray(g.ALL_TRAINS))list=g.ALL_TRAINS;
    return list.length?list:[...seenTrains.values()];
  }
  function profile(name){
    if(profileCache.has(name))return{...profileCache.get(name)};
    if(g.NIMBI_STATION_DEMAND_PROFILE?.[name]){
      const result={...g.NIMBI_STATION_DEMAND_PROFILE[name]};profileCache.set(name,result);return{...result};
    }
    const pax=+g.STATION_PAX?.[name],weight=pax>0?clamp(.72+Math.sqrt(pax/100)*.55,.72,1.27):1;
    const result={origin:weight,destination:weight,business:1,leisure:1,transfer:pax>=55?1.15:1,capital:false};
    profileCache.set(name,result);return{...result};
  }
  function carSeats(car){
    if(+car?.totalSeats>0)return +car.totalSeats;
    const cols=Array.isArray(car?.cols)?car.cols.length:0,rows=+car?.rows||0;
    return Math.max(0,rows*cols-(car?.missingSeats?.length||0));
  }
  function capacity(train){
    if(capacityCache.has(train))return{...capacityCache.get(train)};
    try{
      if(g.getCarComposition&&g.getFormationType){
        const cars=g.getCarComposition(g.getFormationType(train.grade,train.no))||[];
        const result={standard:0,premium:0,standing:0,standingMode:'standing',freeCars:0};
        const seated=[],standardCars=[];
        for(const car of cars){
          const count=carSeats(car);
          if(car.type==='free'||car.type==='cafe'){result.freeCars++;continue;}
          if(car.type==='special'||car.type==='premium')result.premium+=count;
          else{result.standard+=count;if(count>0)standardCars.push(count);}
          if(count>0)seated.push(count);
        }
        const car1=carSeats(cars.find(car=>+car.car===1))||seated[0]||0;
        const reference=standardCars.length?standardCars:seated;
        const typical=reference.length?Math.round(reference.reduce((a,b)=>a+b,0)/reference.length):car1;
        const alwaysStanding=train.grade==='무궁화호'||train.grade==='ITX-새마을';
        result.standingMode=result.freeCars&&!alwaysStanding?'free':'standing';
        result.standing=result.freeCars?Math.round(typical*result.freeCars):Math.round(car1*.5);
        result.total=result.standard+result.premium;
        if(result.total>0){capacityCache.set(train,result);return{...result};}
      }
    }catch(e){}
    const total=/KTX$/.test(train?.grade)?999:/산천|SRT/.test(train?.grade)?453:/이음/.test(train?.grade)?416:/청춘/.test(train?.grade)?520:/새마을/.test(train?.grade)?312:/마음/.test(train?.grade)?208:360;
    const cars=/KTX$/.test(train?.grade)?20:/산천|SRT/.test(train?.grade)?10:/이음/.test(train?.grade)?8:/청춘/.test(train?.grade)?8:/ITX/.test(train?.grade)?6:5;
    const result={total,standard:total,premium:0,standing:Math.round(total/cars*.5),standingMode:'standing',freeCars:0};
    capacityCache.set(train,result);return{...result};
  }
  function routePassengers(train){
    if(routePassengerCache.has(train))return routePassengerCache.get(train);
    if(!String(train?.line||'').trim()){routePassengerCache.set(train,null);return null;}
    const source=g.NIMBI_GAME_ROUTE_PAX_PER_RUN||{},valid=stops(train);
    const endpoint=raw=>{const name=String(raw||'').replace(/역$/,'');if(name.includes('블라디보스토크'))return'블라디보스토크';if(name==='샘물동')return'만포';return name;};
    const from=endpoint(train?.boundary?.[0]||valid[0]?.s),to=endpoint(train?.boundary?.[1]||valid.at(-1)?.s);
    const routeParts=String(train?.line||'').split('·').map(x=>x.trim()).filter(Boolean);
    const gradeToken=/무궁화/.test(train?.grade)?'무궁화':/ITX-새마을/.test(train?.grade)?'ITX새마을':/ITX-마음/.test(train?.grade)?'ITX마음':/ITX-청춘/.test(train?.grade)?'ITX청춘':/SRT/.test(train?.grade)?'SRT':/KTX/.test(train?.grade)?'KTX':'';
    let best=null,bestScore=-1;
    for(const [label,value] of Object.entries(source)){
      if(!(value>0))continue;
      const compact=label.replace(/\s+/g,''),hasEndpoints=from&&to&&compact.includes(from)&&compact.includes(to);
      const routeHits=routeParts.filter(part=>compact.includes(part.replace(/\s+/g,''))).length;
      const gradeHit=!gradeToken||compact.includes(gradeToken);
      if(!gradeHit||(!hasEndpoints&&!routeHits))continue;
      const score=(hasEndpoints?10:0)+routeHits*3+(gradeHit?2:0);
      if(score>bestScore){bestScore=score;best=+value;}
    }
    const result=bestScore>=5&&best>0?best:null;
    routePassengerCache.set(train,result);return result;
  }
  function gamePassengers(train){
    const direct=[train?.passengers,train?.pax,train?.passengerCount,train?.pax_boarded].map(Number).find(Number.isFinite);
    if(direct>0)return direct;
    const route=routePassengers(train);
    if(route>0)return route;
    const saved=+g.NIMBI_GAME_PAX_PER_RUN?.[String(+train?.no)];
    return saved>0?saved:null;
  }
  const gradeGroup=grade=>/KTX|SRT/.test(grade)?'high':/ITX/.test(grade)?'itx':'local';
  const exactKtx=train=>train?.grade==='KTX';
  function inferredRouteDemandIndex(train){
    const list=stops(train),values=list.map(s=>{
      const p=profile(s.s);
      return Math.sqrt(Math.max(.3,(p.origin||1)*(p.destination||1)))*(p.transfer||1);
    });
    const mean=values.length?values.reduce((a,b)=>a+b,0)/values.length:1;
    const endpoint=values.length>1?(values[0]+values.at(-1))/2:mean;
    const linePeers=allTrains().filter(x=>x!==train&&x.line===train?.line);
    const peerIndexes=linePeers.map(x=>{
      const p=gamePassengers(x),cap=capacity(x).total;
      return p>0&&cap>0?clamp(.55+Math.log1p(p/cap)*.38,.45,1.55):null;
    }).filter(Number.isFinite);
    const peer=peerIndexes.length?peerIndexes.sort((a,b)=>a-b)[Math.floor(peerIndexes.length/2)]:1;
    return clamp(peer*.55+mean*.25+endpoint*.20,.68,1.42);
  }
  function baseDemandIndex(train){
    if(baseCache.has(train))return baseCache.get(train);
    const pax=gamePassengers(train),cap=Math.max(1,capacity(train).total),group=gradeGroup(train.grade);
    if(!(pax>0)){
      const value=group==='high'?(exactKtx(train)?1.05:1):inferredRouteDemandIndex(train);
      baseCache.set(train,value);return value;
    }
    if(exactKtx(train)){const value=clamp(.64+Math.log1p(pax/(cap*.42))*.68,.92,1.85);baseCache.set(train,value);return value;}
    const raw=clamp(.55+Math.log1p(pax/cap)*.38,.45,1.55),floor=group==='high'?.82:group==='itx'?.70:.55;
    const value=Math.max(floor,raw);baseCache.set(train,value);return value;
  }
  function distanceKm(train,a,b){
    try{const value=+g.routeDistanceKm?.(train,a.s,b.s);if(value>0)return value;}catch(e){}
    const from=toMin(a.dep||a.arr),to=toMin(b.arr||b.dep);
    return from!=null&&to!=null?Math.max(8,(to<from?to+1440:to)-from)*1.25:30;
  }
  function distancePreference(train,km){
    const group=gradeGroup(train.grade);
    return km<50?group==='high'?.75:group==='itx'?1.12:1.1:
      km<150?group==='high'?1.03:group==='itx'?1.1:1:
      km<250?group==='high'?1.18:group==='itx'?1.02:.88:
      group==='high'?1.34:group==='itx'?.85:.7;
  }
  function directionMultiplier(train,a,b,date){
    const day=new Date(date+'T12:00:00'),hour=Math.floor((toMin(a.dep||a.arr)||720)/60),origin=profile(a.s),dest=profile(b.s);
    let value=1;
    if(day.getDay()>0&&day.getDay()<6&&hour>=7&&hour<10)value*=dest.capital&&!origin.capital?1.34:origin.capital&&!dest.capital?.92:1.08;
    if(day.getDay()>0&&day.getDay()<6&&hour>=17&&hour<21)value*=origin.capital&&!dest.capital?1.36:dest.capital&&!origin.capital?.96:1.1;
    if(day.getDay()===5&&hour>=16&&origin.capital&&!dest.capital)value*=1.14;
    if(day.getDay()===0&&hour>=14&&dest.capital&&!origin.capital)value*=1.22;
    if(day.getDay()===6&&hour<12&&(dest.leisure||1)>1.25)value*=1.2;
    return clamp(value,.78,1.48);
  }
  function calendarMultiplier(date,b){
    const day=new Date(date+'T12:00:00'),holiday=typeof g._simIsKoreanHoliday==='function'&&g._simIsKoreanHoliday(day);
    let value=g.NIMBI_DAY_MULTIPLIERS?.[day.getDay()]||1;
    if(holiday)value=Math.max(value,1.1);
    const month=day.getMonth()+1;
    if((month===7||month===8)&&(profile(b.s).leisure||1)>1.2)value*=1.12;
    if((month===10||month===11)&&(profile(b.s).leisure||1)>1.2)value*=1.08;
    return clamp(value,.7,1.65);
  }
  function odScore(train,a,b,date){
    const km=distanceKm(train,a,b);
    return profile(a.s).origin*profile(b.s).destination*clamp(.8+Math.log1p(km)/9,.85,1.35)*
      distancePreference(train,km)*directionMultiplier(train,a,b,date)*calendarMultiplier(date,b)*
      baseDemandIndex(train)*(.91+random(`${train.no}|${date}|${a.s}|${b.s}`)*.18);
  }
  // 정차역이 많은 장거리 계통은 여러 OD가 중앙 구간에 동시에 겹친다.
  // 승객 회전은 유지하되, 그 중첩만으로 핵심 구간의 잠재 수요가
  // 지나치게 커지지 않도록 장거리 열차의 최대 구간 수요를 정규화한다.
  function normalizePeakDemand(train,ods,stopCount,cap){
    if(stopCount<8||!ods.length||!(cap>0))return ods;
    const loads=Array(Math.max(0,stopCount-1)).fill(0);
    for(const od of ods)for(let i=od.fromIndex;i<od.toIndex;i++)loads[i]+=od.demand;
    const peak=Math.max(0,...loads),group=gradeGroup(train.grade),base=baseDemandIndex(train);
    const ceilingRate=group==='local'?clamp(.88+base*.22,1.02,1.18):group==='itx'?1.24:1.42;
    const ceiling=Math.round(cap*ceilingRate);
    if(peak<=ceiling)return ods;
    const scale=ceiling/peak;
    for(const od of ods){
      od.prePeakDemand=od.demand;
      od.demand=Math.floor(od.demand*scale);
      od.peakNormalization=scale;
    }
    return ods;
  }
  function rawDemand(train,date){
    seenTrains.set(String(train.no),train);
    stops(train); // A dated emergency overlay may have replaced the service path.
    const key=`${train.no}|${date}|${g.NIMBI_DEMAND_VERSION}|raw`;
    if(rawCache.has(key))return rawCache.get(key);
    const list=stops(train),ods=[];
    for(let i=0;i<list.length-1;i++)for(let j=i+1;j<list.length;j++){
      if(list[i].s===list[j].s)continue;
      ods.push({from:list[i].s,to:list[j].s,fromIndex:i,toIndex:j,score:odScore(train,list[i],list[j],date)});
    }
    if(!ods.length)return[];
    const cap=capacity(train).total,group=gradeGroup(train.grade),gradeBase=group==='high'?1.35:group==='itx'?1:.82;
    // 역 수 증가에 따라 수요가 과도하게 커지던 제곱근 배율을 로그형으로 완화한다.
    const routeScale=clamp(.82+Math.log2(Math.max(2,list.length))*.13,.92,1.42),maxDemand=exactKtx(train)?2.8:2.4;
    const target=Math.round(clamp(cap*gradeBase*baseDemandIndex(train)*routeScale,cap*.45,cap*maxDemand));
    const sum=ods.reduce((a,x)=>a+x.score,0)||1;
    let assigned=0;
    for(const od of ods){const exact=target*od.score/sum;od.demand=Math.floor(exact);od.frac=exact-od.demand;assigned+=od.demand;}
    [...ods].sort((a,b)=>b.frac-a.frac).slice(0,target-assigned).forEach(od=>od.demand++);
    normalizePeakDemand(train,ods,list.length,cap);
    ods.sort((a,b)=>a.fromIndex-b.fromIndex||a.toIndex-b.toIndex);
    rawCache.set(key,ods);
    rawODCache.set(key,new Map(ods.map(od=>[`${od.from}\u0000${od.to}`,od])));
    return ods;
  }
  function odTiming(train,from,to){
    const key=`${train.no}|${from}\u0000${to}|${g.NIMBI_DEMAND_VERSION}`;
    if(timingCache.has(key))return timingCache.get(key);
    const list=stops(train),a=list.findIndex(x=>x.s===from),b=list.findIndex((x,i)=>i>a&&x.s===to);
    if(a<0||b<=a){timingCache.set(key,null);return null;}
    let dep=toMin(list[a].dep||list[a].arr),arr=toMin(list[b].arr||list[b].dep);
    if(dep==null||arr==null){timingCache.set(key,null);return null;}
    if(arr<dep)arr+=1440;
    const result={a,b,dep,arr,duration:arr-dep};
    timingCache.set(key,result);return result;
  }
  function gradeSimilarity(a,b){
    const x=gradeGroup(a.grade),y=gradeGroup(b.grade);
    return x===y?1:(x==='local'||y==='local')?.68:.82;
  }
  function lowerBoundByDeparture(entries,minute){
    let lo=0,hi=entries.length;
    while(lo<hi){const mid=(lo+hi)>>1;if(entries[mid].timing.dep<minute)lo=mid+1;else hi=mid;}
    return lo;
  }
  function departureWindow(entries,minute){
    const slice=(from,to)=>entries.slice(lowerBoundByDeparture(entries,from),lowerBoundByDeparture(entries,to+1));
    const from=minute-60,to=minute+60;
    const result=from<0?[...slice(0,to),...slice(1440+from,1439)]:
      to>=1440?[...slice(from,1439),...slice(0,to-1440)]:slice(from,to);
    result.sort((a,b)=>a.order-b.order);
    return result;
  }
  function alternatives(train,od){
    const cacheKey=`${train.no}|${od.from}|${od.to}|${g.NIMBI_DEMAND_VERSION}`;
    if(alternativeCache.has(cacheKey))return alternativeCache.get(cacheKey);
    const own=odTiming(train,od.from,od.to);if(!own)return[];
    const result=[];
    prepareCompetitionIndex();
    const routeKey=`${od.from}\u0000${od.to}`;
    const candidates=departureWindow(routeIndex.get(routeKey)||[],own.dep);
    for(const entry of candidates){
      const other=entry.train;
      if(other===train||String(other.no)===String(train.no))continue;
      const timing=entry.timing;
      let delta=Math.abs(timing.dep-own.dep);delta=Math.min(delta,Math.abs(delta-1440));
      if(delta>60)continue;
      const ratio=Math.max(timing.duration,own.duration)/Math.max(1,Math.min(timing.duration,own.duration));
      if(ratio>1.5)continue;
      const similarity=(1-delta/75)*clamp(1-(ratio-1)*1.4,.35,1)*gradeSimilarity(train,other);
      if(similarity>.12)result.push({train:other,timing,similarity});
    }
    alternativeCache.set(cacheKey,result);
    return result;
  }
  function prepareCompetitionIndex(){
    if(routeIndex)return routeIndex;
    routeIndex=new Map();
    for(const item of allTrains()){
      const list=stops(item);
      for(let i=0;i<list.length-1;i++){
        const dep=toMin(list[i].dep||list[i].arr);if(dep==null)continue;
        for(let j=i+1;j<list.length;j++){
          if(list[i].s===list[j].s)continue;
          let arr=toMin(list[j].arr||list[j].dep);if(arr==null)continue;if(arr<dep)arr+=1440;
          const key=`${list[i].s}\u0000${list[j].s}`;
          if(!routeIndex.has(key))routeIndex.set(key,[]);
          const entries=routeIndex.get(key),entry={train:item,timing:{a:i,b:j,dep,arr,duration:arr-dep},order:entries.length};
          entries.push(entry);
        }
      }
    }
    for(const entries of routeIndex.values())entries.sort((a,b)=>a.timing.dep-b.timing.dep||a.order-b.order);
    return routeIndex;
  }
  function demandForOD(train,date,from,to){
    const key=`${train.no}|${date}|${g.NIMBI_DEMAND_VERSION}|raw`;
    if(!rawCache.has(key))rawDemand(train,date);
    return rawODCache.get(key)?.get(`${from}\u0000${to}`)?.demand||0;
  }
  function transferSourceState(train,date,from,to){
    const key=`${train.no}|${date}|${from}\u0000${to}|${g.NIMBI_DEMAND_VERSION}`;
    if(transferSourceCache.has(key))return transferSourceCache.get(key);
    const unmet=Math.max(0,demandForOD(train,date,from,to)-capacity(train).total);
    if(!unmet){
      const empty={unmet:0,weightSum:1,targets:new Map()};
      transferSourceCache.set(key,empty);return empty;
    }
    const alternativesForSource=alternatives(train,{from,to});
    const result={unmet,weightSum:alternativesForSource.reduce((a,x)=>a+x.similarity,0)||1,
      targets:new Map(alternativesForSource.map(x=>[String(x.train.no),x]))};
    transferSourceCache.set(key,result);return result;
  }
  function competitionAdjustment(train,od,date){
    const cacheKey=`${train.no}|${date}|${od.from}\u0000${od.to}|${g.NIMBI_DEMAND_VERSION}`;
    if(adjustmentCache.has(cacheKey))return adjustmentCache.get(cacheKey);
    const peers=alternatives(train,od);
    if(!peers.length){
      const empty={multiplier:1,incoming:0,competitors:0};
      adjustmentCache.set(cacheKey,empty);return empty;
    }
    const totalScore=peers.reduce((a,x)=>a+x.similarity,0);
    const multiplier=clamp(1/(1+totalScore*.25),.60,1);
    let incoming=0;
    for(const source of peers){
      const sourceState=transferSourceState(source.train,date,od.from,od.to);
      if(!sourceState.unmet)continue;
      const target=sourceState.targets.get(String(train.no));if(!target)continue;
      const forwardMinutes=(target.timing.dep-source.timing.dep+1440)%1440;
      if(forwardMinutes<=0||forwardMinutes>60)continue;
      const moveRate=.20+.35*clamp(target.similarity,0,1);
      incoming+=sourceState.unmet*moveRate*target.similarity/sourceState.weightSum;
    }
    const result={multiplier,incoming,competitors:peers.length};
    adjustmentCache.set(cacheKey,result);return result;
  }
  function buildDemand(train,date){
    seenTrains.set(String(train.no),train);
    stops(train);
    const key=`${train.no}|${date}|${g.NIMBI_DEMAND_VERSION}|final`;
    if(finalCache.has(key))return finalCache.get(key).map(x=>({...x}));
    const result=rawDemand(train,date).map(od=>{
      const adjustment=competitionAdjustment(train,od,date);
      return{...od,demand:Math.max(0,Math.round(od.demand*adjustment.multiplier+adjustment.incoming)),
        competitionMultiplier:adjustment.multiplier,transferredDemand:Math.round(adjustment.incoming),competitorCount:adjustment.competitors};
    });
    finalCache.set(key,result);
    return result.map(x=>({...x}));
  }
  function clearCache(){
    rawCache.clear();rawODCache.clear();finalCache.clear();alternativeCache.clear();timingCache.clear();adjustmentCache.clear();transferSourceCache.clear();
    profileCache.clear();routeIndex=null;baseCache=new WeakMap();routePassengerCache=new WeakMap();
  }
  g.NIMBI_Demand={clamp,hash,random,toMin,getStops:stops,getStationDemandProfile:profile,getTrainCapacity:capacity,
    getGamePassengerCount:gamePassengers,getGameRoutePassengerCount:routePassengers,getBaseDemandIndex:baseDemandIndex,getInferredRouteDemandIndex:inferredRouteDemandIndex,
    getDistanceGradePreference:distancePreference,getTimeDirectionMultiplier:directionMultiplier,getODDemandScore:odScore,
    normalizePeakDemand,
    buildRawTrainODDemand:rawDemand,buildTrainODDemand:buildDemand,getCompetitionAdjustment:competitionAdjustment,
    prepareCompetitionIndex,clearCache};
  g.getBaseDemandIndex=baseDemandIndex;g.buildTrainODDemand=buildDemand;g.getStationDemandProfile=profile;
})(window);
