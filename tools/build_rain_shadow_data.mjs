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
