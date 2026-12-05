import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

// Only a validated, published overlay may produce a passenger-facing attachment.
const report=JSON.parse(execFileSync(process.execPath,[new URL('./incident_dry_run.mjs',import.meta.url).pathname],{encoding:'utf8'}));
if(!report.publication.allowed||!report.conservativeDraft.valid)throw new Error('Unvalidated incident plan cannot be published');
const context={setInterval(){}};context.window=context;vm.createContext(context);
vm.runInContext(fs.readFileSync(new URL('../data/nimbi_incident_plan.js',import.meta.url),'utf8'),context);
const active=context.NIMBI_INCIDENT.incident;
const changed=report.conservativeDraft.changedTrains;
const planned=changed.map(row=>String(row.no)).sort();
const deployed=[...context.NIMBI_INCIDENT.affectedNumbers].sort();
if(JSON.stringify(planned)!==JSON.stringify(deployed)||active.line!==report.incident.line||
  JSON.stringify(active.between)!==JSON.stringify(report.incident.between)||
  active.occurredAt!==report.incident.occurredAt||active.reopenedAt!==report.incident.reopenAt)
  throw new Error('Deployed overlay differs from the validated plan');
const headers=['운행일','열차등급','열차번호','기존 출발역','기존 도착역','기존 출발 시각','기존 도착 시각',
  '변경 출발역','변경 도착역','변경 출발 시각','변경 도착 시각','운행 조정 유형','운행 중단 구간','비고'];
const records=changed.map(row=>[row.date,row.grade,row.no,row.original.from,row.original.to,row.original.departure,row.original.arrival,
  row.adjusted.from,row.adjusted.to,row.adjusted.departure,row.adjusted.arrival,
  row.disposition==='cancelled'?'전 구간 운휴':'운행 보류',row.blockedSection,
  row.reason==='vehicle_link'?'차량 운용 연결':'사고 구간 차단']);
const quote=value=>`"${String(value??'').replace(/"/g,'""')}"`;
const output='\ufeff'+[headers,...records].map(row=>row.map(quote).join(',')).join('\n')+'\n';
const path=new URL('../assets/notices/20261205-boeun-incident-adjustments.csv',import.meta.url);
const xml=value=>String(value??'').replace(/[&<>"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[char]));
const height=300+changed.length*48;
const row=(item,index)=>{const y=245+index*48,reason=item.reason==='vehicle_link'?'차량 연결':'구간 차단';return `<rect x="56" y="${y-30}" width="1008" height="48" fill="${index%2?'#fff':'#faf9f6'}"/><path d="M56 ${y+18}H1064" stroke="#cac7c0"/><text x="84" y="${y}" class="mono">${xml(item.no)}</text><text x="207" y="${y}" class="cell">${xml(item.grade)}</text><text x="348" y="${y}" class="cell">${xml(item.original.from)} ${xml(item.original.departure)}</text><text x="572" y="${y}" class="cell">${xml(item.original.to)} ${xml(item.original.arrival)}</text><text x="795" y="${y}" class="cell warn">전 구간 운휴 · ${reason}</text>`};
const svg=`<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="${height}" viewBox="0 0 1120 ${height}" role="img" aria-labelledby="title desc">
<title id="title">${xml(active.date)} ${xml(active.line)} 사고 시뮬레이션 운행 조정 전체 내역</title>
<desc id="desc">${changed.length}편의 기존 착발역과 시각 및 운휴 사유. 상세 열은 같은 계획의 CSV를 참조.</desc>
<style>.brand{font:700 14px Arial,sans-serif;letter-spacing:2px;fill:#2456a6}.title{font:800 29px 'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif;fill:#151515}.sub{font:500 17px 'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif;fill:#53565a}.head{font:700 14px 'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif;fill:white}.cell{font:600 16px 'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif;fill:#202124}.mono{font:700 16px 'JetBrains Mono','SFMono-Regular',monospace;fill:#202124}.warn{fill:#b42318}.foot{font:500 13px 'Apple SD Gothic Neo','Noto Sans CJK KR',sans-serif;fill:#666}</style>
<rect width="1120" height="${height}" fill="#f4f1e9"/><rect x="26" y="26" width="1068" height="${height-52}" rx="8" fill="#fff" stroke="#d3cec2" stroke-width="2"/>
<text x="56" y="67" class="brand">NIMBYRAIL PASSENGER INFORMATION</text><text x="56" y="112" class="title">[붙임] ${xml(active.line)} 사고 시뮬레이션 운행 조정 전체 내역</text>
<text x="56" y="145" class="sub">${xml(active.date)} 운행일 · ${xml(active.between.join('–'))} 양방향 차단 · 운휴 ${changed.length}편</text>
<rect x="56" y="170" width="1008" height="44" fill="#30343b"/>
<text x="102" y="198" class="head">열차번호</text><text x="242" y="198" class="head">등급</text><text x="378" y="198" class="head">기존 출발</text><text x="594" y="198" class="head">기존 도착</text><text x="827" y="198" class="head">조정·사유</text>
${changed.map(row).join('\n')}
<text x="56" y="${height-45}" class="foot">※ 실제 사고가 아닌 시뮬레이션입니다. 변경 후 시각은 운휴로 인해 존재하지 않습니다. 상세 열은 CSV 참조.</text>
</svg>\n`;
const svgPath=new URL('../assets/notices/20261205-boeun-incident-adjustments.svg',import.meta.url);
if(process.argv.includes('--check')){
  if(fs.readFileSync(path,'utf8')!==output)throw new Error('Incident attachment is stale');
  if(fs.readFileSync(svgPath,'utf8')!==svg)throw new Error('Incident SVG is stale');
}else {fs.writeFileSync(path,output);fs.writeFileSync(svgPath,svg)}
console.log(`${process.argv.includes('--check')?'Verified':'Built'} ${records.length} adjusted trains`);
