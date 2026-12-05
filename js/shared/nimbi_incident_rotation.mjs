// A passenger consist stays at its last verified station when a trip is
// cancelled. Search the complete daily chain, not just adjacent pairs: a
// cancelled round trip can be followed by a later valid short or normal trip.
const minutes=value=>{
  const match=String(value||'').match(/^(\d{1,2}):(\d{2})$/);
  if(!match||Number(match[2])>59)return null;
  const n=Number(match[1])*60+Number(match[2]);
  return n<240?n+1440:n;
};

export function optimizeIncidentRotation({id,trips,startingStation,minimumTurnMinutes=5}){
  if(!trips?.length)return null;
  const origin=startingStation||trips[0].normal.from;
  let states=[{at:origin,minute:-Infinity,operated:0,changed:0,actions:[]}];
  for(const trip of trips){
    const next=[];
    for(const state of states)for(const option of trip.options){
      if(trip.mustOperate&&!option.operated)continue;
      if(!option.operated){
        next.push({...state,changed:state.changed+1,
          actions:[...state.actions,{no:trip.no,status:option.status}]});
        continue;
      }
      const depart=minutes(option.depart),arrive=minutes(option.arrive);
      if(option.from!==state.at||depart===null||arrive===null||
        arrive<depart||depart-state.minute<minimumTurnMinutes)continue;
      next.push({at:option.to,minute:arrive,operated:state.operated+1,
        changed:state.changed+(option.status==='normal'?0:1),
        actions:[...state.actions,{no:trip.no,status:option.status}]});
    }
    // A state with the same location, last arrival, and parity but fewer
    // completed trips cannot lead to a better final plan.
    const best=new Map();
    for(const state of next){
      const key=`${state.at}|${state.minute}|${state.operated%2}`;
      const old=best.get(key);
      if(!old||state.operated>old.operated||
        (state.operated===old.operated&&state.changed<old.changed))best.set(key,state);
    }
    states=[...best.values()];
    if(!states.length)return null;
  }
  const valid=states.filter(state=>state.at===origin&&state.operated%2===0)
    .sort((a,b)=>b.operated-a.operated||a.changed-b.changed)[0];
  return valid?{id,origin,finalStation:valid.at,operated:valid.operated,
    changed:valid.changed,actions:valid.actions}:null;
}
