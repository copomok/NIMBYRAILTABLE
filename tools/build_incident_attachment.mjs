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
const output='\ufeff'+[headers,...records].map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n';
const path=new URL('../assets/notices/20261205-boeun-incident-adjustments.csv',import.meta.url);
if(process.argv.includes('--check')){
  if(fs.readFileSync(path,'utf8')!==output)throw new Error('Incident attachment is stale');
}else fs.writeFileSync(path,output);
console.log(`${process.argv.includes('--check')?'Verified':'Built'} ${records.length} adjusted trains`);
