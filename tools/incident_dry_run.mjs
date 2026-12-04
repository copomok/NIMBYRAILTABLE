import fs from 'node:fs';
import vm from 'node:vm';
import { buildCorridorIndex, blockedLineNames, classifyIncidentWindow, classifyTrain, edgeId, validateConsists, validateEmergencyPlan, validateIncident } from '../js/shared/nimbi_incident_engine.mjs';

// Shadow-only scenario: never mutates the normal timetable, live booking data,
// notices, or vehicle allocations. Use --line= --between=A,B --start= --reopen=
// to investigate another location without publishing an unvalidated plan.
const argument=name=>process.argv.find(value=>value.startsWith(`--${name}=`))?.slice(name.length+3);
const custom=!!(argument('line')||argument('between')||argument('start')||argument('reopen'));
const dataFiles = [
  'nimbi_rail_data.js', 'nimbi_north_ingame_routes.js', 'nimbi_station_data.js',
  'nimbi_north_station_revision.js', 'nimbi_north_rail_revision.js',
  'nimbi_gonam_itx_revision.js', 'nimbi_pass_stations_revision.js',
  'nimbi_20261027_revision.js', 'nimbi_realplat.js', 'nimbi_homonyms.js',
  'nimbi_regional_platforms.js', 'nimbi_gyeongui_20261027_revision.js',
  'nimbi_nyongwon_20261027_stations.js', 'nimbi_global_schedule_revision.js',
  'nimbi_20261030_revision.js',
];
const context = {};
vm.createContext(context);
for (const file of dataFiles)
  vm.runInContext(fs.readFileSync(new URL(`../data/${file}`, import.meta.url), 'utf8'), context, { filename: file });
vm.runInContext('globalThis.incidentTrains=ALL_TRAINS', context);
const trains = context.incidentTrains;

const app = fs.readFileSync(new URL('../js/nimbi_rail.js', import.meta.url), 'utf8');
const mapStart = app.indexOf('const MAP_LINES = {');
const mapEnd = app.indexOf('\nconst NORTH_MAP_LINE_KEYS=', mapStart);
if (mapStart < 0 || mapEnd < 0) throw new Error('Map route source not found');
const mapContext = {};
vm.createContext(mapContext);
vm.runInContext(`${app.slice(mapStart, mapEnd)};globalThis.routes=MAP_LINES`, mapContext);
const corridors = buildCorridorIndex(mapContext.routes);

const rotationStart = app.indexOf('const CONFIRMED_ROTATION =');
const rotationEnd = app.indexOf('\n// 042: 편성 운용', rotationStart);
if (rotationStart < 0 || rotationEnd < 0) throw new Error('Confirmed rotation source not found');
const rotations = { ALL_TRAINS: trains };
vm.createContext(rotations);
vm.runInContext(`${app.slice(rotationStart, rotationEnd).replace('  const m={};\n  sets.forEach', '  globalThis.rotationSets=sets;\n  const m={};\n  sets.forEach')};globalThis.rotation=CONFIRMED_ROTATION`, rotations);

const between=argument('between')?.split(',')||['회인','수한'];
if(between.length!==2||between.some(value=>!value))throw new Error('Use --between=역A,역B');
const incident = {
  id: custom ? 'shadow-custom' : 'shadow-2026-12-05-boeun-line',
  type: '선로 시설 장애',
  occurredAt: argument('start')||'2026-12-05T10:30:00+09:00',
  reopenAt: argument('reopen')||'2026-12-05T18:30:00+09:00',
  line: argument('line')||'보은선', between,
  blockedEdges: [edgeId(...between)],
  mode: 'shadow',
};
const incidentIssues = validateIncident(incident);
if (incidentIssues.length) throw new Error(`Invalid incident: ${incidentIssues.join(', ')}`);
const blocked = new Set(incident.blockedEdges);
const relevantLines = blockedLineNames(blocked, corridors);
if(!relevantLines.has(incident.line))throw new Error('Selected edge does not exist on the requested mapped line');
const decisions = trains.map(train => classifyTrain(train, blocked, corridors, relevantLines));
const affected = decisions.filter(row => row.status === 'affected');
const byNo = new Map(trains.map(train => [String(train.no), train]));
const affectedWithWindow = affected.map(row => ({ ...row, incidentWindow: classifyIncidentWindow(byNo.get(row.no), row, incident) }));
const uncertain = decisions.filter(row => row.status === 'review_required');
const unaffected = decisions.filter(row => row.status === 'unaffected');
const rotation = validateConsists(trains, rotations.rotationSets || []);
const confirmedAffected = affected.filter(row => rotations.rotation[row.no]);
const uncoveredAffected = affected.filter(row => !rotations.rotation[row.no]);
const affectedNumbers = new Set(affected.map(row => row.no));
const affectedConsists = (rotations.rotationSets || []).filter(set => set.seq.some(no => affectedNumbers.has(String(no))))
  .map(set => ({ id: set.id, normalSequence: set.seq.map(String) }));
// Conservative rotation-preserving draft: the last 1252 train is indirectly
// cancelled because its consist remains at 문의 after 1244.
const windowByNo = new Map(affectedWithWindow.map(row => [row.no, row.incidentWindow]));
const draftEntries = trains.map(train => {
  const no = String(train.no), window = windowByNo.get(no);
  return { no, disposition: window === 'already_clear' ? 'completed'
    : window === 'restricted' || no === '1252' ? 'cancelled' : 'normal' };
});
const conservativeDraft = custom ? null : validateEmergencyPlan({ trains, incident, byLine: corridors, rotationSets: rotations.rotationSets || [], entries: draftEntries });
const report = {
  incident, source: { timetableLayers: dataFiles, map: 'MAP_LINES', rotations: 'CONFIRMED_ROTATION', relevantLines: [...relevantLines] },
  totals: { trains: trains.length, affected: affected.length, uncertain: uncertain.length, unaffected: unaffected.length,
    restrictedDuringClosure: affectedWithWindow.filter(row => row.incidentWindow === 'restricted').length,
    confirmedRotationAffected: confirmedAffected.length, noConfirmedRotationAffected: uncoveredAffected.length },
  trainDecisions: decisions.map(row => ({ no: row.no, status: row.status,
    incidentWindow: row.status === 'affected' ? classifyIncidentWindow(byNo.get(row.no), row, incident) : null })),
  affected: affectedWithWindow, affectedConsists, uncertain: uncertain.slice(0, 30), rotation,
  conservativeDraft: conservativeDraft&&{ valid: conservativeDraft.valid, defects: conservativeDraft.defects,
    changedTrains: draftEntries.filter(entry => entry.disposition === 'cancelled' || entry.disposition === 'held'),
    note: 'Five directly affected trains plus 1252 (indirect vehicle-link impact) cancelled. Structural validation only; physical track and server publication remain unverified.' },
  publication: { allowed: false, reason: 'Physical track, turnback, complete vehicle rotations, and recovery are not yet validated.' },
};
console.log(JSON.stringify(report, null, 2));
